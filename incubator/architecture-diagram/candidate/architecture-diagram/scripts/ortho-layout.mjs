import { routeContact, runsCross, sharesPortSide, stepArrivesAtCrossing } from './crossings.mjs';
import { COLOR, SPACING, STYLE_PRESETS, TYPE } from './design-tokens.mjs';
import { centreOf, containsPoint, inside, overlaps, textSize } from './diagram.mjs';
import { findBestEntry } from './find-icon.mjs';
import { boundaryPlacement, CAPTION_WIDTH, FALLBACK, iconPlacement, PLAIN_BOUNDARY } from './icons.mjs';
import { crosses, edgeLabelBox, edgeRoute, minimumDashLength, segments, sideOf } from './routes.mjs';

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

function resolveNode(node, idx, entries, g) {
  const entry = findBestEntry(entries, node.vendor, node.iconTitle, false);
  const placement = entry ? iconPlacement(entry) : FALLBACK;
  const rawLabel = node.label || node.id;
  const isFallback = placement.kind === 'fallback';
  const fallbackMetrics = isFallback ? measureFallbackBox(rawLabel, placement, g) : null;
  const iconW = isFallback ? fallbackMetrics.boxW : placement.width;
  const iconH = isFallback ? fallbackMetrics.boxH : placement.height;
  const labelHtml = isFallback ? fallbackMetrics.labelHtml : formatLabel(rawLabel);
  const labelW = isFallback ? iconW : Math.max(Math.min(CAPTION_WIDTH, 120), Math.ceil(placement.width));
  const style = isFallback ? placement.style : setStyleKey(placement.style, 'labelWidth', labelW);
  const cap = isFallback ? { w: 0, h: 0 } : renderedTextSize(labelHtml, TYPE.body.size, labelW);
  const capH = cap.h > 0 ? cap.h + 4 : 0;
  const hasExplicitCol = node.col !== undefined && node.col !== null && Number.isFinite(Number(node.col));
  const hasExplicitStack =
    node.stackOrder !== undefined && node.stackOrder !== null && Number.isFinite(Number(node.stackOrder));
  return {
    ...node,
    specIndex: idx,
    lane: node.lane || 'spine',
    hasExplicitCol,
    col: hasExplicitCol ? Number(node.col) : null,
    hasExplicitStack,
    stackOrder: hasExplicitStack ? Number(node.stackOrder) : 0,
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

  if (boundary.kind === 'logical') {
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

/**
 * Stage 1: Build compound boundary hierarchy, resolve missing columns, perform
 * automatic barycenter centering for multi-column upper/lower shared hubs,
 * horizontally pack pure multi-node upper/lower zones, and apply optional
 * crossing-minimizing row ordering where stackOrder is omitted.
 */
export function buildHierarchy(spec, entries, g) {
  const rawBoundaries = spec.boundaries ?? [];
  const hasBorderNetworkSibling = rawBoundaries.some((b) => b.kind !== 'logical');
  const edges = spec.edges ?? [];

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

  const nodes = (spec.nodes ?? []).map((n, idx) => resolveNode(n, idx, entries, g));
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const rootNodes = [];
  for (const n of nodes) {
    if (n.boundary && boundaryMap.has(n.boundary)) {
      boundaryMap.get(n.boundary).childNodes.push(n);
    } else {
      n.boundary = null;
      rootNodes.push(n);
    }
  }

  // Initialize any nodes that omit `col` from connected neighbors.
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const n of nodes) {
      if (n.col !== null) continue;
      const nbrCols = [];
      for (const e of edges) {
        if (e.from === n.id && nodeMap.get(e.to)?.col !== null) nbrCols.push(nodeMap.get(e.to).col);
        else if (e.to === n.id && nodeMap.get(e.from)?.col !== null) nbrCols.push(nodeMap.get(e.from).col);
      }
      if (nbrCols.length) {
        n.col = Math.round(nbrCols.reduce((a, b) => a + b, 0) / nbrCols.length);
        changed = true;
      }
    }
    if (!changed) break;
  }
  for (const n of nodes) {
    if (n.col === null) n.col = 0;
  }

  function classify(b) {
    let hasUpper = false;
    let hasSpine = false;
    let hasLower = false;
    let minCol = Infinity;
    let maxCol = -Infinity;
    let spineMinCol = Infinity;
    let spineMaxCol = -Infinity;
    for (const n of b.childNodes) {
      if (n.lane === 'upper') hasUpper = true;
      else if (n.lane === 'lower') hasLower = true;
      else {
        hasSpine = true;
        spineMinCol = Math.min(spineMinCol, n.col);
        spineMaxCol = Math.max(spineMaxCol, n.col);
      }
      minCol = Math.min(minCol, n.col);
      maxCol = Math.max(maxCol, n.col);
    }
    for (const c of b.childBoundaries) {
      classify(c);
      hasUpper ||= c.hasUpper;
      hasSpine ||= c.hasSpine;
      hasLower ||= c.hasLower;
      minCol = Math.min(minCol, c.minCol);
      maxCol = Math.max(maxCol, c.maxCol);
      if (c.hasSpine) {
        spineMinCol = Math.min(spineMinCol, c.spineMinCol);
        spineMaxCol = Math.max(spineMaxCol, c.spineMaxCol);
      }
    }
    b.hasUpper = hasUpper;
    b.hasSpine = hasSpine;
    b.hasLower = hasLower;
    b.minCol = Number.isFinite(minCol) ? minCol : 0;
    b.maxCol = Number.isFinite(maxCol) ? maxCol : 0;
    b.spineMinCol = Number.isFinite(spineMinCol) ? spineMinCol : b.minCol;
    b.spineMaxCol = Number.isFinite(spineMaxCol) ? spineMaxCol : b.maxCol;
    b.band = hasSpine ? 'spine' : hasUpper && !hasLower ? 'upper' : hasLower && !hasUpper ? 'lower' : 'spine';
  }
  for (const b of rootBoundaries) classify(b);

  const rootOf = (bId) => {
    let cur = boundaryMap.get(bId);
    while (cur?.parent) cur = boundaryMap.get(cur.parent);
    return cur || null;
  };

  // Compute cross-column degree for every node so multi-column shared hubs can be identified.
  const crossColNeighbors = (n) => {
    const cols = [];
    for (const e of edges) {
      const otherId = e.from === n.id ? e.to : e.to === n.id ? e.from : null;
      if (!otherId) continue;
      if (nodeMap.has(otherId)) {
        const m = nodeMap.get(otherId);
        if (m.id !== n.id) cols.push({ col: m.col, lane: m.lane, dir: e.from === n.id ? 'out' : 'in' });
      } else if (boundaryMap.has(otherId)) {
        const b = boundaryMap.get(otherId);
        cols.push({
          col: Math.round((b.minCol + b.maxCol) / 2),
          lane: b.band,
          dir: e.from === n.id ? 'out' : 'in',
        });
      }
    }
    return cols;
  };

  const isMultiColHub = (n) => {
    if (n.lane !== 'upper' && n.lane !== 'lower') return false;
    const nbrs = crossColNeighbors(n);
    const distinct = new Set(nbrs.map((x) => x.col));
    return distinct.size >= 2;
  };

  // Automatic Barycenter Alignment for multi-column upper/lower shared hubs.
  const hubNodes = nodes.filter(isMultiColHub);
  for (let pass = 0; pass < 2; pass++) {
    for (const n of hubNodes) {
      const bnd = n.boundary ? boundaryMap.get(n.boundary) : null;
      // Only move a node directly if it sits inside a spine boundary, outside all boundaries,
      // or is the sole occupant of a pure upper/lower sub-boundary inside a larger parent.
      if (bnd && bnd.band !== 'spine') {
        if (!(bnd.childBoundaries.length === 0 && bnd.childNodes.length === 1 && bnd.parent)) continue;
      }

      const nbrs = crossColNeighbors(n);
      const distinctCols = [...new Set(nbrs.map((x) => x.col))].sort((a, b) => a - b);
      if (distinctCols.length < 2) continue;

      const midCol = Math.round((distinctCols[0] + distinctCols.at(-1)) / 2);
      const meanCol = Math.round(nbrs.reduce((s, x) => s + x.col, 0) / nbrs.length);
      const candidates = [...new Set([midCol, meanCol])];

      const spanMetrics = (colVal) => {
        const dists = nbrs.map((x) => Math.abs(x.col - colVal));
        const maxD = Math.max(...dists);
        const sumD = dists.reduce((a, b) => a + b, 0);
        const directVerticalCount = nbrs.filter((x) => x.col === colVal).length;
        return { maxD, sumD, directVerticalCount };
      };
      const curM = spanMetrics(n.col);

      let chosenCol = n.col;
      for (const candCol of candidates) {
        if (candCol === n.col) continue;
        // Boundary containment check: stay within spine columns of own boundary (or parent).
        const hostBnd = bnd && bnd.band !== 'spine' ? boundaryMap.get(bnd.parent) : bnd;
        if (hostBnd) {
          if (candCol < hostBnd.spineMinCol || candCol > hostBnd.spineMaxCol) continue;
        } else {
          // Unbounded root hub: do not step inside a root boundary occupying this band.
          const insideAnyRoot = rootBoundaries.some(
            (rb) =>
              (rb.band === n.lane || (rb.hasUpper && n.lane === 'upper') || (rb.hasLower && n.lane === 'lower')) &&
              candCol >= rb.minCol &&
              candCol <= rb.maxCol,
          );
          if (insideAnyRoot) continue;
        }

        // Do not collide with fixed non-hub nodes at (same root/band, lane, candCol).
        const nRoot = rootOf(n.id)?.id ?? null;
        const blocked = nodes.some((other) => {
          if (other.id === n.id || other.lane !== n.lane || other.col !== candCol) return false;
          if (isMultiColHub(other) && other.boundary === n.boundary) return false;
          const oRoot = rootOf(other.id)?.id ?? null;
          return other.boundary === n.boundary || oRoot === nRoot || other.boundary === null || n.boundary === null;
        });
        if (blocked) continue;

        const candM = spanMetrics(candCol);
        const strictlyBetter =
          candM.maxD < curM.maxD ||
          (candM.maxD === curM.maxD && candM.sumD < curM.sumD) ||
          (candM.maxD === curM.maxD &&
            candM.sumD === curM.sumD &&
            candM.directVerticalCount < curM.directVerticalCount);
        if (strictlyBetter) {
          chosenCol = candCol;
          break;
        }
      }
      if (chosenCol !== n.col) {
        n.col = chosenCol;
        n.centeredHub = true;
      } else if (curM.maxD <= Math.max(...distinctCols.map((c) => Math.abs(c - midCol)))) {
        n.centeredHub = true;
      }
    }
    for (const b of rootBoundaries) classify(b);
  }

  // Keep each root boundary's upper/lower nodes out of neighboring root boundaries' spine columns.
  for (const rb of rootBoundaries) {
    if (!rb.hasSpine) continue;
    const rightMin = Math.min(
      Infinity,
      ...rootBoundaries
        .filter((o) => o.id !== rb.id && o.hasSpine && o.spineMinCol > rb.spineMaxCol)
        .map((o) => o.spineMinCol),
    );
    const leftMax = Math.max(
      -Infinity,
      ...rootBoundaries
        .filter((o) => o.id !== rb.id && o.hasSpine && o.spineMaxCol < rb.spineMinCol)
        .map((o) => o.spineMaxCol),
    );
    const rbNodes = nodes.filter((n) => n.lane !== 'spine' && rootOf(n.boundary)?.id === rb.id);
    for (const n of rbNodes) {
      let targetCol = n.col;
      if (Number.isFinite(rightMin) && n.col >= rightMin) targetCol = Math.min(rb.spineMaxCol, rightMin - 1);
      if (Number.isFinite(leftMax) && n.col <= leftMax) targetCol = Math.max(rb.spineMinCol, leftMax + 1);
      if (targetCol === n.col) continue;
      const sameLaneAtTarget = rbNodes.filter((m) => m.id !== n.id && m.lane === n.lane && m.col === targetCol);
      const sameBoundary = sameLaneAtTarget.filter((m) => m.boundary === n.boundary);
      if (!sameLaneAtTarget.length) {
        n.col = targetCol;
      } else if (sameBoundary.length === sameLaneAtTarget.length && sameBoundary.length < 3) {
        const group = [...sameBoundary, n].sort(
          (a, b) => a.col - b.col || a.stackOrder - b.stackOrder || a.specIndex - b.specIndex,
        );
        group.forEach((m, idx) => {
          m.col = targetCol;
          m.hSlot = idx;
          m.hSlotCount = group.length;
          m.stackOrder = 0;
        });
      } else {
        n.col = targetCol;
      }
    }
  }
  for (const b of rootBoundaries) classify(b);

  // When multiple centered hubs stack at the same (boundary, lane, col), order sinks/telemetry above sources.
  const hubStacks = new Map();
  for (const n of nodes) {
    if (n.lane === 'spine') continue;
    const k = `${n.boundary ?? '__root__'}|${n.lane}|${n.col}`;
    if (!hubStacks.has(k)) hubStacks.set(k, []);
    hubStacks.get(k).push(n);
  }
  for (const arr of hubStacks.values()) {
    if (arr.length < 2) continue;
    const hasExplicitDiff = arr.some((n) => n.hasExplicitStack) && new Set(arr.map((n) => n.stackOrder)).size > 1;
    if (hasExplicitDiff) continue;
    const scoreTop = (n) => {
      const inSpine = edges.filter((e) => e.to === n.id && nodeMap.get(e.from)?.lane === 'spine').length;
      const outSpine = edges.filter((e) => e.from === n.id && nodeMap.get(e.to)?.lane === 'spine').length;
      // More incoming edges from spine (telemetry/monitoring sinks) sit higher (smaller stackOrder).
      return outSpine - inSpine;
    };
    arr.sort((a, b) => scoreTop(a) - scoreTop(b) || a.specIndex - b.specIndex);
    arr.forEach((n, idx) => {
      n.stackOrder = idx;
    });
  }

  // Pack 2-4 child nodes inside pure upper/lower boundaries horizontally side-by-side.
  for (const band of ['upper', 'lower']) {
    const pureBounds = boundaries.filter(
      (b) => b.band === band && b.childBoundaries.length === 0 && b.childNodes.length >= 2 && b.childNodes.length <= 4,
    );
    const pureSet = new Set(pureBounds.map((b) => b.id));
    const fixedCols = new Set(nodes.filter((n) => n.lane === band && !pureSet.has(n.boundary)).map((n) => n.col));
    for (const b of pureBounds) {
      const distinctCols = new Set(b.childNodes.map((n) => n.col));
      if (distinctCols.size >= b.childNodes.length) {
        for (const c of distinctCols) fixedCols.add(c);
        continue;
      }
      const sorted = [...b.childNodes].sort((a, c) => a.col - c.col || a.stackOrder - c.stackOrder);
      const startCol = sorted[0].col;
      const targetCols = sorted.map((_, idx) => startCol + idx);
      const conflict = targetCols.some((c) => fixedCols.has(c));
      if (!conflict) {
        sorted.forEach((n, idx) => {
          n.col = targetCols[idx];
          n.stackOrder = 0;
          fixedCols.add(n.col);
        });
      } else {
        sorted.forEach((n, idx) => {
          n.hSlot = idx;
          n.hSlotCount = sorted.length;
          n.stackOrder = 0;
        });
        fixedCols.add(startCol);
      }
    }
  }

  // Crossing-minimizing vertical ordering for spine stacks (2-pass barycenter + adjacent-exchange polish).
  // Respects explicit stackOrder as initial seed / tie-breaker when crossing counts are equal.
  const spineStacks = new Map();
  for (const n of nodes) {
    if (n.lane !== 'spine') continue;
    const k = `${n.boundary ?? '__root__'}|${n.col}`;
    if (!spineStacks.has(k)) spineStacks.set(k, []);
    spineStacks.get(k).push(n);
  }
  const spineCols = [...new Set(nodes.filter((n) => n.lane === 'spine').map((n) => n.col))].sort((a, b) => a - b);
  const stacksByCol = new Map(spineCols.map((c) => [c, []]));
  for (const arr of spineStacks.values()) {
    arr.sort(
      (a, b) =>
        (a.hasExplicitStack ? a.stackOrder : a.specIndex) - (b.hasExplicitStack ? b.stackOrder : b.specIndex) ||
        a.specIndex - b.specIndex,
    );
    arr.forEach((n, idx) => {
      n.stackOrder = idx;
      n._seedOrder = idx;
    });
    if (arr.length >= 2) stacksByCol.get(arr[0].col).push(arr);
  }

  const crossColSpineEdges = [];
  const sameColSpineEdges = [];
  const spineUpperLinks = new Map();
  const spineLowerLinks = new Map();
  const columnRanks = new Map(
    [...new Set(nodes.map((n) => n.col))].sort((a, b) => a - b).map((col, rank) => [col, rank]),
  );
  for (const e of edges) {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) continue;
    if (a.lane === 'spine' && b.lane === 'spine' && a.id !== b.id) {
      if (a.col !== b.col) {
        const [left, right] = a.col < b.col ? [a, b] : [b, a];
        crossColSpineEdges.push({ left, right, start: columnRanks.get(left.col), end: columnRanks.get(right.col) });
      } else if (a.boundary === b.boundary) {
        sameColSpineEdges.push({ from: a, to: b });
      }
    } else if (a.lane === 'spine' && b.lane !== 'spine') {
      const m = b.lane === 'upper' ? spineUpperLinks : spineLowerLinks;
      m.set(a.id, (m.get(a.id) || 0) + 1);
    } else if (b.lane === 'spine' && a.lane !== 'spine') {
      const m = a.lane === 'upper' ? spineUpperLinks : spineLowerLinks;
      m.set(b.id, (m.get(b.id) || 0) + 1);
    }
  }
  const crossLaneBias = (n) => (spineLowerLinks.get(n.id) || 0) - (spineUpperLinks.get(n.id) || 0);

  const rowAtColumn = ({ left, right, start, end }, col) => {
    if (col === start) return left.stackOrder;
    if (col === end) return right.stackOrder;
    return left.stackOrder + ((right.stackOrder - left.stackOrder) * (col - start)) / (end - start);
  };

  const countEdgeCrossings = (edgeList) => {
    let cross = 0;
    for (let i = 0; i < edgeList.length; i++) {
      const e1 = edgeList[i];
      for (let j = i + 1; j < edgeList.length; j++) {
        const e2 = edgeList[j];
        const cA = Math.max(e1.start, e2.start);
        const cB = Math.min(e1.end, e2.end);
        if (cA >= cB) continue;
        if (e1.start === e2.start && e1.end === e2.end) {
          if ((e1.left.stackOrder - e2.left.stackOrder) * (e1.right.stackOrder - e2.right.stackOrder) < 0) cross++;
          continue;
        }
        // Compare both links at the same columns, not at their own (possibly different) ends.
        const dA = rowAtColumn(e1, cA) - rowAtColumn(e2, cA);
        const dB = rowAtColumn(e1, cB) - rowAtColumn(e2, cB);
        if (dA * dB < -1e-6) cross++;
      }
    }
    return cross;
  };

  const evaluateSpineOrder = (colFilter = null) => {
    const activeCrossEdges = colFilter
      ? crossColSpineEdges.filter((e) => colFilter(e.left.col) && colFilter(e.right.col))
      : crossColSpineEdges;
    const crossings = countEdgeCrossings(activeCrossEdges);
    let skips = 0;
    let reverse = 0;
    for (const { from, to } of sameColSpineEdges) {
      if (colFilter && !colFilter(from.col)) continue;
      const diff = Math.abs(from.stackOrder - to.stackOrder);
      if (diff > 1) skips += diff - 1;
      if (from.stackOrder > to.stackOrder) reverse++;
    }
    let span = 0;
    for (const e of activeCrossEdges) span += Math.abs(e.left.stackOrder - e.right.stackOrder);
    let lanePen = 0;
    let seedPen = 0;
    for (const arr of spineStacks.values()) {
      for (const n of arr) {
        const b = crossLaneBias(n);
        if (b < 0) lanePen += n.stackOrder * 0.05;
        else if (b > 0) lanePen -= n.stackOrder * 0.05;
        if (n.stackOrder !== n._seedOrder) seedPen += 0.001;
      }
    }
    return crossings * 1000 + skips * 500 + reverse * 40 + span * 2 + lanePen + seedPen;
  };

  const applyStackOrder = (ordered) => {
    ordered.forEach((n, idx) => {
      n.stackOrder = idx;
    });
  };

  // 2-pass directional barycenter sweeps (L->R, R->L).
  for (let pass = 0; pass < 2; pass++) {
    for (const dir of ['L2R', 'R2L']) {
      const colSeq = dir === 'L2R' ? spineCols : [...spineCols].reverse();
      for (const c of colSeq) {
        for (const arr of stacksByCol.get(c) || []) {
          const prevOrder = [...arr].sort((a, b) => a.stackOrder - b.stackOrder);
          const colFilter = pass === 0 && dir === 'L2R' ? (colVal) => colVal <= c : null;
          const prevScore = evaluateSpineOrder(colFilter);
          const baryVal = (n) => {
            const sideOrders = [];
            const allOrders = [];
            for (const e of crossColSpineEdges) {
              const other = e.left.id === n.id ? e.right : e.right.id === n.id ? e.left : null;
              if (!other) continue;
              allOrders.push(other.stackOrder);
              if ((dir === 'L2R' && other.col < c) || (dir === 'R2L' && other.col > c)) {
                sideOrders.push(other.stackOrder);
              }
            }
            const used = sideOrders.length ? sideOrders : allOrders;
            if (used.length) return used.reduce((s, x) => s + x, 0) / used.length;
            const bias = crossLaneBias(n);
            if (bias < 0) return -1;
            if (bias > 0) return arr.length + 1;
            return n.stackOrder;
          };
          const cand = [...prevOrder].sort(
            (a, b) => baryVal(a) - baryVal(b) || crossLaneBias(a) - crossLaneBias(b) || a._seedOrder - b._seedOrder,
          );
          applyStackOrder(cand);
          if (evaluateSpineOrder(colFilter) >= prevScore - 1e-6) {
            applyStackOrder(prevOrder);
          }
        }
      }
    }
  }

  // Global adjacent-exchange local search to eliminate any remaining crossings.
  for (let round = 0; round < 4; round++) {
    let improved = false;
    for (const arr of spineStacks.values()) {
      if (arr.length < 2) continue;
      arr.sort((a, b) => a.stackOrder - b.stackOrder);
      for (let i = 0; i < arr.length - 1; i++) {
        const curScore = evaluateSpineOrder();
        [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
        applyStackOrder(arr);
        if (evaluateSpineOrder() < curScore - 1e-6) {
          improved = true;
        } else {
          [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
          applyStackOrder(arr);
        }
      }
    }
    if (!improved) break;
  }

  for (const b of rootBoundaries) classify(b);
  for (const b of boundaries) computeBoundaryTitleMetrics(b, b.rawLabel, g);

  const postOrder = [];
  const visit = (b) => {
    for (const c of b.childBoundaries) visit(c);
    postOrder.push(b);
  };
  for (const b of rootBoundaries) visit(b);

  return { boundaries, boundaryMap, rootBoundaries, nodes, rootNodes, postOrder, hasBorderNetworkSibling };
}

/**
 * Stage 1 & Stage 2: Lay out vertical band rails, demand-driven horizontal/vertical
 * corridor gutters, concentric boundary margins (>= 16px), sibling/root gutters (>= 24px),
 * shared horizontal & vertical alignment rails, and compact within <= 1400px.
 */
export function layoutDiagram(spec, hierarchy, g) {
  const { boundaries, boundaryMap, rootBoundaries, nodes, rootNodes, postOrder } = hierarchy;
  const cols = [...new Set(nodes.map((n) => n.col))].sort((a, b) => a - b);
  if (!cols.length) cols.push(0);

  const edges = spec.edges ?? [];
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const lowerSupportNeighbors = new Map();
  const fixedSide = new Set();
  const recordSupportNeighbor = (outside, inside, kind) => {
    if (!outside || outside.boundary || outside.lane !== 'spine' || fixedSide.has(outside.id)) return;
    if (kind !== 'support' || !inside?.boundary || inside.lane !== 'lower') {
      fixedSide.add(outside.id);
      lowerSupportNeighbors.delete(outside.id);
      return;
    }
    if (!lowerSupportNeighbors.has(outside.id)) lowerSupportNeighbors.set(outside.id, new Set());
    lowerSupportNeighbors.get(outside.id).add(inside);
  };
  for (const { from, to, kind } of edges) {
    const a = nodeById.get(from);
    const b = nodeById.get(to);
    recordSupportNeighbor(a, b, kind);
    recordSupportNeighbor(b, a, kind);
  }
  const dashClearance = lowerSupportNeighbors.size ? minimumDashLength(getStyleMap(STYLE_PRESETS.connectorDashed)) : 0;
  const PAD_BOT = g.ceil(16);

  // Measure vertical corridor demand between spine rows and across bands.
  const upperNodes = nodes.filter((n) => n.lane === 'upper');
  const spineNodes = nodes.filter((n) => n.lane === 'spine');
  const lowerNodes = nodes.filter((n) => n.lane === 'lower');

  const upperHolders = boundaries.filter(
    (b) => b.band === 'upper' || (b.band === 'spine' && b.childNodes.some((n) => n.lane === 'upper')),
  );
  // Boundaries whose top outline sits directly above spine nodes (no upper nodes inside them).
  const pureSpineHolders = boundaries.filter((b) => b.hasSpine && !b.hasUpper);
  const sharedSpineHolders = pureSpineHolders.filter((b) => b.parent || b.childNodes.length > 1 || b.padTop <= 48);
  const lowerHolders = boundaries.filter((b) => b.band === 'lower');

  const maxUpperPadTop = upperHolders.length ? Math.max(...upperHolders.map((b) => b.padTop)) : 48;
  const maxSpinePadTop = sharedSpineHolders.length
    ? Math.max(...sharedSpineHolders.map((b) => b.padTop))
    : pureSpineHolders.length
      ? Math.max(...pureSpineHolders.map((b) => b.padTop))
      : 0;
  const maxLowerPadTop = lowerHolders.length ? Math.max(...lowerHolders.map((b) => b.padTop)) : 0;

  // Estimate horizontal track demand between spine rows (e.g., cross-col edges jumping across rows).
  const rowTraffic = new Map();
  for (const e of edges) {
    const a = nodeById.get(e.from);
    const b = nodeById.get(e.to);
    if (!a || !b || a.lane !== 'spine' || b.lane !== 'spine') continue;
    if (Math.abs(a.col - b.col) >= 2 && a.stackOrder !== b.stackOrder) {
      // Skip edges whose right/left end can align via a clear horizontal corridor in Step A.
      const rightN = a.col < b.col ? b : a;
      const sameColRight = spineNodes.filter((n) => n.col === rightN.col && n.boundary === rightN.boundary);
      const rightIsBottom =
        sameColRight.length && Math.max(...sameColRight.map((n) => n.stackOrder)) === rightN.stackOrder;
      if (e.kind === 'main' && rightIsBottom) continue;
      const rKey = Math.min(a.stackOrder, b.stackOrder);
      rowTraffic.set(rKey, (rowTraffic.get(rKey) || 0) + 1);
    }
  }

  let upperSpineTraffic = 0;
  let spineLowerTraffic = 0;
  let hasLowerSameColDashed = false;
  let hasUpperSameColDashed = false;
  for (const e of edges) {
    const src = nodeById.get(e.from) || boundaryMap.get(e.from);
    const dst = nodeById.get(e.to) || boundaryMap.get(e.to);
    if (!src || !dst) continue;
    const srcLane = 'lane' in src ? src.lane : src.band;
    const dstLane = 'lane' in dst ? dst.lane : dst.band;
    const srcCol = 'col' in src ? src.col : Math.round((src.minCol + src.maxCol) / 2);
    const dstCol = 'col' in dst ? dst.col : Math.round((dst.minCol + dst.maxCol) / 2);
    const sameOrInSpan =
      'col' in dst ? srcCol === dstCol : 'minCol' in dst && srcCol >= dst.minCol && srcCol <= dst.maxCol;
    if ((srcLane === 'upper' && dstLane === 'spine') || (dstLane === 'upper' && srcLane === 'spine')) {
      if (srcCol !== dstCol) upperSpineTraffic++;
      if (e.kind === 'support' && sameOrInSpan) hasUpperSameColDashed = true;
    } else if ((srcLane === 'lower' && dstLane === 'spine') || (dstLane === 'lower' && srcLane === 'spine')) {
      if (srcCol !== dstCol) spineLowerTraffic++;
      if (e.kind === 'support' && sameOrInSpan) hasLowerSameColDashed = true;
    }
  }

  const hasTopBypass = edges.some((e) => {
    const a = nodeById.get(e.from);
    const b = nodeById.get(e.to) || boundaryMap.get(e.to);
    if (!a || !b) return false;
    const bCol = 'col' in b ? b.col : b.minCol;
    return a.lane === 'upper' && Math.abs(a.col - bCol) >= 3;
  });

  const boundaryOrder = new Map(boundaries.map((b, idx) => [b.id, idx]));
  const boundaryDepth = new Map();
  for (const b of boundaries) {
    let d = 1;
    let cur = b;
    while (cur?.parent) {
      d++;
      cur = boundaryMap.get(cur.parent);
    }
    boundaryDepth.set(b.id, d);
  }

  const placeLaneStacks = (laneNodes, startIconY, extraRowTraffic = null) => {
    if (!laneNodes.length) return startIconY;
    const laneName = laneNodes[0]?.lane || 'spine';
    const byCol = new Map();
    for (const n of laneNodes) {
      if (!byCol.has(n.col)) byCol.set(n.col, new Map());
      const colMap = byCol.get(n.col);
      const bKey = n.boundary ?? '__root__';
      if (!colMap.has(bKey)) colMap.set(bKey, new Map());
      const bMap = colMap.get(bKey);
      const slot = n.hSlotCount > 1 ? n.hSlot : 0;
      if (!bMap.has(slot)) bMap.set(slot, []);
      bMap.get(slot).push(n);
    }

    const bRank = (bKey) => {
      if (bKey === '__root__') {
        return laneName === 'upper' ? [-1, 0] : [999, 0];
      }
      const depth = boundaryDepth.get(bKey) || 1;
      const order = boundaryOrder.get(bKey) ?? 0;
      if (laneName === 'upper') return [depth, order];
      if (laneName === 'lower') return [-depth, order];
      return [order, -depth];
    };

    const byStack = new Map();
    const rows = [];
    for (const [colVal, colMap] of byCol) {
      const sortedBounds = [...colMap.keys()].sort((a, b) => {
        const ra = bRank(a);
        const rb = bRank(b);
        return ra[0] - rb[0] || ra[1] - rb[1];
      });
      let rowOffset = 0;
      for (const bKey of sortedBounds) {
        const slotMap = colMap.get(bKey);
        let maxLen = 0;
        for (const [slot, arr] of slotMap) {
          arr.sort((a, b) => a.stackOrder - b.stackOrder);
          maxLen = Math.max(maxLen, arr.length);
          const stackKey = `${bKey}|${colVal}${arr.some((x) => x.hSlotCount > 1) ? `|h${slot}` : ''}`;
          byStack.set(stackKey, { arr, rowOffset });
          arr.forEach((n, idx) => {
            const r = rowOffset + idx;
            while (rows.length <= r) rows.push([]);
            rows[r].push(n);
          });
        }
        rowOffset += maxLen;
      }
    }

    const maxRowCount = rows.length;
    let curTop = startIconY;
    for (let row = 0; row < maxRowCount; row++) {
      const rowNodes = rows[row];
      const maxIconH = Math.max(...rowNodes.map((n) => n.iconH), 72);
      const centerY = curTop + maxIconH / 2;
      let maxBot = curTop + 72;
      for (const n of rowNodes) {
        n.absY = g.snap(centerY - n.iconH / 2);
        // Only let nodes whose stack continues below (or share column with next row) push the next row down.
        const slotTag = n.hSlotCount > 1 ? `|h${n.hSlot}` : '';
        const stackEntry = byStack.get(`${n.boundary ?? '__root__'}|${n.col}${slotTag}`);
        const hasMoreInStack = stackEntry ? stackEntry.rowOffset + stackEntry.arr.length > row + 1 : false;
        const hasNeighborColMore = [...byStack.values()].some(
          (entry) => entry.rowOffset + entry.arr.length > row + 1 && Math.abs(entry.arr[0].col - n.col) <= 1,
        );
        if (hasMoreInStack || hasNeighborColMore || row === maxRowCount - 1) {
          maxBot = Math.max(maxBot, n.absY + n.totalH);
        } else {
          maxBot = Math.max(maxBot, n.absY + n.iconH);
        }
      }
      const demand = extraRowTraffic ? extraRowTraffic.get(row) || 0 : 0;
      const stackGap = g.ceil(Math.max(16, 16 + Math.min(2, demand) * 12));
      curTop = g.ceil(maxBot + stackGap);
    }
    return laneNodes.length ? g.ceil(Math.max(...laneNodes.map((n) => n.absY + n.totalH))) : startIconY;
  };

  const maxBoundaryNestingDepth = (b) => {
    let d = 0;
    let cur = b;
    while (cur?.childBoundaries?.length) {
      d++;
      cur = cur.childBoundaries[0];
    }
    return d;
  };
  const maxWrapperBotPad = rootBoundaries.length
    ? Math.max(...rootBoundaries.map((b) => maxBoundaryNestingDepth(b) * PAD_BOT), PAD_BOT)
    : 0;
  const upperLaneGap = g.ceil(
    Math.max(
      hasUpperSameColDashed && !upperHolders.some((b) => b.hasSpine) ? 64 : 40,
      20 + Math.min(3, Math.ceil(upperSpineTraffic / 2)) * 14,
    ),
  );
  const lowerLaneGap = g.ceil(
    Math.max(
      hasLowerSameColDashed ? 80 + maxWrapperBotPad : 40,
      24 + Math.min(3, Math.ceil(spineLowerTraffic / 2)) * 14,
    ),
  );

  let upperBoxTop = 144;
  let upperBandBottom = 144;
  let spineBoxTop = 144;

  if (upperNodes.length) {
    const upperIconY = g.ceil(200);
    upperBoxTop = g.floor(upperIconY - maxUpperPadTop);
    const upperNodesBot = placeLaneStacks(upperNodes, upperIconY);
    upperBandBottom = g.ceil(upperNodesBot + PAD_BOT);
    spineBoxTop = g.ceil(upperBandBottom + upperLaneGap);
  }

  const spineIconY = g.ceil(spineBoxTop + maxSpinePadTop);
  let spineNodesBot = spineNodes.length ? placeLaneStacks(spineNodes, spineIconY, rowTraffic) : spineIconY + 72;

  // Brandes-Kopf Step A: Open clear horizontal corridors for cross-column spine skip-edges
  // whose straight path is blocked by intermediate-column nodes (e.g. Checkout -> Aurora past Catalog).
  const activeSkipCorridors = [];
  const spineByStack = new Map();
  for (const n of spineNodes) {
    const k = `${n.boundary ?? '__root__'}|${n.col}`;
    if (!spineByStack.has(k)) spineByStack.set(k, []);
    spineByStack.get(k).push(n);
  }
  for (const arr of spineByStack.values()) arr.sort((a, b) => a.stackOrder - b.stackOrder);

  const hasAlignedSpineNbr = (n, side = 'any') =>
    edges.some((ed) => {
      const oId = ed.from === n.id ? ed.to : ed.to === n.id ? ed.from : null;
      const m = oId ? nodeById.get(oId) : null;
      if (m?.lane !== 'spine' || m.col === n.col) return false;
      if (side === 'adjacent' && Math.abs(m.col - n.col) !== 1) return false;
      if (side === 'left' && m.col > n.col) return false;
      if (side === 'right' && m.col < n.col) return false;
      return Math.abs(n.absY + n.iconH / 2 - (m.absY + m.iconH / 2)) <= 8;
    });

  const shiftStackFrom = (colVal, skipNode, minTop) => {
    const colArr = spineNodes
      .filter(
        (n) =>
          n.col === colVal &&
          n.id !== skipNode.id &&
          ((n.boundary === skipNode.boundary && n.stackOrder > skipNode.stackOrder) ||
            (n.boundary !== skipNode.boundary && n.absY >= skipNode.absY)),
      )
      .sort((a, b) => a.absY - b.absY || a.stackOrder - b.stackOrder);
    let cursor = minTop;
    for (const m of colArr) {
      if (m.absY < cursor) {
        m.absY = g.ceil(cursor);
      }
      cursor = m.absY + m.totalH + 16;
    }
  };

  for (const e of edges) {
    if (e.kind !== 'main') continue;
    const u = nodeById.get(e.from);
    const v = nodeById.get(e.to);
    if (!u || !v || u.lane !== 'spine' || v.lane !== 'spine' || Math.abs(u.col - v.col) < 2) continue;
    const [leftN, rightN] = u.col < v.col ? [u, v] : [v, u];
    const cyL = leftN.absY + leftN.iconH / 2;
    const cyR = rightN.absY + rightN.iconH / 2;
    const midNodes = spineNodes.filter((w) => w.col > leftN.col && w.col < rightN.col);
    const alreadyClear =
      Math.abs(cyL - cyR) <= 8 && !midNodes.some((w) => cyL >= w.absY - 8 && cyL <= w.absY + w.totalH + 8);
    if (alreadyClear) {
      activeSkipCorridors.push({ minCol: leftN.col, maxCol: rightN.col, y: (cyL + cyR) / 2 });
      continue;
    }
    if (hasAlignedSpineNbr(leftN, 'adjacent')) continue;
    const rightStack = spineByStack.get(`${rightN.boundary ?? '__root__'}|${rightN.col}`) || [];
    const rightIsBottom = rightStack.length && rightStack.at(-1).id === rightN.id;
    if (!rightIsBottom && hasAlignedSpineNbr(rightN, 'adjacent')) continue;

    const minRow = Math.min(leftN.stackOrder, rightN.stackOrder);
    const maxRow = Math.max(leftN.stackOrder, rightN.stackOrder);
    const blockers = midNodes.filter((w) => w.stackOrder >= minRow && w.stackOrder <= maxRow);
    if (!blockers.length) continue;
    const lastBlocker = blockers.reduce((best, w) => (w.absY + w.totalH > best.absY + best.totalH ? w : best));
    const corridorTop = g.ceil(lastBlocker.absY + lastBlocker.totalH + 16);
    const maxIconH = Math.max(leftN.iconH, rightN.iconH);
    const targetCy = corridorTop + maxIconH / 2;
    const newLeftY = g.snap(targetCy - leftN.iconH / 2);
    const newRightY = g.snap(targetCy - rightN.iconH / 2);
    if (newLeftY < leftN.absY || newRightY < rightN.absY) continue;

    leftN.absY = newLeftY;
    rightN.absY = newRightY;
    const corridorBot = g.ceil(Math.max(newLeftY + leftN.totalH, newRightY + rightN.totalH) + 16);
    shiftStackFrom(leftN.col, leftN, corridorBot);
    shiftStackFrom(rightN.col, rightN, corridorBot);
    for (const cMid of new Set(blockers.map((w) => w.col))) {
      const colBlockers = blockers.filter((w) => w.col === cMid);
      const lastColBlocker = colBlockers.reduce((a, b) => (a.stackOrder > b.stackOrder ? a : b));
      shiftStackFrom(cMid, lastColBlocker, corridorBot);
    }
    activeSkipCorridors.push({ minCol: leftN.col, maxCol: rightN.col, y: targetCy });
  }

  const isLockedSkipEndpoint = (n) =>
    activeSkipCorridors.some(
      (cor) => (cor.minCol === n.col || cor.maxCol === n.col) && Math.abs(n.absY + n.iconH / 2 - cor.y) <= 8,
    );

  // L2 Quadratic Centering (variance minimization): center any multi-neighbor spine hub
  // (>= 2 distinct same-side neighbors in an adjacent column) at the mean Y of those neighbors,
  // shifting lower stack siblings cleanly and propagating along any unbranched opposite-side spine.
  const spineColPos = new Map(cols.map((c, idx) => [c, idx]));
  const adjSideNeighbors = (node) => {
    const left = new Map();
    const right = new Map();
    const nIdx = spineColPos.get(node.col);
    for (const ed of edges) {
      const oId = ed.from === node.id ? ed.to : ed.to === node.id ? ed.from : null;
      const m = oId ? nodeById.get(oId) : null;
      if (m?.lane !== 'spine') continue;
      const mIdx = spineColPos.get(m.col);
      if (mIdx === nIdx - 1) left.set(m.id, m);
      else if (mIdx === nIdx + 1) right.set(m.id, m);
    }
    return { left, right };
  };

  const planSpineColumnShift = (node, destY) => {
    if (destY < spineIconY) return null;
    const sameColOther = spineNodes.filter((o) => o.id !== node.id && o.col === node.col);
    for (const o of sameColOther) {
      if (o.boundary === node.boundary && o.stackOrder < node.stackOrder) {
        if (o.absY + o.totalH + 16 > destY) return null;
      }
    }
    const hitsCorridor = (nCheck, yCheck) =>
      activeSkipCorridors.some(
        (cor) =>
          nCheck.col > cor.minCol &&
          nCheck.col < cor.maxCol &&
          yCheck - 10 <= cor.y &&
          cor.y <= yCheck + nCheck.totalH + 10,
      );
    if (hitsCorridor(node, destY)) return null;

    const updates = [{ node, newY: destY }];
    const below = sameColOther
      .filter((o) => o.boundary === node.boundary && o.stackOrder > node.stackOrder)
      .sort((a, b) => a.stackOrder - b.stackOrder);
    if (destY > node.absY) {
      let cursor = g.ceil(destY + node.totalH + 16);
      for (const sib of below) {
        if (sib.absY < cursor) {
          if (isLockedSkipEndpoint(sib)) return null;
          const nextY = g.ceil(cursor);
          if (hitsCorridor(sib, nextY)) return null;
          updates.push({ node: sib, newY: nextY });
          cursor = nextY + sib.totalH + 16;
        } else {
          cursor = Math.max(cursor, sib.absY + sib.totalH + 16);
        }
      }
    }
    const foreignNodes = sameColOther.filter((o) => o.boundary !== node.boundary);
    for (const u of updates) {
      for (const f of foreignNodes) {
        const sep = 48;
        if (u.newY < f.absY + f.totalH + sep && f.absY < u.newY + u.node.totalH + sep) return null;
      }
    }
    return updates;
  };

  const multiHubs = spineNodes
    .map((n) => {
      const { left, right } = adjSideNeighbors(n);
      const fanDir = right.size >= left.size ? 1 : -1;
      const sideNbrs = fanDir === 1 ? [...right.values()] : [...left.values()];
      return { n, fanDir, sideNbrs };
    })
    .filter((h) => h.sideNbrs.length >= 2 && !(h.n.hSlotCount > 1) && !isLockedSkipEndpoint(h.n))
    .sort((a, b) => b.sideNbrs.length - a.sideNbrs.length || a.n.col - b.n.col || a.n.stackOrder - b.n.stackOrder);

  for (const { n, fanDir } of multiHubs) {
    const curSide = adjSideNeighbors(n);
    const activeNbrs = fanDir === 1 ? [...curSide.right.values()] : [...curSide.left.values()];
    if (activeNbrs.length < 2) continue;

    const nbrCys = activeNbrs.map((m) => m.absY + m.iconH / 2);
    const meanCy = nbrCys.reduce((s, y) => s + y, 0) / nbrCys.length;
    let targetCy = meanCy;
    let bestDist = Infinity;
    for (const mCy of nbrCys) {
      const d = Math.abs(mCy - meanCy);
      if (d <= g.size && d < bestDist) {
        bestDist = d;
        targetCy = mCy;
      }
    }
    const targetY = g.snap(targetCy - n.iconH / 2);
    if (Math.abs(targetY - n.absY) <= 2) continue;

    const hubPlan = planSpineColumnShift(n, targetY);
    if (!hubPlan) continue;

    const oldCy = n.absY + n.iconH / 2;
    const newCy = targetY + n.iconH / 2;
    const allUpdates = [...hubPlan];
    const chainDir = -fanDir;
    let cur = n;
    while (true) {
      const curNbrs = adjSideNeighbors(cur);
      const nextMap = chainDir === -1 ? curNbrs.left : curNbrs.right;
      if (nextMap.size !== 1) break;
      const [nextNode] = nextMap.values();
      if (nextNode.hSlotCount > 1 || isLockedSkipEndpoint(nextNode)) break;
      if (Math.abs(nextNode.absY + nextNode.iconH / 2 - oldCy) > 8) break;
      const nextNbrs = adjSideNeighbors(nextNode);
      const backMap = chainDir === -1 ? nextNbrs.right : nextNbrs.left;
      const fwdMap = chainDir === -1 ? nextNbrs.left : nextNbrs.right;
      if (backMap.size !== 1 || fwdMap.size > 1) break;
      const nextTargetY = g.snap(newCy - nextNode.iconH / 2);
      const nextPlan = planSpineColumnShift(nextNode, nextTargetY);
      if (!nextPlan) break;
      allUpdates.push(...nextPlan);
      cur = nextNode;
    }

    for (const u of allUpdates) u.node.absY = u.newY;
  }

  spineNodesBot = spineNodes.length ? g.ceil(Math.max(...spineNodes.map((n) => n.absY + n.totalH))) : spineIconY + 72;
  const spineBandBottom = g.ceil(spineNodesBot + PAD_BOT);

  const lowerBoxTop = g.ceil(spineBandBottom + lowerLaneGap);
  let lowerBandBottom = spineBandBottom;
  if (lowerNodes.length) {
    const lowerIconY = g.ceil(lowerBoxTop + maxLowerPadTop);
    const lowerNodesBot = placeLaneStacks(lowerNodes, lowerIconY);
    lowerBandBottom = g.ceil(lowerNodesBot + PAD_BOT);
  }

  // Brandes-Kopf Step B: General horizontal neighbor Y-alignment for unaligned spine nodes
  // and single-connection external upper/lower leaf nodes into adjacent spine rows.
  const canAlignNodeToY = (n, targetY, checkAllLanes = false) => {
    if (!checkAllLanes && n.absY < spineIconY && targetY < spineIconY) return false;
    if (n.lane === 'spine' && targetY < spineIconY) return false;
    const myTop = targetY;
    const myBot = targetY + n.totalH;
    // Preserve stack order monotonicity within same (boundary, lane, col) stack.
    const sameStack = nodes
      .filter((o) => o.id !== n.id && o.lane === n.lane && o.boundary === n.boundary && o.col === n.col)
      .sort((a, b) => a.stackOrder - b.stackOrder);
    for (const o of sameStack) {
      if (o.stackOrder < n.stackOrder && o.absY + o.totalH + 16 > myTop) return false;
      if (o.stackOrder > n.stackOrder && myBot + 16 > o.absY) return false;
    }
    // Check vertical separation against all nodes in the same column.
    for (const o of nodes) {
      if (o.id === n.id || o.col !== n.col) continue;
      if (!checkAllLanes && o.lane !== n.lane) continue;
      if (myTop < o.absY + o.totalH + 16 && o.absY < myBot + 16) return false;
    }
    // Never enter an active skip-edge horizontal corridor across this column.
    for (const cor of activeSkipCorridors) {
      if (n.col > cor.minCol && n.col < cor.maxCol && myTop - 10 <= cor.y && cor.y <= myBot + 10) return false;
    }
    // If node sits inside an isolated leaf boundary, ensure the expanded boundary avoids upper/lower nodes.
    if (n.boundary) {
      const bnd = boundaryMap.get(n.boundary);
      if (bnd && !bnd.parent && bnd.childBoundaries.length === 0 && !bnd.hasUpper && !bnd.hasLower) {
        const bTop = myTop - bnd.padTop - 16;
        const bBot = myBot + PAD_BOT + 16;
        for (const o of nodes) {
          if (o.boundary === n.boundary || o.col < bnd.minCol || o.col > bnd.maxCol) continue;
          if (bTop < o.absY + o.totalH && o.absY < bBot) return false;
        }
      }
    } else if (checkAllLanes) {
      // Unbounded node must not land inside a boundary occupying its column.
      for (const bnd of boundaries) {
        if (n.col >= bnd.minCol && n.col <= bnd.maxCol && bnd.hasSpine) return false;
      }
    }
    return true;
  };

  for (let pass = 0; pass < 2; pass++) {
    const seq = pass === 0 ? spineNodes : [...spineNodes].reverse();
    for (const n of seq) {
      if (n.hSlotCount > 1 || hasAlignedSpineNbr(n) || isLockedSkipEndpoint(n)) continue;
      const adjNbrs = [];
      for (const e of edges) {
        const oId = e.from === n.id ? e.to : e.to === n.id ? e.from : null;
        const m = oId ? nodeById.get(oId) : null;
        if (m && m.lane === 'spine' && Math.abs(m.col - n.col) === 1) adjNbrs.push({ m, main: e.kind === 'main' });
      }
      if (!adjNbrs.length) continue;
      adjNbrs.sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0));
      for (const { m } of adjNbrs) {
        const targetY = g.snap(m.absY + m.iconH / 2 - n.iconH / 2);
        if (Math.abs(targetY - n.absY) > 2 && canAlignNodeToY(n, targetY, false)) {
          n.absY = targetY;
          break;
        }
      }
    }
  }

  for (const n of [...lowerNodes, ...upperNodes]) {
    if (n.hSlotCount > 1 || n.boundary) continue;
    const nbrs = [];
    for (const e of edges) {
      const oId = e.from === n.id ? e.to : e.to === n.id ? e.from : null;
      const m = oId ? nodeById.get(oId) : null;
      if (m) nbrs.push(m);
    }
    if (nbrs.length !== 1) continue;
    const m = nbrs[0];
    if (m.lane !== 'spine' || Math.abs(m.col - n.col) !== 1) continue;
    const targetY = g.snap(m.absY + m.iconH / 2 - n.iconH / 2);
    if (canAlignNodeToY(n, targetY, true)) {
      n.absY = targetY;
    }
  }

  // Stage 2: Demand-Driven Horizontal Gutter Sizing across every column seam.
  const MIN_GUTTER = 24;
  const seamCount = Math.max(0, cols.length - 1);
  const vTrackDemand = new Array(seamCount).fill(0);
  const seamHasDashed = new Array(seamCount).fill(false);
  const dashMinCenterDist = new Array(seamCount).fill(0);
  const labelSpanNeed = new Array(seamCount).fill(0);
  const hasBoundaryBetween = new Array(seamCount).fill(false);

  const colLeftExt = new Map();
  const colRightExt = new Map();
  const colLeftIcon = new Map();
  const colRightIcon = new Map();
  for (const c of cols) {
    const colNodes = nodes.filter((n) => n.col === c && !(n.hSlotCount > 1));
    const maxHalf = colNodes.length ? Math.max(...colNodes.map((n) => n.extHalfW), 36) : 36;
    const maxIconHalf = colNodes.length ? Math.max(...colNodes.map((n) => n.iconW / 2), 36) : 36;
    colLeftExt.set(c, maxHalf);
    colRightExt.set(c, maxHalf);
    colLeftIcon.set(c, maxIconHalf);
    colRightIcon.set(c, maxIconHalf);
  }

  const colIndex = new Map(cols.map((c, idx) => [c, idx]));

  for (let i = 0; i < seamCount; i++) {
    const c1 = cols[i];
    const c2 = cols[i + 1];
    // Check if any boundary ends at c1 or starts at c2.
    hasBoundaryBetween[i] = boundaries.some((b) => b.maxCol === c1 || b.minCol === c2);
  }

  for (const e of edges) {
    const a = nodeById.get(e.from);
    const b = nodeById.get(e.to);
    if (!a || !b) continue;
    const labelText = e.step != null && e.label ? `${e.step} ${e.label}` : e.step != null ? `${e.step}` : e.label || '';
    const lw = labelText ? textSize(labelText, TYPE.small.size, Infinity).w : 0;

    if (a.col === b.col) {
      // Same-column edge whose straight path is blocked by a caption needs a nearby vertical track.
      if (a.capH > 0 || b.capH > 0) {
        const idx = colIndex.get(a.col);
        if (idx !== undefined && idx < seamCount) vTrackDemand[idx] += 0.5;
      }
      continue;
    }

    const cMin = Math.min(a.col, b.col);
    const cMax = Math.max(a.col, b.col);
    const idxL = colIndex.get(cMin);
    const idxR = colIndex.get(cMax);
    if (idxL === undefined || idxR === undefined) continue;

    if (idxR === idxL + 1) {
      const sameBand = a.lane === b.lane;
      const sameRow = sameBand && Math.abs(a.absY - b.absY) < 28;
      const aPushedLeft =
        !a.boundary && a.col === cols[0] && a.lane !== 'lower' && rootBoundaries.some((rb) => rb.minCol === cols[0]);
      const bPushedLeft =
        !b.boundary && b.col === cols[0] && b.lane !== 'lower' && rootBoundaries.some((rb) => rb.minCol === cols[0]);
      if (sameRow) {
        const minClear = Math.max(lw + 24, e.kind === 'support' && !aPushedLeft && !bPushedLeft ? 76 : 48);
        labelSpanNeed[idxL] = Math.max(labelSpanNeed[idxL], minClear);
        if (e.kind === 'support' && !aPushedLeft && !bPushedLeft) {
          seamHasDashed[idxL] = true;
          dashMinCenterDist[idxL] = Math.max(dashMinCenterDist[idxL], a.iconW / 2 + b.iconW / 2 + 76);
        }
      } else {
        // Stepped/diagonal or cross-band edge uses a vertical routing track in this seam!
        vTrackDemand[idxL] += 1;
        if (lw > 0 && sameBand) {
          labelSpanNeed[idxL] = Math.max(labelSpanNeed[idxL], Math.min(lw + 12, 84));
        }
      }
    } else {
      // Multi-column edge crossing into an inner column or different row needs track room at endpoints.
      if (a.lane !== b.lane || a.stackOrder !== b.stackOrder) {
        if (idxL < seamCount) vTrackDemand[idxL] += 0.5;
        if (idxR - 1 >= 0) vTrackDemand[idxR - 1] += 0.5;
      }
    }
  }

  const buildBaseGaps = (trackPitch) => {
    const baseGap = new Array(seamCount).fill(g.ceil(152));
    const minEdgeSpan = new Array(seamCount).fill(120);
    for (let i = 0; i < seamCount; i++) {
      const c1 = cols[i];
      const c2 = cols[i + 1];
      const tracks = Math.ceil(vTrackDemand[i]);
      const corridorW = tracks > 0 ? Math.max(24, 16 + tracks * trackPitch) : 24;
      const labelW = labelSpanNeed[i] || 0;
      const boundaryExtra = hasBoundaryBetween[i] ? 20 : 0;
      const clearNeed = Math.max(40, corridorW + boundaryExtra * 0.5, labelW + 12);
      const halfExtSum = colRightExt.get(c1) + colLeftExt.get(c2);
      const halfIconSum = colRightIcon.get(c1) + colLeftIcon.get(c2);
      baseGap[i] = g.ceil(Math.max(152, halfExtSum + 16, halfIconSum + clearNeed));
      const nonDashMin =
        halfIconSum + Math.max(24, Math.min(labelSpanNeed[i] || 24, 56), tracks * Math.min(10, trackPitch));
      minEdgeSpan[i] = Math.ceil(Math.max(halfExtSum + 12, nonDashMin, dashMinCenterDist[i]));
    }
    return { baseGap, minEdgeSpan };
  };

  let trackPitch = 16;
  let { baseGap, minEdgeSpan } = buildBaseGaps(trackPitch);
  let colGaps = [...baseGap];
  let minRequiredGap = [...minEdgeSpan];
  let curPadSide = Math.max(16, g.size);
  let wallPadLeft = new Map();
  let wallPadRight = new Map();
  let rootShiftX = new Map();
  let siblingBoxGap = Math.max(MIN_GUTTER, g.ceil(2 * g.size));
  let interRootGap = Math.max(MIN_GUTTER, g.ceil(3 * g.size));
  let compactSubGrid = null;

  function buildColCenters(nodeGrid = g) {
    const centers = new Map();
    let x = g.ceil(120);
    for (let i = 0; i < cols.length; i++) {
      if (i > 0) x += colGaps[i - 1];
      centers.set(cols[i], nodeGrid.snap(x));
    }
    return centers;
  }

  const boundaryChildMap = new Map(boundaries.map((b) => [b.id, b]));
  function ancestorSet(bId) {
    const out = new Set();
    let cur = boundaryChildMap.get(bId);
    while (cur) {
      out.add(cur.id);
      cur = cur.parent ? boundaryChildMap.get(cur.parent) : null;
    }
    return out;
  }

  function computeSameColExtra(bGrid) {
    const extraRight = new Map();
    const extraLeft = new Map();
    const outerWrapperLeft = new Map();

    const sideTraffic = (node) => {
      let left = 0;
      let right = 0;
      for (const ed of edges) {
        const oId = ed.from === node.id ? ed.to : ed.to === node.id ? ed.from : null;
        const o = oId ? nodeById.get(oId) : null;
        if (!o || o.col === node.col) continue;
        if (o.col < node.col) left++;
        else right++;
      }
      return { left, right };
    };

    for (const e of edges) {
      const a = nodeById.get(e.from);
      const b = nodeById.get(e.to);
      if (!a || !b || a.col !== b.col || !a.boundary || !b.boundary) continue;
      const labelText =
        e.step != null && e.label ? `${e.step} ${e.label}` : e.step != null ? `${e.step}` : e.label || '';
      const lw = labelText ? textSize(labelText, TYPE.small.size, Infinity).w : 0;

      if (a.boundary === b.boundary) {
        const upperCapHalf = a.absY < b.absY ? a.capW / 2 : b.capW / 2;
        const iconHalf = Math.max(a.iconW / 2, b.iconW / 2);
        const sideOffset = bGrid.ceil(Math.max(iconHalf + 16, upperCapHalf + 8));
        const needHalf = sideOffset + lw / 2 + 6;
        const ta = sideTraffic(a);
        const tb = sideTraffic(b);
        const targetMap = ta.right + tb.right > ta.left + tb.left + 1 ? extraLeft : extraRight;
        if (!targetMap.has(a.boundary)) targetMap.set(a.boundary, new Map());
        const byCol = targetMap.get(a.boundary);
        byCol.set(a.col, Math.max(byCol.get(a.col) || 0, needHalf));
      } else if (lw > 0) {
        const ancA = ancestorSet(a.boundary);
        const ancB = ancestorSet(b.boundary);
        let shared = null;
        for (const id of ancA) {
          if (ancB.has(id)) {
            const bnd = boundaryChildMap.get(id);
            if (bnd && bnd.minCol === a.col) {
              shared = bnd;
              break;
            }
          }
        }
        if (shared) {
          const wantPad = bGrid.ceil(Math.min(36, lw / 2 + 12));
          outerWrapperLeft.set(shared.id, Math.max(outerWrapperLeft.get(shared.id) || 0, wantPad));
        }
      }
    }
    return { extraRight, extraLeft, outerWrapperLeft };
  }

  function computeBoundaryBoxes(colCenters, padSideVal, siblingGapVal, rootGapVal, subGrid = null) {
    const bGrid = subGrid ? makeGrid(subGrid) : g;
    for (const n of nodes) n.absY = n._baseAbsY;
    const { extraRight: sameColExtraRight, extraLeft: sameColExtraLeft, outerWrapperLeft } = computeSameColExtra(bGrid);

    const hGroups = new Map();
    const rootShiftOfNode = (n) => {
      if (!n.boundary) return 0;
      let cur = boundaryMap.get(n.boundary);
      while (cur?.parent) cur = boundaryMap.get(cur.parent);
      return cur ? rootShiftX.get(cur.id) || 0 : 0;
    };
    for (const n of nodes) {
      const rShift = rootShiftOfNode(n);
      if (n.hSlotCount > 1) {
        const k = `${n.boundary}|${n.col}`;
        if (!hGroups.has(k)) hGroups.set(k, []);
        hGroups.get(k).push(n);
      } else {
        n.absX = bGrid.snap(colCenters.get(n.col) + rShift - n.iconW / 2);
        n.absRight = n.absX + n.iconW;
        const iconCx = n.absX + n.iconW / 2;
        n.extLeft = Math.min(n.absX, iconCx - n.capW / 2);
        n.extRight = Math.max(n.absRight, iconCx + n.capW / 2);
      }
    }
    for (const arr of hGroups.values()) {
      arr.sort((a, b) => a.hSlot - b.hSlot);
      const rShift = rootShiftOfNode(arr[0]);
      const cx = colCenters.get(arr[0].col) + rShift;
      let step = g.ceil(160);
      for (let i = 0; i < arr.length - 1; i++) {
        const u = arr[i];
        const v = arr[i + 1];
        const hasDashedBetween = edges.some(
          (ed) =>
            ed.kind === 'support' && ((ed.from === u.id && ed.to === v.id) || (ed.from === v.id && ed.to === u.id)),
        );
        const need = Math.max(u.extHalfW + v.extHalfW + 24, u.iconW / 2 + v.iconW / 2 + (hasDashedBetween ? 76 : 40));
        step = Math.max(step, bGrid.ceil(need));
      }
      const startCx = cx - ((arr.length - 1) * step) / 2;
      arr.forEach((n, idx) => {
        const ncx = bGrid.snap(startCx + idx * step);
        n.absX = bGrid.snap(ncx - n.iconW / 2);
        n.absRight = n.absX + n.iconW;
        const iconCx = n.absX + n.iconW / 2;
        n.extLeft = Math.min(n.absX, iconCx - n.capW / 2);
        n.extRight = Math.max(n.absRight, iconCx + n.capW / 2);
      });
    }

    const gapBumps = [];
    const rootShiftNeeded = [];

    const alignLeftRailGroup = (list) => {
      const byMinCol = new Map();
      for (const item of list) {
        if (!byMinCol.has(item.minCol)) byMinCol.set(item.minCol, []);
        byMinCol.get(item.minCol).push(item);
      }
      for (const group of byMinCol.values()) {
        if (group.length < 2) continue;
        const anyVertOverlap = group.some((a, i) =>
          group.some((c, j) => i < j && a.absY < c.absY + c.absH + 8 && c.absY < a.absY + a.absH + 8),
        );
        if (anyVertOverlap) continue;
        const railX = Math.min(...group.map((k) => k.absX));
        for (const k of group) {
          if (k.absX > railX) {
            const prevRight = k.absX + k.absW;
            k.absX = railX;
            k.absW = bGrid.ceil(Math.max(k.minTitleBoxW, prevRight - railX));
          }
        }
      }
    };

    const translateBoundarySubtree = (bnd, dx, dy) => {
      if (!dx && !dy) return;
      bnd.absX += dx;
      bnd.absY += dy;
      for (const n of bnd.childNodes) {
        n.absX += dx;
        n.absRight += dx;
        n.extLeft += dx;
        n.extRight += dx;
        n.absY += dy;
      }
      for (const c of bnd.childBoundaries) translateBoundarySubtree(c, dx, dy);
    };

    const collectSubtreeNodes = (bnd, out = []) => {
      out.push(...bnd.childNodes);
      for (const c of bnd.childBoundaries) collectSubtreeNodes(c, out);
      return out;
    };

    const recomputeSubtreeYBoxes = (bnd) => {
      for (const c of bnd.childBoundaries) recomputeSubtreeYBoxes(c);
      let minY = Infinity;
      let maxY = -Infinity;
      for (const n of bnd.childNodes) {
        minY = Math.min(minY, n.absY);
        maxY = Math.max(maxY, n.absY + n.totalH);
      }
      for (const c of bnd.childBoundaries) {
        minY = Math.min(minY, c.absY);
        maxY = Math.max(maxY, c.absY + c.absH);
      }
      if (Number.isFinite(minY)) {
        bnd.absY = g.floor(minY - bnd.padTop);
        bnd.absH = g.ceil(maxY + PAD_BOT - bnd.absY);
      }
    };

    const compactTranslatedSubtree = (bnd) => {
      const subNodes = collectSubtreeNodes(bnd);
      if (!subNodes.length) return;
      const byLane = { upper: [], spine: [], lower: [] };
      for (const n of subNodes) (byLane[n.lane] || byLane.spine).push(n);
      const canCollapseAcross = (topMaxY, botMinY) =>
        !bnd.childBoundaries.some((cb) => cb.absY > topMaxY && cb.absY + cb.absH < botMinY) &&
        !bnd.childBoundaries.some(
          (cb) =>
            (cb.absY <= topMaxY && cb.absY + cb.absH > topMaxY && cb.absY + cb.absH < botMinY) ||
            (cb.absY > topMaxY && cb.absY < botMinY && cb.absY + cb.absH >= botMinY),
        );
      if (byLane.upper.length && byLane.spine.length) {
        const upBot = Math.max(...byLane.upper.map((n) => n.absY + n.totalH));
        const spTop = Math.min(...byLane.spine.map((n) => n.absY));
        const excess = spTop - (upBot + 56);
        if (excess > 32 && canCollapseAcross(upBot, spTop)) {
          const shift = g.floor(excess);
          for (const n of [...byLane.spine, ...byLane.lower]) n.absY -= shift;
        }
      }
      if (byLane.spine.length && byLane.lower.length) {
        const spBot = Math.max(...byLane.spine.map((n) => n.absY + n.totalH));
        const loTop = Math.min(...byLane.lower.map((n) => n.absY));
        const excess = loTop - (spBot + 56);
        if (excess > 32 && canCollapseAcross(spBot, loTop)) {
          const shift = g.floor(excess);
          for (const n of byLane.lower) n.absY -= shift;
        }
      }
      const prevTop = bnd.absY;
      recomputeSubtreeYBoxes(bnd);
      const topDrift = prevTop - bnd.absY;
      if (topDrift !== 0) translateBoundarySubtree(bnd, 0, topDrift);
    };

    const separateSiblingBoundaries = (siblings, gapX, gapY, allowRight) => {
      if (siblings.length <= 1) return;
      const ordered = [...siblings].sort(
        (a, c) =>
          a.minCol - c.minCol ||
          a.spineMinCol - c.spineMinCol ||
          (boundaryOrder.get(a.id) ?? 0) - (boundaryOrder.get(c.id) ?? 0),
      );
      const maxPasses = ordered.length * ordered.length;
      for (let pass = 0; pass < maxPasses; pass++) {
        let moved = false;
        for (let i = 0; i < ordered.length; i++) {
          for (let j = i + 1; j < ordered.length; j++) {
            const [a, c] = [ordered[i], ordered[j]];
            const vOverlap = a.absY < c.absY + c.absH + gapY && c.absY < a.absY + a.absH + gapY;
            const hOverlap = a.absX < c.absX + c.absW + gapX && c.absX < a.absX + a.absW + gapX;
            if (!vOverlap || !hOverlap) continue;
            if (a.maxCol < c.minCol || c.maxCol < a.minCol) continue;

            if (allowRight) {
              const dx = bGrid.ceil(a.absX + a.absW + gapX - c.absX);
              const allNodesLeft = Math.min(
                ...nodes.map((n) => n.extLeft),
                ...boundaries.filter((b) => Number.isFinite(b.absX)).map((b) => b.absX),
              );
              const curMaxRight = Math.max(...nodes.map((n) => n.extRight), ...siblings.map((s) => s.absX + s.absW));
              const candRight = c.absX + dx + c.absW;
              const noOtherOverlap =
                c.maxCol >= cols.at(-1) &&
                !siblings.some(
                  (s) =>
                    s.id !== c.id &&
                    s.absX < candRight + gapX &&
                    c.absX + dx < s.absX + s.absW + gapX &&
                    s.absY < c.absY + c.absH + gapY &&
                    c.absY < s.absY + s.absH + gapY,
                );
              if (noOtherOverlap && Math.max(curMaxRight, candRight) - allNodesLeft <= SPACING.maxPageWidth - 32) {
                translateBoundarySubtree(c, dx, 0);
                moved = true;
                continue;
              }
            }

            const dy = g.ceil(a.absY + a.absH + gapY - c.absY);
            if (dy > 0) {
              translateBoundarySubtree(c, 0, dy);
              compactTranslatedSubtree(c);
              moved = true;
            }
          }
        }
        if (!moved) break;
      }
    };

    const separateChildNodesFromBoundaries = (childNodes, childBnds) => {
      if (!childNodes.length || !childBnds.length) return;
      const byColLane = new Map();
      for (const n of childNodes) {
        const k = `${n.lane}|${n.col}`;
        if (!byColLane.has(k)) byColLane.set(k, []);
        byColLane.get(k).push(n);
      }
      for (const arr of byColLane.values()) arr.sort((a, b) => a.absY - b.absY || a.stackOrder - b.stackOrder);
      const marginY = 16;
      const marginX = 20;
      for (let pass = 0; pass < childBnds.length * 2; pass++) {
        let moved = false;
        for (const c of childBnds) {
          for (const arr of byColLane.values()) {
            const colVal = arr[0].col;
            if (colVal < c.minCol || colVal > c.maxCol) continue;
            const lane = arr[0].lane;
            const overlapsC = (n) =>
              n.absY < c.absY + c.absH + marginY &&
              c.absY < n.absY + n.totalH + marginY &&
              n.extLeft < c.absX + c.absW + marginX &&
              c.absX < n.extRight + marginX;
            if (lane === 'lower') {
              const firstIdx = arr.findIndex(overlapsC);
              if (firstIdx >= 0) {
                const dy = g.ceil(c.absY + c.absH + marginY - arr[firstIdx].absY);
                if (dy > 0) {
                  for (let idx = firstIdx; idx < arr.length; idx++) arr[idx].absY += dy;
                  moved = true;
                }
              }
            } else {
              let lastIdx = -1;
              for (let idx = arr.length - 1; idx >= 0; idx--) {
                if (overlapsC(arr[idx])) {
                  lastIdx = idx;
                  break;
                }
              }
              if (lastIdx >= 0) {
                const dy = g.floor(c.absY - marginY - (arr[lastIdx].absY + arr[lastIdx].totalH));
                if (dy < 0) {
                  for (let idx = 0; idx <= lastIdx; idx++) arr[idx].absY += dy;
                  moved = true;
                }
              }
            }
          }
        }
        if (!moved) break;
      }
    };

    for (const b of postOrder) {
      const sibVGap = Math.max(16, Math.min(24, siblingGapVal));
      if (b.childBoundaries.length > 1) {
        separateSiblingBoundaries(b.childBoundaries, siblingGapVal, sibVGap, true);
        alignLeftRailGroup(b.childBoundaries);
      }
      if (b.childNodes.length && b.childBoundaries.length) {
        separateChildNodesFromBoundaries(b.childNodes, b.childBoundaries);
      }
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const n of b.childNodes) {
        minX = Math.min(minX, n.extLeft);
        maxX = Math.max(maxX, n.extRight);
        minY = Math.min(minY, n.absY);
        maxY = Math.max(maxY, n.absY + n.totalH);
      }
      for (const c of b.childBoundaries) {
        minX = Math.min(minX, c.absX);
        maxX = Math.max(maxX, c.absX + c.absW);
        minY = Math.min(minY, c.absY);
        maxY = Math.max(maxY, c.absY + c.absH);
      }
      if (!Number.isFinite(minX)) {
        minX = 0;
        maxX = 144;
        minY = spineBoxTop;
        maxY = spineBandBottom;
      }

      // Enforce >= 16px concentric wrapper wall separation around nested boundaries (12px when tightly compacted).
      const isOuterWrapper = b.childBoundaries.length > 0;
      const effPad = isOuterWrapper
        ? Math.max(Math.min(g.size, padSideVal >= 8 ? g.size : 12), padSideVal)
        : padSideVal;
      const wrapperLeftMin = isOuterWrapper ? outerWrapperLeft.get(b.id) || 0 : 0;
      const leftPad = Math.max(effPad, wrapperLeftMin) + (wallPadLeft.get(b.id) || 0);
      const rightPad = effPad + (wallPadRight.get(b.id) || 0);
      let bx = bGrid.floor(minX - leftPad);
      if (sameColExtraLeft.has(b.id)) {
        for (const [colVal, needHalf] of sameColExtraLeft.get(b.id)) {
          const cx = colCenters.get(colVal);
          if (cx !== undefined) bx = Math.min(bx, bGrid.floor(cx - needHalf));
        }
      }
      let maxRight = maxX + rightPad;
      if (sameColExtraRight.has(b.id)) {
        for (const [colVal, needHalf] of sameColExtraRight.get(b.id)) {
          const cx = colCenters.get(colVal);
          if (cx !== undefined) maxRight = Math.max(maxRight, cx + needHalf);
        }
      }
      let bw = bGrid.ceil(Math.max(maxRight - bx, b.minTitleBoxW));
      if (bw > maxRight - bx && b.childBoundaries.length > 0) {
        const extraW = bw - (maxRight - bx);
        const shiftLeft = bGrid.snap(extraW / 2);
        bx = bGrid.floor(bx - shiftLeft);
        bw = bGrid.ceil(Math.max(bw, maxRight - bx));
      }

      // Align sibling leaf zones in the same horizontal band onto shared top/bottom rails,
      // without stretching an isolated small root boundary or a stacked lower-row boundary into empty space.
      let by = g.floor(minY - b.padTop);
      let bBot = g.ceil(maxY + PAD_BOT);
      if (b.childBoundaries.length === 0) {
        const naturalH = bBot - by;
        if (b.band === 'upper') {
          if (by <= upperBoxTop + 48) {
            by = upperBoxTop;
            bBot = upperBandBottom;
          }
        } else if (b.band === 'spine' && !b.hasUpper && !b.hasLower) {
          const isolatedShifted = by > spineBoxTop + 48;
          if (!isolatedShifted) {
            by = Math.min(by, spineBoxTop);
            const bandH = spineBandBottom - by;
            bBot = b.parent || bandH - naturalH <= 220 ? spineBandBottom : g.ceil(by + naturalH);
          }
        } else if (b.band === 'spine' && b.hasUpper && !b.hasLower) {
          if (by <= upperBoxTop + 48) {
            by = upperBoxTop;
            bBot = spineBandBottom;
          }
        } else if (b.band === 'spine' && b.hasLower && !b.hasUpper) {
          if (by <= spineBoxTop + 48) {
            by = spineBoxTop;
            bBot = lowerBandBottom;
          }
        } else if (b.band === 'spine' && b.hasUpper && b.hasLower) {
          if (by <= upperBoxTop + 48) {
            by = upperBoxTop;
            bBot = lowerBandBottom;
          }
        } else if (b.band === 'lower') {
          if (by <= lowerBoxTop + 48) {
            by = lowerBoxTop;
            bBot = lowerBandBottom;
          }
        }
      }

      b.absX = bx;
      b.absY = by;
      b.absW = bw;
      b.absH = g.ceil(bBot - by);

      const kids = b.childBoundaries;
      for (let i = 0; i < kids.length; i++) {
        for (let j = i + 1; j < kids.length; j++) {
          const [a, c] = [kids[i], kids[j]];
          const vOverlap = a.absY < c.absY + c.absH + 12 && c.absY < a.absY + a.absH + 12;
          const hOverlap = a.absX < c.absX + c.absW + siblingGapVal && c.absX < a.absX + a.absW + siblingGapVal;
          if (vOverlap && hOverlap) {
            if (a.maxCol < c.minCol) {
              gapBumps.push({ splitCol: c.minCol, delta: bGrid.ceil(a.absX + a.absW + siblingGapVal - c.absX) });
            } else if (c.maxCol < a.minCol) {
              gapBumps.push({ splitCol: a.minCol, delta: bGrid.ceil(c.absX + c.absW + siblingGapVal - a.absX) });
            }
          }
        }
      }

      for (const n of b.childNodes) {
        for (const c of kids) {
          const vOverlap = n.absY < c.absY + c.absH + 8 && c.absY < n.absY + n.totalH + 8;
          const hOverlap = n.extLeft < c.absX + c.absW + 20 && c.absX < n.extRight + 20;
          if (vOverlap && hOverlap) {
            if (n.col < c.minCol) {
              gapBumps.push({ splitCol: c.minCol, delta: bGrid.ceil(n.extRight + MIN_GUTTER - c.absX) });
            } else if (n.col > c.maxCol) {
              gapBumps.push({ splitCol: n.col, delta: bGrid.ceil(c.absX + c.absW + MIN_GUTTER - n.extLeft) });
            }
          }
        }
      }
    }

    const majorRoots = rootBoundaries.filter((b) => b.level === 'major');
    const majorByBand = new Map();
    for (const b of majorRoots) {
      const sig = `${Boolean(b.hasUpper)}|${Boolean(b.hasLower)}`;
      if (!majorByBand.has(sig)) majorByBand.set(sig, []);
      majorByBand.get(sig).push(b);
    }
    for (const group of majorByBand.values()) {
      if (group.length <= 1) continue;
      const colsDisjoint = group.every((a, i) =>
        group.every((c, j) => i >= j || a.maxCol < c.minCol || c.maxCol < a.minCol),
      );
      if (!colsDisjoint) continue;
      const globalTop = g.floor(Math.min(...group.map((b) => b.absY)));
      const globalBot = g.ceil(Math.max(...group.map((b) => b.absY + b.absH)));
      for (const b of group) {
        b.absY = globalTop;
        b.absH = g.ceil(globalBot - globalTop);
      }
    }
    if (rootBoundaries.length > 1) alignLeftRailGroup(rootBoundaries);

    const rootVGap = Math.max(24, rootGapVal);
    for (let i = 0; i < rootBoundaries.length; i++) {
      for (let j = i + 1; j < rootBoundaries.length; j++) {
        const [a, c] = [rootBoundaries[i], rootBoundaries[j]];
        const vOverlap = a.absY < c.absY + c.absH + 16 && c.absY < a.absY + a.absH + 16;
        const hOverlap = a.absX < c.absX + c.absW + rootGapVal && c.absX < a.absX + a.absW + rootGapVal;
        if (vOverlap && hOverlap) {
          if (a.maxCol < c.minCol) {
            gapBumps.push({ splitCol: c.minCol, delta: bGrid.ceil(a.absX + a.absW + rootGapVal - c.absX) });
          } else if (c.maxCol < a.minCol) {
            gapBumps.push({ splitCol: a.minCol, delta: bGrid.ceil(c.absX + c.absW + rootGapVal - a.absX) });
          } else {
            const aLeft =
              a.spineMinCol !== c.spineMinCol
                ? a.spineMinCol < c.spineMinCol
                : a.minCol !== c.minCol
                  ? a.minCol < c.minCol
                  : (boundaryOrder.get(a.id) ?? 0) <= (boundaryOrder.get(c.id) ?? 0);
            const [leftB, rightB] = aLeft ? [a, c] : [c, a];
            const delta = bGrid.ceil(leftB.absX + leftB.absW + rootGapVal - rightB.absX);
            const sceneMinLeft = Math.min(...rootBoundaries.map((rb) => rb.absX), ...rootNodes.map((n) => n.extLeft));
            const sceneMaxRight = Math.max(
              ...rootBoundaries.map((rb) => rb.absX + rb.absW),
              ...rootNodes.map((n) => n.extRight),
            );
            const estWidthAfterShift = Math.max(sceneMaxRight, rightB.absX + delta + rightB.absW) - sceneMinLeft;
            if (delta > 0 && estWidthAfterShift <= SPACING.maxPageWidth - 24) {
              rootShiftNeeded.push({ rootId: rightB.id, minCol: rightB.minCol, delta });
            } else {
              const dy = g.ceil(leftB.absY + leftB.absH + rootVGap - rightB.absY);
              if (dy > 0) {
                translateBoundarySubtree(rightB, 0, dy);
                compactTranslatedSubtree(rightB);
              }
            }
          }
        }
      }
    }

    const ROOT_NODE_MARGIN = 24;
    const shiftNodeX = (n, dx) => {
      n.absX += dx;
      n.absRight += dx;
      n.extLeft += dx;
      n.extRight += dx;
    };
    const rootNodeOverlapsRb = (n, rb, y = n.absY) =>
      y < rb.absY + rb.absH + ROOT_NODE_MARGIN &&
      rb.absY < y + n.totalH + ROOT_NODE_MARGIN &&
      n.extLeft < rb.absX + rb.absW + ROOT_NODE_MARGIN &&
      rb.absX < n.extRight + ROOT_NODE_MARGIN;

    // 1. Handle rootNodes strictly outside boundary col spans via gapBumps, and edge-column nodes horizontally.
    const leftEdgeNodes = [];
    const rightEdgeNodes = [];
    for (const n of rootNodes) {
      let pushedEdge = false;
      for (const rb of rootBoundaries) {
        if (!rootNodeOverlapsRb(n, rb)) continue;
        if (n.col < rb.minCol) {
          gapBumps.push({ splitCol: rb.minCol, delta: bGrid.ceil(n.extRight + ROOT_NODE_MARGIN - rb.absX) });
          pushedEdge = true;
        } else if (n.col > rb.maxCol) {
          gapBumps.push({ splitCol: n.col, delta: bGrid.ceil(rb.absX + rb.absW + ROOT_NODE_MARGIN - n.extLeft) });
          pushedEdge = true;
        } else if (n.col === rb.minCol && n.col === cols[0] && n.lane !== 'lower') {
          leftEdgeNodes.push({ n, rb });
          pushedEdge = true;
        } else if (n.col === rb.maxCol && n.col === cols.at(-1)) {
          rightEdgeNodes.push({ n, rb });
          pushedEdge = true;
        }
      }
      void pushedEdge;
    }

    if (leftEdgeNodes.length) {
      const targetRight = bGrid.floor(Math.min(...leftEdgeNodes.map(({ rb }) => rb.absX)) - ROOT_NODE_MARGIN);
      const maxRightOff = Math.max(...leftEdgeNodes.map(({ n }) => n.extRight - (n.absX + n.iconW / 2)));
      const targetCx = bGrid.floor(targetRight - maxRightOff);
      for (const { n } of leftEdgeNodes) {
        const curCx = n.absX + n.iconW / 2;
        shiftNodeX(n, bGrid.snap(targetCx - curCx));
      }
    }
    if (rightEdgeNodes.length) {
      const targetLeft = bGrid.ceil(Math.max(...rightEdgeNodes.map(({ rb }) => rb.absX + rb.absW)) + ROOT_NODE_MARGIN);
      const maxLeftOff = Math.max(...rightEdgeNodes.map(({ n }) => n.absX + n.iconW / 2 - n.extLeft));
      const targetCx = bGrid.ceil(targetLeft + maxLeftOff);
      const curMinLeft = Math.min(...rootBoundaries.map((rb) => rb.absX), ...rootNodes.map((n) => n.extLeft));
      const maxRightExtent = Math.max(
        ...rightEdgeNodes.map(({ n }) => targetCx + (n.extRight - (n.absX + n.iconW / 2))),
      );
      const canPlaceRight = subGrid !== 2 || maxRightExtent - curMinLeft <= SPACING.maxPageWidth - 16;
      if (canPlaceRight) {
        for (const { n } of rightEdgeNodes) {
          const curCx = n.absX + n.iconW / 2;
          shiftNodeX(n, bGrid.snap(targetCx - curCx));
        }
      }
    }

    // 2. Push any remaining rootNodes overlapping rootBoundaries vertically outside (>= 24px margin),
    //    grouped by column so nodes sharing a column stay stacked cleanly without colliding.
    const rootByCol = new Map();
    for (const n of rootNodes) {
      if (!rootByCol.has(n.col)) rootByCol.set(n.col, []);
      rootByCol.get(n.col).push(n);
    }
    const laneRank = (lane) => (lane === 'upper' ? 0 : lane === 'spine' ? 1 : 2);
    let ascendingTops;
    let descendingBottoms;
    for (const arr of rootByCol.values()) {
      arr.sort((a, b) => laneRank(a.lane) - laneRank(b.lane) || a.absY - b.absY || a.stackOrder - b.stackOrder);
      // Explicit upper/lower lanes and stacks keep their existing side and ordering.
      if (arr.length !== 1) continue;
      const [n] = arr;
      const neighbors = lowerSupportNeighbors.get(n.id);
      if (!neighbors || !rootBoundaries.some((rb) => rootNodeOverlapsRb(n, rb))) continue;

      // Scan each direction once. A grid step past one boundary can enter the next.
      ascendingTops ??= [...rootBoundaries].sort((a, b) => a.absY - b.absY);
      descendingBottoms ??= [...rootBoundaries].sort((a, b) => b.absY + b.absH - a.absY - a.absH);
      let above = n.absY;
      for (const rb of descendingBottoms) {
        if (above >= rb.absY + rb.absH + ROOT_NODE_MARGIN) break;
        if (rootNodeOverlapsRb(n, rb, above)) above = g.floor(rb.absY - ROOT_NODE_MARGIN - n.totalH);
      }
      let below = n.absY;
      for (const neighbor of neighbors) below = Math.max(below, g.ceil(neighbor.absY + neighbor.iconH + dashClearance));
      for (const rb of ascendingTops) {
        if (below + n.totalH + ROOT_NODE_MARGIN <= rb.absY) break;
        if (rootNodeOverlapsRb(n, rb, below)) below = g.ceil(rb.absY + rb.absH + ROOT_NODE_MARGIN);
      }
      let neighborY = 0;
      for (const neighbor of neighbors) neighborY += neighbor.absY + neighbor.iconH / 2;
      const meanY = neighborY / neighbors.size;
      const distance = (y) => Math.abs(y + n.iconH / 2 - meanY);
      if (
        distance(below) < distance(above) &&
        !rootNodes.some(
          (other) =>
            other !== n &&
            n.extLeft < other.extRight + 16 &&
            other.extLeft < n.extRight + 16 &&
            below < other.absY + other.totalH + 16 &&
            other.absY < below + n.totalH + 16,
        )
      ) {
        n.absY = below;
      }
    }
    for (let pass = 0; pass < Math.max(2, rootBoundaries.length * 3); pass++) {
      let moved = false;
      for (const rb of rootBoundaries) {
        for (const arr of rootByCol.values()) {
          const upperGroup = arr.filter((n) => n.lane !== 'lower');
          const lowerGroup = arr.filter((n) => n.lane === 'lower');
          if (lowerGroup.length) {
            const firstIdx = lowerGroup.findIndex((n) => rootNodeOverlapsRb(n, rb));
            if (firstIdx >= 0) {
              const dy = g.ceil(rb.absY + rb.absH + ROOT_NODE_MARGIN - lowerGroup[firstIdx].absY);
              if (dy > 0) {
                for (let idx = firstIdx; idx < lowerGroup.length; idx++) lowerGroup[idx].absY += dy;
                moved = true;
              }
            }
          }
          if (upperGroup.length) {
            let lastIdx = -1;
            for (let idx = upperGroup.length - 1; idx >= 0; idx--) {
              if (rootNodeOverlapsRb(upperGroup[idx], rb)) {
                lastIdx = idx;
                break;
              }
            }
            if (lastIdx >= 0) {
              // Ensure items 0..lastIdx are non-overlapping before shifting upward together.
              for (let idx = lastIdx - 1; idx >= 0; idx--) {
                const maxBot = upperGroup[idx + 1].absY - 16;
                if (upperGroup[idx].absY + upperGroup[idx].totalH > maxBot) {
                  upperGroup[idx].absY = g.floor(maxBot - upperGroup[idx].totalH);
                }
              }
              const dy = g.floor(rb.absY - ROOT_NODE_MARGIN - (upperGroup[lastIdx].absY + upperGroup[lastIdx].totalH));
              if (dy < 0) {
                for (let idx = 0; idx <= lastIdx; idx++) upperGroup[idx].absY += dy;
                moved = true;
              }
            }
          }
        }
      }
      // 3. Ensure no two rootNodes overlap each other after boundary avoidance (never push into a rootBoundary).
      const sortedRootNodes = [...rootNodes].sort((a, b) => a.absY - b.absY || a.absX - b.absX);
      for (let i = 0; i < sortedRootNodes.length; i++) {
        for (let j = i + 1; j < sortedRootNodes.length; j++) {
          const [a, c] = [sortedRootNodes[i], sortedRootNodes[j]];
          const hOv = a.extLeft < c.extRight + 16 && c.extLeft < a.extRight + 16;
          const vOv = a.absY < c.absY + c.totalH + 16 && c.absY < a.absY + a.totalH + 16;
          if (hOv && vOv) {
            const newC = g.ceil(a.absY + a.totalH + 16);
            const cWouldHitRb = rootBoundaries.some(
              (rb) =>
                c.extLeft < rb.absX + rb.absW + ROOT_NODE_MARGIN &&
                rb.absX < c.extRight + ROOT_NODE_MARGIN &&
                newC < rb.absY + rb.absH + ROOT_NODE_MARGIN &&
                rb.absY < newC + c.totalH + ROOT_NODE_MARGIN,
            );
            if (cWouldHitRb || (c.lane === 'upper' && a.lane === 'upper')) {
              a.absY = g.floor(c.absY - 16 - a.totalH);
            } else {
              c.absY = newC;
            }
            moved = true;
          }
        }
      }
      if (!moved) break;
    }

    const isAncestorBoundary = (ancId, descId) => {
      if (!ancId || !descId) return false;
      let cur = boundaryMap.get(descId);
      while (cur) {
        if (cur.id === ancId) return true;
        cur = cur.parent ? boundaryMap.get(cur.parent) : null;
      }
      return false;
    };
    const hasSameColEdge = (n) =>
      edges.some((ed) => {
        const oId = ed.from === n.id ? ed.to : ed.to === n.id ? ed.from : null;
        const o = oId ? nodeById.get(oId) : null;
        return o && o.col === n.col && o.lane === n.lane;
      });

    // Check wall-clearance for adjacent-column horizontal edges so labels never straddle outlines.
    const wallPadChanges = [];
    for (const e of edges) {
      const a = nodeById.get(e.from);
      const b = nodeById.get(e.to);
      if (!a || !b || a.col === b.col) continue;
      const [leftN, rightN] = a.col < b.col ? [a, b] : [b, a];
      const idxL = cols.indexOf(leftN.col);
      const idxR = cols.indexOf(rightN.col);
      if (idxR !== idxL + 1) continue;
      const labelText =
        e.step != null && e.label ? `${e.step} ${e.label}` : e.step != null ? `${e.step}` : e.label || '';
      if (!labelText) continue;
      const lw = textSize(labelText, TYPE.small.size, Infinity).w;
      const needW = lw + 6;
      const spanStart = hasSameColEdge(leftN) ? Math.max(leftN.absRight, leftN.extRight + 14) : leftN.absRight;
      const spanEnd = rightN.absX;
      const edgeYMin = Math.min(leftN.absY, rightN.absY);
      const edgeYMax = Math.max(leftN.absY + leftN.iconH, rightN.absY + rightN.iconH);
      const walls = [];
      for (const bnd of boundaries) {
        if (bnd.absY + bnd.absH <= edgeYMin || bnd.absY >= edgeYMax) continue;
        for (const wx of [bnd.absX, bnd.absX + bnd.absW]) {
          if (wx > spanStart + 1 && wx < spanEnd - 1) walls.push(wx);
        }
      }
      const pts = [spanStart, ...[...new Set(walls)].sort((x, y) => x - y), spanEnd];
      let maxSlot = 0;
      for (let k = 0; k < pts.length - 1; k++) maxSlot = Math.max(maxSlot, pts[k + 1] - pts[k]);
      if (maxSlot < needW) {
        const optCosts = [];
        const leftBnd = leftN.boundary ? boundaryMap.get(leftN.boundary) : null;
        const rightBnd = rightN.boundary ? boundaryMap.get(rightN.boundary) : null;
        const leftOwnWall = leftBnd && !isAncestorBoundary(leftBnd.id, rightBnd?.id) && pts.length > 2 ? pts[1] : null;
        const rightOwnWall =
          rightBnd && !isAncestorBoundary(rightBnd.id, leftBnd?.id) && pts.length > 2 ? pts[pts.length - 2] : null;

        if (pts.length >= 4) {
          let bestMid = 0;
          for (let k = 1; k < pts.length - 2; k++) bestMid = Math.max(bestMid, pts[k + 1] - pts[k]);
          const rightBlocked = rightBnd?.childBoundaries?.some(
            (c) => c.minCol <= rightN.col && c.absY < rightN.absY + rightN.totalH && rightN.absY < c.absY + c.absH,
          );
          const leftBlocked = leftBnd?.childBoundaries?.some(
            (c) => c.maxCol >= leftN.col && c.absY < leftN.absY + leftN.totalH && leftN.absY < c.absY + c.absH,
          );
          const canPadRightBnd = rightBnd && !rightBlocked && rightOwnWall != null && leftBnd?.id !== rightBnd.id;
          const canPadLeftBnd = leftBnd && !leftBlocked && leftOwnWall != null && leftBnd.id !== rightBnd?.id;
          if (!canPadRightBnd) bestMid = Math.max(bestMid, pts[pts.length - 1] - pts[pts.length - 2]);
          if (!canPadLeftBnd) bestMid = Math.max(bestMid, pts[1] - pts[0]);
          if (canPadRightBnd) {
            const curInRight = spanEnd - rightOwnWall;
            const rawDelta = bGrid.ceil(needW - curInRight);
            const leftBarrier = pts[pts.length - 3];
            const reqLeftClear = leftBnd && leftOwnWall != null && leftBarrier === leftOwnWall ? siblingGapVal : 8;
            const leftAvail = Math.max(0, rightOwnWall - leftBarrier - reqLeftClear);
            optCosts.push({
              kind: 'padLeft',
              bId: rightBnd.id,
              delta: rawDelta,
              cost: Math.max(0, rawDelta - leftAvail) + rawDelta * 0.15,
            });
          }
          if (canPadLeftBnd) {
            const curInLeft = leftOwnWall - spanStart;
            const rawDelta = bGrid.ceil(needW - curInLeft);
            optCosts.push({ kind: 'padRight', bId: leftBnd.id, delta: rawDelta, cost: rawDelta });
          }
          const gapDelta = bGrid.ceil(needW - bestMid);
          optCosts.push({ kind: 'gap', splitCol: rightN.col, delta: gapDelta, cost: gapDelta });
        } else {
          const gapDelta = bGrid.ceil(needW - maxSlot);
          optCosts.push({ kind: 'gap', splitCol: rightN.col, delta: gapDelta, cost: gapDelta });
        }
        optCosts.sort((x, y) => x.cost - y.cost || x.delta - y.delta);
        if (optCosts[0]?.delta > 0) wallPadChanges.push(optCosts[0]);
      }
    }

    const allTopBoxes = [
      ...rootBoundaries.map((b) => ({ x: b.absX, y: b.absY, w: b.absW, h: b.absH })),
      ...rootNodes.map((n) => ({ x: n.extLeft, y: n.absY, w: n.extRight - n.extLeft, h: n.totalH })),
    ];
    const minX = allTopBoxes.length ? Math.min(...allTopBoxes.map((b) => b.x)) : 0;
    const maxX = allTopBoxes.length ? Math.max(...allTopBoxes.map((b) => b.x + b.w)) : 600;
    return { gapBumps, rootShiftNeeded, wallPadChanges, width: maxX - minX };
  }

  for (const n of nodes) n._baseAbsY = n.absY;

  for (let attempt = 0; attempt < 140; attempt++) {
    const centers = buildColCenters(compactSubGrid ? makeGrid(compactSubGrid) : g);
    const res = computeBoundaryBoxes(centers, curPadSide, siblingBoxGap, interRootGap, compactSubGrid);
    if (res.rootShiftNeeded.length) {
      for (const { rootId, minCol, delta } of res.rootShiftNeeded) {
        rootShiftX.set(rootId, (rootShiftX.get(rootId) || 0) + delta);
        for (const rb of rootBoundaries) {
          if (rb.id !== rootId && rb.minCol > minCol) {
            rootShiftX.set(rb.id, (rootShiftX.get(rb.id) || 0) + delta);
          }
        }
      }
      continue;
    }
    if (res.gapBumps.length) {
      const maxBump = new Map();
      for (const { splitCol, delta } of res.gapBumps) {
        if (delta > 0) maxBump.set(splitCol, Math.max(maxBump.get(splitCol) || 0, delta));
      }
      if (maxBump.size) {
        for (const [splitCol, delta] of maxBump) {
          const idx = cols.indexOf(splitCol);
          if (idx > 0) {
            colGaps[idx - 1] += delta;
            minRequiredGap[idx - 1] = Math.max(minRequiredGap[idx - 1], colGaps[idx - 1]);
          }
        }
        continue;
      }
    }
    if (res.wallPadChanges.length) {
      const ch = res.wallPadChanges[0];
      if (ch.kind === 'padRight') {
        wallPadRight.set(ch.bId, (wallPadRight.get(ch.bId) || 0) + ch.delta);
        continue;
      }
      if (ch.kind === 'padLeft') {
        wallPadLeft.set(ch.bId, (wallPadLeft.get(ch.bId) || 0) + ch.delta);
        continue;
      }
      if (ch.kind === 'gap') {
        const idx = cols.indexOf(ch.splitCol);
        if (idx > 0) {
          colGaps[idx - 1] += ch.delta;
          minRequiredGap[idx - 1] = Math.max(minRequiredGap[idx - 1], colGaps[idx - 1]);
          continue;
        }
      }
    }
    if (res.width > SPACING.maxPageWidth - 24) {
      const excess = res.width - (SPACING.maxPageWidth - 32);
      const adjustable = colGaps.map((gapVal, i) => Math.max(0, gapVal - minRequiredGap[i]));
      const totalAdj = adjustable.reduce((a, b) => a + b, 0);
      if (totalAdj > 0) {
        const bGrid = makeGrid(compactSubGrid || g.size);
        let reduced = false;
        for (let i = 0; i < colGaps.length; i++) {
          if (adjustable[i] > 0) {
            const cut = Math.min(adjustable[i], bGrid.ceil((excess * adjustable[i]) / totalAdj));
            if (cut > 0) {
              colGaps[i] -= cut;
              reduced = true;
            }
          }
        }
        if (reduced) continue;
      }
      const minLeafPad = Math.max(4, Math.floor(g.size / 4));
      if (
        trackPitch > 10 ||
        curPadSide > minLeafPad ||
        siblingBoxGap > 16 ||
        interRootGap > MIN_GUTTER ||
        !compactSubGrid ||
        compactSubGrid > 2
      ) {
        if (trackPitch > 10) {
          trackPitch = Math.max(10, trackPitch - 3);
          const rebuilt = buildBaseGaps(trackPitch);
          baseGap = rebuilt.baseGap;
          minEdgeSpan = rebuilt.minEdgeSpan;
        } else if (siblingBoxGap > 16 || interRootGap > MIN_GUTTER || curPadSide > minLeafPad) {
          siblingBoxGap = Math.max(16, siblingBoxGap - 4);
          interRootGap = Math.max(MIN_GUTTER, interRootGap - 8);
          curPadSide = Math.max(minLeafPad, curPadSide - 4);
        } else if (!compactSubGrid) {
          compactSubGrid = Math.min(8, g.size);
        } else if (compactSubGrid > 4) {
          compactSubGrid = 4;
        } else {
          compactSubGrid = 2;
        }
        wallPadLeft = new Map();
        wallPadRight = new Map();
        rootShiftX = new Map();
        colGaps = [...baseGap];
        minRequiredGap = [...minEdgeSpan];
        continue;
      }
    }
    break;
  }

  const runTrimPass = () => {
    for (const stepSize of [compactSubGrid || g.size, 8, 4, 2]) {
      for (let trimPass = 0; trimPass < 50; trimPass++) {
        const activeSub = stepSize < (compactSubGrid || g.size) ? stepSize : compactSubGrid;
        const nodeGrid = activeSub ? makeGrid(activeSub) : g;
        const centers = buildColCenters(nodeGrid);
        const res = computeBoundaryBoxes(centers, curPadSide, siblingBoxGap, interRootGap, activeSub);
        if (res.width <= SPACING.maxPageWidth - 20) {
          if (activeSub) compactSubGrid = activeSub;
          break;
        }
        let bestIdx = -1;
        let bestSlack = -Infinity;
        for (let i = 0; i < colGaps.length; i++) {
          const floorGap =
            stepSize <= 4
              ? Math.max(
                  colRightExt.get(cols[i]) + colLeftExt.get(cols[i + 1]) + 4,
                  colRightIcon.get(cols[i]) + colLeftIcon.get(cols[i + 1]) + 24,
                  dashMinCenterDist[i],
                )
              : minEdgeSpan[i];
          const slack = colGaps[i] - floorGap;
          if (slack >= stepSize - 1) {
            const saved = colGaps[i];
            colGaps[i] -= stepSize;
            const testCenters = buildColCenters(activeSub ? makeGrid(activeSub) : g);
            const testRes = computeBoundaryBoxes(testCenters, curPadSide, siblingBoxGap, interRootGap, activeSub);
            colGaps[i] = saved;
            if (
              !testRes.gapBumps.length &&
              !testRes.rootShiftNeeded.length &&
              testRes.wallPadChanges.length <= res.wallPadChanges.length &&
              slack > bestSlack
            ) {
              bestSlack = slack;
              bestIdx = i;
            }
          }
        }
        if (bestIdx >= 0) {
          compactSubGrid = activeSub;
          colGaps[bestIdx] -= stepSize;
        } else {
          break;
        }
      }
    }
  };

  runTrimPass();

  let postTrimCenters = buildColCenters(compactSubGrid ? makeGrid(compactSubGrid) : g);
  let postTrimRes = computeBoundaryBoxes(postTrimCenters, curPadSide, siblingBoxGap, interRootGap, compactSubGrid);
  if (postTrimRes.width > SPACING.maxPageWidth && interRootGap > 16) {
    interRootGap = Math.max(16, interRootGap - 8);
    runTrimPass();
    postTrimCenters = buildColCenters(compactSubGrid ? makeGrid(compactSubGrid) : g);
    postTrimRes = computeBoundaryBoxes(postTrimCenters, curPadSide, siblingBoxGap, interRootGap, compactSubGrid);
  }
  if (postTrimRes.width > SPACING.maxPageWidth) {
    const activeSub = compactSubGrid || 2;
    const nodeGrid = makeGrid(activeSub);
    for (let emergency = 0; emergency < 40; emergency++) {
      const centers = buildColCenters(nodeGrid);
      const res = computeBoundaryBoxes(centers, curPadSide, siblingBoxGap, interRootGap, activeSub);
      if (res.width <= SPACING.maxPageWidth) break;
      let bestIdx = -1;
      let bestScore = -Infinity;
      for (let i = 0; i < colGaps.length; i++) {
        const floorGap = Math.max(
          colRightIcon.get(cols[i]) + colLeftIcon.get(cols[i + 1]) + 24,
          colRightExt.get(cols[i]) + colLeftExt.get(cols[i + 1]) + 4,
          dashMinCenterDist[i],
        );
        const slack = colGaps[i] - floorGap;
        if (slack < activeSub) continue;
        const saved = colGaps[i];
        colGaps[i] -= activeSub;
        const testRes = computeBoundaryBoxes(
          buildColCenters(nodeGrid),
          curPadSide,
          siblingBoxGap,
          interRootGap,
          activeSub,
        );
        colGaps[i] = saved;
        if (!testRes.gapBumps.length && !testRes.rootShiftNeeded.length) {
          const wallPenalty = (testRes.wallPadChanges.length - res.wallPadChanges.length) * 100;
          const sc = slack - wallPenalty;
          if (sc > bestScore) {
            bestScore = sc;
            bestIdx = i;
          }
        }
      }
      if (bestIdx >= 0) {
        compactSubGrid = activeSub;
        colGaps[bestIdx] -= activeSub;
      } else {
        break;
      }
    }
  }

  const finalCenters = buildColCenters(compactSubGrid ? makeGrid(compactSubGrid) : g);
  computeBoundaryBoxes(finalCenters, curPadSide, siblingBoxGap, interRootGap, compactSubGrid);

  const allBoxes = [
    ...rootBoundaries.map((b) => ({ x: b.absX, y: b.absY, w: b.absW, h: b.absH })),
    ...rootNodes.map((n) => ({ x: n.extLeft, y: n.absY, w: n.extRight - n.extLeft, h: n.totalH })),
  ];
  const minAbsX = allBoxes.length ? Math.min(...allBoxes.map((b) => b.x)) : 16;
  const minAbsY = allBoxes.length ? Math.min(...allBoxes.map((b) => b.y)) : 56;
  const topAnchorY = hasTopBypass ? 72 : 56;

  const shiftX = (compactSubGrid ? makeGrid(compactSubGrid) : g).snap(Math.max(16, g.size) - minAbsX);
  const shiftY = g.snap(topAnchorY - minAbsY);

  for (const b of boundaries) {
    b.absX += shiftX;
    b.absY += shiftY;
  }
  for (const n of nodes) {
    n.absX += shiftX;
    n.absY += shiftY;
    n.extLeft += shiftX;
    n.extRight += shiftX;
  }

  const absBox = new Map();
  for (const b of boundaries) absBox.set(b.id, { x: b.absX, y: b.absY, w: b.absW, h: b.absH });
  for (const n of nodes) absBox.set(n.id, { x: n.absX, y: n.absY, w: n.iconW, h: n.iconH });

  for (const b of boundaries) {
    const pBox = b.parent ? absBox.get(b.parent) : { x: 0, y: 0 };
    b.relX = b.absX - pBox.x;
    b.relY = b.absY - pBox.y;
  }
  for (const n of nodes) {
    const pBox = n.boundary ? absBox.get(n.boundary) : { x: 0, y: 0 };
    n.relX = n.absX - pBox.x;
    n.relY = n.absY - pBox.y;
  }

  return { absBox, boundaries, boundaryMap, rootBoundaries, nodes, rootNodes };
}

