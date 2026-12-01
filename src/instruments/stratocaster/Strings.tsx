import { useMemo } from 'react';
import * as THREE from 'three';
import { BRIDGE_Y, FRETBOARD_TOP_Z, NUT_Y, STRING_COUNT, STRING_RADIUS, STRING_Z, stringX } from './dimensions';
import { stringMetal, woundString } from './materials';
import { TUNER_POSTS } from './shapes';

const HEADSTOCK_FRONT = FRETBOARD_TOP_Z;

export function Strings() {
  const courses = useMemo(() => {
    return Array.from({ length: STRING_COUNT }, (_, index) => {
      const play = rod(
        new THREE.Vector3(stringX(index, BRIDGE_Y), BRIDGE_Y, STRING_Z),
        new THREE.Vector3(stringX(index, NUT_Y), NUT_Y, STRING_Z),
      );
      const [postX, postY] = TUNER_POSTS[index];
      const behind = rod(
        new THREE.Vector3(stringX(index, NUT_Y), NUT_Y, STRING_Z),
        new THREE.Vector3(postX, NUT_Y + postY, HEADSTOCK_FRONT + 0.18),
      );
      return { play, behind, wound: index < 3, radius: STRING_RADIUS[index] };
    });
  }, []);

  return (
    <group>
      {courses.map((course, index) => (
        <group key={index}>
          <Rod {...course.play} radius={course.radius} material={course.wound ? woundString : stringMetal} />
          <Rod {...course.behind} radius={course.radius * 0.9} material={course.wound ? woundString : stringMetal} />
        </group>
      ))}
    </group>
  );
}

function rod(from: THREE.Vector3, to: THREE.Vector3) {
  const delta = to.clone().sub(from);
  const length = delta.length();
  return {
    position: from.clone().add(to).multiplyScalar(0.5),
    quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()),
    length,
  };
}

function Rod({
  position,
  quaternion,
  length,
  radius,
  material,
}: {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  length: number;
  radius: number;
  material: THREE.Material;
}) {
  return (
    <mesh position={position} quaternion={quaternion} material={material}>
      <cylinderGeometry args={[radius, radius, length, 8]} />
    </mesh>
  );
}
