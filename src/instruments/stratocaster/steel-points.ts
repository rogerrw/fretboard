import { Mesh, Vector3, type Object3D } from 'three';
import type { Vec3 } from './fret-map';

const STEEL_NODE = 'Steel strings and frets assembly';

export function steelPoints(root: Object3D): Vec3[] {
  const matches: Object3D[] = [];
  root.traverse((object) => {
    if (object.userData.name === STEEL_NODE) matches.push(object);
  });
  const [steel] = matches;
  if (steel === undefined) throw new Error(`No node named "${STEEL_NODE}"`);

  steel.updateWorldMatrix(true, true);
  const point = new Vector3();
  const points: Vec3[] = [];
  steel.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    const positions = object.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld);
      points.push([point.x, point.y, point.z]);
    }
  });
  return points;
}
