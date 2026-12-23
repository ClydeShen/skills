import { segments } from './routes.mjs';

const between = (value, a, b) => value > Math.min(a, b) + 1 && value < Math.max(a, b) - 1;

export const runsCross = (vertical, horizontal) =>
  between(vertical[0].x, horizontal[0].x, horizontal[1].x) && between(horizontal[0].y, vertical[0].y, vertical[1].y);

export function stepArrivesAtCrossing(step, other, stepIsVertical) {
  const [p, q] = step;
  const [a, b] = other;
  const position = stepIsVertical ? a.y : a.x;
  const start = stepIsVertical ? Math.min(p.y, q.y) : Math.min(p.x, q.x);
  const end = stepIsVertical ? Math.max(p.y, q.y) : Math.max(p.x, q.x);
  const transverse = stepIsVertical ? p.x : p.y;
  return position > start && position <= end && between(transverse, ...(stepIsVertical ? [a.x, b.x] : [a.y, b.y]));
}

export function routeContact(first, second) {
  const vertical = ([p, q]) => p.x === q.x;
  let crossed = false;
  let shared = 0;
  for (const s of segments(first))
    for (const t of segments(second)) {
      if (vertical(s) !== vertical(t)) {
        if (vertical(s) ? runsCross(s, t) : runsCross(t, s)) crossed = true;
      } else {
        const axis = vertical(s) ? 'x' : 'y';
        const along = vertical(s) ? 'y' : 'x';
        if (Math.abs(s[0][axis] - t[0][axis]) > 1) continue;
        const lo = Math.max(Math.min(s[0][along], s[1][along]), Math.min(t[0][along], t[1][along]));
        const hi = Math.min(Math.max(s[0][along], s[1][along]), Math.max(t[0][along], t[1][along]));
        shared += Math.max(0, hi - lo);
      }
    }
  return { crossed, shared };
}

export const sharesPortSide = (a, b) =>
  (a.from === b.from && a.exitSide === b.exitSide) ||
  (a.to === b.to && a.entrySide === b.entrySide) ||
  (a.to === b.from && a.entrySide === b.exitSide) ||
  (a.from === b.to && a.exitSide === b.entrySide);
