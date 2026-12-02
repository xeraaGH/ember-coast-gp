// Every tuning number and colour for Ember Coast GP in one place. The world is a fixed
// 1600x1000 coastal loop; the renderer scales it to the window, so no rule below depends on
// the screen size.

export const WORLD = { width: 1600, height: 1000 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Race length in laps. */
export const LAPS = 3;

/** Half the road width in world units. */
export const TRACK_HALF_WIDTH = 62;

export const CAR = {
  length: 34,
  width: 17,
  accel: 330,
  brake: 500,
  reverseAccel: 180,
  maxSpeed: 400,
  offTrackMaxSpeed: 160,
  drag: 0.55,
  steerRate: 2.6,
  grip: 7.5,
  driftGrip: 3.2,
};

/** The six cars on the grid: player first, then five rivals. */
export const DRIVERS = [
  { name: 'Ember', color: '#ff7a1a', dark: '#c24e00', accent: '#ffd23e', shape: 'gt', player: true },
  { name: 'Coral', color: '#ff4d6d', dark: '#b32a44', accent: '#ffffff', shape: 'coupe' },
  { name: 'Teal', color: '#19c2b8', dark: '#0e7d78', accent: '#d8fff7', shape: 'open' },
  { name: 'Lime', color: '#a8e10c', dark: '#6d9400', accent: '#1d2b00', shape: 'gt' },
  { name: 'Violet', color: '#8b5cf6', dark: '#5b34b8', accent: '#ffe9ff', shape: 'coupe' },
  { name: 'Ivory', color: '#f2ead8', dark: '#b8ab8d', accent: '#c0392b', shape: 'open' },
];

export const PALETTE = {
  sea: '#1d4e6b',
  sand: '#e8c98f',
  grass: '#3f7a44',
  grassDark: '#356b3a',
  road: '#3a3f4a',
  roadEdge: '#f4f1e6',
  kerbA: '#e8442e',
  kerbB: '#f4f1e6',
  hud: '#10151d',
  hudPanel: 'rgba(12, 18, 28, 0.82)',
  text: '#f5f1e6',
  muted: '#aab4c0',
  gold: '#ffd23e',
  spark: '#ffcf4d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best lap is kept between visits (this browser only). */
export const BEST_KEY = 'ember-coast-gp.best-lap';
