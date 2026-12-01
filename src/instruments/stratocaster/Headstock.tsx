import * as THREE from 'three';
import { FRETBOARD_TOP_Z, NUT_Y } from './dimensions';
import { extrudePlate, useDisposable } from './geometry';
import { agedWhite, chrome, maple } from './materials';
import { TUNER_POSTS } from './shapes';

const THICKNESS = 0.56;
const FRONT_Z = FRETBOARD_TOP_Z;
const CENTER_Z = FRONT_Z - THICKNESS / 2;

export function Headstock() {
  const plate = useDisposable(() => {
    const geometry = extrudePlate(headstockShape(), THICKNESS, {
      bevelSize: 0.045,
      bevelThickness: 0.03,
      bevelSegments: 2,
    });
    geometry.translate(0, -0.04, 0);
    return geometry;
  }, []);

  return (
    <group position={[0, NUT_Y, CENTER_Z]}>
      <mesh geometry={plate} material={maple} />
      {TUNER_POSTS.map(([x, y], index) => (
        <Tuner key={index} x={x} y={y} />
      ))}
      <group position={[0.12, 3.25, THICKNESS / 2]}>
        {[-0.16, 0.22].map((x) => (
          <mesh key={x} material={chrome} position={[x, 0, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.09, 10]} />
          </mesh>
        ))}
        <mesh material={chrome} position={[0.03, 0, 0.1]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 0.62, 12]} />
        </mesh>
      </group>
    </group>
  );
}

function headstockShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0.84, 0);
  shape.lineTo(0.9, 4.7);
  shape.quadraticCurveTo(0.92, 5.75, 0.15, 6.3);
  shape.quadraticCurveTo(-0.85, 6.9, -1.7, 6.35);
  shape.quadraticCurveTo(-2.45, 5.85, -2.3, 4.85);
  shape.lineTo(-2.22, 2.55);
  shape.quadraticCurveTo(-1.15, 1.25, -0.84, 0);
  shape.closePath();
  return shape;
}

function Tuner({ x, y }: { x: number; y: number }) {
  return (
    <group position={[x, y, 0]}>
      <mesh material={chrome} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, THICKNESS + 0.08, 14]} />
      </mesh>
      <mesh material={chrome} position={[0, 0, THICKNESS / 2 + 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.05, 16]} />
      </mesh>
      <mesh material={chrome} position={[0, 0, THICKNESS / 2 + 0.16]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.28, 10]} />
      </mesh>
      <mesh material={agedWhite} position={[-0.28, 0, -THICKNESS / 2 - 0.12]} rotation={[0, 0.4, 0]} scale={[1.15, 0.62, 0.38]}>
        <sphereGeometry args={[0.28, 16, 12]} />
      </mesh>
      <mesh material={chrome} position={[-0.28, 0, -THICKNESS / 2 - 0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.08, 10]} />
      </mesh>
    </group>
  );
}
