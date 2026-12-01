import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Stratocaster } from '../instruments/stratocaster/Stratocaster';

const TARGET: [number, number, number] = [0, 10, 0];

export function Stage() {
  return (
    <div className="stage">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [26, 16, 52], fov: 42, near: 0.1, far: 280 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        onCreated={({ camera }) => camera.lookAt(...TARGET)}
      >
        <color attach="background" args={['#000000']} />
        <StudioEnvironment />
        <hemisphereLight args={['#f4f7ff', '#000000', 0.18]} />
        <directionalLight position={[22, 28, 26]} intensity={3.1} color="#fff6ec" />
        <directionalLight position={[-26, 14, 18]} intensity={0.85} color="#d7e4ff" />
        <directionalLight position={[-6, 20, -28]} intensity={1.7} color="#ffffff" />
        <directionalLight position={[0, -12, 20]} intensity={0.35} color="#ffd8b0" />
        <Stratocaster />
        <OrbitControls
          target={TARGET}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.85}
          zoomSpeed={0.75}
          minDistance={16}
          maxDistance={120}
          mouseButtons={{
            LEFT: THREE.MOUSE.ROTATE,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.ROTATE,
          }}
        />
      </Canvas>
    </div>
  );
}

function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = environment;
    scene.environmentIntensity = 0.62;
    return () => {
      scene.environment = null;
      environment.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
}
