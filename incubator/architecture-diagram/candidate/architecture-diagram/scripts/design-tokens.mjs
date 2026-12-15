// Single source of truth for draw.io diagram typography, palette, spacing, and style presets.

export const TYPE = {
  h1: { size: 22, bold: true, color: '#0F172A' },
  h2: { size: 16, bold: true, color: '#1E293B' },
  h3: { size: 14, bold: true, color: '#334155' },
  body: { size: 14, bold: false, color: '#1E293B' },
  small: { size: 13, bold: false, color: '#334155' },
  caption: { size: 13, bold: false, headerSize: 14, headerStartSize: 28, color: '#1E293B' },
};

export const COLOR = {
  canvas: '#FFFFFF',
  inkPrimary: '#0F172A',
  inkBody: '#1E293B',
  inkSecondary: '#334155',
  connector: '#334155',
  borderNetwork: '#64748B',
  borderSubtle: '#CBD5E1',
  fallbackStroke: '#94A3B8',
  surfaceNeutral: '#F8FAFC',
  surfaceCompute: '#EFF6FF',
  surfaceData: '#F0FDF4',
};

export const SPACING = {
  grid: 16,
  maxPageWidth: 1400,
  iconSize: 72,
  wideHeight: 40,
  wideMaxWidth: 200,
  wideRatio: 1.6,
  captionWidth: 160,
  siblingGap: 200,
  groupGap: 40,
  containerPadTop: 48,
  containerPadSide: 32,
};

export const STYLE_PRESETS = {
  title: `text;html=1;align=left;verticalAlign=top;whiteSpace=wrap;fontSize=${TYPE.h1.size};fontStyle=1;fontColor=${TYPE.h1.color};strokeColor=none;fillColor=none;`,
  boundaryMajor: `rounded=0;container=1;collapsible=0;html=1;fillColor=${COLOR.canvas};strokeColor=${COLOR.borderNetwork};strokeWidth=1.5;verticalAlign=top;align=left;spacingLeft=8;fontSize=${TYPE.h2.size};fontStyle=1;fontColor=${TYPE.h2.color};`,
  boundaryMinor: `rounded=0;container=1;collapsible=0;html=1;fillColor=none;strokeColor=${COLOR.borderNetwork};strokeWidth=1;verticalAlign=top;align=left;spacingLeft=8;fontSize=${TYPE.h3.size};fontStyle=1;fontColor=${TYPE.h3.color};`,
  logicalGroup: `rounded=1;absoluteArcSize=1;arcSize=8;container=1;collapsible=0;html=1;fillColor=${COLOR.surfaceNeutral};strokeColor=${COLOR.borderSubtle};strokeWidth=1;verticalAlign=top;align=left;spacingLeft=8;fontSize=${TYPE.h3.size};fontStyle=1;fontColor=${TYPE.h3.color};`,
  connectorSolid: `edgeStyle=orthogonalEdgeStyle;startArrow=none;endArrow=block;endFill=1;rounded=0;strokeWidth=1.5;strokeColor=${COLOR.connector};fontSize=${TYPE.small.size};fontColor=${TYPE.small.color};labelBackgroundColor=${COLOR.canvas};html=1;`,
  connectorDashed: `edgeStyle=orthogonalEdgeStyle;startArrow=none;endArrow=block;endFill=1;rounded=0;dashed=1;dashPattern=8 6;strokeWidth=1.5;strokeColor=${COLOR.connector};fontSize=${TYPE.small.size};fontColor=${TYPE.small.color};labelBackgroundColor=${COLOR.canvas};html=1;`,
  keyTable: `shape=table;childLayout=tableLayout;container=1;startSize=${TYPE.caption.headerStartSize};collapsible=0;fontSize=${TYPE.caption.headerSize};fontStyle=1;fontColor=${TYPE.caption.color};align=left;fillColor=${COLOR.canvas};strokeColor=${COLOR.borderSubtle};`,
  legendRowCell: `shape=partialRectangle;connectable=0;fontSize=${TYPE.caption.size};fontColor=${TYPE.caption.color};align=left;fillColor=none;strokeColor=${COLOR.borderSubtle};`,
};
