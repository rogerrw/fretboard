import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fretMapFromPoints, type FretMap, type Vec3 } from '../src/instruments/stratocaster/fret-map.ts';

type Quaternion = readonly [number, number, number, number];

const SCALE = 0.65;
const NUT_Y = 0.8;
const SADDLE_Y = NUT_Y - SCALE;
const STEEL_NODE = 'Steel strings and frets assembly';

test('synthetic steel finds the nut, 21 frets on 12-TET, and the saddle', () => {
  const fretYs = Array.from({ length: 21 }, (_, i) => NUT_Y - fretDistance(SCALE, i + 1));
  const extraYs = [0.128, 0.112];
  const points: Vec3[] = [
    ...bar(NUT_Y, 0.042, 0.0405, 30),
    ...fretYs.flatMap((y) => bar(y, 0.05, 0.0357, 30)),
    ...bar(SADDLE_Y, 0.056, 0.0405, 90),
    ...extraYs.flatMap((y) => bar(y, 0.056, 0.0352, 30)),
    ...strings(NUT_Y + 0.02, SADDLE_Y),
  ];

  const map = fretMapFromPoints(points);

  assert.equal(map.fretCount, 21);
  assert.equal(map.frets.length, 22);
  assert.equal(map.frets[0].fret, 0);
  assert.deepEqual(map.frets[0].center, map.nut);
  assert.ok(Math.abs(map.nut[1] - NUT_Y) <= 0.001);
  assert.ok(Math.abs(map.saddle[1] - SADDLE_Y) <= 0.001);
  assert.ok(Math.abs(map.scaleLength - SCALE) <= 0.001);
  for (const y of extraYs) {
    assert.ok(map.frets.every((anchor) => Math.abs(anchor.center[1] - y) > 0.005));
  }
  assertFretsOnScale(map, SCALE, 0.001);
});

test('the real stratocaster.glb yields 21 frets on 12-TET', () => {
  const map = fretMapFromPoints(steelPointsFromGlb('public/models/stratocaster.glb'));

  assert.equal(map.fretCount, 21);
  assert.equal(map.frets.length, 22);
  assert.ok(map.scaleLength > 0.6 && map.scaleLength < 0.7, `scale length ${map.scaleLength}`);
  assert.ok(map.nut[1] > map.frets[1].center[1]);
  assert.ok(map.frets[1].center[1] > map.frets[21].center[1]);
  assert.ok(map.frets[21].center[1] > map.saddle[1]);
  assert.ok(map.frets.every((anchor) => anchor.across[0] > 0));
  assertFretsOnScale(map, map.scaleLength, 0.005);
});

function fretDistance(scaleLength: number, fret: number): number {
  return scaleLength * (1 - Math.pow(2, -fret / 12));
}

function assertFretsOnScale(map: FretMap, scaleLength: number, tolerance: number) {
  const length = Math.hypot(...subtract(map.saddle, map.nut));
  const neck = subtract(map.saddle, map.nut).map((value) => value / length);
  map.frets.forEach((anchor, fret) => {
    assert.equal(anchor.fret, fret);
    const offset = subtract(anchor.center, map.nut);
    const measured = offset[0] * neck[0] + offset[1] * neck[1] + offset[2] * neck[2];
    const error = Math.abs(measured - fretDistance(scaleLength, fret));
    assert.ok(error <= tolerance, `fret ${fret} is ${(error * 1000).toFixed(2)}mm off 12-TET`);
  });
}

function subtract(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function bar(y: number, width: number, front: number, samplesAcross: number): Vec3[] {
  const points: Vec3[] = [];
  for (const dy of [-0.0006, -0.0003, 0, 0.0003, 0.0006]) {
    for (const z of [front, front - 0.0005]) {
      for (let i = 0; i < samplesAcross; i++) {
        points.push([width * (i / (samplesAcross - 1) - 0.5), y + dy, z]);
      }
    }
  }
  return points;
}

function strings(top: number, bottom: number): Vec3[] {
  const points: Vec3[] = [];
  for (let s = 0; s < 6; s++) {
    const x = 0.009 * (s - 2.5);
    for (let y = top; y >= bottom; y -= 0.001) points.push([x, y, 0.038]);
  }
  return points;
}

function steelPointsFromGlb(path: string): Vec3[] {
  const glb = readFileSync(path);
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString('utf8'));
  const binary = glb.subarray(20 + jsonLength + 8);

  const node = json.nodes.find((candidate: { name?: string }) => candidate.name === STEEL_NODE);
  assert.ok(node, `no node named ${STEEL_NODE}`);
  const rotation: Quaternion = node.rotation ?? [0, 0, 0, 1];
  const translation: Vec3 = node.translation ?? [0, 0, 0];

  const points: Vec3[] = [];
  for (const primitive of json.meshes[node.mesh].primitives) {
    const accessor = json.accessors[primitive.attributes.POSITION];
    const view = json.bufferViews[accessor.bufferView];
    const start = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
    const stride = view.byteStride ?? 12;
    for (let i = 0; i < accessor.count; i++) {
      const at = start + i * stride;
      const local: Vec3 = [binary.readFloatLE(at), binary.readFloatLE(at + 4), binary.readFloatLE(at + 8)];
      const [x, y, z] = rotate(local, rotation);
      points.push([x + translation[0], y + translation[1], z + translation[2]]);
    }
  }
  return points;
}

function rotate([x, y, z]: Vec3, [qx, qy, qz, qw]: Quaternion): Vec3 {
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  return [
    x + qw * tx + (qy * tz - qz * ty),
    y + qw * ty + (qz * tx - qx * tz),
    z + qw * tz + (qx * ty - qy * tx),
  ];
}
