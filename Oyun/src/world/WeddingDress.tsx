import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { SurfaceMaterial } from './SurfaceMaterial';

// Each ring follows the cloth silhouette; folds grow deeper toward the hem.
const rings = [
  [0.25, 0.65, 0.98], [0.35, 0.62, 1], [0.58, 0.53, 0.85],
  [0.86, 0.42, 0.55], [1.13, 0.32, 0.34], [1.35, 0.24, 0.19],
  [1.52, 0.21, 0.1], [1.73, 0.27, 0.07], [1.88, 0.31, 0.05],
  [1.97, 0.16, 0.02],
];

export function WeddingDress() {
  const geometry = useMemo(() => {
    const mesh = new THREE.LatheGeometry(rings.map(([y, radius]) => new THREE.Vector2(radius, y)), 64);
    const points = mesh.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const [y, , fold] = rings[i % rings.length];
      const x = points.getX(i), z = points.getZ(i);
      const angle = Math.atan2(x, z);
      const wave = Math.cos(angle * 12 + y * 1.8) * fold;
      points.setXYZ(i, x * (1 + wave * 0.12), y + wave * 0.042, z * (0.72 + wave * 0.1));
    }
    mesh.computeVertexNormals();
    return mesh;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <group>
    <mesh position-y={0.1} receiveShadow><cylinderGeometry args={[0.67, 0.74, 0.19, 24]} /><SurfaceMaterial surface="wood" color="#755039" /></mesh>
    <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial color="#9b3348" roughness={0.67} side={THREE.DoubleSide} /></mesh>
    {[-1, 1].map(side => <group key={side} position={[side * 0.36, 1.51, 0]} rotation-z={side * 0.35}>
      <mesh castShadow><cylinderGeometry args={[0.125, 0.096, 0.76, 14]} /><SurfaceMaterial surface="cloth" color="#993c50" /></mesh>
      <mesh position-y={-0.355}><cylinderGeometry args={[0.101, 0.1, 0.055, 14]} /><meshStandardMaterial color="#d6a960" roughness={0.64} /></mesh>
    </group>)}
    <mesh position-y={1.44} scale={[1, 1, 0.75]}><cylinderGeometry args={[0.233, 0.241, 0.067, 32]} /><meshStandardMaterial color="#d3a55e" roughness={0.57} /></mesh>
    {Array.from({ length: 7 }, (_, i) => <mesh key={i} position={[0, 1.51 + i * 0.047, i < 3 ? 0.17 + i * 0.008 : 0.22]} rotation-z={Math.PI / 4}>
      <boxGeometry args={[0.028, 0.028, 0.025]} /><meshStandardMaterial color="#e6bd78" roughness={0.54} />
    </mesh>)}
  </group>;
}
