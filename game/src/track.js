// The Ember Coast loop: a closed Catmull-Rom spline through hand-placed control points.
// One long start straight along the shore, a tight hairpin at the far end, an S-curve
// through the dunes, then a sweeping left-hander back to the straight. The track precomputes
// a dense sample list so cars, the renderer and the lap logic all share one centreline.

import { TRACK_HALF_WIDTH, WORLD } from './config.js';

/** Control points of the loop, in world units. The start/finish sits on the bottom straight. */
const CONTROL = [
  { x: 620, y: 845 },
  { x: 1050, y: 830 },
  { x: 1360, y: 780 },
  { x: 1490, y: 620 },
  { x: 1440, y: 430 },
  { x: 1240, y: 330 },
  { x: 1060, y: 400 },
  { x: 920, y: 280 },
  { x: 720, y: 330 },
  { x: 560, y: 220 },
  { x: 360, y: 270 },
  { x: 200, y: 420 },
  { x: 130, y: 620 },
  { x: 220, y: 830 },
];

const SAMPLES_PER_SEGMENT = 48;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function buildSamples() {
  const pts = [];
  const n = CONTROL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL[(i - 1 + n) % n];
    const p1 = CONTROL[i];
    const p2 = CONTROL[(i + 1) % n];
    const p3 = CONTROL[(i + 2) % n];
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      pts.push(catmullRom(p0, p1, p2, p3, s / SAMPLES_PER_SEGMENT));
    }
  }
  // Heading, cumulative distance and a cheap curvature estimate per sample.
  const count = pts.length;
  let length = 0;
  for (let i = 0; i < count; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % count];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    a.heading = Math.atan2(dy, dx);
    a.dist = length;
    length += Math.hypot(dx, dy);
  }
  for (let i = 0; i < count; i++) {
    const prev = pts[(i - 1 + count) % count];
    const next = pts[(i + 1) % count];
    let turn = next.heading - prev.heading;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    pts[i].curvature = Math.abs(turn);
  }
  return { points: pts, length };
}

const built = buildSamples();

export const TRACK = {
  points: built.points,
  length: built.length,
  count: built.points.length,
  halfWidth: TRACK_HALF_WIDTH,
  bounds: WORLD,
};

/** Wrap an index into the sample ring. */
export function wrapIndex(i) {
  const n = TRACK.count;
  return ((i % n) + n) % n;
}

/**
 * Nearest centreline sample to (x, y), searching a window around a previous index so the
 * lookup stays cheap and never jumps across the loop. Returns { index, dist, lateral } where
 * lateral is signed distance from the centreline (positive = left of travel).
 */
export function nearestSample(x, y, hint) {
  const pts = TRACK.points;
  const n = TRACK.count;
  const window = 24;
  let best = hint;
  let bestD2 = Infinity;
  for (let k = -window; k <= window; k++) {
    const i = wrapIndex(hint + k);
    const p = pts[i];
    const d2 = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d2 < bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  const p = pts[best];
  const dx = x - p.x;
  const dy = y - p.y;
  const lateral = -dx * Math.sin(p.heading) + dy * Math.cos(p.heading);
  return { index: best, dist: Math.sqrt(bestD2), lateral };
}

/** True when (x, y) is on the asphalt. */
export function onTrack(x, y, hint) {
  return nearestSample(x, y, hint).dist <= TRACK.halfWidth;
}

/** Centreline point a number of samples ahead of index, plus its heading. */
export function pointAhead(index, ahead) {
  return TRACK.points[wrapIndex(index + ahead)];
}

/** How sharp the road is `ahead` samples past `index` (0 = straight). */
export function curvatureAhead(index, ahead) {
  let worst = 0;
  for (let k = 0; k < ahead; k++) worst = Math.max(worst, TRACK.points[wrapIndex(index + k)].curvature);
  return worst;
}
