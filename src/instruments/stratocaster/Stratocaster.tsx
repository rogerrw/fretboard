import { useGLTF } from '@react-three/drei';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import { Mesh, type Object3D } from 'three';
import { fretMapFromPoints, type FretMap } from './fret-map';
import { useSetFretMap } from './FretMapContext';
import { steelPoints } from './steel-points';

const MODEL_URL = '/models/stratocaster.glb';
const HIDDEN_NAME = /logo|fender/i;

export function Stratocaster({ onFretMap }: { onFretMap?: (fretMap: FretMap) => void }) {
  const { scene } = useGLTF(MODEL_URL);
  const setFretMap = useSetFretMap();
  const fretMap = useMemo(() => fretMapFromPoints(steelPoints(scene)), [scene]);

  useLayoutEffect(() => scene.traverse(hideBranded), [scene]);
  useLayoutEffect(() => onFretMap?.(fretMap), [fretMap, onFretMap]);

  useEffect(() => {
    setFretMap(fretMap);
    return () => setFretMap(null);
  }, [fretMap, setFretMap]);

  return <primitive object={scene} />;
}

function hideBranded(object: Object3D) {
  if (!(object instanceof Mesh)) return;
  const materials = Array.isArray(object.material) ? object.material : [object.material];
  if (HIDDEN_NAME.test(object.name) || materials.some((material) => HIDDEN_NAME.test(material.name))) {
    object.visible = false;
  }
}
