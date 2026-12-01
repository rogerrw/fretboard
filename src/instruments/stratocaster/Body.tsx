import { useEffect } from 'react';
import { BODY_OUTLINE } from './shapes';
import { extrudePlate, shapeFromPoints, useDisposable } from './geometry';
import { useSunburstMaterial } from './materials';

export function Body() {
  const material = useSunburstMaterial();
  const geometry = useDisposable(
    () =>
      extrudePlate(shapeFromPoints(BODY_OUTLINE, 320), 1.15, {
        bevelSize: 0.38,
        bevelThickness: 0.3,
        bevelSegments: 4,
      }),
    [],
  );

  useEffect(() => () => material.dispose(), [material]);

  return <mesh geometry={geometry} material={material} />;
}
