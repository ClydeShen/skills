import { routeContact, runsCross, sharesPortSide, stepArrivesAtCrossing } from './crossings.mjs';
import { COLOR, SPACING, STYLE_PRESETS, TYPE } from './design-tokens.mjs';
import { centreOf, containsPoint, inside, overlaps, textSize } from './diagram.mjs';
import { findBestEntry } from './find-icon.mjs';
import { boundaryPlacement, CAPTION_WIDTH, FALLBACK, iconPlacement, PLAIN_BOUNDARY } from './icons.mjs';
import { span } from './profile.mjs';
import { crosses, edgeLabelBox, edgeRoute, LABEL_ROOM, minimumDashLength, segments, sideOf } from './routes.mjs';
import { advanceZone, RouteConflict, routeZones, samePath, traceZones, zoneModel } from './zones.mjs';

export function makeGrid(gridSize) {
  const g = Number(gridSize) || SPACING.grid;
  if (!Number.isInteger(g) || g < 1) {
    throw new Error(`Invalid --grid value "${gridSize}". Expected a positive integer.`);
  }
  return {
    size: g,
    snap: (v) => Math.round(v / g) * g,
    ceil: (v) => Math.ceil(v / g) * g,
    floor: (v) => Math.floor(v / g) * g,
  };
}

export const escapeXml = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const formatLabel = (s = '') => escapeXml(String(s).replace(/\r?\n/g, '<br>'));

export function setStyleKey(style, key, value) {
  const parts = style.split(';').filter(Boolean);
  let replaced = false;
  const next = parts.map((p) => {
    const idx = p.indexOf('=');
    const k = idx < 0 ? p : p.slice(0, idx);
    if (k === key) {
      replaced = true;
      return `${key}=${value}`;
    }
    return p;
  });
  if (!replaced) next.push(`${key}=${value}`);
  return `${next.join(';')};`;
}

export function getStyleMap(style = '') {
  const map = {};
  for (const part of style.split(';').filter(Boolean)) {
    const idx = part.indexOf('=');
    if (idx < 0) map[part] = undefined;
    else map[part.slice(0, idx)] = part.slice(idx + 1);
  }
  return map;
}

export function renderedTextSize(html, fontSize, wrapWidth) {
  const base = textSize(html, fontSize, wrapWidth);
  const text = String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"');
  let maxLineW = 0;
  let lineCount = 0;
  for (const para of text.split('\n')) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (!words.length) {
      lineCount++;
      continue;
    }
    const wordW = (w) => {
      let sum = 0;
      for (const ch of w) {
        if (/[MW@#%&]/.test(ch)) sum += fontSize * 0.78;
        else if (/[A-Z0-9]/.test(ch)) sum += fontSize * 0.66;
        else if (/[iltfjI1.,:;'|!()[\]]/.test(ch)) sum += fontSize * 0.36;
        else sum += fontSize * 0.56;
      }
      return sum;
    };
    const spaceW = fontSize * 0.32;
    let curW = 0;
    for (const w of words) {
      const ww = wordW(w);
      if (curW > 0 && curW + spaceW + ww > wrapWidth - 4) {
        maxLineW = Math.max(maxLineW, curW);
        lineCount++;
        curW = ww;
      } else {
        curW = curW > 0 ? curW + spaceW + ww : ww;
      }
    }
    maxLineW = Math.max(maxLineW, curW);
    lineCount++;
  }
  return {
    w: Math.max(base.w, Math.ceil(maxLineW + 4)),
    h: Math.max(base.h, Math.ceil(lineCount * fontSize * 1.25)),
  };
}

function splitOverlongToken(token, fontSize, maxW) {
  const tokenW = (s) => renderedTextSize(escapeXml(s), fontSize, Infinity).w;
  if (tokenW(token) <= maxW) return [token];
  const parts = token.split(/(?<=[./:_-])/);
  if (parts.length > 1) {
    let bestPair = null;
    let bestMaxW = Infinity;
    for (let i = 1; i < parts.length; i++) {
      const left = parts.slice(0, i).join('');
      const right = parts.slice(i).join('');
      const lw = tokenW(left);
      const rw = tokenW(right);
      if (lw <= maxW && rw <= maxW && Math.max(lw, rw) < bestMaxW) {
        bestMaxW = Math.max(lw, rw);
        bestPair = [left, right];
      }
    }
    if (bestPair) return bestPair;
  }
  const lines = [];
  let cur = '';
  for (const part of parts) {
    const cand = cur + part;
    if (cur && tokenW(cand) > maxW) {
      lines.push(cur);
      cur = part;
    } else {
      cur = cand;
    }
  }
  if (cur) lines.push(cur);
  // If any piece without delimiters still exceeds maxW, split by character.
  const out = [];
  for (const piece of lines) {
    if (tokenW(piece) <= maxW) {
      out.push(piece);
      continue;
    }
    let chunk = '';
    for (const ch of piece) {
      const cand = chunk + ch;
      if (chunk && tokenW(cand) > maxW) {
        out.push(chunk);
        chunk = ch;
      } else {
        chunk = cand;
      }
    }
    if (chunk) out.push(chunk);
  }
  return out;
}

function measureFallbackBox(rawLabel, placement, g) {
  const MAX_FALLBACK_W = 280;
  const text = String(rawLabel || '').replace(/<br\s*\/?>/gi, '\n');
  const tokens = text.split(/\s+/).filter(Boolean);
  let longestTokenW = 0;
  for (const tok of tokens) {
    longestTokenW = Math.max(longestTokenW, renderedTextSize(escapeXml(tok), TYPE.body.size, Infinity).w);
  }
  const maxBoxW = Math.max(placement.width, g.floor(MAX_FALLBACK_W));
  const boxW = Math.min(maxBoxW, Math.max(placement.width, g.ceil(longestTokenW + 24)));
  const innerWrapW = Math.max(16, boxW - 16);

  const wrappedLines = [];
  for (const line of text.split('\n')) {
    const words = line.trim().split(/\s+/).filter(Boolean);
    if (!words.length) {
      wrappedLines.push('');
      continue;
    }
    const lineOut = [];
    for (const w of words) {
      const pieces = splitOverlongToken(w, TYPE.body.size, innerWrapW);
      if (pieces.length === 1) {
        lineOut.push(pieces[0]);
      } else {
        if (lineOut.length) {
          wrappedLines.push(lineOut.join(' '));
          lineOut.length = 0;
        }
        wrappedLines.push(...pieces);
      }
    }
    if (lineOut.length) wrappedLines.push(lineOut.join(' '));
  }

  const labelHtml = formatLabel(wrappedLines.join('\n'));
  const wrappedSize = renderedTextSize(labelHtml, TYPE.body.size, innerWrapW);
  const boxH = Math.max(placement.height, g.ceil(wrappedSize.h + 20));
  return { boxW, boxH, labelHtml };
}

function resolveNode(node, entries, g, compact) {
  const entry = findBestEntry(entries, node.vendor, node.iconTitle, false);
  const placement = entry ? iconPlacement(entry) : compact ? { ...FALLBACK, width: 112, height: 64 } : FALLBACK;
  const rawLabel = node.label || node.id;
  const isFallback = placement.kind === 'fallback';
  const fallbackMetrics = isFallback ? measureFallbackBox(rawLabel, placement, g) : null;
  const iconW = isFallback ? fallbackMetrics.boxW : placement.width;
  const iconH = isFallback ? fallbackMetrics.boxH : placement.height;
  const labelHtml = isFallback ? fallbackMetrics.labelHtml : formatLabel(rawLabel);
  const labelW = isFallback ? iconW : Math.max(Math.min(CAPTION_WIDTH, 120), Math.ceil(placement.width));
  const style = isFallback ? placement.style : setStyleKey(placement.style, 'labelWidth', labelW);
  const cap = isFallback ? { w: 0, h: 0 } : renderedTextSize(labelHtml, TYPE.body.size, labelW);
  // A wrapped draw.io caption occupies the full label box even when both
  // lines are shorter than its maximum width.
  if (compact && cap.h > 1.5 * TYPE.body.size) cap.w = Math.max(cap.w, labelW + 2);
  const capH = cap.h > 0 ? cap.h + 4 : 0;
  const [c, r] = node.cell;
  return {
    ...node,
    c,
    r,
    iconW,
    iconH,
    labelW,
    style,
    kind: placement.kind,
    labelHtml,
    capW: cap.w,
    capH,
    totalH: g.ceil(iconH + capH),
    extHalfW: Math.max(iconW / 2, cap.w / 2),
  };
}

function wrapTitleTwoLines(raw) {
  const text = String(raw || '').trim();
  if (!text || text.includes('\n') || /<br\s*\/?>/i.test(text)) return text;
  const candidates = [];
  const multIdx = text.indexOf('×');
  if (multIdx > 2) {
    candidates.push([text.slice(0, multIdx).trim(), text.slice(multIdx).trim()]);
  }
  const colonIdx = text.indexOf(': ');
  if (colonIdx > 2) {
    candidates.push([text.slice(0, colonIdx + 1).trim(), text.slice(colonIdx + 2).trim()]);
  }
  const parenIdx = text.indexOf(' (');
  if (parenIdx > 2) {
    candidates.push([text.slice(0, parenIdx).trim(), text.slice(parenIdx + 1).trim()]);
  }
  const cidrMatch = text.match(/\s+(\d{1,3}(?:\.\d{1,3}){3}\/\d{1,2})$/);
  if (cidrMatch) {
    candidates.push([text.slice(0, cidrMatch.index).trim(), cidrMatch[1]]);
  }
  if (!candidates.length) {
    const words = text.split(/\s+/);
    if (words.length < 2) return text;
    for (let i = 1; i < words.length; i++) {
      candidates.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
    }
  }
  candidates.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length));
  return `${candidates[0][0]}<br>${candidates[0][1]}`;
}

function wrapTitleFit(raw, maxChars = 18) {
  const text = String(raw || '').trim();
  if (!text || text.includes('\n') || /<br\s*\/?>/i.test(text)) return text;
  const words = text.split(/\s+/);
  if (words.length < 2) return text;
  const two = wrapTitleTwoLines(text);
  const twoLines = two.split('<br>');
  if (Math.max(...twoLines.map((l) => l.length)) <= maxChars || words.length < 3) return two;
  let best = twoLines;
  let bestMax = Math.max(...twoLines.map((l) => l.length));
  for (let i = 1; i < words.length - 1; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const l1 = words.slice(0, i).join(' ');
      const l2 = words.slice(i, j).join(' ');
      const l3 = words.slice(j).join(' ');
      const mx = Math.max(l1.length, l2.length, l3.length);
      if (mx < bestMax) {
        bestMax = mx;
        best = [l1, l2, l3];
      }
    }
  }
  return best.join('<br>');
}

function computeBoundaryTitleMetrics(b, rawLabel, g) {
  const shouldWrap = b.minCol === b.maxCol && !/\r?\n|<br\s*\/?>/i.test(rawLabel);
  const single = textSize(formatLabel(rawLabel), b.fontSize, Infinity);
  const needsWrap = shouldWrap && single.w * 1.02 + b.spacingLeft + 8 > 168;
  const maxChars = Math.max(14, Math.floor((156 - b.spacingLeft) / (b.fontSize * 0.48)));
  const finalLabel = needsWrap ? wrapTitleFit(rawLabel, maxChars) : rawLabel;
  b.labelHtml = formatLabel(finalLabel);
  const metrics = textSize(b.labelHtml, b.fontSize, Infinity);
  b.titleW = Math.ceil(metrics.w * 1.02);
  b.titleH = g.ceil(metrics.h);
  b.minTitleBoxW = Math.ceil(b.titleW + b.spacingLeft + 4);
  b.padTop = g.ceil(Math.max(b.basePadTop, metrics.h + 18));
}

function resolveBoundary(boundary, entries, hasBorderNetworkSibling, g) {
  const level = boundary.level === 'major' ? 'major' : 'minor';
  const fontSize = level === 'major' ? TYPE.h2.size : TYPE.h3.size;
  const fontColor = level === 'major' ? TYPE.h2.color : TYPE.h3.color;
  const entry = findBestEntry(entries, boundary.vendor, boundary.iconTitle, true);
  let bp;
  let style;
  let marker = null;

  // A native group carries its own corner symbol. Replacing its style with
  // a generic logical group would discard the requested identity.
  if ((boundary.kind === 'logical' || boundary.kind === 'cluster') && entry?.palette !== 'aws4Groups') {
    bp = entry ? boundaryPlacement(entry) : { kind: 'logical', marker: null };
    style = STYLE_PRESETS.logicalGroup;
    if (hasBorderNetworkSibling) style = setStyleKey(style, 'strokeColor', 'none');
    style = setStyleKey(style, 'fontSize', fontSize);
    style = setStyleKey(style, 'fontColor', fontColor);
    marker = bp.marker || null;
    if (marker) style = setStyleKey(style, 'spacingLeft', 36);
  } else if (entry) {
    bp = boundaryPlacement(entry);
    style = bp.style;
    style = setStyleKey(style, 'fontSize', fontSize);
    style = setStyleKey(style, 'fontStyle', 1);
    style = setStyleKey(style, 'fontColor', fontColor);
    marker = bp.marker;
  } else {
    bp = PLAIN_BOUNDARY;
    style = level === 'major' && !hasBorderNetworkSibling ? STYLE_PRESETS.boundaryMajor : STYLE_PRESETS.boundaryMinor;
    style = setStyleKey(style, 'fontSize', fontSize);
    style = setStyleKey(style, 'fontColor', fontColor);
  }

  const styleMap = getStyleMap(style);
  const spacingLeft = Number(styleMap.spacingLeft) || 8;
  const rawLabel = String(boundary.label || boundary.id).replace(/\r?\n/g, '<br>');

  const b = {
    ...boundary,
    rawLabel,
    parent: boundary.parent || null,
    level,
    fontSize,
    spacingLeft,
    basePadTop: entry ? 48 : SPACING.containerPadTop,
    kindResolved: bp.kind,
    style,
    marker,
    childBoundaries: [],
    childNodes: [],
  };
  computeBoundaryTitleMetrics(b, rawLabel, g);
  return b;
}

/** Build the boundary hierarchy and resolve icons, captions and boundary titles for the cells the spec gives. */
export function buildHierarchy(spec, entries, g, { compact = false } = {}) {
  const rawBoundaries = spec.boundaries ?? [];
  const hasBorderNetworkSibling = rawBoundaries.some((b) => b.kind !== 'logical');

  const boundaries = rawBoundaries.map((b) => resolveBoundary(b, entries, hasBorderNetworkSibling, g));
  const boundaryMap = new Map(boundaries.map((b) => [b.id, b]));
  const rootBoundaries = [];

  for (const b of boundaries) {
    if (b.parent && boundaryMap.has(b.parent)) {
      boundaryMap.get(b.parent).childBoundaries.push(b);
    } else {
      b.parent = null;
      rootBoundaries.push(b);
    }
  }

  const nodes = (spec.nodes ?? []).map((n) => resolveNode(n, entries, g, compact));
  const rootNodes = [];
  for (const n of nodes) {
    if (n.boundary && boundaryMap.has(n.boundary)) {
      boundaryMap.get(n.boundary).childNodes.push(n);
    } else {
      n.boundary = null;
      rootNodes.push(n);
    }
  }

  // A boundary's column span comes from its members' cells; a boundary one column wide wraps its title.
  const span = (b) => {
    for (const c of b.childBoundaries) span(c);
    const cols = [...b.childNodes.map((n) => n.c), ...b.childBoundaries.flatMap((c) => [c.minCol, c.maxCol])];
    b.minCol = Math.min(...cols);
    b.maxCol = Math.max(...cols);
  };
  for (const b of rootBoundaries) span(b);
  for (const b of boundaries) {
    if (compact) b.basePadTop = 36;
    computeBoundaryTitleMetrics(b, b.rawLabel, g);
  }

  const postOrder = [];
  const visit = (b) => {
    for (const c of b.childBoundaries) visit(c);
    postOrder.push(b);
  };
  for (const b of rootBoundaries) visit(b);

  return { boundaries, boundaryMap, rootBoundaries, nodes, rootNodes, postOrder, hasBorderNetworkSibling };
}

