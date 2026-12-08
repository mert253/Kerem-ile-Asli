import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { TreeInstances } from './Trees';
import type { InstancePlacement } from './assetCatalog';

const beds = [[-31, -50], [-14, -74], [-54, -60], [23, -63], [34, -70], [-31, 16]] as const;
function roseHead() {
  const verts: number[] = [], shades: number[] = [], indices: number[] = [];
  // Three overlapping whorls are one shared geometry for every flower in the beds.
  for (let layer = 0; layer < 3; layer++) {
    const count = 7 - layer, radius = 1 - layer * 0.28;
    for (let petal = 0; petal < count; petal++) {
      const angle = petal * Math.PI * 2 / count + layer * 0.64;
      const start = verts.length / 3;
      for (let row = 0; row <= 2; row++) for (let col = 0; col <= 4; col++) {
        const v = row / 2, u = (col - 2) / 2;
        const across = u * Math.sin(0.28 + v * 1.45) * radius * 0.62;
        const along = radius * (0.19 + v * 0.84 - u * u * v * 0.24);
        const y = 0.16 + layer * 0.24 + v * 0.93 + u * u * 0.21 - v * v * 0.27;
        verts.push(along * Math.cos(angle) - across * Math.sin(angle), y,
          along * Math.sin(angle) + across * Math.cos(angle));
        const light = 0.58 + v * 0.40;
        shades.push(light, light, light);
        if (row < 2 && col < 4) {
          const a = start + row * 5 + col;
          indices.push(a, a + 1, a + 5, a + 1, a + 6, a + 5);
        }
      }
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  mesh.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  mesh.setIndex(indices); mesh.computeVertexNormals();
  return mesh;
}
const flowerHead = roseHead();
export function PalaceCourtyard() {
  const edging = useRef<THREE.InstancedMesh>(null);
  const blooms = useRef<THREE.InstancedMesh>(null);
  const stems = useRef<THREE.InstancedMesh>(null);
  const shrubs = useMemo<InstancePlacement[]>(() => beds.flatMap(([x, z], bed) =>
    Array.from({ length: 8 }, (_, i) => {
      const size = 0.19 + (i % 3) * 0.045;
      return { position: [x + (i % 4 - 1.5) * 2.65, -size * 2.88, z + (i < 4 ? -1.1 : 1.35)],
        scale: [size * 1.7, size, size * 1.4], rotation: bed + i * 2.4 };
    })), []);
  useLayoutEffect(() => {
    const stone = edging.current, flowers = blooms.current;
    const stalks = stems.current;
    if (!stone || !flowers || !stalks) return;
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    beds.forEach(([x, z], bed) => {
      for (let i = 0; i < 32; i++) {
        const angle = i * Math.PI / 16;
        dummy.position.set(x + Math.cos(angle) * 6.1, 0.12, z + Math.sin(angle) * 3.55);
        dummy.scale.set(0.77 + Math.sin(i * 1.6) * 0.08, 0.23, 0.59);
        dummy.rotation.set(0, Math.atan2(-Math.cos(angle) * 3.55, -Math.sin(angle) * 6.1), 0);
        dummy.updateMatrix(); stone.setMatrixAt(bed * 32 + i, dummy.matrix);
        stone.setColorAt(bed * 32 + i, tint.set(['#ab9477', '#baa484', '#c7b191'][i % 3]));
      }
      for (let i = 0; i < 40; i++) {
        const angle = i * 2.399 + bed;
        const r = Math.sqrt((i + 0.5) / 40);
        const fx = x + Math.cos(angle) * 5.5 * r, fz = z + Math.sin(angle) * 3.1 * r;
        const h = 0.27 + i % 4 * 0.057;
        dummy.position.set(fx, 0.025 + h * 0.5, fz);
        dummy.scale.set(0.017, h, 0.017); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        stalks.setMatrixAt(bed * 40 + i, dummy.matrix);
        dummy.position.set(fx, h + 0.025, fz);
        dummy.scale.set(0.15 + i % 3 * 0.021, 0.12, 0.14 + i % 3 * 0.019);
        dummy.rotation.set(0, angle, (i % 4 - 1.5) * 0.12);
        dummy.updateMatrix(); flowers.setMatrixAt(bed * 40 + i, dummy.matrix);
        flowers.setColorAt(bed * 40 + i, tint.set(['#b54d68', '#d88991', '#e9d7ae', '#9b444e'][(i + bed) % 4]));
      }
    });
    for (const mesh of [stone, flowers, stalks]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, []);
  return <group>
    {beds.map(([x, z], i) => <mesh key={i} position={[x, 0.025, z]} rotation-x={-Math.PI / 2} scale={[6, 3.55, 1]} receiveShadow>
      <circleGeometry args={[1, 32]} /><meshStandardMaterial color="#77634a" roughness={1} />
    </mesh>)}
    <TreeInstances items={shrubs} style="roses" />
    <instancedMesh ref={edging} args={[undefined, undefined, beds.length * 32]} receiveShadow>
      <boxGeometry args={[1, 1, 1]} /><meshStandardMaterial roughness={0.92} />
    </instancedMesh>
    <instancedMesh ref={blooms} args={[flowerHead, undefined, beds.length * 40]} receiveShadow>
      <meshStandardMaterial roughness={0.84} vertexColors side={THREE.DoubleSide} />
    </instancedMesh>
    <instancedMesh ref={stems} args={[undefined, undefined, beds.length * 40]}>
      <cylinderGeometry args={[0.55, 1, 1, 4]} /><meshStandardMaterial color="#597245" roughness={1} />
    </instancedMesh>
  </group>;
}
