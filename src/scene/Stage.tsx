import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FretMapProvider } from '../instruments/stratocaster/FretMapContext';
import { Stratocaster } from '../instruments/stratocaster/Stratocaster';

const VIEW_DIRECTION = new THREE.Vector3(0.45, 0.1, 0.9).normalize();
const MIN_DISTANCE_RATIO = 0.85;
const MAX_DISTANCE_RATIO = 1.3;

type Fit = { target: THREE.Vector3; distance: number };

export function Stage() {
  return (
    <FretMapProvider>
      <div className="stage">
        <Canvas
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ fov: 42, near: 0.01, far: 20 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        >
          <color attach="background" args={['#000000']} />
          <StudioEnvironment />
          <hemisphereLight args={['#f4f7ff', '#000000', 0.18]} />
          <directionalLight position={[0.55, 0.7, 0.65]} intensity={3.1} color="#fff6ec" />
          <directionalLight position={[-0.65, 0.35, 0.45]} intensity={0.85} color="#d7e4ff" />
          <directionalLight position={[-0.15, 0.5, -0.7]} intensity={1.7} color="#ffffff" />
          <directionalLight position={[0, -0.3, 0.5]} intensity={0.35} color="#ffd8b0" />
          <FramedGuitar />
        </Canvas>
      </div>
    </FretMapProvider>
  );
}

function FramedGuitar() {
  const guitar = useRef<THREE.Group>(null!);
  const camera = useThree((state) => state.camera as THREE.PerspectiveCamera);
  const [fit, setFit] = useState<Fit | null>(null);

  useLayoutEffect(() => {
    const bounds = new THREE.Box3().setFromObject(guitar.current).getBoundingSphere(new THREE.Sphere());
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    const limitingHalfFov = Math.min(halfFov, Math.atan(Math.tan(halfFov) * camera.aspect));
    const distance = bounds.radius / Math.sin(limitingHalfFov);
    camera.position.copy(bounds.center).addScaledVector(VIEW_DIRECTION, distance);
    setFit({ target: bounds.center, distance });
  }, [camera]);

  return (
    <>
      <group ref={guitar}>
        <Stratocaster />
      </group>
      {fit && (
        <OrbitControls
          target={fit.target}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.85}
          zoomSpeed={0.75}
          minDistance={fit.distance * MIN_DISTANCE_RATIO}
          maxDistance={fit.distance * MAX_DISTANCE_RATIO}
          mouseButtons={{
            LEFT: THREE.MOUSE.ROTATE,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.ROTATE,
          }}
        />
      )}
    </>
  );
}

function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04).texture;
    disposeResources(room);
    pmrem.dispose();
    scene.environment = environment;
    scene.environmentIntensity = 0.62;
    return () => {
      scene.environment = null;
      environment.dispose();
    };
  }, [gl, scene]);

  return null;
}

function disposeResources(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    const list = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of list) materials.add(material);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}
