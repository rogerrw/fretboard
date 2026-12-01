import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export function useDisposable<T extends { dispose: () => void }>(factory: () => T, deps: unknown[]): T {
  const value = useMemo(factory, deps);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

export function shapeFromPoints(points: ReadonlyArray<readonly [number, number]>, samples = 280): THREE.Shape {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    true,
    'catmullrom',
    0.42,
  );
  const sampled = curve.getPoints(samples);
  return new THREE.Shape(sampled.slice(0, -1).map((point) => new THREE.Vector2(point.x, point.y)));
}

export function roundedRectPath(
  cx: number,
  cy: number,
  width: number,
  height: number,
  radius: number,
): THREE.Path {
  const path = new THREE.Path();
  appendRoundedRect(path, cx, cy, width, height, radius);
  return path;
}

function appendRoundedRect(
  path: THREE.Path,
  cx: number,
  cy: number,
  width: number,
  height: number,
  radius: number,
) {
  const w = width / 2;
  const h = height / 2;
  const r = Math.min(radius, w, h);
  path.moveTo(cx - w + r, cy - h);
  path.lineTo(cx + w - r, cy - h);
  path.absarc(cx + w - r, cy - h + r, r, -Math.PI / 2, 0, false);
  path.lineTo(cx + w, cy + h - r);
  path.absarc(cx + w - r, cy + h - r, r, 0, Math.PI / 2, false);
  path.lineTo(cx - w + r, cy + h);
  path.absarc(cx - w + r, cy + h - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(cx - w, cy - h + r);
  path.absarc(cx - w + r, cy - h + r, r, Math.PI, (Math.PI * 3) / 2, false);
}

export function roundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  appendRoundedRect(shape, 0, 0, width, height, radius);
  return shape;
}

type ExtrudeOptions = {
  bevelSize?: number;
  bevelThickness?: number;
  bevelSegments?: number;
};

/** Extrudes along +Z and recenters on Z so the mesh origin sits mid-thickness. */
export function extrudePlate(shape: THREE.Shape, depth: number, options: ExtrudeOptions = {}): THREE.ExtrudeGeometry {
  const bevelSize = options.bevelSize ?? 0;
  const bevelThickness = options.bevelThickness ?? 0;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelSize > 0 || bevelThickness > 0,
    bevelSize,
    bevelThickness,
    bevelSegments: options.bevelSegments ?? 3,
    curveSegments: 6,
    steps: 1,
  });
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (box) {
    geometry.translate(0, 0, -(box.max.z + box.min.z) / 2);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export type Profile = ReadonlyArray<readonly [number, number]>;

/** Lofts closed XZ profiles along Y. Each profile must have the same point count. */
export function loftProfiles(stations: ReadonlyArray<{ y: number; profile: Profile }>): THREE.BufferGeometry {
  const count = stations[0]?.profile.length ?? 0;
  const positions: number[] = [];
  const indices: number[] = [];

  for (const station of stations) {
    for (const [x, z] of station.profile) {
      positions.push(x, station.y, z);
    }
  }

  const rings = stations.length;
  for (let ring = 0; ring < rings - 1; ring += 1) {
    for (let i = 0; i < count; i += 1) {
      const next = (i + 1) % count;
      const a = ring * count + i;
      const b = ring * count + next;
      const c = (ring + 1) * count + i;
      const d = (ring + 1) * count + next;
      indices.push(a, b, c, b, d, c);
    }
  }

  cap(0, true);
  cap(rings - 1, false);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;

  function cap(ring: number, flip: boolean) {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < count; i += 1) {
      const offset = (ring * count + i) * 3;
      cx += positions[offset];
      cy += positions[offset + 1];
      cz += positions[offset + 2];
    }
    const center = positions.length / 3;
    positions.push(cx / count, cy / count, cz / count);
    for (let i = 0; i < count; i += 1) {
      const a = ring * count + i;
      const b = ring * count + ((i + 1) % count);
      if (flip) indices.push(center, b, a);
      else indices.push(center, a, b);
    }
  }
}

export function fretboardGeometry(
  y0: number,
  y1: number,
  halfWidthAt: (y: number) => number,
  thickness: number,
  radius: number,
): THREE.BufferGeometry {
  const xSegments = 12;
  const ySegments = 40;
  const vertsX = xSegments + 1;
  const vertsY = ySegments + 1;
  const positions: number[] = [];

  const indexOf = (ix: number, iy: number, layer: 0 | 1) => layer * vertsX * vertsY + iy * vertsX + ix;

  for (let layer = 0; layer < 2; layer += 1) {
    for (let iy = 0; iy < vertsY; iy += 1) {
      const y = THREE.MathUtils.lerp(y0, y1, iy / ySegments);
      const halfWidth = halfWidthAt(y);
      for (let ix = 0; ix < vertsX; ix += 1) {
        const x = THREE.MathUtils.lerp(-halfWidth, halfWidth, ix / xSegments);
        const crown = layer === 1 ? radius - Math.sqrt(Math.max(radius * radius - x * x, 0)) : 0;
        const z = layer === 1 ? thickness - crown : 0;
        positions.push(x, y, z);
      }
    }
  }

  const indices: number[] = [];
  const addQuad = (a: number, b: number, c: number, d: number) => {
    indices.push(a, b, c, b, d, c);
  };

  for (let iy = 0; iy < ySegments; iy += 1) {
    for (let ix = 0; ix < xSegments; ix += 1) {
      const a = indexOf(ix, iy, 1);
      const b = indexOf(ix + 1, iy, 1);
      const c = indexOf(ix, iy + 1, 1);
      const d = indexOf(ix + 1, iy + 1, 1);
      addQuad(a, c, b, d);
      const e = indexOf(ix, iy, 0);
      const f = indexOf(ix + 1, iy, 0);
      const g = indexOf(ix, iy + 1, 0);
      const h = indexOf(ix + 1, iy + 1, 0);
      addQuad(e, f, g, h);
    }
  }

  for (let iy = 0; iy < ySegments; iy += 1) {
    addQuad(indexOf(0, iy, 1), indexOf(0, iy, 0), indexOf(0, iy + 1, 1), indexOf(0, iy + 1, 0));
    addQuad(
      indexOf(xSegments, iy, 0),
      indexOf(xSegments, iy, 1),
      indexOf(xSegments, iy + 1, 0),
      indexOf(xSegments, iy + 1, 1),
    );
  }

  for (let ix = 0; ix < xSegments; ix += 1) {
    addQuad(indexOf(ix, 0, 0), indexOf(ix + 1, 0, 0), indexOf(ix, 0, 1), indexOf(ix + 1, 0, 1));
    addQuad(
      indexOf(ix, ySegments, 1),
      indexOf(ix + 1, ySegments, 1),
      indexOf(ix, ySegments, 0),
      indexOf(ix + 1, ySegments, 0),
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
