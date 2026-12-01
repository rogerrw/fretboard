import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { BODY_FRONT_Z } from './dimensions';
import { extrudePlate, shapeFromPoints, useDisposable } from './geometry';
import { chrome, parchment, pickguardEdge } from './materials';
import { PICKGUARD_OUTLINE, PICKGUARD_SCREWS } from './shapes';

const THICKNESS = 0.09;
const CENTER_Z = BODY_FRONT_Z + 0.085;

export function Pickguard() {
  const geometry = useDisposable(
    () =>
      extrudePlate(shapeFromPoints(PICKGUARD_OUTLINE, 220), THICKNESS, {
        bevelSize: 0.012,
        bevelThickness: 0.008,
        bevelSegments: 1,
      }),
    [],
  );

  return (
    <group>
      <mesh geometry={geometry} material={[parchment, pickguardEdge]} position={[0, 0, CENTER_Z]} />
      <Screws />
    </group>
  );
}

function Screws() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const z = CENTER_Z + THICKNESS / 2 + 0.012;

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    PICKGUARD_SCREWS.forEach(([x, y], index) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [z]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, PICKGUARD_SCREWS.length]} material={chrome}>
      <cylinderGeometry args={[0.07, 0.07, 0.035, 12]} />
    </instancedMesh>
  );
}