export function layoutTables(spec, layout, hasBorderNetworkSibling, g) {
  const { absBox, rootBoundaries, nodes } = layout;
  // A root node's caption hangs below its icon; tables placed below must clear the caption too.
  const topBoxes = [
    ...rootBoundaries.map((b) => absBox.get(b.id)),
    ...nodes
      .filter((n) => !n.boundary)
      .map((n) => ({ x: n.extLeft, y: n.absY - (n.above ?? 0), w: n.extRight - n.extLeft, h: n.totalH })),
  ];
  const diagramLeft = topBoxes.length ? Math.min(...topBoxes.map((b) => b.x)) : 16;
  const diagramRight = topBoxes.length ? Math.max(...topBoxes.map((b) => b.x + b.w)) : 1340;
  const diagramBottom = topBoxes.length ? Math.max(...topBoxes.map((b) => b.y + b.h)) : 600;
  const tableStroke = hasBorderNetworkSibling ? COLOR.borderNetwork : COLOR.borderSubtle;

  const bottomBelow = (x, w) => {
    let maxB = 56;
    for (const b of topBoxes) {
      if (b.x < x + w && x < b.x + b.w) maxB = Math.max(maxB, b.y + b.h);
    }
    return maxB;
  };

  let notes = null;
  if (spec.notesTable) {
    const nt = spec.notesTable;
    const headers = nt.headers ?? [];
    const rows = nt.rows ?? [];
    const colCount = Math.max(headers.length, ...rows.map((r) => r.length), 1);
    const colWidths = Array(colCount).fill(g.ceil(80));
    for (let c = 0; c < colCount; c++) {
      let maxW = headers[c] ? textSize(headers[c], TYPE.caption.size, Infinity).w + 20 : 80;
      for (const r of rows) {
        if (r[c]) maxW = Math.max(maxW, textSize(r[c], TYPE.caption.size, Infinity).w + 20);
      }
      colWidths[c] = g.ceil(Math.min(340, maxW));
    }

    const titleW = textSize(nt.title || 'Notes', TYPE.caption.headerSize, Infinity).w;
    const minTitleTableW = g.ceil(Math.max(titleW * 1.12 + 24, titleW + 32));
    const leftBound = rootBoundaries.slice().sort((a, b) => absBox.get(a.id).x - absBox.get(b.id).x)[0];
    const targetMaxW = Math.max(minTitleTableW, leftBound ? absBox.get(leftBound.id).w : 560);

    let sumW = colWidths.reduce((a, b) => a + b, 0);
    if (sumW > targetMaxW) {
      const scale = targetMaxW / sumW;
      for (let c = 0; c < colCount; c++) colWidths[c] = g.ceil(Math.max(64, colWidths[c] * scale));
      sumW = colWidths.reduce((a, b) => a + b, 0);
    }
    if (sumW < minTitleTableW) {
      const deficit = g.ceil(minTitleTableW - sumW);
      let widestIdx = 0;
      for (let c = 1; c < colCount; c++) {
        if (colWidths[c] > colWidths[widestIdx]) widestIdx = c;
      }
      colWidths[widestIdx] += deficit;
      sumW += deficit;
    }

    const titleMetrics = textSize(nt.title || 'Notes', TYPE.caption.headerSize, sumW - 16);
    const startSize = g.ceil(Math.max(TYPE.caption.headerStartSize, titleMetrics.h + 12));
    const rowHeights = rows.map((r) => {
      let maxH = g.ceil(28);
      for (let c = 0; c < colCount; c++) {
        if (r[c]) {
          const sz = textSize(r[c], TYPE.caption.size, colWidths[c] - 12);
          maxH = Math.max(maxH, g.ceil(sz.h + 10));
        }
      }
      return maxH;
    });
    const headerRowH = headers.length ? g.ceil(28) : 0;
    const notesH = g.ceil(startSize + headerRowH + rowHeights.reduce((a, b) => a + b, 0));
    const notesX = diagramLeft;
    const notesY = g.ceil(bottomBelow(notesX, sumW) + 24);
    notes = {
      x: notesX,
      y: notesY,
      w: sumW,
      h: notesH,
      startSize,
      colWidths,
      headerRowH,
      rowHeights,
      title: nt.title || 'Notes',
      headers,
      rows,
    };
  }

  let key = null;
  if (spec.key?.length) {
    const sampleColW = g.ceil(96);
    const maxLabelW = Math.max(
      g.ceil(200),
      ...spec.key.map((k) => g.ceil(textSize(k.label, TYPE.caption.size, 320).w + 24)),
    );
    const meaningColW = g.ceil(Math.min(320, maxLabelW));
    const keyW = sampleColW + meaningColW;
    const rowH = g.ceil(
      Math.max(28, ...spec.key.map((k) => renderedTextSize(k.label, TYPE.caption.size, meaningColW - 20).h + 10)),
    );
    const headerH = g.ceil(TYPE.caption.headerStartSize);
    const keyH = g.ceil(headerH + spec.key.length * rowH);
    const keyX = Math.max(diagramLeft, Math.floor((diagramRight - keyW) / 8) * 8);
    let keyY = g.ceil(bottomBelow(keyX, keyW) + 24);
    if (notes && notes.x < keyX + keyW && keyX < notes.x + notes.w && keyY < notes.y + notes.h + 16)
      keyY = g.ceil(notes.y + notes.h + 24);
    key = {
      x: keyX,
      y: keyY,
      w: keyW,
      h: keyH,
      headerH,
      rowH,
      sampleColW,
      meaningColW,
      items: spec.key,
    };
  }

  const pageBottom = Math.max(diagramBottom + 24, notes ? notes.y + notes.h + 24 : 0, key ? key.y + key.h + 24 : 0);
  const pageWidth = Math.min(SPACING.maxPageWidth, Math.max(diagramRight - diagramLeft, g.ceil(diagramRight + 16)));
  const pageHeight = g.ceil(pageBottom);

  return { notes, key, pageWidth, pageHeight, tableStroke };
}

// The same white margin as on the right.
const PAGE_MARGIN = 16;

// Move the whole drawing, title included, so that its width and every relative position stay the same.
function shiftRight(dx, tables, routed, layout) {
  tables.shiftX = dx;
  for (const box of layout.absBox.values()) box.x += dx;
  for (const b of layout.boundaries) b.absX += dx;
  for (const b of layout.rootBoundaries) b.relX += dx;
  for (const n of layout.nodes) {
    n.absX += dx;
    n.extLeft += dx;
    n.extRight += dx;
  }
  for (const n of layout.rootNodes) n.relX += dx;
  for (const table of [tables.key, tables.notes]) if (table) table.x += dx;
  for (const r of routed) {
    r.route = r.route.map((p) => ({ ...p, x: p.x + dx }));
    r.points = r.points.map((p) => ({ ...p, x: p.x + dx }));
    if (r.labelBox) r.labelBox = { ...r.labelBox, x: r.labelBox.x + dx };
  }
}

export function adjustTablesAndPageAfterRouting(tables, routed, layout, g, compact = false) {
  if (!routed.length && !compact) return;
  // Slide the key into unused space only after routing. Moving it before
  // search can close a channel and force a long bypass on another edge.
  const key = tables.key;
  if (compact && key) {
    const boxes = [
      ...layout.rootBoundaries.map((b) => layout.absBox.get(b.id)),
      ...layout.rootNodes.map((n) => ({ x: n.extLeft, y: n.absY - n.above, w: n.extRight - n.extLeft, h: n.totalH })),
      ...routed.map((e) => e.labelBox).filter(Boolean),
      ...(tables.notes ? [tables.notes] : []),
    ];
    const bottom = Math.max(...boxes.map((b) => b.y + b.h));
    const left = Math.min(...boxes.map((b) => b.x));
    if (key.y + key.h > bottom) {
      const tracks = routed.flatMap((e) => segments(e.route));
      search: for (let y = g.ceil(Math.max(bottom - key.h, 56)); y < key.y; y += g.size) {
        for (let x = key.x; x >= left; x -= g.size) {
          const candidate = padRect({ x, y, w: key.w, h: key.h }, 12);
          if (boxes.some((b) => overlaps(b, candidate)) || tracks.some((s) => crosses(s, candidate))) continue;
          key.x = x;
          key.y = y;
          tables.pageHeight = g.ceil(y + key.h + 24);
          break search;
        }
      }
    }
  }
  let maxRouteX = 0;
  let maxRouteY = 0;
  let minRouteX = Infinity;
  let minRouteY = Infinity;
  for (const r of routed) {
    if (r.route) {
      for (const p of r.route) {
        minRouteX = Math.min(minRouteX, p.x);
        minRouteY = Math.min(minRouteY, p.y);
        maxRouteX = Math.max(maxRouteX, p.x);
        maxRouteY = Math.max(maxRouteY, p.y);
      }
    }
    if (r.labelBox) {
      minRouteX = Math.min(minRouteX, r.labelBox.x);
      minRouteY = Math.min(minRouteY, r.labelBox.y);
      maxRouteX = Math.max(maxRouteX, r.labelBox.x + r.labelBox.w);
      maxRouteY = Math.max(maxRouteY, r.labelBox.y + r.labelBox.h);
    }
  }
  if (tables.notes) {
    maxRouteX = Math.max(maxRouteX, tables.notes.x + tables.notes.w);
    maxRouteY = Math.max(maxRouteY, tables.notes.y + tables.notes.h);
  }
  if (tables.key) {
    maxRouteX = Math.max(maxRouteX, tables.key.x + tables.key.w);
    maxRouteY = Math.max(maxRouteY, tables.key.y + tables.key.h);
  }
  tables.pageWidth = Math.min(SPACING.maxPageWidth, Math.max(tables.pageWidth, g.ceil(maxRouteX + 16)));
  tables.pageHeight = Math.max(tables.pageHeight, g.ceil(maxRouteY + 20));
  if (compact) {
    // A connector left of every element can carry its label past the page edge, where it is clipped.
    if (minRouteX < PAGE_MARGIN) {
      const dx = g.ceil(PAGE_MARGIN - minRouteX);
      shiftRight(dx, tables, routed, layout);
      maxRouteX += dx;
    }
    // The content width limit excludes the white margin. Never clip a wall
    // or an arrow to meet it, and keep small graphs renderable too.
    const right = Math.max(
      ...[...layout.absBox.values()].map((b) => b.x + b.w),
      ...layout.rootNodes.map((n) => n.extRight),
    );
    tables.pageWidth = Math.max(400, g.ceil(Math.max(right, maxRouteX) + 16));
    tables.pageHeight = Math.max(300, tables.pageHeight);
  }
}

class MinHeap {
  constructor() {
    this.items = [];
    this.scores = [];
  }
  get size() {
    return this.items.length;
  }
  push(item, score) {
    let i = this.items.length;
    this.items.push(item);
    this.scores.push(score);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.scores[p] <= score) break;
      this.items[i] = this.items[p];
      this.scores[i] = this.scores[p];
      i = p;
    }
    this.items[i] = item;
    this.scores[i] = score;
  }
  pop() {
    const top = this.items[0];
    const topScore = this.scores[0];
    const lastItem = this.items.pop();
    const lastScore = this.scores.pop();
    if (this.items.length > 0) {
      let i = 0;
      const n = this.items.length;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < n && this.scores[l] < lastScore) smallest = l;
        if (r < n && this.scores[r] < (smallest === i ? lastScore : this.scores[l])) smallest = r;
        if (smallest === i) break;
        this.items[i] = this.items[smallest];
        this.scores[i] = this.scores[smallest];
        i = smallest;
      }
      this.items[i] = lastItem;
      this.scores[i] = lastScore;
    }
    return { item: top, score: topScore };
  }
}

function padRect(b, p) {
  return { x: b.x - p, y: b.y - p, w: b.w + p * 2, h: b.h + p * 2 };
}

function shrinkRect(b, p) {
  return { x: b.x + p, y: b.y + p, w: Math.max(1, b.w - p * 2), h: Math.max(1, b.h - p * 2) };
}

function edgeLabelText(e) {
  return e.step != null && e.label ? `${e.step} ${e.label}` : e.step != null ? `${e.step}` : e.label || '';
}

function normalizeLabelMeaning(s = '') {
  return s
    .replace(/^[A-Za-z]?\d+[.):]?\s*/, '')
    .trim()
    .toLowerCase();
}

function hasShortJog(route) {
  const segs = segments(route);
  if (segs.length < 3) return false;
  const runs = segs.map(([p, q]) => Math.hypot(q.x - p.x, q.y - p.y));
  const dir = ([u, v]) => (Math.abs(u.x - v.x) < 2 ? 'v' : 'h');
  for (let i = 1; i < runs.length - 1; i++) {
    if (runs[i] >= 3 && runs[i] < 60 && runs[i - 1] > runs[i] && runs[i + 1] > runs[i]) {
      if (dir(segs[i - 1]) === dir(segs[i + 1]) && dir(segs[i]) !== dir(segs[i - 1])) {
        return true;
      }
    }
  }
  return false;
}

function simplifyPolyline(pts) {
  const dedup = [];
  for (const p of pts) {
    if (!dedup.length || Math.hypot(p.x - dedup.at(-1).x, p.y - dedup.at(-1).y) >= 1) {
      dedup.push({ x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100 });
    }
  }
  if (dedup.length <= 2) return dedup;
  const out = [dedup[0]];
  for (let i = 1; i < dedup.length - 1; i++) {
    const a = out.at(-1);
    const b = dedup[i];
    const c = dedup[i + 1];
    const sameX = Math.abs(a.x - b.x) < 1 && Math.abs(b.x - c.x) < 1;
    const sameY = Math.abs(a.y - b.y) < 1 && Math.abs(b.y - c.y) < 1;
    if (!sameX && !sameY) out.push(b);
  }
  out.push(dedup.at(-1));
  return out;
}

function boundaryTransitionCounts(p, q, box) {
  let entered = 0;
  let exited = 0;
  if (Math.abs(p.y - q.y) < 0.5) {
    const y = (p.y + q.y) / 2;
    if (y > box.y && y < box.y + box.h) {
      if (p.x <= box.x && q.x > box.x) entered++;
      else if (q.x < box.x && p.x >= box.x) exited++;
      if (p.x >= box.x + box.w && q.x < box.x + box.w) entered++;
      else if (q.x >= box.x + box.w && p.x < box.x + box.w) exited++;
    }
  } else if (Math.abs(p.x - q.x) < 0.5) {
    const x = (p.x + q.x) / 2;
    if (x > box.x && x < box.x + box.w) {
      if (p.y <= box.y && q.y > box.y) entered++;
      else if (q.y < box.y && p.y >= box.y) exited++;
      if (p.y >= box.y + box.h && q.y < box.y + box.h) entered++;
      else if (q.y >= box.y + box.h && p.y < box.y + box.h) exited++;
    }
  }
  return { entered, exited };
}

