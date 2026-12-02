import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FretMapProvider } from '../instruments/stratocaster/FretMapContext';
import type { FretMap } from '../instruments/stratocaster/fret-map';
import { Stratocaster } from '../instruments/stratocaster/Stratocaster';

const HIGH_E_UP = new THREE.Vector3(1, 0, 0);
const BOARD_MARGIN = 1.12;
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
          camera={{ position: [0, 0.57, 0.5], fov: 42, near: 0.01, far: 20 }}
          onCreated={({ camera }) => {
            camera.up.copy(HIGH_E_UP);
            camera.lookAt(0, 0.57, 0.036);
          }}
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
  const camera = useThree((state) => state.camera as THREE.PerspectiveCamera);
  const [fretMap, setFretMap] = useState<FretMap | null>(null);
  const [fit, setFit] = useState<Fit | null>(null);

  useLayoutEffect(() => {
    if (fretMap === null) return;
    setFit(placeFretboardCamera(camera, fretMap));
  }, [camera, fretMap]);

  return (
    <>
      <Stratocaster onFretMap={setFretMap} />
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

function placeFretboardCamera(camera: THREE.PerspectiveCamera, map: FretMap): Fit {
  const nut = map.frets[0].center;
  const last = map.frets[map.fretCount].center;
  const target = new THREE.Vector3((nut[0] + last[0]) / 2, (nut[1] + last[1]) / 2, Math.max(nut[2], last[2]));
  const length = Math.abs(nut[1] - last[1]) * BOARD_MARGIN;
  const width = Math.max(...map.frets.map((fret) => fret.width)) * BOARD_MARGIN;
  const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
  const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
  const distance = Math.max(length / 2 / Math.tan(horizontal), width / 2 / Math.tan(vertical));
  camera.up.copy(HIGH_E_UP);
  camera.position.set(target.x, target.y, target.z + distance);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  return { target, distance };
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
