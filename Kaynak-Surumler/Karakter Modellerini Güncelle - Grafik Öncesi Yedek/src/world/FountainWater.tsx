import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGame } from '../core/store';

export function FountainWater() {
  const time = useRef({ value: 0 });
  const rings = useRef<THREE.Group>(null);
  const droplets = useMemo(() => new Float32Array(144 * 3), []);
  const spray = useRef<THREE.BufferAttribute>(null);
  useFrame((_, delta) => {
    if (!useGame.getState().settings.reducedMotion) time.current.value += Math.min(delta, 0.1);
    rings.current?.children.forEach((object, i) => {
      const phase = (time.current.value * 0.3 + i / 3) % 1;
      object.scale.setScalar(0.18 + phase * 2.5);
      const material = (object as THREE.Mesh).material as THREE.MeshBasicMaterial;
      material.opacity = (1 - phase) * 0.26;
    });
    for (let i = 0; i < 144; i++) {
      const rim = i >= 48;
      const distance = (time.current.value * (rim ? 0.84 : 1.13) + (i * 0.378) % 1) % 1;
      const angle = rim ? (i % 8) * Math.PI / 4 : i * 2.4;
      const r = rim ? 1.10 + distance * 0.45 : 0.035 + distance * 0.8;
      droplets[i * 3] = Math.cos(angle) * r;
      droplets[i * 3 + 1] = rim ? 1.48 - 1.44 * distance * distance : 1.55 + Math.sin(distance * Math.PI) * 0.72;
      droplets[i * 3 + 2] = Math.sin(angle) * r;
    }
    if (spray.current) spray.current.needsUpdate = true;
  });
  return <group position={[0, 0.23, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[3.43, 64]} />
      <meshPhysicalMaterial color="#387e7d" metalness={0.32} roughness={0.12}
        clearcoat={1} clearcoatRoughness={0.1} envMapIntensity={1.2}
        onBeforeCompile={shader => {
          shader.uniforms.waterTime = time.current;
          shader.vertexShader = shader.vertexShader.replace('#include <common>',
            '#include <common>\nvarying vec2 waterPosition;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nwaterPosition = position.xy;');
          shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
            '#include <common>\nuniform float waterTime;\nvarying vec2 waterPosition;')
            .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
              float radius = length(waterPosition);
              float ripple = cos(radius * 17.0 - waterTime * 3.5) * 0.038
                + sin(waterPosition.x * 9.0 + waterTime) * 0.018;
              normal = normalize(normal + vec3(ripple, ripple * 0.65, 0.0));
            `);
        }} />
    </mesh>
    <group ref={rings} position={[0, 0.012, 0]}>
      {[0, 1, 2].map(index => <mesh key={index} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.98, 1, 64]} />
        <meshBasicMaterial color="#c9ebe0" transparent opacity={0.18} depthWrite={false} />
      </mesh>)}
    </group>
    <points frustumCulled={false}>
      <bufferGeometry><bufferAttribute ref={spray} attach="attributes-position" args={[droplets, 3]} usage={THREE.DynamicDrawUsage} /></bufferGeometry>
      <pointsMaterial color="#d3ece5" size={0.041} transparent opacity={0.64} depthWrite={false} />
    </points>
  </group>;
}