function isBorderGraze(p, q, box) {
  if (Math.abs(p.y - q.y) < 0.5) {
    const y = (p.y + q.y) / 2;
    if (Math.abs(y - box.y) <= 4 || Math.abs(y - (box.y + box.h)) <= 4) {
      const lo = Math.max(Math.min(p.x, q.x), box.x - 4);
      const hi = Math.min(Math.max(p.x, q.x), box.x + box.w + 4);
      return hi - lo > 4;
    }
  } else if (Math.abs(p.x - q.x) < 0.5) {
    const x = (p.x + q.x) / 2;
    if (Math.abs(x - box.x) <= 4 || Math.abs(x - (box.x + box.w)) <= 4) {
      const lo = Math.max(Math.min(p.y, q.y), box.y - 4);
      const hi = Math.min(Math.max(p.y, q.y), box.y + box.h + 4);
      return hi - lo > 4;
    }
  }
  return false;
}

function portCoord(box, side, frac) {
  if (side === 'left') return { x: box.x, y: box.y + frac * box.h, exitX: 0, exitY: frac, dir: 0 };
  if (side === 'right') return { x: box.x + box.w, y: box.y + frac * box.h, exitX: 1, exitY: frac, dir: 0 };
  if (side === 'top') return { x: box.x + frac * box.w, y: box.y, exitX: frac, exitY: 0, dir: 1 };
  return { x: box.x + frac * box.w, y: box.y + box.h, exitX: frac, exitY: 1, dir: 1 };
}

function clusterCoords(entries) {
  // entries: [{ v, prio }] preserving fractional precision for port rails (prio >= 2).
  entries.sort((a, b) => a.v - b.v || b.prio - a.prio);
  const out = [];
  for (const item of entries) {
    const v = item.prio >= 2 ? Math.round(item.v * 100) / 100 : Math.round(item.v);
    if (!out.length) {
      out.push({ v, prio: item.prio });
      continue;
    }
    const prev = out.at(-1);
    const thresh = item.prio >= 3 || prev.prio >= 3 ? 0.35 : item.prio >= 2 || prev.prio >= 2 ? 0.8 : 5;
    if (Math.abs(v - prev.v) < thresh) {
      if (item.prio > prev.prio) {
        prev.v = v;
        prev.prio = item.prio;
      }
    } else {
      out.push({ v, prio: item.prio });
    }
  }
  return out.map((o) => o.v);
}

// The rules that hold a connector in place while it is routed or moved: it keeps to the outlines its ends
// require, stays off outlines and icons, and does not run through text.
export function routeRules({ absBox, boundaryBoxes, solidIcons, textObstacles, nodeMap, strict }) {
  const countExtraBoundaryCrossings = (route, fromId, toId) => {
    const samples = [];
    for (const [p, q] of segments(route)) {
      const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 4));
      for (let i = 0; i < steps; i++) {
        samples.push({ x: p.x + ((q.x - p.x) * i) / steps, y: p.y + ((q.y - p.y) * i) / steps });
      }
    }
    samples.push(route.at(-1));
    const sBox = absBox.get(fromId);
    const tBox = absBox.get(toId);
    let extra = 0;
    for (const { id, box } of boundaryBoxes) {
      if (id === fromId || id === toId) continue;
      const a = containsPoint(box, centreOf(sBox));
      const b = containsPoint(box, centreOf(tBox));
      let count = 0;
      for (let i = 1; i < samples.length; i++) {
        if (containsPoint(box, samples[i]) !== containsPoint(box, samples[i - 1])) count++;
      }
      if (count > (a === b ? 0 : 1)) extra++;
    }
    return extra;
  };

  const countBorderGrazes = (route) => {
    let grazes = 0;
    for (const [p, q] of segments(route)) {
      if (Math.hypot(q.x - p.x, q.y - p.y) < 4) continue;
      for (const { box } of boundaryBoxes) {
        if (isBorderGraze(p, q, box)) grazes++;
      }
    }
    return grazes;
  };

  const hasRouteObstacleHit = (route, fromId, toId) => {
    const segs = segments(route);
    for (const obs of solidIcons) {
      if (obs.id === fromId || obs.id === toId) {
        if (nodeMap.has(obs.id) && segs.some((s) => crosses(s, shrinkRect(obs.box, 3)))) return true;
        continue;
      }
      if (segs.some((s) => crosses(s, obs.box))) return true;
    }
    for (const t of textObstacles) {
      if (segs.some((s) => crosses(s, t.checkBox) || (strict && crosses(s, t.box)))) return true;
      if (segs.some((s) => crosses(s, t.box))) return true;
    }
    return false;
  };

  return { countExtraBoundaryCrossings, countBorderGrazes, hasRouteObstacleHit };
}

// Nudging: after every route is final, spread parallel runs of different connectors that share a channel
// and move runs off the outlines and icon edges they hug. This follows the nudging step of orthogonal
// connector routing (Wybrow, Marriott and Stuckey, GD 2009) with one change: the order of the runs in a
// channel is not derived from their neighbours but kept, and where runs coincide both orders are tried and
// the one with fewer crossings is kept. Each move is checked against the routes as they are, so a move that
// would add a crossing, a shared run, a hit on text or an icon, or another outline crossing is skipped.
// What a run costs for running beside another within the nudging distance: it grows with the length they
// share and shrinks to nothing at the distance where lines read as separate.
const crowding = (dist, overlap) => Math.round((overlap * (NUDGE.close - dist) * 8) / (NUDGE.close - 6));

// Weight of each unit of line missing beside a label: above the pull to the middle of the route, below any collision.
const LABEL_SHORTFALL = 4;

export const NUDGE = { target: 32, close: 24, hug: 16, overlap: 20, rounds: 10 };

export function nudgeRoutes(routes, ctx) {
  const { absBox, boundaryBoxes, solidIcons, textObstacles, boundaryIds = new Set(), strict = false } = ctx;
  const rules = routeRules({ nodeMap: new Map(), ...ctx });
  const thick = [...solidIcons.map((o) => o.box), ...textObstacles.map((t) => t.box)];
  const walls = boundaryBoxes.map((b) => b.box);
  const round2 = (v) => Math.round(v * 100) / 100;

  const runsOf = (route) =>
    segments(route).map(([p, q], i) => {
      if (Math.hypot(q.x - p.x, q.y - p.y) < 1) return null;
      const vertical = Math.abs(p.x - q.x) < 0.5;
      if (!vertical && Math.abs(p.y - q.y) >= 0.5) return null;
      const [c, a, b] = vertical ? [p.x, p.y, q.y] : [p.y, p.x, q.x];
      return { i, vertical, c, lo: Math.min(a, b), hi: Math.max(a, b) };
    });
  const along = (a, b, lo, hi) => Math.min(b, hi) - Math.max(a, lo);

  // The nearest things on each side of a run, and the nearest that stop it from moving.
  const surroundings = (r, run) => {
    const { vertical, c, lo, hi } = run;
    const found = [];
    for (const b of thick) {
      const [a0, a1, o0, o1] = vertical ? [b.y, b.y + b.h, b.x, b.x + b.w] : [b.x, b.x + b.w, b.y, b.y + b.h];
      const ov = along(a0, a1, lo, hi);
      if (ov > 2) found.push({ o0, o1, ov, movable: false });
    }
    for (const b of walls) {
      const [a0, a1, p0, p1] = vertical ? [b.y, b.y + b.h, b.x, b.x + b.w] : [b.x, b.x + b.w, b.y, b.y + b.h];
      const ov = along(a0, a1, lo, hi);
      if (ov > 2) found.push({ o0: p0, o1: p0, ov, movable: false }, { o0: p1, o1: p1, ov, movable: false });
    }
    for (const o of routes)
      for (const other of runsOf(o.route)) {
        if (!other || other.vertical !== vertical) continue;
        const ov = along(other.lo, other.hi, lo, hi);
        if (ov <= 2 || (o === r && Math.abs(other.i - run.i) < 2)) continue;
        found.push({ o0: other.c, o1: other.c, ov, movable: o !== r, tie: Math.abs(other.c - c) <= 0.5, other: o });
      }
    const near = { lowBlock: -Infinity, highBlock: Infinity, lowGap: Infinity, highGap: Infinity };
    for (const f of found) {
      if (f.tie) {
        if (f.ov > NUDGE.overlap) near.tie ??= f.other;
        continue;
      }
      if (f.o1 <= c + 0.5) {
        near.lowBlock = Math.max(near.lowBlock, f.o1);
        if (f.ov > NUDGE.overlap && c - f.o1 < near.lowGap)
          Object.assign(near, { lowGap: c - f.o1, lowMovable: f.movable });
      } else if (f.o0 >= c - 0.5) {
        near.highBlock = Math.min(near.highBlock, f.o0);
        if (f.ov > NUDGE.overlap && f.o0 - c < near.highGap)
          Object.assign(near, { highGap: f.o0 - c, highMovable: f.movable });
      } else if (!f.movable && f.ov > 2) return null; // the run passes over an icon or text: leave it
    }
    return near;
  };

  const baselines = new Map();
  const baseline = (r) => {
    if (!baselines.has(r)) {
      baselines.set(r, {
        zones: routeZones(r.route, boundaryBoxes),
        extra: rules.countExtraBoundaryCrossings(r.route, r.from, r.to),
        grazes: rules.countBorderGrazes(r.route),
        hit: rules.hasRouteObstacleHit(r.route, r.from, r.to),
      });
    }
    return baselines.get(r);
  };
  const snapshot = (r) => ({
    route: r.route,
    points: r.points,
    exitX: r.exitX,
    exitY: r.exitY,
    entryX: r.entryX,
    entryY: r.entryY,
  });
  const restore = (r, s) => {
    Object.assign(r, s);
    baselines.delete(r);
  };

  const endCoord = (o, source) => {
    const side = source ? sideOf(o.exitX, o.exitY) : sideOf(o.entryX, o.entryY);
    const p = source ? o.route[0] : o.route.at(-1);
    return side === 'left' || side === 'right' ? p.y : p.x;
  };
  const portTaken = (r, id, side, coord) =>
    routes.some(
      (o) =>
        o !== r &&
        ((o.from === id &&
          sideOf(o.exitX, o.exitY) === side &&
          Math.abs(endCoord(o, true) - coord) < (boundaryIds.has(id) ? 12 : 8)) ||
          (o.to === id &&
            sideOf(o.entryX, o.entryY) === side &&
            Math.abs(endCoord(o, false) - coord) < (boundaryIds.has(id) ? 12 : 8))),
    );

  // Move one run of a route to a new position across its direction. The end runs slide their port along
  // the side of the element. Returns whether the move was legal and made.
  const move = (r, run, target) => {
    const { i, vertical } = run;
    const old = r.route;
    const last = old.length - 1;
    if (last < 2 || Math.abs(target - run.c) < 0.5) return false;
    const base = baseline(r);
    if (base.zones === null || base.hit) return false;
    const axis = vertical ? 'x' : 'y';
    const style = { exitX: r.exitX, exitY: r.exitY, entryX: r.entryX, entryY: r.entryY };
    let c = round2(target);
    for (const [isEnd, source] of [
      [i === 0, true],
      [i === last - 1, false],
    ]) {
      if (!isEnd) continue;
      const id = source ? r.from : r.to;
      const side = source ? sideOf(r.exitX, r.exitY) : sideOf(r.entryX, r.entryY);
      if ((side === 'left' || side === 'right') === vertical) return false;
      const box = absBox.get(id);
      const dim = vertical ? box.w : box.h;
      const margin = Math.max(boundaryIds.has(id) ? 0.06 : 0.1, 6 / dim);
      const frac = Math.min(1 - margin, Math.max(margin, (c - (vertical ? box.x : box.y)) / dim));
      const f = strict ? frac : Math.round(frac * 1000) / 1000;
      c = (vertical ? box.x : box.y) + f * dim;
      if (portTaken(r, id, side, c)) return false;
      if (vertical) style[source ? 'exitX' : 'entryX'] = f;
      else style[source ? 'exitY' : 'entryY'] = f;
    }
    if (Math.abs(c - run.c) < 0.5) return false;
    const pts = old.map((p) => ({ ...p }));
    pts[i][axis] = c;
    pts[i + 1][axis] = c;
    for (const k of [i - 1, i + 1]) {
      if (k < 0 || k >= last) continue;
      const before = old[k + 1][axis] - old[k][axis];
      const after = pts[k + 1][axis] - pts[k][axis];
      const minimum = k === 0 || k === last - 1 ? 16 : 10;
      if (before * after <= 0 || Math.abs(after) < Math.min(Math.abs(before), minimum)) return false;
    }
    const waypoints = pts.slice(1, -1).map((p) => ({ x: round2(p.x), y: round2(p.y) }));
    const route = edgeRoute({ source: r.from, target: r.to, style, points: waypoints }, absBox);
    if (!route || route.length !== pts.length) return false;
    if (route.some((p, k) => Math.abs(p.x - pts[k].x) > 0.6 || Math.abs(p.y - pts[k].y) > 0.6)) return false;

    if (rules.hasRouteObstacleHit(route, r.from, r.to)) return false;
    const zones = routeZones(route, boundaryBoxes);
    if (!zones || !samePath(zones, base.zones)) return false;
    if (rules.countExtraBoundaryCrossings(route, r.from, r.to) > base.extra) return false;
    if (rules.countBorderGrazes(route) > base.grazes) return false;
    if (hasShortJog(route) && !hasShortJog(old)) return false;
    const parts = segments(route);
    for (let a = 0; a < parts.length; a++)
      for (let b = a + 2; b < parts.length; b++) {
        const [s, t] = [parts[a], parts[b]];
        const sv = Math.abs(s[0].x - s[1].x) < 0.5;
        const tv = Math.abs(t[0].x - t[1].x) < 0.5;
        if (sv !== tv ? (sv ? runsCross(s, t) : runsCross(t, s)) : routeContact(s, t).shared > 0) return false;
      }
    const oldParts = segments(old);
    for (const o of routes) {
      if (o === r) continue;
      const [then, now] = [routeContact(old, o.route), routeContact(route, o.route)];
      if ((now.crossed && !then.crossed) || now.shared > then.shared + 1) return false;
      if (o.labelBox) {
        const box = { x: o.labelBox.x - 1.5, y: o.labelBox.y - 1.5, w: o.labelBox.w + 3, h: o.labelBox.h + 3 };
        if (parts.some((s) => crosses(s, box)) && !oldParts.some((s) => crosses(s, box))) return false;
      }
    }
    Object.assign(r, { route, points: waypoints, ...style });
    baselines.delete(r);
    return true;
  };

  const crossingsOf = (list) => {
    let n = 0;
    for (const r of list) for (const o of routes) if (o !== r && routeContact(r.route, o.route).crossed) n++;
    return n;
  };

  // Where a run should sit, given what is on each side of it: apart from a neighbour by the target gap,
  // sharing the room with another run, and clear of an outline or an icon by the hug margin.
  const wanted = (run, near) => {
    const { lowGap, highGap, lowMovable, highMovable } = near;
    const needLow = lowGap < (lowMovable ? NUDGE.close : NUDGE.hug + 0.5);
    const needHigh = highGap < (highMovable ? NUDGE.close : NUDGE.hug + 0.5);
    if (!needLow && !needHigh) return null;
    let shift;
    if (needLow && needHigh) shift = (highGap - lowGap) / 2;
    else if (needLow) {
      const t = Math.min(lowMovable ? NUDGE.target : NUDGE.close, (lowGap + highGap) / 2);
      shift = (t - lowGap) * (lowMovable ? 0.5 : 1);
    } else {
      const t = Math.min(highMovable ? NUDGE.target : NUDGE.close, (lowGap + highGap) / 2);
      shift = -(t - highGap) * (highMovable ? 0.5 : 1);
    }
    shift = Math.max(-40, Math.min(40, shift));
    const to = Math.min(near.highBlock - 4, Math.max(near.lowBlock + 4, run.c + shift));
    return Math.abs(to - run.c) < 1 ? null : to;
  };

  let moved = 0;
  for (let round = 0; round < NUDGE.rounds; round++) {
    let changed = false;
    const queue = [];
    for (const r of routes)
      runsOf(r.route).forEach((run, i) => {
        if (!run) return;
        const near = surroundings(r, run);
        if (!near) return;
        const tightest = Math.min(near.lowGap, near.highGap, near.tie ? 0 : Infinity);
        if (tightest < NUDGE.close) queue.push({ r, i, tightest });
      });
    queue.sort((a, b) => a.tightest - b.tightest);
    for (const { r, i } of queue) {
      const run = runsOf(r.route)[i];
      const near = run && surroundings(r, run);
      if (!near) continue;
      if (near.tie) {
        // Two runs on one line: separate them both ways and keep the order with fewer crossings.
        const mate = near.tie;
        if (mate.id < r.id) continue;
        const mateRun = runsOf(mate.route).find(
          (m) => m && m.vertical === run.vertical && Math.abs(m.c - run.c) <= 0.5,
        );
        if (!mateRun) continue;
        let best = null;
        for (const sign of [-1, 1]) {
          const [a, b] = [snapshot(r), snapshot(mate)];
          if (move(r, run, run.c + sign * 12) && move(mate, runsOf(mate.route)[mateRun.i], mateRun.c - sign * 12)) {
            const n = crossingsOf([r, mate]);
            if (!best || n < best.n) best = { n, sign };
          }
          restore(r, a);
          restore(mate, b);
        }
        if (
          best &&
          move(r, run, run.c + best.sign * 12) &&
          move(mate, runsOf(mate.route)[mateRun.i], mateRun.c - best.sign * 12)
        ) {
          changed = true;
          moved++;
        }
        continue;
      }
      const to = wanted(run, near);
      if (to === null) continue;
      for (const part of [1, 0.5, 0.25]) {
        if (move(r, run, run.c + (to - run.c) * part)) {
          changed = true;
          moved++;
          break;
        }
      }
    }
    if (!changed) break;
  }
  return moved;
}

