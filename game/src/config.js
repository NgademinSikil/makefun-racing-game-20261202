// NEON COAST GP — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever
// the display's rate.
export const STEP = 1 / 60;

// One road piece, in world units; the whole circuit is built from these.
export const SEGMENT_LENGTH = 200;
export const ROAD_WIDTH = 2200;
export const CAMERA_HEIGHT = 1150;
export const CAMERA_DEPTH = 0.84;
export const DRAW_DISTANCE = 240;

// Top speed and how the car gets there, in world units per second.
export const MAX_SPEED = SEGMENT_LENGTH / STEP;
export const ACCEL = MAX_SPEED / 3.2;
export const BRAKE = MAX_SPEED * 0.85;
export const COAST_DECEL = MAX_SPEED / 6;
export const OFFROAD_DECEL = MAX_SPEED * 0.9;
export const OFFROAD_MAX = MAX_SPEED * 0.32;
export const CENTRIFUGAL = 0.31;
export const STEER_RATE = 2.4;

// The race: laps, cars on the grid, and the countdown before the lights.
export const LAPS = 3;
export const RIVAL_COUNT = 7;
export const COUNTDOWN_SECONDS = 3;

// Player and rival car widths, in road units (the road is 2 wide).
export const CAR_WIDTH = 0.24;
export const CAR_GAP = 0.3;

export const PALETTE = {
  skyTop: '#2b1055',
  skyMid: '#7597de',
  skyLow: '#ff9a5a',
  sunCore: '#fff3b0',
  sunGlow: '#ff7e3d',
  sea: '#1d6f8e',
  seaLight: '#7fd4e8',
  mountainFar: '#5b3a75',
  mountainNear: '#3d2350',
  groundLight: '#c98f4e',
  groundDark: '#b57a3e',
  roadLight: '#4a4a55',
  roadDark: '#43434e',
  rumbleLight: '#f5f0e6',
  rumbleDark: '#c62f3b',
  lane: '#e8e4d8',
  player: '#19c2b8',
  playerDark: '#0d7f7a',
  text: '#ffffff',
  textDim: '#ffd9a0',
  panel: 'rgba(16, 10, 32, 0.72)',
  gold: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best total time is kept between visits (this browser only). */
export const BEST_KEY = 'neon-coast-gp.best-ms';

/** The seed the staged screenshot scenes use, so they always look the same. */
export const SHOT_SEED = 7;
