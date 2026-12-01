/** Inches, unless noted. Origin is the body center: +Y toward the headstock, +Z toward the viewer. */

export const SCALE_LENGTH = 25.5;
export const FRET_COUNT = 21;

export const BODY_LENGTH = 18.1;
export const BODY_WIDTH = 12.7;
export const BODY_THICKNESS = 1.75;
export const BODY_FRONT_Z = BODY_THICKNESS / 2;
export const BODY_BACK_Z = -BODY_THICKNESS / 2;

/** Saddle line. The nut sits one scale length toward the headstock. */
export const BRIDGE_Y = -1.55;
export const NUT_Y = BRIDGE_Y + SCALE_LENGTH;

export const NUT_WIDTH = 1.6875;
export const HEEL_WIDTH = 2.24;
export const FRETBOARD_THICKNESS = 0.22;
export const FRETBOARD_RADIUS = 9.5;

/** Under the fretboard. Real neck depth is this plus the board. */
export const NECK_DEPTH_NUT = 0.64;
export const NECK_DEPTH_HEEL = 0.76;

export const FRETBOARD_BOTTOM_Z = BODY_FRONT_Z + 0.03;
export const FRETBOARD_TOP_Z = FRETBOARD_BOTTOM_Z + FRETBOARD_THICKNESS;

/** Past the 21st fret, just clear of the neck pickup. */
export const FRETBOARD_END_Y = NUT_Y - fretDistanceFromNut(FRET_COUNT) - 0.5;
export const HEEL_Y = 6.35;

export const NUT_STRING_SPREAD = 1.4;
export const BRIDGE_STRING_SPREAD = 2.09;

export const STRING_COUNT = 6;
export const STRING_Z = FRETBOARD_TOP_Z + 0.09;

export const PICKUP_Y = {
  neck: 4.95,
  middle: 2.5,
  bridge: 0.05,
} as const;

export const INLAY_FRETS = [3, 5, 7, 9, 12, 15, 17, 19, 21] as const;

/** Low E to high E. Thick enough to read at a full-instrument view. */
export const STRING_RADIUS = [0.038, 0.032, 0.026, 0.02, 0.016, 0.013] as const;

export function fretDistanceFromNut(fret: number, scale = SCALE_LENGTH): number {
  return scale * (1 - 2 ** (-fret / 12));
}

export function fretY(fret: number): number {
  return NUT_Y - fretDistanceFromNut(fret);
}

export function fretboardHalfWidth(y: number): number {
  const span = NUT_Y - FRETBOARD_END_Y;
  const t = clamp((NUT_Y - y) / span, 0, 1);
  return lerp(NUT_WIDTH / 2, HEEL_WIDTH / 2, t);
}

export function stringX(index: number, y: number): number {
  const t = clamp((NUT_Y - y) / (NUT_Y - BRIDGE_Y), 0, 1);
  const spread = lerp(NUT_STRING_SPREAD, BRIDGE_STRING_SPREAD, t);
  return lerp(-spread / 2, spread / 2, index / (STRING_COUNT - 1));
}

export function crownDrop(x: number, radius = FRETBOARD_RADIUS): number {
  return radius - Math.sqrt(Math.max(radius * radius - x * x, 0));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