/**
 * Stage 3: Standard 2D Orthogonal Visibility-Grid A* Router with Track Reservation,
 * Monotonic Boundary Crossings, Same-Side Port Ordering, and 2-Pass Label Placement.
 */
export function routeEdges(spec, layout, tables, g, { strict = false, first = [] } = {}) {
  const { absBox, boundaries, nodes } = layout;
  const edges = spec.edges ?? [];
  if (!edges.length) return [];

  const boundaryIds = new Set(boundaries.map((b) => b.id));
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const textObstacles = [];
  let titleBottom = 12;
  if (spec.title) {
    const tSz = textSize(spec.title, TYPE.h1.size, g.ceil(760));
    const tBox = { x: Math.max(8, g.size), y: g.snap(12), w: tSz.w, h: tSz.h };
    titleBottom = tBox.y + tBox.h;
    textObstacles.push({ owner: 'title', kind: 'title', box: tBox, checkBox: tBox });
  }
  for (const n of nodes) {
    if (n.capH > 0) {
      const b = absBox.get(n.id);
      const labelW = n.labelW ?? Math.max(CAPTION_WIDTH, Math.ceil(n.iconW));
      const szCheck = textSize(n.labelHtml, TYPE.body.size, labelW);
      const szRender = renderedTextSize(n.labelHtml, TYPE.body.size, labelW);
      const w = Math.max(szCheck.w, szRender.w, n.capW) + (strict ? 4 : 0);
      // draw.io adds text spacing between the icon and its external caption.
      const h = Math.max(szCheck.h, szRender.h) + (strict ? 6 : 0);
      textObstacles.push({
        owner: n.id,
        kind: 'caption',
        box: { x: b.x + b.w / 2 - w / 2, y: n.above ? b.y - h - 2 : b.y + b.h + 2, w, h },
        checkBox: {
          x: b.x + b.w / 2 - szCheck.w / 2,
          y: n.above ? b.y - szCheck.h - 2 : b.y + b.h + 2,
          w: szCheck.w,
          h: szCheck.h,
        },
      });
    }
  }
  for (const b of boundaries) {
    const box = absBox.get(b.id);
    const szCheck = textSize(b.labelHtml, b.fontSize, box.w - 8);
    const spacingLeft = b.spacingLeft ?? 8;
    const rendered = strict ? renderedTextSize(b.labelHtml, b.fontSize, Infinity) : szCheck;
    const w = Math.ceil(Math.max(szCheck.w * 1.04, strict ? rendered.w * 1.08 : 0));
    const h = strict ? rendered.h + 6 : szCheck.h;
    textObstacles.push({
      owner: b.id,
      kind: 'title',
      box: { x: box.x + 2 + spacingLeft, y: box.y + 2, w, h },
      checkBox: { x: box.x + 2 + spacingLeft, y: box.y + 2, w: szCheck.w, h: szCheck.h },
    });
    // Native corner marks live in the container style, outside its title.
    if (b.style.includes('grIcon=')) {
      const marker = { x: box.x, y: box.y, w: 26, h: 26 };
      textObstacles.push({ owner: b.id, kind: 'title', box: marker, checkBox: marker });
    }
  }

  const solidIcons = [
    ...nodes.map((n) => ({ id: n.id, box: absBox.get(n.id) })),
    ...boundaries
      .filter((b) => b.marker)
      .map((b) => {
        const box = absBox.get(b.id);
        return {
          id: `${b.id}-mark`,
          parentBoundary: b.id,
          box: { x: box.x + b.marker.x, y: box.y + b.marker.y, w: b.marker.width, h: b.marker.height },
        };
      }),
  ];
  if (tables?.notes) {
    solidIcons.push({
      id: '__notes__',
      box: { x: tables.notes.x, y: tables.notes.y, w: tables.notes.w, h: tables.notes.h },
    });
  }
  if (tables?.key) {
    solidIcons.push({
      id: '__key__',
      box: { x: tables.key.x, y: tables.key.y, w: tables.key.w, h: tables.key.h },
    });
  }
  const boundaryBoxes = boundaries.map((b) => ({ id: b.id, box: absBox.get(b.id) }));
  const zones = zoneModel({ nodes, boundaries });
  const paths = new Map();
  for (const e of edges) {
    if (!strict && !e.zones) continue;
    const direct = zones.directPath(e);
    const path = e.zones ?? direct;
    paths.set(e.id, {
      path,
      transit: !samePath(path, direct),
      source: new Set(zones.ancestry(path[0])),
      target: new Set(zones.ancestry(path.at(-1))),
    });
  }

  // Pre-compute pair tracks and monotonic directional port slots.
  const pairGroups = new Map();
  for (const e of edges) {
    const key = [e.from, e.to].sort().join('|');
    if (!pairGroups.has(key)) pairGroups.set(key, []);
    pairGroups.get(key).push(e);
  }
  const trackInfo = new Map();
  for (const group of pairGroups.values()) {
    if (group.length === 1) {
      trackInfo.set(group[0].id, { idx: 0, count: 1 });
    } else {
      const sorted = [...group].sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'support' ? -1 : 1;
        return (a.step ?? 999) - (b.step ?? 999);
      });
      sorted.forEach((e, idx) => {
        trackInfo.set(e.id, { idx, count: sorted.length });
      });
    }
  }

  const directRayBlocked = (fromId, toId, side) => {
    const s = absBox.get(fromId);
    const t = absBox.get(toId);
    if (!s || !t) return false;
    const sc = centreOf(s);
    const probe =
      side === 'left' || side === 'right'
        ? [
            { x: side === 'right' ? s.x + s.w : s.x, y: sc.y },
            { x: side === 'right' ? t.x : t.x + t.w, y: sc.y },
          ]
        : [
            { x: sc.x, y: side === 'bottom' ? s.y + s.h : s.y },
            { x: sc.x, y: side === 'bottom' ? t.y : t.y + t.h },
          ];
    for (const obs of solidIcons) {
      if (obs.id === fromId || obs.id === toId) continue;
      if (crosses(probe, obs.box)) return true;
    }
    return false;
  };

  const outSideSlot = new Map();
  const inSideSlot = new Map();
  const assignDirectionalSlots = (edgeList, getSelfId, getOtherId, slotMap) => {
    const byNodeSide = new Map();
    for (const e of edgeList) {
      const sId = getSelfId(e);
      const oId = getOtherId(e);
      const sBox = absBox.get(sId);
      const oBox = absBox.get(oId);
      if (!sBox || !oBox || boundaryIds.has(sId)) continue;
      const sc = centreOf(sBox);
      const oc = centreOf(oBox);
      const dx = oc.x - sc.x;
      const dy = oc.y - sc.y;
      const yOverlap = Math.min(sBox.y + sBox.h, oBox.y + oBox.h) - Math.max(sBox.y, oBox.y);
      const xOverlap = Math.min(sBox.x + sBox.w, oBox.x + oBox.w) - Math.max(sBox.x, oBox.x);
      let side;
      if ((Math.abs(dy) < 28 || yOverlap >= 20) && Math.abs(dx) >= 32) side = dx > 0 ? 'right' : 'left';
      else if ((Math.abs(dx) < 36 || xOverlap >= 20) && Math.abs(dy) >= 24) side = dy > 0 ? 'bottom' : 'top';
      else side = Math.abs(dx) >= 24 ? (dx > 0 ? 'right' : 'left') : dy >= 0 ? 'bottom' : 'top';
      if (directRayBlocked(sId, oId, side)) continue;
      const k = `${sId}|${side}`;
      if (!byNodeSide.has(k)) byNodeSide.set(k, []);
      byNodeSide.get(k).push({ e, oc, side });
    }
    for (const items of byNodeSide.values()) {
      if (items.length <= 1) continue;
      const isLR = items[0].side === 'left' || items[0].side === 'right';
      items.sort((a, b) => {
        const va = isLR ? a.oc.y : a.oc.x;
        const vb = isLR ? b.oc.y : b.oc.x;
        if (Math.abs(va - vb) > 4) return va - vb;
        return (a.e.kind === 'support' ? -1 : 1) - (b.e.kind === 'support' ? -1 : 1);
      });
      items.forEach(({ e }, i) => {
        const frac = items.length === 2 ? (i === 0 ? 0.3 : 0.7) : 0.22 + (0.56 * i) / (items.length - 1);
        slotMap.set(e.id, { side: items[0].side, frac });
      });
    }
  };
  assignDirectionalSlots(
    edges,
    (e) => e.from,
    (e) => e.to,
    outSideSlot,
  );
  assignDirectionalSlots(
    edges,
    (e) => e.to,
    (e) => e.from,
    inSideSlot,
  );

  // Build 2D Orthogonal Visibility Grid (port rails + demand corridor multi-tracks).
  const nodeBoxes = nodes.map((n) => absBox.get(n.id));
  const boundaryBoxList = boundaryBoxes.map((o) => o.box);
  const structuralBoxes = [...nodeBoxes, ...boundaryBoxList];
  const markerAndTitleBoxes = [
    ...solidIcons.filter((o) => o.parentBoundary).map((o) => o.box),
    ...textObstacles.filter((o) => o.kind === 'title').map((o) => o.box),
  ];
  const allSceneBoxes = [...solidIcons.map((o) => o.box), ...textObstacles.map((o) => o.box), ...boundaryBoxList];
  const sceneMinX = allSceneBoxes.length ? Math.min(...allSceneBoxes.map((b) => b.x)) : 16;
  const sceneMaxX = allSceneBoxes.length ? Math.max(...allSceneBoxes.map((b) => b.x + b.w)) : 800;
  const sceneMinY = allSceneBoxes.length ? Math.min(...allSceneBoxes.map((b) => b.y)) : 56;
  const sceneMaxY = allSceneBoxes.length ? Math.max(...allSceneBoxes.map((b) => b.y + b.h)) : 600;
  const pageRightBound = Math.max(SPACING.maxPageWidth, sceneMaxX + 24);

  const MIN_STUB = 16;
  const WALL_RAIL = 24;
  const xsEntries = [];
  const ysEntries = [];

  const populateCorridorTracks = (boxes, xMin, xMax, yMin, yMax, minGap = 10, maxGap = Infinity) => {
    const xEdges = [xMin, xMax, ...boxes.flatMap((b) => [b.x, b.x + b.w])].sort((a, b) => a - b);
    const yEdges = [yMin, yMax, ...boxes.flatMap((b) => [b.y, b.y + b.h])].sort((a, b) => a - b);
    const emit = (sortedEdges, outEntries) => {
      const uniq = [];
      for (const v of sortedEdges) {
        if (!uniq.length || v - uniq.at(-1) >= 1) uniq.push(v);
      }
      for (let i = 0; i < uniq.length - 1; i++) {
        const a = uniq[i];
        const b = uniq[i + 1];
        const gap = b - a;
        if (gap < minGap || gap > maxGap) continue;
        const pad = gap >= 20 ? 7 : Math.floor(gap / 3);
        const lo = a + pad;
        const hi = b - pad;
        if (hi < lo) continue;
        const mid = (lo + hi) / 2;
        outEntries.push({ v: mid, prio: 1 });
        // A wide channel gets rails a reading distance off each wall; a narrow one keeps the stub distance.
        const rail = gap >= 56 ? WALL_RAIL : MIN_STUB;
        if (b - rail >= a + 4) {
          outEntries.push({ v: b - rail, prio: 1 });
        }
        if (a + rail <= b - 4) {
          outEntries.push({ v: a + rail, prio: 1 });
        }
        if (hi - lo >= 20) {
          outEntries.push({ v: lo, prio: 1 });
          outEntries.push({ v: hi, prio: 1 });
        }
        if (hi - lo >= 44) {
          outEntries.push({ v: (lo + mid) / 2, prio: 1 });
          outEntries.push({ v: (mid + hi) / 2, prio: 1 });
        }
      }
    };
    emit(xEdges, xsEntries);
    emit(yEdges, ysEntries);
  };

  const xLeftBound = Math.max(4, sceneMinX - 40);
  const xRightBound = Math.min(pageRightBound, sceneMaxX + 40);
  const yTopBound = Math.max(4, Math.min(sceneMinY - 36, titleBottom + 8));
  const yBotBound = sceneMaxY + 36;

  // Run on structural walls/nodes first so local corner markers/captions never suppress full-height channels.
  populateCorridorTracks(boundaryBoxList, xLeftBound, xRightBound, yTopBound, yBotBound, 10);
  populateCorridorTracks(structuralBoxes, xLeftBound, xRightBound, yTopBound, yBotBound, 10);
  populateCorridorTracks(
    [...structuralBoxes, ...markerAndTitleBoxes],
    xLeftBound,
    xRightBound,
    yTopBound,
    yBotBound,
    7,
    10,
  );
  populateCorridorTracks(allSceneBoxes, xLeftBound, xRightBound, yTopBound, yBotBound, 10);

  // Perpendicular clearance rails outside every structural wall: one a reading distance off, and the
  // stub distance as a lower-priority fallback for tight channels.
  for (const box of structuralBoxes) {
    for (const [off, prio] of [
      [WALL_RAIL, 2],
      [MIN_STUB, 1],
    ]) {
      if (box.x - off >= xLeftBound) xsEntries.push({ v: box.x - off, prio });
      if (box.x + box.w + off <= xRightBound) xsEntries.push({ v: box.x + box.w + off, prio });
      if (box.y - off >= yTopBound) ysEntries.push({ v: box.y - off, prio });
      if (box.y + box.h + off <= yBotBound) ysEntries.push({ v: box.y + box.h + off, prio });
    }
  }

  // Outer perimeter tracks for clean bypass channels (>= 16px clear of outer walls).
  for (const ox of [sceneMinX - 28, sceneMinX - 18, sceneMaxX + 18, sceneMaxX + 28]) {
    if (ox >= 4 && ox <= SPACING.maxPageWidth - 10) xsEntries.push({ v: ox, prio: 1 });
  }
  for (const oy of [sceneMinY - 28, sceneMinY - 18, sceneMaxY + 18, sceneMaxY + 28]) {
    if (oy >= Math.max(4, titleBottom + 6)) ysEntries.push({ v: oy, prio: 1 });
  }

  // Add node & boundary alignment rails + active port fractions.
  const STD_FRACS = [0.22, 0.3, 0.35, 0.5, 0.65, 0.7, 0.78];
  const EDGE_FALLBACK_FRACS = [0.125, 0.24, 0.76, 0.875];
  for (const n of nodes) {
    const b = absBox.get(n.id);
    for (const f of STD_FRACS) {
      xsEntries.push({ v: b.x + f * b.w, prio: f === 0.5 ? 4 : 3 });
      ysEntries.push({ v: b.y + f * b.h, prio: f === 0.5 ? 4 : 3 });
    }
    for (const f of EDGE_FALLBACK_FRACS) {
      xsEntries.push({ v: b.x + f * b.w, prio: 2 });
      ysEntries.push({ v: b.y + f * b.h, prio: 2 });
    }
  }
  const connectedBoundaryIds = new Set();
  for (const e of edges) {
    if (boundaryIds.has(e.from)) connectedBoundaryIds.add(e.from);
    if (boundaryIds.has(e.to)) connectedBoundaryIds.add(e.to);
  }
  const BND_FRACS = [0.15, 0.25, 0.35, 0.5, 0.65, 0.75, 0.85];
  for (const b of boundaries) {
    if (!connectedBoundaryIds.has(b.id)) continue;
    const box = absBox.get(b.id);
    for (const f of BND_FRACS) {
      xsEntries.push({ v: box.x + f * box.w, prio: 2 });
      ysEntries.push({ v: box.y + f * box.h, prio: 2 });
    }
  }
  for (const e of edges) {
    const sb = absBox.get(e.from);
    const tb = absBox.get(e.to);
    if (!sb || !tb) continue;
    const sc = centreOf(sb);
    const tc = centreOf(tb);
    if (boundaryIds.has(e.to)) {
      if (sc.x > tb.x + 8 && sc.x < tb.x + tb.w - 8) xsEntries.push({ v: sc.x, prio: 4 });
      if (sc.y > tb.y + 8 && sc.y < tb.y + tb.h - 8) ysEntries.push({ v: sc.y, prio: 4 });
    }
    if (boundaryIds.has(e.from)) {
      if (tc.x > sb.x + 8 && tc.x < sb.x + sb.w - 8) xsEntries.push({ v: tc.x, prio: 4 });
      if (tc.y > sb.y + 8 && tc.y < sb.y + sb.h - 8) ysEntries.push({ v: tc.y, prio: 4 });
    }
  }

  const xs = clusterCoords(xsEntries);
  const ys = clusterCoords(ysEntries);
  const Nx = xs.length;
  const Ny = ys.length;

  const nearestGridIdx = (arr, target) => {
    let lo = 0;
    let hi = arr.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    if (lo > 0 && Math.abs(arr[lo - 1] - target) < Math.abs(arr[lo] - target)) return lo - 1;
    return lo;
  };

  // Order edges: aligned same-row first, then same-col, then by shortest Manhattan distance.
  const orderedEdges = [...edges].sort((a, b) => {
    // Reserve channels for previously congested links before filling them
    // with short connections. Leave the normal order intact for other nets.
    const priority = (e) => (first.includes(e.id) ? first.indexOf(e.id) : first.length);
    if (priority(a) !== priority(b)) return priority(a) - priority(b);
    const rank = (e) => {
      const s = absBox.get(e.from);
      const t = absBox.get(e.to);
      if (!s || !t) return [9, 0];
      const sc = centreOf(s);
      const tc = centreOf(t);
      const yOv = Math.min(s.y + s.h, t.y + t.h) - Math.max(s.y, t.y);
      const xOv = Math.min(s.x + s.w, t.x + t.w) - Math.max(s.x, t.x);
      const dist = Math.abs(tc.x - sc.x) + Math.abs(tc.y - sc.y);
      if (
        (Math.abs(tc.y - sc.y) < 28 || yOv >= 20) &&
        Math.abs(tc.x - sc.x) >= 32 &&
        !directRayBlocked(e.from, e.to, tc.x >= sc.x ? 'right' : 'left')
      )
        return [0, dist];
      if (
        (Math.abs(tc.x - sc.x) < 36 || xOv >= 20) &&
        Math.abs(tc.y - sc.y) >= 24 &&
        !directRayBlocked(e.from, e.to, tc.y >= sc.y ? 'bottom' : 'top')
      )
        return [1, dist];
      return [2, dist];
    };
    const ra = rank(a);
    const rb = rank(b);
    return ra[0] - rb[0] || ra[1] - rb[1];
  });

  const chosenRoutes = [];
  const placedLabels = [];
  const usedSidePorts = new Map(); // `${entityId}|${side}` -> [{ coord, edgeId }]

  const hasPortConflict = (entityId, side, coord, minGap = 8) => {
    const list = usedSidePorts.get(`${entityId}|${side}`);
    if (!list) return false;
    return list.some((p) => Math.abs(p.coord - coord) < minGap);
  };

  const ends = (r) => ({
    from: r.from,
    to: r.to,
    exitSide: sideOf(r.exitX, r.exitY),
    entrySide: sideOf(r.entryX, r.entryY),
  });
  const sharesSideWith = (edge, exitSide, entrySide, other) =>
    sharesPortSide({ from: edge.from, to: edge.to, exitSide, entrySide }, ends(other));

  const { countExtraBoundaryCrossings, countBorderGrazes, hasRouteObstacleHit } = routeRules({
    absBox,
    boundaryBoxes,
    solidIcons,
    textObstacles,
    nodeMap,
    strict,
  });

  const oppositeSide = (side) => ({ left: 'right', right: 'left', top: 'bottom', bottom: 'top' })[side];
  const routeSide = (side, id, zone) =>
    boundaryIds.has(id) && zones.ancestry(zone).includes(id) ? oppositeSide(side) : side;

  const buildPortCandidates = (selfId, otherId, isSource, preferredSlot, multiTrackInfo, zone) => {
    const box = absBox.get(selfId);
    const otherBox = absBox.get(otherId);
    const isBnd = boundaryIds.has(selfId);
    const sc = centreOf(box);
    const oc = centreOf(otherBox);
    const dx = oc.x - sc.x;
    const dy = oc.y - sc.y;
    const sides = isBnd ? ['top', 'bottom', 'left', 'right'] : ['right', 'left', 'top', 'bottom'];
    const cands = [];
    const seenKey = new Set();

    const addPort = (side, frac, bonus = 0) => {
      if (!Number.isFinite(frac) || frac < 0.05 || frac > 0.95) return;
      // Rounding a port to thousandths on a large container can create a
      // subpixel dogleg in the viewer and split the label's host segment.
      const f = strict ? frac : Math.round(frac * 1000) / 1000;
      const pt = portCoord(box, side, f);
      const coord = side === 'left' || side === 'right' ? pt.y : pt.x;
      if (hasPortConflict(selfId, side, coord, isBnd ? 12 : 8)) return;
      // Reject ports covered by own text obstacle (caption below node or title at boundary top-left)
      const stubLen = 8;
      const travelSide = routeSide(side, selfId, zone);
      const stubEnd =
        travelSide === 'left'
          ? { x: pt.x - stubLen, y: pt.y }
          : travelSide === 'right'
            ? { x: pt.x + stubLen, y: pt.y }
            : travelSide === 'top'
              ? { x: pt.x, y: pt.y - stubLen }
              : { x: pt.x, y: pt.y + stubLen };
      const stubSeg = [pt, stubEnd];
      for (const t of textObstacles) {
        if (crosses(stubSeg, padRect(t.box, 1))) return;
      }
      for (const obs of solidIcons) {
        if (obs.id === selfId || obs.id === otherId) continue;
        if (obs.parentBoundary === selfId && crosses(stubSeg, padRect(obs.box, 2))) return;
        if (crosses(stubSeg, obs.box)) return;
      }
      const key = `${side}|${Math.round(coord)}`;
      if (seenKey.has(key)) return;
      seenKey.add(key);
      cands.push({ side, travelSide, frac: f, pt, coord, bonus });
    };

    const { idx, count } = multiTrackInfo;
    const pairFrac = count === 1 ? 0.5 : count === 2 ? (idx === 0 ? 0.3 : 0.7) : 0.24 + (0.52 * idx) / (count - 1);

    const sameColWrap = !isBnd && Math.abs(dx) < 20;
    let leftTraffic = 0;
    let rightTraffic = 0;
    if (sameColWrap) {
      for (const ed of edges) {
        const oId = ed.from === selfId ? ed.to : ed.to === selfId ? ed.from : null;
        const ob = oId ? absBox.get(oId) : null;
        if (!ob) continue;
        const ox = centreOf(ob).x;
        if (ox < sc.x - 20) leftTraffic++;
        else if (ox > sc.x + 20) rightTraffic++;
      }
    }

    for (const side of sides) {
      const isLR = side === 'left' || side === 'right';
      const alignedFrac = isLR ? (oc.y - box.y) / box.h : (oc.x - box.x) / box.w;
      const isNaturalDir =
        (side === 'right' && dx > 20) ||
        (side === 'left' && dx < -20) ||
        (side === 'bottom' && dy > 20) ||
        (side === 'top' && dy < -20);
      let dirBonus = isNaturalDir ? -20 : 0;
      if (sameColWrap && isLR) {
        if (side === 'right' && rightTraffic < leftTraffic) dirBonus -= 25;
        else if (side === 'left' && leftTraffic < rightTraffic) dirBonus -= 25;
      }

      if (count > 1 && isNaturalDir) {
        addPort(side, pairFrac, -50);
      }
      if (preferredSlot && preferredSlot.side === side && count === 1) {
        addPort(side, preferredSlot.frac, -45);
      }
      if (
        !isBnd &&
        alignedFrac >= 0.08 &&
        alignedFrac <= 0.92 &&
        alignedFrac * (isLR ? box.h : box.w) >= 5 &&
        (1 - alignedFrac) * (isLR ? box.h : box.w) >= 5
      ) {
        addPort(side, alignedFrac, dirBonus - 15);
      }
      if (isBnd) {
        const alignCenter = isLR ? (oc.y - box.y) / box.h : (oc.x - box.x) / box.w;
        if (alignCenter >= 0.06 && alignCenter <= 0.94) addPort(side, alignCenter, dirBonus - 30);
        for (const f of BND_FRACS) addPort(side, f, dirBonus);
      } else {
        // Also align with opposite box's standard ports if facing
        for (const ofrac of [0.22, 0.3, 0.5, 0.7, 0.78]) {
          const targetCoord = isLR ? otherBox.y + ofrac * otherBox.h : otherBox.x + ofrac * otherBox.w;
          const af = isLR ? (targetCoord - box.y) / box.h : (targetCoord - box.x) / box.w;
          const dim = isLR ? box.h : box.w;
          if (af >= 0.08 && af <= 0.92 && af * dim >= 5 && (1 - af) * dim >= 5) addPort(side, af, dirBonus - 8);
        }
        for (const f of STD_FRACS) addPort(side, f, dirBonus);
        for (const f of EDGE_FALLBACK_FRACS) addPort(side, f, dirBonus + 12);
      }
    }
    void isSource;
    return cands;
  };

  const hasCleanStubs = (exitPt, entryPt, exitSide, entrySide, points, minStub = MIN_STUB) => {
    if (!points.length) {
      if (Math.hypot(entryPt.x - exitPt.x, entryPt.y - exitPt.y) < minStub - 0.5) return false;
      if ((exitSide === 'left' || exitSide === 'right') && Math.abs(entryPt.y - exitPt.y) > 0.5) return false;
      if ((exitSide === 'top' || exitSide === 'bottom') && Math.abs(entryPt.x - exitPt.x) > 0.5) return false;
      return true;
    }
    const p0 = points[0];
    const pn = points.at(-1);
    const exitOk =
      exitSide === 'right'
        ? p0.x >= exitPt.x + minStub - 0.5 && Math.abs(p0.y - exitPt.y) < 0.05
        : exitSide === 'left'
          ? p0.x <= exitPt.x - minStub + 0.5 && Math.abs(p0.y - exitPt.y) < 0.05
          : exitSide === 'bottom'
            ? p0.y >= exitPt.y + minStub - 0.5 && Math.abs(p0.x - exitPt.x) < 0.05
            : p0.y <= exitPt.y - minStub + 0.5 && Math.abs(p0.x - exitPt.x) < 0.05;
    if (!exitOk) return false;
    return entrySide === 'left'
      ? pn.x <= entryPt.x - minStub + 0.5 && Math.abs(pn.y - entryPt.y) < 0.05
      : entrySide === 'right'
        ? pn.x >= entryPt.x + minStub - 0.5 && Math.abs(pn.y - entryPt.y) < 0.05
        : entrySide === 'top'
          ? pn.y <= entryPt.y - minStub + 0.5 && Math.abs(pn.x - entryPt.x) < 0.05
          : pn.y >= entryPt.y + minStub - 0.5 && Math.abs(pn.x - entryPt.x) < 0.05;
  };

  const evaluateCandidateRoute = (e, exitPt, entryPt, rawPoints, styleBase, labelText, myNormLabel) => {
    const exitSide = sideOf(exitPt.exitX, exitPt.exitY);
    const entrySide = sideOf(entryPt.exitX, entryPt.exitY);
    const round2 = (v) => Math.round(v * 100) / 100;
    const snappedPts = rawPoints.map((p) => ({ x: round2(p.x), y: round2(p.y) }));
    if (snappedPts.length) {
      const p0 = snappedPts[0];
      if ((exitSide === 'left' || exitSide === 'right') && Math.abs(p0.y - exitPt.y) <= 1.2) {
        p0.y = round2(exitPt.y);
      } else if ((exitSide === 'top' || exitSide === 'bottom') && Math.abs(p0.x - exitPt.x) <= 1.2) {
        p0.x = round2(exitPt.x);
      }
      const pn = snappedPts.at(-1);
      if ((entrySide === 'left' || entrySide === 'right') && Math.abs(pn.y - entryPt.y) <= 1.2) {
        pn.y = round2(entryPt.y);
      } else if ((entrySide === 'top' || entrySide === 'bottom') && Math.abs(pn.x - entryPt.x) <= 1.2) {
        pn.x = round2(entryPt.x);
      }
    }
    const edgeObj = {
      id: e.id,
      source: e.from,
      target: e.to,
      value: labelText,
      style: getStyleMap(
        `${styleBase}exitX=${exitPt.exitX};exitY=${exitPt.exitY};entryX=${entryPt.exitX};entryY=${entryPt.exitY};`,
      ),
      points: snappedPts,
    };
    const route = edgeRoute(edgeObj, absBox);
    if (!route) return null;
    const contract = paths.get(e.id);
    if (contract) {
      const actual = routeZones(route, boundaryBoxes);
      if (!actual || !samePath(actual, contract.path) || hasRouteObstacleHit(route, e.from, e.to)) return null;
    }

    let score = snappedPts.length * 25 + (route.length - 2) * 150;
    const path = paths.get(e.id)?.path ?? zones.directPath(e);
    const cleanStubs = hasCleanStubs(
      exitPt,
      entryPt,
      routeSide(exitSide, e.from, path[0]),
      routeSide(entrySide, e.to, path.at(-1)),
      snappedPts,
      MIN_STUB,
    );
    if (!cleanStubs) score += 500000;
    if (!contract) {
      if (hasRouteObstacleHit(route, e.from, e.to)) score += 200000;
      score += countExtraBoundaryCrossings(route, e.from, e.to) * 120000;
    }
    score += countBorderGrazes(route) * 80000;
    if (hasShortJog(route)) score += 8000;

    const segs = segments(route);
    const routeLen = segs.reduce((sum, [p, q]) => sum + Math.hypot(q.x - p.x, q.y - p.y), 0);
    const directLen = Math.abs(route.at(-1).x - route[0].x) + Math.abs(route.at(-1).y - route[0].y);
    const aligned = Math.min(Math.abs(route.at(-1).x - route[0].x), Math.abs(route.at(-1).y - route[0].y)) < 10;
    if (routeLen > directLen + 80 && (route.length > 4 || aligned)) score += 6000;
    if (snappedPts.length > 3) score += 2000;
    score += routeLen;

    const routeMaxX = Math.max(...route.map((p) => p.x));
    if (routeMaxX > Math.max(SPACING.maxPageWidth - 10, sceneMaxX)) score += 15000;

    for (const prevL of placedLabels) {
      if (segs.some((sg) => crosses(sg, prevL))) score += 250;
    }

    const sCenter = centreOf(absBox.get(e.from));
    const tCenter = centreOf(absBox.get(e.to));
    const mostlyHoriz = Math.abs(tCenter.x - sCenter.x) >= Math.abs(tCenter.y - sCenter.y);
    const outSlot = outSideSlot.get(e.id);
    if (outSlot) {
      if (outSlot.side === exitSide) {
        const f = exitSide === 'left' || exitSide === 'right' ? exitPt.exitY : exitPt.exitX;
        if (Math.abs(f - outSlot.frac) > 0.28) score += 320;
      } else if (mostlyHoriz || (outSlot.side !== 'left' && outSlot.side !== 'right')) {
        score += 220;
      }
    }
    const inSlot = inSideSlot.get(e.id);
    if (inSlot) {
      if (inSlot.side === entrySide) {
        const f = entrySide === 'left' || entrySide === 'right' ? entryPt.exitY : entryPt.exitX;
        if (Math.abs(f - inSlot.frac) > 0.28) score += 320;
      } else if (mostlyHoriz || (inSlot.side !== 'left' && inSlot.side !== 'right')) {
        score += 220;
      }
    }

    for (const prev of chosenRoutes) {
      const contact = routeContact(route, prev.route);
      if (contact.shared > 10) {
        const sameMeaning = myNormLabel !== '' && myNormLabel === prev.normLabel && e.kind === prev.kind;
        score += sameMeaning ? 35000 : 150000;
      }
      if (contact.crossed) score += 3500;
      if (contact.crossed && sharesSideWith(e, exitSide, entrySide, prev)) score += 500000;

      // Parallel proximity check (avoid visually fused lines within 1..6px and tight crowding within 16px)
      for (const s1 of segs) {
        const v1 = Math.abs(s1[0].x - s1[1].x) < 1;
        for (const s2 of segments(prev.route)) {
          const v2 = Math.abs(s2[0].x - s2[1].x) < 1;
          if (v1 !== v2) continue;
          const axis = v1 ? 'x' : 'y';
          const along = v1 ? 'y' : 'x';
          const dist = Math.abs(s1[0][axis] - s2[0][axis]);
          const ov =
            Math.min(Math.max(s1[0][along], s1[1][along]), Math.max(s2[0][along], s2[1][along])) -
            Math.max(Math.min(s1[0][along], s1[1][along]), Math.min(s2[0][along], s2[1][along]));
          if (dist > 0.5 && dist <= 6 && ov > 10) score += 4500;
          else if (dist > 6 && dist <= NUDGE.close && ov > 40) score += crowding(dist, ov);
        }
      }
    }
    if (route.length === 2) score -= 20;
    return {
      exitX: exitPt.exitX,
      exitY: exitPt.exitY,
      entryX: entryPt.exitX,
      entryY: entryPt.exitY,
      exitSide,
      entrySide,
      points: snappedPts,
      route,
      score,
    };
  };

  const scoreLabelOnRoute = (e, route, styleBase, labelText, otherRoutes, otherLabels) => {
    if (!labelText) return { bestGeomX: 0, bestLabelScore: 0, labelBox: null };
    let bestGeomX = 0;
    let bestLabelScore = Infinity;
    let bestBox = null;
    const bends = route.slice(1, -1);
    const routeSegs = segments(route);
    const segLengths = routeSegs.map(([p, q]) => Math.hypot(q.x - p.x, q.y - p.y));
    const totalLen = segLengths.reduce((a, b) => a + b, 0);

    const gxCandidates = [0];
    for (let step = 0.02; step <= 0.88; step += 0.02) {
      const v = Number(step.toFixed(2));
      gxCandidates.push(-v, v);
    }

    const measured = edgeLabelBox({ value: labelText, style: getStyleMap(styleBase) }, route);
    const otherSegments = otherRoutes.filter((r) => r.id !== e.id).flatMap((r) => segments(r.route));
    const room = e.kind === 'support' ? LABEL_ROOM.dashed : LABEL_ROOM.solid;
    for (const gx of gxCandidates) {
      let lscore = Math.abs(gx) * 8;
      if (lscore >= bestLabelScore) break;
      let lbox;

      // Prefer horizontal segment slightly when equal
      let dist = ((gx + 1) / 2) * totalLen;
      let onHoriz = true;
      let shortfall = 0;
      for (let i = 0; i < routeSegs.length; i++) {
        if (dist <= segLengths[i] || i === routeSegs.length - 1) {
          const [p, q] = routeSegs[i];
          onHoriz = Math.abs(q.x - p.x) >= Math.abs(q.y - p.y);
          const t = segLengths[i] ? Math.min(1, dist / segLengths[i]) : 0;
          const { w, h } = measured;
          lbox = { x: p.x + (q.x - p.x) * t - w / 2, y: p.y + (q.y - p.y) * t - h / 2, w, h };
          const half = (onHoriz ? w : h) / 2;
          for (const side of [t * segLengths[i], (1 - t) * segLengths[i]])
            shortfall += Math.max(0, room - (side - half));
          break;
        }
        dist -= segLengths[i];
      }
      if (!onHoriz) lscore += 18;
      lscore += shortfall * LABEL_SHORTFALL;
      const paddedLbox = padRect(lbox, 1.5);

      if (bends.some((p) => overlaps({ x: p.x - 4, y: p.y - 4, w: 8, h: 8 }, lbox))) lscore += 20000;
      if (lbox.x < 4 || lbox.y < 4 || lbox.x + lbox.w > pageRightBound) lscore += 100000;
      for (const obs of solidIcons) {
        if (overlaps(paddedLbox, obs.box)) lscore += 50000;
      }
      for (const tObs of textObstacles) {
        if (overlaps(paddedLbox, tObs.checkBox) || overlaps(paddedLbox, tObs.box)) lscore += 50000;
      }
      for (const { box } of boundaryBoxes) {
        if (overlaps(lbox, box) && !inside(lbox, box)) lscore += 80000;
      }
      for (const prevL of otherLabels) {
        if (overlaps(paddedLbox, prevL)) lscore += 25000;
        else if (overlaps(padRect(lbox, 5), prevL)) lscore += 400;
      }
      const margin = padRect(lbox, 6);
      if (otherSegments.some((sg) => crosses(sg, paddedLbox))) lscore += 30000;
      else if (otherSegments.some((sg) => crosses(sg, margin))) lscore += 600;
      if (lscore < bestLabelScore) {
        bestLabelScore = lscore;
        bestGeomX = gx;
        bestBox = lbox;
      }
    }
    return { bestGeomX, bestLabelScore, labelBox: bestBox };
  };

  // Precompute static obstacle, text, and border-graze costs once for all grid segments.
  const paddedTexts = textObstacles.map((t) => padRect(t.box, 1.5));
  const paddedSolids = solidIcons.map((o) => ({ id: o.id, pad: padRect(o.box, 2), shrink: shrinkRect(o.box, 2) }));

  const hugCost = (p, q, box) => {
    // Hot path: test the distance first and allocate nothing.
    const horizontal = Math.abs(p.y - q.y) < 0.5;
    if (!horizontal && Math.abs(p.x - q.x) >= 0.5) return 0;
    const gap = horizontal
      ? Math.min(Math.abs(p.y - box.y), Math.abs(p.y - box.y - box.h))
      : Math.min(Math.abs(p.x - box.x), Math.abs(p.x - box.x - box.w));
    if (gap <= 4 || gap > NUDGE.hug + 1) return 0;
    const shared = horizontal
      ? Math.min(Math.max(p.x, q.x), box.x + box.w) - Math.max(Math.min(p.x, q.x), box.x)
      : Math.min(Math.max(p.y, q.y), box.y + box.h) - Math.max(Math.min(p.y, q.y), box.y);
    return shared > 2 ? shared * 1.5 : 0;
  };

  const staticSegBaseCost = (p, q, stub = false) => {
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    if (len < 0.5) return 0;
    const seg = [p, q];
    let cost = len;
    if (strict && !stub) {
      for (const obs of paddedSolids) if (crosses(seg, obs.pad)) return Infinity;
    }
    for (const tBox of paddedTexts) {
      if (crosses(seg, tBox)) {
        cost += 10000000;
        break;
      }
    }
    for (const { box } of boundaryBoxes) {
      if (isBorderGraze(p, q, box)) {
        cost += 4000000;
        break;
      }
    }
    // A run beside an outline or an icon edge within hugging distance reads as drawn on it.
    for (const box of structuralBoxes) cost += hugCost(p, q, box);
    return cost;
  };

  const staticHBase = new Float64Array(Ny * Math.max(1, Nx - 1));
  for (let iy = 0; iy < Ny; iy++) {
    for (let ix = 0; ix < Nx - 1; ix++) {
      staticHBase[iy * (Nx - 1) + ix] = staticSegBaseCost({ x: xs[ix], y: ys[iy] }, { x: xs[ix + 1], y: ys[iy] });
    }
  }
  const staticVBase = new Float64Array(Math.max(1, Ny - 1) * Nx);
  for (let iy = 0; iy < Ny - 1; iy++) {
    for (let ix = 0; ix < Nx; ix++) {
      staticVBase[iy * Nx + ix] = staticSegBaseCost({ x: xs[ix], y: ys[iy] }, { x: xs[ix], y: ys[iy + 1] });
    }
  }

  // Run Visibility-Grid A* for an edge with exact directed boundary crossing costs.
  const runVisibilityAStar = (e, startPorts, endPorts, myNormLabel, minStub = MIN_STUB, repair = false) => {
    const fromId = e.from;
    const toId = e.to;
    const sBox = absBox.get(fromId);
    const tBox = absBox.get(toId);
    const sc = centreOf(sBox);
    const tc = centreOf(tBox);
    const isFromNode = nodeMap.has(fromId);
    const isToNode = nodeMap.has(toId);

    const contract = paths.get(e.id);
    const itinerary = contract?.transit ? contract.path : null;
    const path = !contract && (!isFromNode || !isToNode) ? zones.directPath(e) : null;
    const blockedSource =
      !isFromNode && !(contract?.source.has(fromId) ?? zones.ancestry(path[0]).includes(fromId))
        ? shrinkRect(sBox, 2)
        : null;
    const blockedTarget =
      !isToNode && !(contract?.target.has(toId) ?? zones.ancestry(path.at(-1)).includes(toId))
        ? shrinkRect(tBox, 2)
        : null;
    const bndRules = [];
    for (const { id, box } of boundaryBoxes) {
      if (itinerary || (!contract && (id === fromId || id === toId))) continue;
      bndRules.push({
        id,
        box,
        sIn: contract ? contract.source.has(id) : containsPoint(box, sc),
        tIn: contract ? contract.target.has(id) : containsPoint(box, tc),
      });
    }
    // Only committed tracks near this row or column can affect a step.
    const occupiedSegments = chosenRoutes.flatMap((prev) =>
      segments(prev.route).map(([a, b]) => ({
        a,
        b,
        ends: [a, b],
        vertical: Math.abs(a.x - b.x) < 0.5,
        l: Math.min(a.x, b.x) - 18,
        r: Math.max(a.x, b.x) + 18,
        t: Math.min(a.y, b.y) - 18,
        btm: Math.max(a.y, b.y) + 18,
        sameMeaning: myNormLabel !== '' && myNormLabel === prev.normLabel && e.kind === prev.kind,
      })),
    );
    const rows = new Map(),
      columns = new Map();

    const dynamicUndirectedCost = (p, q, skipStatic = false) => {
      const seg = [p, q];
      let cost = skipStatic ? staticSegBaseCost(p, q, true) : 0;

      if (!strict || skipStatic)
        for (const obs of paddedSolids) {
          if (obs.id === fromId || obs.id === toId) {
            if (crosses(seg, obs.shrink)) cost += 10000000;
            continue;
          }
          if (crosses(seg, obs.pad)) cost += 10000000;
        }
      if (blockedSource && crosses(seg, blockedSource)) cost += 5000000;
      if (blockedTarget && crosses(seg, blockedTarget)) cost += 5000000;

      const isVert = Math.abs(p.x - q.x) < 0.5;
      const at = isVert ? p.x : p.y;
      const tracks = isVert ? columns : rows;
      let near = tracks.get(at);
      if (!near) {
        near = occupiedSegments.filter((s) => (isVert ? s.l <= at && at <= s.r : s.t <= at && at <= s.btm));
        tracks.set(at, near);
      }
      const low = isVert ? Math.min(p.y, q.y) : Math.min(p.x, q.x);
      const high = isVert ? Math.max(p.y, q.y) : Math.max(p.x, q.x);
      for (const prev of near) {
        if (isVert ? prev.btm < low || prev.t > high : prev.r < low || prev.l > high) continue;
        const { sameMeaning, a, b } = prev;
        if (isVert === prev.vertical) {
          const axis = isVert ? 'x' : 'y';
          const along = isVert ? 'y' : 'x';
          const dist = Math.abs(p[axis] - a[axis]);
          const ov =
            Math.min(Math.max(p[along], q[along]), Math.max(a[along], b[along])) -
            Math.max(Math.min(p[along], q[along]), Math.min(a[along], b[along]));
          if (ov > 2) {
            if (dist <= 2) cost += sameMeaning ? 35000 : 150000;
            else if (dist <= 6) cost += 6000;
            else if (dist <= NUDGE.close && ov > 10) cost += crowding(dist, ov);
          }
        } else {
          const crossing =
            repair || strict
              ? stepArrivesAtCrossing(seg, prev.ends, isVert)
              : isVert
                ? runsCross(seg, prev.ends)
                : runsCross(prev.ends, seg);
          if (crossing) cost += strict && !repair ? 1150 : 3500;
        }
      }

      for (const prevL of placedLabels) {
        if (crosses(seg, prevL)) {
          const ov = isVert
            ? Math.max(0, Math.min(Math.max(p.y, q.y), prevL.y + prevL.h) - Math.max(Math.min(p.y, q.y), prevL.y))
            : Math.max(0, Math.min(Math.max(p.x, q.x), prevL.x + prevL.w) - Math.max(Math.min(p.x, q.x), prevL.x));
          cost += Math.max(20, Math.round(ov * 12));
        }
      }

      return cost;
    };

    const dirBoundaryCost = (p, q) => {
      let cost = 0;
      for (const br of bndRules) {
        const { x, y, w, h } = br.box;
        // A step that stays outside the box or inside it makes no transition.
        if (
          Math.max(p.x, q.x) < x ||
          Math.min(p.x, q.x) > x + w ||
          Math.max(p.y, q.y) < y ||
          Math.min(p.y, q.y) > y + h
        )
          continue;
        const { entered, exited } = boundaryTransitionCounts(p, q, br.box);
        if (br.sIn === br.tIn) {
          if (entered > 0 || exited > 0) cost += 5000000;
        } else if (br.sIn) {
          if (entered > 0 || exited > 1) cost += 5000000;
        } else {
          if (exited > 0 || entered > 1) cost += 5000000;
        }
      }
      return contract && cost ? Infinity : cost;
    };

    const stubSegmentCost = (p, q) => dynamicUndirectedCost(p, q, true) + dirBoundaryCost(p, q);

    // Grid step costs are computed on first use: A* visits a small part of the grid, and each
    // cost scans every obstacle and committed route. The cached values equal the eager ones.
    const hBase = new Float64Array(Ny * Math.max(1, Nx - 1)).fill(Number.NaN);
    const hRightCost = new Float64Array(hBase.length).fill(Number.NaN);
    const hLeftCost = new Float64Array(hBase.length).fill(Number.NaN);
    const vBase = new Float64Array(Math.max(1, Ny - 1) * Nx).fill(Number.NaN);
    const vDownCost = new Float64Array(vBase.length).fill(Number.NaN);
    const vUpCost = new Float64Array(vBase.length).fill(Number.NaN);
    const horizontalCost = (iy, ix, right) => {
      const idx = iy * (Nx - 1) + ix;
      const cache = right ? hRightCost : hLeftCost;
      if (Number.isNaN(cache[idx])) {
        const p = { x: xs[ix], y: ys[iy] };
        const q = { x: xs[ix + 1], y: ys[iy] };
        if (Number.isNaN(hBase[idx])) hBase[idx] = staticHBase[idx] + dynamicUndirectedCost(p, q, false);
        cache[idx] = hBase[idx] + (right ? dirBoundaryCost(p, q) : dirBoundaryCost(q, p));
      }
      return cache[idx];
    };
    const verticalCost = (iy, ix, down) => {
      const idx = iy * Nx + ix;
      const cache = down ? vDownCost : vUpCost;
      if (Number.isNaN(cache[idx])) {
        const p = { x: xs[ix], y: ys[iy] };
        const q = { x: xs[ix], y: ys[iy + 1] };
        if (Number.isNaN(vBase[idx])) vBase[idx] = staticVBase[idx] + dynamicUndirectedCost(p, q, false);
        cache[idx] = vBase[idx] + (down ? dirBoundaryCost(p, q) : dirBoundaryCost(q, p));
      }
      return cache[idx];
    };

    const layerSize = 2 * Nx * Ny;
    const totalGridStates = layerSize * (itinerary?.length ?? 1);
    // Each state needs at least 13 bytes before the search heap. Avoid an
    // unbounded dense allocation for repeated visits to the same zones.
    if (totalGridStates > 8_000_000)
      throw new Error(
        'The route search for ' +
          e.id +
          ' exceeds the grid budget. Split the path at its named intermediaries or split the view.',
      );
    const gCost = new Float64Array(totalGridStates).fill(Infinity);
    const parent = new Int32Array(totalGridStates).fill(-1);
    const closed = new Uint8Array(totalGridStates);
    const startRef = new Map();
    const heap = new MinHeap();
    const BEND_PENALTY = 240;

    const heuristic = (x, y) => {
      const dx = x < tBox.x ? tBox.x - x : x > tBox.x + tBox.w ? x - (tBox.x + tBox.w) : 0;
      const dy = y < tBox.y ? tBox.y - y : y > tBox.y + tBox.h ? y - (tBox.y + tBox.h) : 0;
      return dx + dy + (dx > 0 && dy > 0 ? BEND_PENALTY : 0);
    };

    const firstSafeGridStep = (port) => {
      const pt = port.pt;
      if (port.travelSide === 'left' || port.travelSide === 'right') {
        const iy = nearestGridIdx(ys, pt.y);
        if (Math.abs(ys[iy] - pt.y) > 1.2) return null;
        let ix = nearestGridIdx(xs, pt.x);
        if (port.travelSide === 'right') {
          while (ix < Nx && xs[ix] < pt.x + minStub - 0.1) ix++;
          if (ix >= Nx) return null;
        } else {
          while (ix >= 0 && xs[ix] > pt.x - minStub + 0.1) ix--;
          if (ix < 0) return null;
        }
        return { ix, iy, dir: 0, gp: { x: xs[ix], y: ys[iy] } };
      }
      const ix = nearestGridIdx(xs, pt.x);
      if (Math.abs(xs[ix] - pt.x) > 1.2) return null;
      let iy = nearestGridIdx(ys, pt.y);
      if (port.travelSide === 'bottom') {
        while (iy < Ny && ys[iy] < pt.y + minStub - 0.1) iy++;
        if (iy >= Ny) return null;
      } else {
        while (iy >= 0 && ys[iy] > pt.y - minStub + 0.1) iy--;
        if (iy < 0) return null;
      }
      return { ix, iy, dir: 1, gp: { x: xs[ix], y: ys[iy] } };
    };

    for (const sp of startPorts) {
      const step = firstSafeGridStep(sp);
      if (!step) continue;
      const stubCost = stubSegmentCost(sp.pt, step.gp) + (sp.bonus || 0);
      if (stubCost >= 3500000) continue;
      const phase = itinerary ? advanceZone(itinerary, 0, traceZones(sp.pt, step.gp, boundaryBoxes)) : 0;
      if (phase < 0) continue;
      const state = phase * layerSize + (step.iy * Nx + step.ix) * 2 + step.dir;
      if (stubCost < gCost[state]) {
        gCost[state] = stubCost;
        parent[state] = -1;
        startRef.set(state, { port: sp, gp: step.gp });
        heap.push(state, stubCost + heuristic(step.gp.x, step.gp.y));
      }
    }

    // Index valid entry stubs by grid state (ix, iy, dir)
    const goalTransitions = new Map();
    for (const ep of endPorts) {
      const step = firstSafeGridStep(ep);
      if (!step) continue;
      const stubCost = stubSegmentCost(step.gp, ep.pt) + (ep.bonus || 0);
      if (stubCost >= 3500000) continue;
      for (const arrDir of [0, 1]) {
        const state = (step.iy * Nx + step.ix) * 2 + arrDir;
        const turnCost = arrDir === step.dir ? 0 : BEND_PENALTY;
        if (!goalTransitions.has(state)) goalTransitions.set(state, []);
        goalTransitions.get(state).push({ port: ep, gp: step.gp, stepDir: step.dir, cost: stubCost + turnCost });
      }
    }

    let bestGoal = null;
    let bestGoalCost = Infinity;

    while (heap.size > 0) {
      const { item: state, score: topScore } = heap.pop();
      if (topScore > bestGoalCost + 150) break;
      const curG = gCost[state];
      if (closed[state]) continue;
      closed[state] = 1;

      const dir = state & 1;
      const phase = Math.floor(state / layerSize);
      const cell = (state % layerSize) >> 1;
      const iy = Math.floor(cell / Nx);
      const ix = cell - iy * Nx;
      const pState = parent[state];
      let inDx = 0;
      let inDy = 0;
      if (pState !== -1) {
        const pCell = (pState % layerSize) >> 1;
        const prevIy = Math.floor(pCell / Nx);
        const prevIx = pCell - prevIy * Nx;
        inDx = ix - prevIx;
        inDy = iy - prevIy;
      } else {
        const sSide = startRef.get(state)?.port?.travelSide;
        if (sSide === 'right') inDx = 1;
        else if (sSide === 'left') inDx = -1;
        else if (sSide === 'bottom') inDy = 1;
        else if (sSide === 'top') inDy = -1;
      }

      const goalsHere = goalTransitions.get(state % layerSize);
      if (goalsHere) {
        for (const gt of goalsHere) {
          if (
            itinerary &&
            advanceZone(itinerary, phase, traceZones(gt.gp, gt.port.pt, boundaryBoxes)) !== itinerary.length - 1
          )
            continue;
          if (dir === gt.stepDir) {
            const outDx = gt.port.travelSide === 'left' ? 1 : gt.port.travelSide === 'right' ? -1 : 0;
            const outDy = gt.port.travelSide === 'top' ? 1 : gt.port.travelSide === 'bottom' ? -1 : 0;
            if (inDx * outDx + inDy * outDy <= 0) continue;
          }
          const tot = curG + gt.cost;
          if (tot < bestGoalCost) {
            bestGoalCost = tot;
            bestGoal = { endState: state, endPort: gt.port, endGp: gt.gp };
          }
        }
      }

      // For an explicit transit, a visit to the same grid point in a later
      // zone is a different state. Ordinary paths only need one grid layer.
      const relax = (x, y, direction, cost) => {
        if (!Number.isFinite(cost) || (contract && cost >= 3500000)) return;
        const nextPhase = itinerary
          ? advanceZone(itinerary, phase, traceZones({ x: xs[ix], y: ys[iy] }, { x: xs[x], y: ys[y] }, boundaryBoxes))
          : 0;
        if (nextPhase < 0) return;
        const next = nextPhase * layerSize + (y * Nx + x) * 2 + direction;
        if (closed[next]) return;
        const nextG = curG + cost + (dir !== direction ? BEND_PENALTY : 0);
        if (nextG >= gCost[next]) return;
        gCost[next] = nextG;
        parent[next] = state;
        heap.push(next, nextG + heuristic(xs[x], ys[y]));
      };
      if (ix + 1 < Nx && inDx >= 0) relax(ix + 1, iy, 0, horizontalCost(iy, ix, true));
      if (ix > 0 && inDx <= 0) relax(ix - 1, iy, 0, horizontalCost(iy, ix - 1, false));
      if (iy + 1 < Ny && inDy >= 0) relax(ix, iy + 1, 1, verticalCost(iy, ix, true));
      if (iy > 0 && inDy <= 0) relax(ix, iy - 1, 1, verticalCost(iy - 1, ix, false));
    }

    if (!bestGoal) return null;
    const revGridPts = [];
    let cur = bestGoal.endState;
    let startState = cur;
    while (cur !== -1) {
      const cell = (cur % layerSize) >> 1;
      const iy = Math.floor(cell / Nx);
      const ix = cell - iy * Nx;
      revGridPts.push({ x: xs[ix], y: ys[iy] });
      startState = cur;
      cur = parent[cur];
    }
    revGridPts.reverse();
    const sInfo = startRef.get(startState);
    if (!sInfo) return null;

    const fullPts = simplifyPolyline([sInfo.port.pt, ...revGridPts, bestGoal.endPort.pt]);
    return {
      startPort: sInfo.port,
      endPort: bestGoal.endPort,
      points: fullPts.slice(1, -1),
      fullPts,
    };
  };

  // Route each edge through Visibility-Grid A* + direct 0/1-bend fast path + Top-K label scoring.
  for (const e of orderedEdges) {
    const s = absBox.get(e.from);
    const t = absBox.get(e.to);
    if (!s || !t) continue;
    const styleBase = e.kind === 'support' ? STYLE_PRESETS.connectorDashed : STYLE_PRESETS.connectorSolid;
    const labelText = edgeLabelText(e);
    const myNormLabel = normalizeLabelMeaning(labelText);
    const mInfo = trackInfo.get(e.id);

    const edgePath = paths.get(e.id)?.path ?? zones.directPath(e);
    const startPorts = buildPortCandidates(e.from, e.to, true, outSideSlot.get(e.id), mInfo, edgePath[0]);
    const endPorts = buildPortCandidates(e.to, e.from, false, inSideSlot.get(e.id), mInfo, edgePath.at(-1));
    const candidateEvalPool = [];

    // 1. Direct 0-bend and 1-bend aligned candidates across top ports
    for (const sp of startPorts) {
      for (const ep of endPorts) {
        if (
          sp.travelSide === 'right' &&
          ep.travelSide === 'left' &&
          Math.abs(sp.pt.y - ep.pt.y) <= 0.5 &&
          ep.pt.x - sp.pt.x >= MIN_STUB
        ) {
          const ev = evaluateCandidateRoute(e, sp.pt, ep.pt, [], styleBase, labelText, myNormLabel);
          if (ev) candidateEvalPool.push({ ...ev, sp, ep });
        } else if (
          sp.travelSide === 'left' &&
          ep.travelSide === 'right' &&
          Math.abs(sp.pt.y - ep.pt.y) <= 0.5 &&
          sp.pt.x - ep.pt.x >= MIN_STUB
        ) {
          const ev = evaluateCandidateRoute(e, sp.pt, ep.pt, [], styleBase, labelText, myNormLabel);
          if (ev) candidateEvalPool.push({ ...ev, sp, ep });
        } else if (
          sp.travelSide === 'bottom' &&
          ep.travelSide === 'top' &&
          Math.abs(sp.pt.x - ep.pt.x) <= 0.5 &&
          ep.pt.y - sp.pt.y >= MIN_STUB
        ) {
          const ev = evaluateCandidateRoute(e, sp.pt, ep.pt, [], styleBase, labelText, myNormLabel);
          if (ev) candidateEvalPool.push({ ...ev, sp, ep });
        } else if (
          sp.travelSide === 'top' &&
          ep.travelSide === 'bottom' &&
          Math.abs(sp.pt.x - ep.pt.x) <= 0.5 &&
          sp.pt.y - ep.pt.y >= MIN_STUB
        ) {
          const ev = evaluateCandidateRoute(e, sp.pt, ep.pt, [], styleBase, labelText, myNormLabel);
          if (ev) candidateEvalPool.push({ ...ev, sp, ep });
        } else if (
          (sp.travelSide === 'left' || sp.travelSide === 'right') &&
          (ep.travelSide === 'top' || ep.travelSide === 'bottom')
        ) {
          const validCorner =
            (sp.travelSide === 'right' ? ep.pt.x >= sp.pt.x + MIN_STUB : ep.pt.x <= sp.pt.x - MIN_STUB) &&
            (ep.travelSide === 'top' ? ep.pt.y >= sp.pt.y + MIN_STUB : ep.pt.y <= sp.pt.y - MIN_STUB);
          if (validCorner) {
            const ev = evaluateCandidateRoute(
              e,
              sp.pt,
              ep.pt,
              [{ x: ep.pt.x, y: sp.pt.y }],
              styleBase,
              labelText,
              myNormLabel,
            );
            if (ev) candidateEvalPool.push({ ...ev, sp, ep });
          }
        } else if (
          (sp.travelSide === 'top' || sp.travelSide === 'bottom') &&
          (ep.travelSide === 'left' || ep.travelSide === 'right')
        ) {
          const validCorner =
            (sp.travelSide === 'bottom' ? ep.pt.y >= sp.pt.y + MIN_STUB : ep.pt.y <= sp.pt.y - MIN_STUB) &&
            (ep.travelSide === 'left' ? ep.pt.x >= sp.pt.x + MIN_STUB : ep.pt.x <= sp.pt.x - MIN_STUB);
          if (validCorner) {
            const ev = evaluateCandidateRoute(
              e,
              sp.pt,
              ep.pt,
              [{ x: sp.pt.x, y: ep.pt.y }],
              styleBase,
              labelText,
              myNormLabel,
            );
            if (ev) candidateEvalPool.push({ ...ev, sp, ep });
          }
        }
      }
    }

    // 2. Primary Multi-Port Visibility-Grid A* search + conditional alternate-side runs
    const scE = centreOf(s);
    const tcE = centreOf(t);
    const mostlyHorizE = Math.abs(tcE.x - scE.x) >= Math.abs(tcE.y - scE.y);
    const outSlotE = outSideSlot.get(e.id);
    const inSlotE = inSideSlot.get(e.id);
    const hasCleanDirect = candidateEvalPool.some((c) => {
      if (c.score >= 2500) return false;
      if (outSlotE && mostlyHorizE && c.exitSide !== outSlotE.side) return false;
      if (inSlotE && mostlyHorizE && c.entrySide !== inSlotE.side) return false;
      if (!labelText) return true;
      return scoreLabelOnRoute(e, c.route, styleBase, labelText, chosenRoutes, placedLabels).bestLabelScore < 10000;
    });
    if (!hasCleanDirect) {
      const primary = runVisibilityAStar(e, startPorts, endPorts, myNormLabel);
      if (primary) {
        const ev = evaluateCandidateRoute(
          e,
          primary.startPort.pt,
          primary.endPort.pt,
          primary.points,
          styleBase,
          labelText,
          myNormLabel,
        );
        if (ev) candidateEvalPool.push({ ...ev, sp: primary.startPort, ep: primary.endPort });

        if (outSlotE && mostlyHorizE && ev && ev.exitSide !== outSlotE.side) {
          const prefStart = startPorts.filter((p) => p.side === outSlotE.side);
          if (prefStart.length) {
            const altPref = runVisibilityAStar(e, prefStart, endPorts, myNormLabel);
            if (altPref) {
              const evPref = evaluateCandidateRoute(
                e,
                altPref.startPort.pt,
                altPref.endPort.pt,
                altPref.points,
                styleBase,
                labelText,
                myNormLabel,
              );
              if (evPref) candidateEvalPool.push({ ...evPref, sp: altPref.startPort, ep: altPref.endPort });
            }
          }
        }

        const primaryLblScore =
          labelText && ev
            ? scoreLabelOnRoute(e, ev.route, styleBase, labelText, chosenRoutes, placedLabels).bestLabelScore
            : 0;
        const needsAlt = !ev || ev.score >= 3000 || ev.points.length > 2 || primaryLblScore >= 10000;
        if (needsAlt) {
          if (ev && hasShortJog(ev.route)) {
            const altPortSameSide = startPorts.filter(
              (p) => !(p.side === primary.startPort.side && Math.abs(p.coord - primary.startPort.coord) < 4),
            );
            if (altPortSameSide.length) {
              const alt0 = runVisibilityAStar(e, altPortSameSide, endPorts, myNormLabel);
              if (alt0) {
                const ev0 = evaluateCandidateRoute(
                  e,
                  alt0.startPort.pt,
                  alt0.endPort.pt,
                  alt0.points,
                  styleBase,
                  labelText,
                  myNormLabel,
                );
                if (ev0) candidateEvalPool.push({ ...ev0, sp: alt0.startPort, ep: alt0.endPort });
              }
            }
          }
          const altStart = startPorts.filter((p) => p.side !== primary.startPort.side);
          if (altStart.length) {
            const alt1 = runVisibilityAStar(e, altStart, endPorts, myNormLabel);
            if (alt1) {
              const ev1 = evaluateCandidateRoute(
                e,
                alt1.startPort.pt,
                alt1.endPort.pt,
                alt1.points,
                styleBase,
                labelText,
                myNormLabel,
              );
              if (ev1) candidateEvalPool.push({ ...ev1, sp: alt1.startPort, ep: alt1.endPort });
            }
          }
          const altEnd = endPorts.filter((p) => p.side !== primary.endPort.side);
          if (altEnd.length) {
            const alt2 = runVisibilityAStar(e, startPorts, altEnd, myNormLabel);
            if (alt2) {
              const ev2 = evaluateCandidateRoute(
                e,
                alt2.startPort.pt,
                alt2.endPort.pt,
                alt2.points,
                styleBase,
                labelText,
                myNormLabel,
              );
              if (ev2) candidateEvalPool.push({ ...ev2, sp: alt2.startPort, ep: alt2.endPort });
            }
          }
        }
      }
    }

    if (
      !candidateEvalPool.some((c) =>
        hasCleanStubs(
          { x: c.route[0].x, y: c.route[0].y },
          { x: c.route.at(-1).x, y: c.route.at(-1).y },
          routeSide(c.exitSide, e.from, edgePath[0]),
          routeSide(c.entrySide, e.to, edgePath.at(-1)),
          c.points,
          MIN_STUB,
        ),
      )
    ) {
      const relaxed = runVisibilityAStar(e, startPorts, endPorts, myNormLabel, 8);
      if (relaxed) {
        const ev = evaluateCandidateRoute(
          e,
          relaxed.startPort.pt,
          relaxed.endPort.pt,
          relaxed.points,
          styleBase,
          labelText,
          myNormLabel,
        );
        if (ev) candidateEvalPool.push({ ...ev, sp: relaxed.startPort, ep: relaxed.endPort });
      }
    }

    if (!candidateEvalPool.length && paths.has(e.id)) throw new RouteConflict(e, paths.get(e.id).path);
    if (!candidateEvalPool.length) {
      // Emergency fallback using default port center
      const sp = portCoord(s, centreOf(t).x >= centreOf(s).x ? 'right' : 'left', 0.5);
      const ep = portCoord(t, centreOf(t).x >= centreOf(s).x ? 'left' : 'right', 0.5);
      const ev = evaluateCandidateRoute(e, sp, ep, [], styleBase, labelText, myNormLabel);
      if (ev)
        candidateEvalPool.push({
          ...ev,
          sp: { side: ev.exitSide, coord: sp.y },
          ep: { side: ev.entrySide, coord: ep.y },
        });
    }

    candidateEvalPool.sort((a, b) => a.score - b.score);
    let best = candidateEvalPool[0];
    let bestGeomX = 0;
    let bestLabelBox = null;

    if (best && labelText) {
      const topK = candidateEvalPool.slice(0, Math.min(8, candidateEvalPool.length));
      let bestJointScore = Infinity;
      for (const cand of topK) {
        const lbl = scoreLabelOnRoute(e, cand.route, styleBase, labelText, chosenRoutes, placedLabels);
        const joint = cand.score + Math.min(lbl.bestLabelScore, 14000) * 0.35;
        if (joint < bestJointScore) {
          bestJointScore = joint;
          best = cand;
          bestGeomX = lbl.bestGeomX;
          bestLabelBox = lbl.labelBox;
        }
      }
    }
    if (!best) continue;

    // Reserve committed ports on source & target
    const sKey = `${e.from}|${best.exitSide}`;
    if (!usedSidePorts.has(sKey)) usedSidePorts.set(sKey, []);
    usedSidePorts.get(sKey).push({
      coord:
        best.sp?.coord ?? (best.exitSide === 'left' || best.exitSide === 'right' ? best.route[0].y : best.route[0].x),
      edgeId: e.id,
    });

    const tKey = `${e.to}|${best.entrySide}`;
    if (!usedSidePorts.has(tKey)) usedSidePorts.set(tKey, []);
    usedSidePorts.get(tKey).push({
      coord:
        best.ep?.coord ??
        (best.entrySide === 'left' || best.entrySide === 'right' ? best.route.at(-1).y : best.route.at(-1).x),
      edgeId: e.id,
    });

    if (bestLabelBox) placedLabels.push(bestLabelBox);

    chosenRoutes.push({
      id: e.id,
      edge: e,
      from: e.from,
      to: e.to,
      kind: e.kind,
      label: labelText,
      styleBase,
      normLabel: myNormLabel,
      exitX: best.exitX,
      exitY: best.exitY,
      entryX: best.entryX,
      entryY: best.entryY,
      points: best.points,
      route: best.route,
      geomX: bestGeomX,
      labelBox: bestLabelBox,
    });
  }

  // Revisit conflicted connectors against all committed routes, without letting a
  // lower crossing count buy new detours, boundary violations or same-side crossings.
  const conflictCounts = new Map();
  for (let i = 0; i < chosenRoutes.length; i++) {
    const a = chosenRoutes[i];
    for (let j = i + 1; j < chosenRoutes.length; j++) {
      const b = chosenRoutes[j];
      if (!routeContact(a.route, b.route).crossed) continue;
      conflictCounts.set(a, (conflictCounts.get(a) ?? 0) + 1);
      conflictCounts.set(b, (conflictCounts.get(b) ?? 0) + 1);
    }
  }
  const queue = [...conflictCounts.keys()].sort((a, b) => conflictCounts.get(b) - conflictCounts.get(a));
  const routeLength = (route) => segments(route).reduce((len, [p, q]) => len + Math.hypot(p.x - q.x, p.y - q.y), 0);
  const portKey = (r, source) => {
    const side = source ? sideOf(r.exitX, r.exitY) : sideOf(r.entryX, r.entryY);
    return `${source ? r.from : r.to}|${side}`;
  };
  const releasePort = (r, source) => {
    const ports = usedSidePorts.get(portKey(r, source));
    const idx = ports?.findIndex((port) => port.edgeId === r.id) ?? -1;
    return idx === -1 ? null : ports.splice(idx, 1)[0];
  };
  const reservePort = (r, source, previous) => {
    const key = portKey(r, source);
    const side = source ? sideOf(r.exitX, r.exitY) : sideOf(r.entryX, r.entryY);
    const point = source ? r.route[0] : r.route.at(-1);
    const coord = side === 'left' || side === 'right' ? point.y : point.x;
    if (!usedSidePorts.has(key)) usedSidePorts.set(key, []);
    usedSidePorts.get(key).push(previous ?? { coord, edgeId: r.id });
  };
  for (const r of queue.slice(0, 8)) {
    const index = chosenRoutes.indexOf(r);
    const earlier = new Map();
    let crossings = 0;
    for (const other of chosenRoutes) {
      if (other === r) continue;
      const contact = routeContact(r.route, other.route);
      earlier.set(other, contact);
      if (contact.crossed) crossings++;
    }
    if (!crossings) continue;

    const e = r.edge;
    const labelIndex = placedLabels.indexOf(r.labelBox);
    if (labelIndex !== -1) placedLabels.splice(labelIndex, 1);
    chosenRoutes.splice(index, 1);
    const priorSource = releasePort(r, true);
    const priorTarget = releasePort(r, false);
    const track = trackInfo.get(r.id);
    const repairPath = paths.get(r.id)?.path ?? zones.directPath(r);
    const start = buildPortCandidates(r.from, r.to, true, outSideSlot.get(r.id), track, repairPath[0]);
    const end = buildPortCandidates(r.to, r.from, false, inSideSlot.get(r.id), track, repairPath.at(-1));
    const alternate = runVisibilityAStar(e, start, end, r.normLabel, MIN_STUB, true);
    const proposal = alternate
      ? evaluateCandidateRoute(
          e,
          alternate.startPort.pt,
          alternate.endPort.pt,
          alternate.points,
          r.styleBase,
          r.label,
          r.normLabel,
        )
      : null;
    let accepted = false;
    if (proposal) {
      const { route, points } = proposal;
      const length = routeLength(route);
      const oldLength = routeLength(r.route);
      const [p, q] = [route[0], route.at(-1)];
      const dx = Math.abs(p.x - q.x);
      const dy = Math.abs(p.y - q.y);
      const oldSegments = segments(r.route);
      const nextSegments = segments(route);
      let nextCrossings = 0;
      let newConflict = false;
      for (const other of chosenRoutes) {
        const { crossed, shared } = routeContact(route, other.route);
        const prev = earlier.get(other);
        if (crossed) nextCrossings++;
        if (
          shared > Math.max(10, prev.shared) ||
          (crossed && sharesSideWith(r, proposal.exitSide, proposal.entrySide, other))
        )
          newConflict = true;
      }
      if (
        !newConflict &&
        nextCrossings < crossings &&
        points.length <= Math.max(3, r.points.length) &&
        length <= oldLength + 80 &&
        (length <= dx + dy + 80 || (route.length <= 4 && Math.min(dx, dy) >= 10)) &&
        hasCleanStubs(
          p,
          q,
          routeSide(proposal.exitSide, r.from, repairPath[0]),
          routeSide(proposal.entrySide, r.to, repairPath.at(-1)),
          points,
        ) &&
        !hasShortJog(route) &&
        !hasRouteObstacleHit(route, r.from, r.to) &&
        (paths.has(r.id) || countExtraBoundaryCrossings(route, r.from, r.to) === 0) &&
        countBorderGrazes(route) <= countBorderGrazes(r.route) &&
        (r.kind !== 'support' || length >= Math.min(oldLength, minimumDashLength(getStyleMap(r.styleBase)))) &&
        !placedLabels.some(
          (box) => nextSegments.some((seg) => crosses(seg, box)) && !oldSegments.some((seg) => crosses(seg, box)),
        )
      ) {
        const label = scoreLabelOnRoute(e, route, r.styleBase, r.label, chosenRoutes, placedLabels);
        const current = scoreLabelOnRoute(e, r.route, r.styleBase, r.label, chosenRoutes, placedLabels);
        if (label.bestLabelScore < Math.max(20000, current.bestLabelScore + 1)) {
          r.exitX = proposal.exitX;
          r.exitY = proposal.exitY;
          r.entryX = proposal.entryX;
          r.entryY = proposal.entryY;
          r.points = points;
          r.route = route;
          r.geomX = label.bestGeomX;
          r.labelBox = label.labelBox;
          accepted = true;
        }
      }
    }
    reservePort(r, true, accepted ? null : priorSource);
    reservePort(r, false, accepted ? null : priorTarget);
    if (r.labelBox) placedLabels.splice(Math.max(0, labelIndex), 0, r.labelBox);
    chosenRoutes.splice(index, 0, r);
  }

  // Spread parallel runs and move runs off outlines before the labels settle on the final lines.
  span('nudgeRoutes', () =>
    nudgeRoutes(chosenRoutes, { absBox, boundaryBoxes, solidIcons, textObstacles, nodeMap, boundaryIds, strict }),
  );

  // Pass 2: Global post-routing label refinement across ALL final routes.
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (let idx = 0; idx < chosenRoutes.length; idx++) {
      const r = chosenRoutes[idx];
      if (!r.label) continue;
      const otherLabels = chosenRoutes.filter((o, j) => j !== idx && o.labelBox).map((o) => o.labelBox);
      const lbl = scoreLabelOnRoute(r.edge, r.route, r.styleBase, r.label, chosenRoutes, otherLabels);
      if (lbl.bestGeomX !== r.geomX) {
        r.geomX = lbl.bestGeomX;
        changed = true;
      }
      r.labelBox = lbl.labelBox;
    }
    if (!changed) break;
  }

  return chosenRoutes.map((r) => ({
    id: r.id,
    from: r.from,
    to: r.to,
    label: r.label,
    geomX: r.geomX,
    style: `${r.styleBase}exitX=${r.exitX};exitY=${r.exitY};exitPerimeter=0;entryX=${r.entryX};entryY=${r.entryY};entryPerimeter=0;`,
    points: r.points,
    route: r.route,
    labelBox: r.labelBox,
  }));
}
