import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BODY_BACK_Z, BODY_FRONT_Z, BRIDGE_Y, PICKUP_Y, STRING_Z, stringX } from './dimensions';
import { extrudePlate, roundedRectShape, useDisposable } from './geometry';
import { blackPlastic, chrome, ink, nickel, plasticWhite } from './materials';

const PICKGUARD_FRONT_Z = BODY_FRONT_Z + 0.085 + 0.045;

export function Hardware() {
  return (
    <group>
      <Pickup y={PICKUP_Y.neck} angle={0} />
      <Pickup y={PICKUP_Y.middle} angle={0} />
      <Pickup y={PICKUP_Y.bridge} angle={-0.07} />
      <Bridge />
      <TremoloArm />
      <Knob position={[2.25, -3.15, PICKGUARD_FRONT_Z]} />
      <Knob position={[3.2, -4.05, PICKGUARD_FRONT_Z]} />
      <Knob position={[2.05, -4.65, PICKGUARD_FRONT_Z]} />
      <Switch />
      <OutputJack />
      <StrapButton position={[-2.15, 8.55, 0.35]} rotation={[0.9, 0, 0.5]} />
      <StrapButton position={[0.15, -8.95, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <NeckPlate />
      <TremoloCover />
    </group>
  );
}

function Pickup({ y, angle }: { y: number; angle: number }) {
  const poles = useDisposable(() => buildPoles(), []);
  return (
    <group position={[0, y, PICKGUARD_FRONT_Z + 0.22]} rotation={[0, 0, angle]}>
      <mesh material={plasticWhite}>
        <boxGeometry args={[2.62, 0.64, 0.36]} />
      </mesh>
      <mesh geometry={poles} material={nickel} position={[0, 0, 0.2]} />
    </group>
  );
}

function buildPoles(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const stagger = [0.02, 0.055, 0.01, 0.04, 0.0, 0.03];
  for (let index = 0; index < 6; index += 1) {
    const geometry = new THREE.CylinderGeometry(0.055, 0.055, 0.08 + stagger[index], 10);
    geometry.rotateX(Math.PI / 2);
    geometry.translate(stringX(index, 0) * 0.92, 0, stagger[index] * 0.5);
    parts.push(geometry);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((part) => part.dispose());
  if (!merged) throw new Error('Failed to merge pickup poles');
  return merged;
}

function Bridge() {
  const plate = useDisposable(
    () =>
      extrudePlate(roundedRectShape(3.05, 2.05, 0.08), 0.08, {
        bevelSize: 0.04,
        bevelThickness: 0.025,
        bevelSegments: 2,
      }),
    [],
  );
  const plateZ = PICKGUARD_FRONT_Z + 0.045;
  const saddleHeight = 0.16;
  const saddleCenterZ = STRING_Z - plateZ - saddleHeight / 2;
  return (
    <group position={[0, BRIDGE_Y - 0.72, plateZ]}>
      <mesh geometry={plate} material={chrome} />
      {Array.from({ length: 6 }, (_, index) => {
        const x = stringX(index, BRIDGE_Y);
        return (
          <group key={index} position={[x, 0.72, saddleCenterZ]}>
            <mesh material={nickel}>
              <boxGeometry args={[0.3, 0.46, saddleHeight]} />
            </mesh>
            <mesh material={ink} position={[0, 0.02, saddleHeight / 2]}>
              <boxGeometry args={[0.07, 0.28, 0.02]} />
            </mesh>
            <mesh material={chrome} position={[0, 0.16, saddleHeight / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.12, 8]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function TremoloArm() {
  const geometry = useDisposable(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.25, BRIDGE_Y - 0.85, PICKGUARD_FRONT_Z + 0.28),
      new THREE.Vector3(2.35, BRIDGE_Y - 1.05, PICKGUARD_FRONT_Z + 0.42),
      new THREE.Vector3(3.45, BRIDGE_Y - 1.35, PICKGUARD_FRONT_Z + 0.58),
      new THREE.Vector3(4.35, BRIDGE_Y - 1.7, PICKGUARD_FRONT_Z + 0.78),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.055, 8, false);
  }, []);

  return (
    <group>
      <mesh geometry={geometry} material={chrome} />
      <mesh material={plasticWhite} position={[4.55, BRIDGE_Y - 1.85, PICKGUARD_FRONT_Z + 0.9]} rotation={[0.4, 0.15, 0.7]}>
        <capsuleGeometry args={[0.09, 0.42, 4, 8]} />
      </mesh>
    </group>
  );
}

function Knob({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh material={chrome} position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.4, 0.44, 0.07, 20]} />
      </mesh>
      <mesh material={plasticWhite} position={[0, 0, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.33, 0.38, 0.32, 24]} />
      </mesh>
      <mesh material={chrome} position={[0, 0.2, 0.34]}>
        <boxGeometry args={[0.035, 0.18, 0.03]} />
      </mesh>
    </group>
  );
}

function Switch() {
  return (
    <group position={[2.55, 3.45, PICKGUARD_FRONT_Z]} rotation={[0, 0, -0.35]}>
      <mesh material={ink}>
        <boxGeometry args={[0.16, 0.62, 0.05]} />
      </mesh>
      <mesh material={plasticWhite} position={[0.2, 0.02, 0.16]} rotation={[0, 0, -0.7]}>
        <capsuleGeometry args={[0.075, 0.34, 4, 10]} />
      </mesh>
    </group>
  );
}

function OutputJack() {
  return (
    <group position={[1.85, -7.45, BODY_FRONT_Z + 0.02]} rotation={[0.7, 0.15, 0.2]}>
      <mesh material={chrome} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.48, 0.48, 0.08, 24]} />
      </mesh>
      <mesh material={blackPlastic} position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.09, 16]} />
      </mesh>
    </group>
  );
}

function StrapButton({
  position,
  rotation,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh material={chrome}>
        <cylinderGeometry args={[0.1, 0.1, 0.22, 12]} />
      </mesh>
      <mesh material={chrome} position={[0, 0.16, 0]}>
        <sphereGeometry args={[0.16, 14, 10]} />
      </mesh>
    </group>
  );
}

function NeckPlate() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const screws: ReadonlyArray<readonly [number, number]> = [
    [-0.48, 0.7],
    [0.48, 0.7],
    [-0.48, -0.7],
    [0.48, -0.7],
  ];

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    screws.forEach(([x, y], index) => {
      dummy.position.set(x, y, 0.04);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group position={[0, 7.15, BODY_BACK_Z - 0.02]} rotation={[Math.PI, 0, 0]}>
      <mesh material={chrome}>
        <boxGeometry args={[1.55, 2.15, 0.06]} />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, screws.length]} material={chrome}>
        <cylinderGeometry args={[0.09, 0.09, 0.04, 12]} />
      </instancedMesh>
    </group>
  );
}

function TremoloCover() {
  const plate = useDisposable(() => extrudePlate(roundedRectShape(3.7, 5.6, 0.08), 0.06), []);
  const ref = useRef<THREE.InstancedMesh>(null);
  const screws: ReadonlyArray<readonly [number, number]> = [
    [-1.45, 2.35],
    [1.45, 2.35],
    [-1.45, 0],
    [1.45, 0],
    [-1.45, -2.35],
    [1.45, -2.35],
  ];

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    screws.forEach(([x, y], index) => {
      dummy.position.set(x, y, 0.05);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group position={[0.15, -2.15, BODY_BACK_Z - 0.03]} rotation={[Math.PI, 0, 0]}>
      <mesh geometry={plate} material={blackPlastic} />
      <instancedMesh ref={ref} args={[undefined, undefined, screws.length]} material={chrome}>
        <cylinderGeometry args={[0.06, 0.06, 0.03, 10]} />
      </instancedMesh>
    </group>
  );
}