export function layoutTables(spec, layout, hasBorderNetworkSibling, g) {
  const { absBox, rootBoundaries, nodes } = layout;
  // A root node's caption hangs below its icon; tables placed below must clear the caption too.
  const topBoxes = [
    ...rootBoundaries.map((b) => absBox.get(b.id)),
    ...nodes
      .filter((n) => !n.boundary)
      .map((n) => ({ x: n.extLeft, y: n.absY, w: n.extRight - n.extLeft, h: n.totalH })),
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
    const rowH = g.ceil(28);
    const headerH = g.ceil(TYPE.caption.headerStartSize);
    const keyH = g.ceil(headerH + spec.key.length * rowH);
    const keyX = Math.max(diagramLeft, Math.floor((diagramRight - keyW) / 8) * 8);
    let keyY = g.ceil(bottomBelow(keyX, keyW) + 24);
    if (notes && notes.x < keyX + keyW && keyX < notes.x + notes.w && keyY < notes.y + notes.h + 16) {
      keyY = g.ceil(notes.y + notes.h + 24);
    }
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

export function adjustTablesAndPageAfterRouting(tables, routed, layout, g) {
  if (!routed.length) return;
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
  void layout;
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
      if (p.x < box.x && q.x > box.x) entered++;
      else if (q.x < box.x && p.x > box.x) exited++;
      if (p.x > box.x + box.w && q.x < box.x + box.w) entered++;
      else if (q.x > box.x + box.w && p.x < box.x + box.w) exited++;
    }
  } else if (Math.abs(p.x - q.x) < 0.5) {
    const x = (p.x + q.x) / 2;
    if (x > box.x && x < box.x + box.w) {
      if (p.y < box.y && q.y > box.y) entered++;
      else if (q.y < box.y && p.y > box.y) exited++;
      if (p.y > box.y + box.h && q.y < box.y + box.h) entered++;
      else if (q.y > box.y + box.h && p.y < box.y + box.h) exited++;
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

/**
 * Stage 3: Standard 2D Orthogonal Visibility-Grid A* Router with Track Reservation,
 * Monotonic Boundary Crossings, Same-Side Port Ordering, and 2-Pass Label Placement.
 */
export function routeEdges(spec, layout, tables, g) {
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
      const w = Math.max(szCheck.w, szRender.w);
      const h = Math.max(szCheck.h, szRender.h);
      textObstacles.push({
        owner: n.id,
        kind: 'caption',
        box: { x: b.x + b.w / 2 - w / 2, y: b.y + b.h + 2, w, h },
        checkBox: { x: b.x + b.w / 2 - szCheck.w / 2, y: b.y + b.h + 2, w: szCheck.w, h: szCheck.h },
      });
    }
  }
  for (const b of boundaries) {
    const box = absBox.get(b.id);
    const szCheck = textSize(b.labelHtml, b.fontSize, box.w - 8);
    const spacingLeft = b.spacingLeft ?? 8;
    const w = Math.ceil(szCheck.w * 1.04);
    const h = szCheck.h;
    textObstacles.push({
      owner: b.id,
      kind: 'title',
      box: { x: box.x + 2 + spacingLeft, y: box.y + 2, w, h },
      checkBox: { x: box.x + 2 + spacingLeft, y: box.y + 2, w: szCheck.w, h: szCheck.h },
    });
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
        if (b - MIN_STUB >= a + 4) {
          outEntries.push({ v: b - MIN_STUB, prio: 1 });
        }
        if (a + MIN_STUB <= b - 4) {
          outEntries.push({ v: a + MIN_STUB, prio: 1 });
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

  // Explicit 16px perpendicular clearance rails outside every structural wall.
  for (const box of structuralBoxes) {
    if (box.x - MIN_STUB >= xLeftBound) xsEntries.push({ v: box.x - MIN_STUB, prio: 2 });
    if (box.x + box.w + MIN_STUB <= xRightBound) xsEntries.push({ v: box.x + box.w + MIN_STUB, prio: 2 });
    if (box.y - MIN_STUB >= yTopBound) ysEntries.push({ v: box.y - MIN_STUB, prio: 2 });
    if (box.y + box.h + MIN_STUB <= yBotBound) ysEntries.push({ v: box.y + box.h + MIN_STUB, prio: 2 });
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
      if (segs.some((s) => crosses(s, t.checkBox))) return true;
      if (segs.some((s) => crosses(s, t.box))) return true;
    }
    return false;
  };

  const buildPortCandidates = (selfId, otherId, isSource, preferredSlot, multiTrackInfo) => {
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
      const f = Math.round(frac * 1000) / 1000;
      const pt = portCoord(box, side, f);
      const coord = side === 'left' || side === 'right' ? pt.y : pt.x;
      if (hasPortConflict(selfId, side, coord, isBnd ? 12 : 8)) return;
      // Reject ports covered by own text obstacle (caption below node or title at boundary top-left)
      const stubLen = 8;
      const stubEnd =
        side === 'left'
          ? { x: pt.x - stubLen, y: pt.y }
          : side === 'right'
            ? { x: pt.x + stubLen, y: pt.y }
            : side === 'top'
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
      cands.push({ side, frac: f, pt, coord, bonus });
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

    let score = snappedPts.length * 25 + (route.length - 2) * 150;
    const cleanStubs = hasCleanStubs(exitPt, entryPt, exitSide, entrySide, snappedPts, MIN_STUB);
    if (!cleanStubs) score += 500000;
    if (hasRouteObstacleHit(route, e.from, e.to)) score += 200000;
    score += countExtraBoundaryCrossings(route, e.from, e.to) * 120000;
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
          else if (dist > 6 && dist <= 16 && ov > 60) score += 600;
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

    for (const gx of gxCandidates) {
      const edgeProbe = {
        id: e.id,
        value: labelText,
        style: getStyleMap(styleBase),
        geometry: { x: gx },
        offset: { x: 0, y: 0 },
      };
      const lbox = edgeLabelBox(edgeProbe, route);
      if (!lbox) continue;
      const paddedLbox = padRect(lbox, 1.5);
      let lscore = Math.abs(gx) * 8;

      // Prefer horizontal segment slightly when equal
      let dist = ((gx + 1) / 2) * totalLen;
      let onHoriz = true;
      for (let i = 0; i < routeSegs.length; i++) {
        if (dist <= segLengths[i] || i === routeSegs.length - 1) {
          const [p, q] = routeSegs[i];
          onHoriz = Math.abs(q.x - p.x) >= Math.abs(q.y - p.y);
          break;
        }
        dist -= segLengths[i];
      }
      if (!onHoriz) lscore += 18;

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
      for (const prevR of otherRoutes) {
        if (prevR.id === e.id) continue;
        const pSegs = segments(prevR.route);
        if (pSegs.some((sg) => crosses(sg, paddedLbox))) lscore += 30000;
        else if (pSegs.some((sg) => crosses(sg, padRect(lbox, 6)))) lscore += 600;
      }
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

  const staticSegBaseCost = (p, q) => {
    const len = Math.hypot(q.x - p.x, q.y - p.y);
    if (len < 0.5) return 0;
    const seg = [p, q];
    let cost = len;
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

    const bndRules = [];
    for (const { id, box } of boundaryBoxes) {
      if (id === fromId || id === toId) continue;
      bndRules.push({ id, box, sIn: containsPoint(box, sc), tIn: containsPoint(box, tc) });
    }
    const occupiedSegments = chosenRoutes.map((prev) => ({
      segments: segments(prev.route),
      sameMeaning: myNormLabel !== '' && myNormLabel === prev.normLabel && e.kind === prev.kind,
    }));

    const dynamicUndirectedCost = (p, q, skipStatic = false) => {
      const seg = [p, q];
      let cost = skipStatic ? staticSegBaseCost(p, q) : 0;

      for (const obs of paddedSolids) {
        if (obs.id === fromId || obs.id === toId) {
          if (crosses(seg, obs.shrink)) cost += 10000000;
          continue;
        }
        if (crosses(seg, obs.pad)) cost += 10000000;
      }
      if (!isFromNode && crosses(seg, shrinkRect(sBox, 2))) cost += 5000000;
      if (!isToNode && crosses(seg, shrinkRect(tBox, 2))) cost += 5000000;

      const isVert = Math.abs(p.x - q.x) < 0.5;
      const segMinX = Math.min(p.x, q.x) - 18;
      const segMaxX = Math.max(p.x, q.x) + 18;
      const segMinY = Math.min(p.y, q.y) - 18;
      const segMaxY = Math.max(p.y, q.y) + 18;

      for (const prev of occupiedSegments) {
        const { sameMeaning } = prev;
        for (const [a, b] of prev.segments) {
          if (
            Math.max(a.x, b.x) < segMinX ||
            Math.min(a.x, b.x) > segMaxX ||
            Math.max(a.y, b.y) < segMinY ||
            Math.min(a.y, b.y) > segMaxY
          ) {
            continue;
          }
          const pv = Math.abs(a.x - b.x) < 0.5;
          if (isVert === pv) {
            const axis = isVert ? 'x' : 'y';
            const along = isVert ? 'y' : 'x';
            const dist = Math.abs(p[axis] - a[axis]);
            const ov =
              Math.min(Math.max(p[along], q[along]), Math.max(a[along], b[along])) -
              Math.max(Math.min(p[along], q[along]), Math.min(a[along], b[along]));
            if (ov > 2) {
              if (dist <= 2) cost += sameMeaning ? 35000 : 150000;
              else if (dist <= 6) cost += 6000;
              else if (dist <= 16 && ov > 60) cost += 600;
            }
          } else {
            const step = [p, q];
            const crossing = repair
              ? stepArrivesAtCrossing(step, [a, b], isVert)
              : isVert
                ? runsCross(step, [a, b])
                : runsCross([a, b], step);
            if (crossing) cost += 3500;
          }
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
        const { entered, exited } = boundaryTransitionCounts(p, q, br.box);
        if (br.sIn === br.tIn) {
          if (entered > 0 || exited > 0) cost += 5000000;
        } else if (br.sIn) {
          if (entered > 0 || exited > 1) cost += 5000000;
        } else {
          if (exited > 0 || entered > 1) cost += 5000000;
        }
      }
      return cost;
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

    const totalGridStates = 2 * Nx * Ny;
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
      if (port.side === 'left' || port.side === 'right') {
        const iy = nearestGridIdx(ys, pt.y);
        if (Math.abs(ys[iy] - pt.y) > 1.2) return null;
        let ix = nearestGridIdx(xs, pt.x);
        if (port.side === 'right') {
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
      if (port.side === 'bottom') {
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
      const state = (step.iy * Nx + step.ix) * 2 + step.dir;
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
      const cell = state >> 1;
      const iy = Math.floor(cell / Nx);
      const ix = cell - iy * Nx;
      const pState = parent[state];
      let inDx = 0;
      let inDy = 0;
      if (pState !== -1) {
        const pCell = pState >> 1;
        const prevIy = Math.floor(pCell / Nx);
        const prevIx = pCell - prevIy * Nx;
        inDx = ix - prevIx;
        inDy = iy - prevIy;
      } else {
        const sSide = startRef.get(state)?.port?.side;
        if (sSide === 'right') inDx = 1;
        else if (sSide === 'left') inDx = -1;
        else if (sSide === 'bottom') inDy = 1;
        else if (sSide === 'top') inDy = -1;
      }

      const goalsHere = goalTransitions.get(state);
      if (goalsHere) {
        for (const gt of goalsHere) {
          if (dir === gt.stepDir) {
            const outDx = gt.port.side === 'left' ? 1 : gt.port.side === 'right' ? -1 : 0;
            const outDy = gt.port.side === 'top' ? 1 : gt.port.side === 'bottom' ? -1 : 0;
            if (inDx * outDx + inDy * outDy <= 0) continue;
          }
          const tot = curG + gt.cost;
          if (tot < bestGoalCost) {
            bestGoalCost = tot;
            bestGoal = { endState: state, endPort: gt.port, endGp: gt.gp };
          }
        }
      }

      // Neighbor moves: right, left, down, up (directed boundary costs, no 180-deg U-turns!)
      if (ix + 1 < Nx && !(dir === 0 && inDx < 0)) {
        const nDir = 0;
        const nState = (iy * Nx + (ix + 1)) * 2 + nDir;
        if (!closed[nState]) {
          const nextG = curG + horizontalCost(iy, ix, true) + (dir !== nDir ? BEND_PENALTY : 0);
          if (nextG < gCost[nState]) {
            gCost[nState] = nextG;
            parent[nState] = state;
            heap.push(nState, nextG + heuristic(xs[ix + 1], ys[iy]));
          }
        }
      }
      if (ix - 1 >= 0 && !(dir === 0 && inDx > 0)) {
        const nDir = 0;
        const nState = (iy * Nx + (ix - 1)) * 2 + nDir;
        if (!closed[nState]) {
          const nextG = curG + horizontalCost(iy, ix - 1, false) + (dir !== nDir ? BEND_PENALTY : 0);
          if (nextG < gCost[nState]) {
            gCost[nState] = nextG;
            parent[nState] = state;
            heap.push(nState, nextG + heuristic(xs[ix - 1], ys[iy]));
          }
        }
      }
      if (iy + 1 < Ny && !(dir === 1 && inDy < 0)) {
        const nDir = 1;
        const nState = ((iy + 1) * Nx + ix) * 2 + nDir;
        if (!closed[nState]) {
          const nextG = curG + verticalCost(iy, ix, true) + (dir !== nDir ? BEND_PENALTY : 0);
          if (nextG < gCost[nState]) {
            gCost[nState] = nextG;
            parent[nState] = state;
            heap.push(nState, nextG + heuristic(xs[ix], ys[iy + 1]));
          }
        }
      }
      if (iy - 1 >= 0 && !(dir === 1 && inDy > 0)) {
        const nDir = 1;
        const nState = ((iy - 1) * Nx + ix) * 2 + nDir;
        if (!closed[nState]) {
          const nextG = curG + verticalCost(iy - 1, ix, false) + (dir !== nDir ? BEND_PENALTY : 0);
          if (nextG < gCost[nState]) {
            gCost[nState] = nextG;
            parent[nState] = state;
            heap.push(nState, nextG + heuristic(xs[ix], ys[iy - 1]));
          }
        }
      }
    }

    if (!bestGoal) return null;
    const revGridPts = [];
    let cur = bestGoal.endState;
    let startState = cur;
    while (cur !== -1) {
      const cell = cur >> 1;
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

    const startPorts = buildPortCandidates(e.from, e.to, true, outSideSlot.get(e.id), mInfo);
    const endPorts = buildPortCandidates(e.to, e.from, false, inSideSlot.get(e.id), mInfo);
    const candidateEvalPool = [];

    // 1. Direct 0-bend and 1-bend aligned candidates across top ports
    for (const sp of startPorts) {
      for (const ep of endPorts) {
        if (
          sp.side === 'right' &&
          ep.side === 'left' &&
          Math.abs(sp.pt.y - ep.pt.y) <= 0.5 &&
          ep.pt.x - sp.pt.x >= MIN_STUB
        ) {
          const ev = evaluateCandidateRoute(e, sp.pt, ep.pt, [], styleBase, labelText, myNormLabel);
          if (ev) candidateEvalPool.push({ ...ev, sp, ep });
        } else if (
          sp.side === 'left' &&
          ep.side === 'right' &&
          Math.abs(sp.pt.y - ep.pt.y) <= 0.5 &&
          sp.pt.x - ep.pt.x >= MIN_STUB
        ) {
          const ev = evaluateCandidateRoute(e, sp.pt, ep.pt, [], styleBase, labelText, myNormLabel);
          if (ev) candidateEvalPool.push({ ...ev, sp, ep });
        } else if (
          sp.side === 'bottom' &&
          ep.side === 'top' &&
          Math.abs(sp.pt.x - ep.pt.x) <= 0.5 &&
          ep.pt.y - sp.pt.y >= MIN_STUB
        ) {
          const ev = evaluateCandidateRoute(e, sp.pt, ep.pt, [], styleBase, labelText, myNormLabel);
          if (ev) candidateEvalPool.push({ ...ev, sp, ep });
        } else if (
          sp.side === 'top' &&
          ep.side === 'bottom' &&
          Math.abs(sp.pt.x - ep.pt.x) <= 0.5 &&
          sp.pt.y - ep.pt.y >= MIN_STUB
        ) {
          const ev = evaluateCandidateRoute(e, sp.pt, ep.pt, [], styleBase, labelText, myNormLabel);
          if (ev) candidateEvalPool.push({ ...ev, sp, ep });
        } else if ((sp.side === 'left' || sp.side === 'right') && (ep.side === 'top' || ep.side === 'bottom')) {
          const validCorner =
            (sp.side === 'right' ? ep.pt.x >= sp.pt.x + MIN_STUB : ep.pt.x <= sp.pt.x - MIN_STUB) &&
            (ep.side === 'top' ? ep.pt.y >= sp.pt.y + MIN_STUB : ep.pt.y <= sp.pt.y - MIN_STUB);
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
        } else if ((sp.side === 'top' || sp.side === 'bottom') && (ep.side === 'left' || ep.side === 'right')) {
          const validCorner =
            (sp.side === 'bottom' ? ep.pt.y >= sp.pt.y + MIN_STUB : ep.pt.y <= sp.pt.y - MIN_STUB) &&
            (ep.side === 'left' ? ep.pt.x >= sp.pt.x + MIN_STUB : ep.pt.x <= sp.pt.x - MIN_STUB);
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
          c.exitSide,
          c.entrySide,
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
    const start = buildPortCandidates(r.from, r.to, true, outSideSlot.get(r.id), track);
    const end = buildPortCandidates(r.to, r.from, false, inSideSlot.get(r.id), track);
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
        hasCleanStubs(p, q, proposal.exitSide, proposal.entrySide, points) &&
        !hasShortJog(route) &&
        !hasRouteObstacleHit(route, r.from, r.to) &&
        countExtraBoundaryCrossings(route, r.from, r.to) === 0 &&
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
        r.labelBox = lbl.labelBox;
        changed = true;
      }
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
