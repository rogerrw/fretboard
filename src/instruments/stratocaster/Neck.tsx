import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  FRET_COUNT,
  FRETBOARD_END_Y,
  FRETBOARD_RADIUS,
  FRETBOARD_THICKNESS,
  HEEL_Y,
  INLAY_FRETS,
  NECK_DEPTH_HEEL,
  NECK_DEPTH_NUT,
  NUT_Y,
  crownDrop,
  fretY,
  fretboardHalfWidth,
} from './dimensions';
import { fretboardGeometry, loftProfiles, useDisposable, type Profile } from './geometry';
import { bone, fretboardMaple, ink, maple, nickel, walnut } from './materials';

const STATIONS = 28;

export function Neck() {
  const neck = useDisposable(() => loftProfiles(neckStations()), []);
  const board = useDisposable(
    () => fretboardGeometry(FRETBOARD_END_Y, NUT_Y, fretboardHalfWidth, FRETBOARD_THICKNESS, FRETBOARD_RADIUS),
    [],
  );
  const frets = useDisposable(() => buildFrets(), []);
  const dots = useDisposable(() => buildDots(), []);
  const sideDots = useDisposable(() => buildSideDots(), []);
  const stripe = useDisposable(() => buildSkunkStripe(), []);

  return (
    <group>
      <mesh geometry={neck} material={maple} />
      <mesh geometry={stripe} material={walnut} />
      <mesh geometry={board} material={fretboardMaple} position={[0, 0, 0]} />
      <mesh geometry={frets} material={nickel} />
      <mesh geometry={dots} material={ink} />
      <mesh geometry={sideDots} material={ink} />
      <mesh material={bone} position={[0, NUT_Y + 0.07, FRETBOARD_THICKNESS * 0.55]}>
        <boxGeometry args={[fretboardHalfWidth(NUT_Y) * 2 + 0.02, 0.15, FRETBOARD_THICKNESS + 0.08]} />
      </mesh>
    </group>
  );
}

function neckStations() {
  return Array.from({ length: STATIONS }, (_, index) => {
    const t = index / (STATIONS - 1);
    const y = THREE.MathUtils.lerp(HEEL_Y, NUT_Y, t);
    const depth = neckDepth(y);
    const halfWidth = Math.max(fretboardHalfWidth(y) - 0.045, 0.55);
    return { y, profile: neckProfile(halfWidth, depth) };
  });
}

function neckDepth(y: number): number {
  const heelT = THREE.MathUtils.clamp((y - HEEL_Y) / (NUT_Y - HEEL_Y), 0, 1);
  const base = THREE.MathUtils.lerp(NECK_DEPTH_HEEL, NECK_DEPTH_NUT, heelT);
  const volute = THREE.MathUtils.smoothstep(y, NUT_Y - 1.35, NUT_Y);
  return THREE.MathUtils.lerp(base, 0.36, volute);
}

function neckProfile(halfWidth: number, depth: number): Profile {
  const points: [number, number][] = [];
  const topSegments = 6;
  for (let i = 0; i <= topSegments; i += 1) {
    points.push([THREE.MathUtils.lerp(-halfWidth, halfWidth, i / topSegments), 0]);
  }
  const backSegments = 16;
  for (let i = 1; i < backSegments; i += 1) {
    const angle = (Math.PI * i) / backSegments;
    const x = Math.cos(angle) * halfWidth * 0.97;
    const z = -depth * Math.sin(angle) ** 0.8;
    points.push([x, z]);
  }
  return points;
}

function buildFrets(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let fret = 1; fret <= FRET_COUNT; fret += 1) {
    const y = fretY(fret);
    const half = fretboardHalfWidth(y) + 0.012;
    const points: THREE.Vector3[] = [];
    const segments = 8;
    for (let i = 0; i <= segments; i += 1) {
      const x = THREE.MathUtils.lerp(-half, half, i / segments);
      points.push(new THREE.Vector3(x, y, FRETBOARD_THICKNESS - crownDrop(x) + 0.01));
    }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, 0.029, 5, false));
  }
  return mergeParts(parts);
}

function buildDots(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const fret of INLAY_FRETS) {
    const y = (fretY(fret) + fretY(fret - 1)) / 2;
    const xs = fret === 12 ? [-0.3, 0.3] : [0];
    for (const x of xs) {
      const geometry = new THREE.CylinderGeometry(0.105, 0.105, 0.02, 18);
      geometry.rotateX(Math.PI / 2);
      geometry.translate(x, y, FRETBOARD_THICKNESS - crownDrop(x) + 0.008);
      parts.push(geometry);
    }
  }
  return mergeParts(parts);
}

function buildSideDots(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const fret of INLAY_FRETS) {
    const y = (fretY(fret) + fretY(fret - 1)) / 2;
    const x = fretboardHalfWidth(y) + 0.004;
    const geometry = new THREE.SphereGeometry(0.042, 10, 8);
    geometry.translate(x, y, FRETBOARD_THICKNESS * 0.42);
    parts.push(geometry);
  }
  return mergeParts(parts);
}

function buildSkunkStripe(): THREE.BufferGeometry {
  const segments = 32;
  const half = 0.07;
  const positions: number[] = [];
  const indices: number[] = [];
  const y0 = HEEL_Y + 0.15;
  const y1 = NUT_Y - 1.05;

  for (let i = 0; i <= segments; i += 1) {
    const y = THREE.MathUtils.lerp(y0, y1, i / segments);
    const z = -neckDepth(y) - 0.012;
    positions.push(-half, y, z, half, y, z);
  }
  for (let i = 0; i < segments; i += 1) {
    const a = i * 2;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  parts.forEach((part) => part.dispose());
  if (!merged) throw new Error('Failed to merge neck geometry');
  return merged;
}
