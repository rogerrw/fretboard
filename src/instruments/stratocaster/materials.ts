import { useMemo } from 'react';
import * as THREE from 'three';

const SUNBURST = /* glsl */ `
vec3 sunburstColor(vec2 p) {
  vec2 center = vec2(0.2, -2.6);
  float r = length((p - center) / vec2(6.5, 8.2));
  vec3 amber = vec3(0.72, 0.34, 0.08);
  vec3 cherry = vec3(0.32, 0.045, 0.02);
  vec3 edge = vec3(0.015, 0.007, 0.004);
  vec3 col = mix(amber, cherry, smoothstep(0.05, 0.46, r));
  col = mix(col, edge, smoothstep(0.38, 0.9, r));
  float grain = sin(p.y * 22.0 + p.x * 1.6);
  float flame = sin(p.y * 6.0 + sin(p.x * 0.8));
  col *= 0.975 + 0.018 * grain + 0.012 * flame;
  return max(col, vec3(0.0));
}
`;

export function useSunburstMaterial(): THREE.MeshPhysicalMaterial {
  return useMemo(() => {
    const material = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.38,
      metalness: 0,
      clearcoat: 0.9,
      clearcoatRoughness: 0.22,
    });

    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vObjPos;
           varying vec3 vObjNormal;`,
        )
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
           vObjNormal = objectNormal;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vObjPos = position;`,
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vObjPos;
           varying vec3 vObjNormal;
           ${SUNBURST}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           {
             vec3 burst = sunburstColor(vObjPos.xy);
             float face = smoothstep(0.08, 0.78, abs(normalize(vObjNormal).z));
             vec3 rim = vec3(0.02, 0.009, 0.005);
             diffuseColor.rgb *= mix(rim, burst, face);
           }`,
        );
    };
    material.customProgramCacheKey = () => 'fretboard-sunburst-v1';
    return material;
  }, []);
}

export const maple = new THREE.MeshStandardMaterial({
  color: '#f0d0a2',
  roughness: 0.52,
  metalness: 0,
});

export const fretboardMaple = new THREE.MeshStandardMaterial({
  color: '#e7c492',
  roughness: 0.46,
  metalness: 0,
});

export const walnut = new THREE.MeshStandardMaterial({
  color: '#4a2c1c',
  roughness: 0.62,
  metalness: 0,
  side: THREE.DoubleSide,
});

export const bone = new THREE.MeshStandardMaterial({
  color: '#f4efe4',
  roughness: 0.42,
  metalness: 0,
});

export const ink = new THREE.MeshStandardMaterial({
  color: '#161616',
  roughness: 0.4,
  metalness: 0,
});

export const chrome = new THREE.MeshStandardMaterial({
  color: '#f4f4f4',
  metalness: 1,
  roughness: 0.16,
});

export const nickel = new THREE.MeshStandardMaterial({
  color: '#d9d9d6',
  metalness: 1,
  roughness: 0.22,
});

export const stringMetal = new THREE.MeshStandardMaterial({
  color: '#f2f2f0',
  metalness: 1,
  roughness: 0.18,
});

export const woundString = new THREE.MeshStandardMaterial({
  color: '#e4d2bc',
  metalness: 0.85,
  roughness: 0.32,
});

export const parchment = new THREE.MeshStandardMaterial({
  color: '#f6f3ec',
  roughness: 0.34,
  metalness: 0,
});

export const plasticWhite = new THREE.MeshStandardMaterial({
  color: '#fbfbf8',
  roughness: 0.4,
  metalness: 0,
});

export const agedWhite = new THREE.MeshStandardMaterial({
  color: '#f3ead8',
  roughness: 0.45,
  metalness: 0,
});

export const blackPlastic = new THREE.MeshStandardMaterial({
  color: '#121212',
  roughness: 0.45,
  metalness: 0,
});

export const pickguardEdge = new THREE.MeshStandardMaterial({
  color: '#1a1a1a',
  roughness: 0.5,
  metalness: 0,
});
