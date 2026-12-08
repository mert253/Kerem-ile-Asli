import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGame } from '../core/store';

export function GardenCanal({ x }: { x: number }) {
  const flow = useRef({ value: 0 });
  const reducedMotion = useGame(state => state.settings.reducedMotion);
  useFrame((_, delta) => {
    if (!reducedMotion) flow.current.value += Math.min(delta, 0.1);
  });
  return <mesh position={[x, 0.045, 32]} receiveShadow>
    <boxGeometry args={[0.8, 0.04, 40]} />
    <meshStandardMaterial color="#658d82" metalness={0.12} roughness={0.2}
      onBeforeCompile={shader => {
        shader.uniforms.canalTime = flow.current;
        shader.vertexShader = shader.vertexShader.replace('#include <common>',
          '#include <common>\nvarying vec3 waterLocal;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nwaterLocal = position;');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
          '#include <common>\nuniform float canalTime; varying vec3 waterLocal;')
          .replace('#include <color_fragment>', `#include <color_fragment>
            vec2 p = waterLocal.xz;
            float a = p.y * 9.5 + sin(p.x * 10.0 + p.y * 1.4) * 1.25 + canalTime * 1.35;
            float b = p.x * 15.0 + p.y * 3.5 - canalTime * 0.81;
            float bank = smoothstep(0.24, 0.395, abs(p.x));
            float lightMesh = pow(max(0.0, cos(a) * cos(b)), 7.0);
            diffuseColor.rgb *= mix(vec3(0.61, 0.81, 0.78), vec3(0.95, 0.86, 0.65), bank);
            diffuseColor.rgb += lightMesh * vec3(0.046, 0.066, 0.044);`)
          .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
            vec3 wave = normalize(vec3(0.048 * sin(b) + 0.016 * cos(a), 1.0, 0.045 * sin(a)));
            normal = normalize(normal + mat3(viewMatrix) * (wave - vec3(0.0, 1.0, 0.0)));
            float fresnel = pow(1.0 - max(0.0, dot(normal, normalize(vViewPosition))), 3.0);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.43, 0.48, 0.44), fresnel * 0.62);`);
      }} />
  </mesh>;
}
