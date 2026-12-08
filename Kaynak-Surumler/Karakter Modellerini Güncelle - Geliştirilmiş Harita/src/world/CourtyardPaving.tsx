import { useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';
import { surfaceMaterial } from './SurfaceMaterial';
import { palaceBenches, palaceCourts } from './courtyardLayout';

const slabs = [
  [0, 0.013, 5, 12, 132], [0, 0.048, -5, 112, 9], [0, 0.053, -27, 44, 16],
  ...palaceCourts.map(([x, z]) => [x, 0.014, z, 15, 12]),
];

export function CourtyardPaving() {
  const finish = useMemo(() => {
    const material = surfaceMaterial('#fffcf3', 'paving').clone();
    // This skin sits 3 mm above its foundation. Bias its depth at grazing angles.
    material.polygonOffset = true;
    material.polygonOffsetFactor = -1;
    material.polygonOffsetUnits = -1;
    return material;
  }, []);
  const geometry = useMemo(() => {
    const positions: number[] = [], uv: number[] = [], indices: number[] = [];
    for (const [x, y, z, width, depth] of slabs) {
      const i = positions.length / 3;
      for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
        const px = x + dx * width / 2, pz = z + dz * depth / 2;
        positions.push(px, y, pz); uv.push(px / 5.2, pz / 5.2);
      }
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    mesh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    mesh.setIndex(indices); mesh.computeVertexNormals();
    return mesh;
  }, []);
  useEffect(() => () => { geometry.dispose(); finish.dispose(); }, [geometry, finish]);
  const benches = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = benches.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    const color = new THREE.Color();
    let i = 0;
    for (const { x: bx, z: bz, w: seatWidth, d: seatDepth } of palaceBenches) {
      for (const [dx, y, dz, w, h, d, tint] of [
        [-1.25, 0.32, 0, 0.38, 0.62, 0.72, '#9e8a72'],
        [1.25, 0.32, 0, 0.38, 0.62, 0.72, '#9e8a72'],
        [0, 0.68, 0, seatWidth, 0.16, seatDepth, '#805d40'],
        [-1.25, 0.94, -0.31, 0.13, 0.56, 0.15, '#68482f'],
        [1.25, 0.94, -0.31, 0.13, 0.56, 0.15, '#68482f'],
        [0, 1.04, -0.32, 3.15, 0.48, 0.13, '#9a7350'],
      ] as const) {
        transform.position.set(bx + dx, y, bz + dz);
        transform.scale.set(w, h, d); transform.updateMatrix();
        mesh.setMatrixAt(i, transform.matrix); mesh.setColorAt(i++, color.set(tint));
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  return <>
    <mesh geometry={geometry} material={finish} receiveShadow />
    <instancedMesh ref={benches} args={[undefined, undefined, palaceBenches.length * 6]} castShadow receiveShadow>
      <boxGeometry /><meshStandardMaterial roughness={0.88} />
    </instancedMesh>
  </>;
}
