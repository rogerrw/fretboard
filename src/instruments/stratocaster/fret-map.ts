export type Vec3 = readonly [number, number, number];

export type FretAnchor = {
  fret: number;
  center: Vec3;
  across: Vec3;
  up: Vec3;
  width: number;
};

export type FretMap = {
  fretCount: number;
  scaleLength: number;
  nut: Vec3;
  saddle: Vec3;
  frets: readonly FretAnchor[];
};

const FRET_COUNT = 21;
const BIN_SIZE = 0.002;
const MIN_BIN_POINTS = 30;
const MIN_BIN_SPAN_X = 0.03;
const MAX_BIN_SPAN_Z = 0.004;
const MAX_MERGE_GAP = 0.004;
const MAX_BAR_HEIGHT = 0.01;
const MAX_FRET_ERROR = 0.005;
const ACROSS: Vec3 = [1, 0, 0];
const UP: Vec3 = [0, 0, 1];

type Bin = {
  index: number;
  count: number;
  minX: number;
  maxX: number;
  sumY: number;
  minZ: number;
  maxZ: number;
};

type Bar = {
  top: number;
  bottom: number;
  count: number;
  minX: number;
  maxX: number;
  sumY: number;
  maxZ: number;
};

export function fretMapFromPoints(points: readonly Vec3[]): FretMap {
  const [nutBar, ...below] = mergeBars(candidateBins(points));
  if (nutBar === undefined) throw new Error('No bars found in the steel points');

  const wires = fretWires(nutBar, below);
  if (wires.length !== FRET_COUNT) {
    throw new Error(`Expected ${FRET_COUNT} frets, found ${wires.length}`);
  }
  const saddleBar = mostPoints(below.slice(wires.length));
  if (saddleBar === undefined) throw new Error('No saddle bar below the fret wires');

  const frets = [nutBar, ...wires].map((bar, fret) => anchor(bar, fret));
  const nut = frets[0].center;
  const saddle = centerOf(saddleBar);
  const scaleLength = Math.hypot(...subtract(saddle, nut));
  const neck = scale(subtract(saddle, nut), 1 / scaleLength);

  for (const { fret, center } of frets) {
    const measured = dot(subtract(center, nut), neck);
    const expected = scaleLength * (1 - Math.pow(2, -fret / 12));
    if (Math.abs(measured - expected) > MAX_FRET_ERROR) {
      throw new Error(
        `Fret ${fret} sits ${(measured * 1000).toFixed(1)}mm from the nut, expected ${(expected * 1000).toFixed(1)}mm`,
      );
    }
  }

  return { fretCount: wires.length, scaleLength, nut, saddle, frets };
}

function candidateBins(points: readonly Vec3[]): Bin[] {
  const bins = new Map<number, Bin>();
  for (const [x, y, z] of points) {
    const index = Math.floor(y / BIN_SIZE);
    const bin = bins.get(index);
    if (bin === undefined) {
      bins.set(index, { index, count: 1, minX: x, maxX: x, sumY: y, minZ: z, maxZ: z });
    } else {
      bin.count += 1;
      bin.minX = Math.min(bin.minX, x);
      bin.maxX = Math.max(bin.maxX, x);
      bin.sumY += y;
      bin.minZ = Math.min(bin.minZ, z);
      bin.maxZ = Math.max(bin.maxZ, z);
    }
  }
  return [...bins.values()]
    .filter(
      (bin) =>
        bin.count >= MIN_BIN_POINTS &&
        bin.maxX - bin.minX >= MIN_BIN_SPAN_X &&
        bin.maxZ - bin.minZ <= MAX_BIN_SPAN_Z,
    )
    .sort((a, b) => b.index - a.index);
}

function mergeBars(bins: readonly Bin[]): Bar[] {
  const bars: Bar[] = [];
  for (const bin of bins) {
    const bar = bars.at(-1);
    if (bar !== undefined && joins(bar, bin)) {
      bar.bottom = bin.index;
      bar.count += bin.count;
      bar.minX = Math.min(bar.minX, bin.minX);
      bar.maxX = Math.max(bar.maxX, bin.maxX);
      bar.sumY += bin.sumY;
      bar.maxZ = Math.max(bar.maxZ, bin.maxZ);
    } else {
      const { index, count, minX, maxX, sumY, maxZ } = bin;
      bars.push({ top: index, bottom: index, count, minX, maxX, sumY, maxZ });
    }
  }
  return bars;
}

function joins(bar: Bar, bin: Bin): boolean {
  const gap = (bar.bottom - bin.index) * BIN_SIZE;
  const height = (bar.top - bin.index + 1) * BIN_SIZE;
  return gap <= MAX_MERGE_GAP && height < MAX_BAR_HEIGHT;
}

function fretWires(nut: Bar, below: readonly Bar[]): Bar[] {
  const wires: Bar[] = [];
  let previous = nut;
  let previousGap = Infinity;
  for (const bar of below) {
    const gap = centerOf(previous)[1] - centerOf(bar)[1];
    if (gap > previousGap) break;
    wires.push(bar);
    previous = bar;
    previousGap = gap;
  }
  return wires;
}

function mostPoints(bars: readonly Bar[]): Bar | undefined {
  return bars.reduce<Bar | undefined>(
    (best, bar) => (best === undefined || bar.count > best.count ? bar : best),
    undefined,
  );
}

function anchor(bar: Bar, fret: number): FretAnchor {
  return { fret, center: centerOf(bar), across: ACROSS, up: UP, width: bar.maxX - bar.minX };
}

function centerOf(bar: Bar): Vec3 {
  return [(bar.minX + bar.maxX) / 2, bar.sumY / bar.count, bar.maxZ];
}

function subtract(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}