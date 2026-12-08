import { useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import * as THREE from 'three';

const courts = [[-46, -38], [47, -43]] as const;
const slabs = [
  [0, 0.013, 5, 12, 132], [0, 0.048, -5, 112, 9], [0, 0.053, -27, 44, 16],
  ...courts.map(([x, z]) => [x, 0.014, z, 15, 12]),
];

function limestone() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let seed = 147;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  ctx.fillStyle = '#a79981';
  ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) for (let col = 0; col < 6; col++) {
    const x = col * 51.2 - (row % 2) * 25.6, y = row * 32;
    const shade = Math.floor(173 + random() * 33);
    for (const wrap of [-256, 0, 256]) {
      const px = x + wrap;
      ctx.fillStyle = `rgb(${shade + 18},${shade + 7},${shade - 9})`;
      ctx.beginPath();
      ctx.moveTo(px + 3, y + 2); ctx.lineTo(px + 48, y + 1);
      ctx.lineTo(px + 50, y + 5); ctx.lineTo(px + 49, y + 28);
      ctx.lineTo(px + 45, y + 31); ctx.lineTo(px + 2, y + 30);
      ctx.lineTo(px + 1, y + 5); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = '#fff1d027';
      ctx.fillRect(px, y + 1, 51, 2);
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = i % 2 ? '#77644b24' : '#fff1d22d';
        ctx.fillRect(px + random() * 51, y + random() * 32, 1 + random() * 2, 1);
      }
      ctx.restore();
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 2;
  return map;
}

export function CourtyardPaving() {
  const map = useMemo(limestone, []);
  const geometry = useMemo(() => {
    const positions: number[] = [], uv: number[] = [], indices: number[] = [];
    for (const [x, y, z, width, depth] of slabs) {
      const i = positions.length / 3;
      for (const [dx, dz] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) {
        const px = x + dx * width / 2, pz = z + dz * depth / 2;
        positions.push(px, y, pz); uv.push(px / 7.5, pz / 7.5);
      }
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    mesh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    mesh.setIndex(indices); mesh.computeVertexNormals();
    return mesh;
  }, []);
  useEffect(() => () => { map?.dispose(); geometry.dispose(); }, [map, geometry]);
  const benches = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = benches.current;
    if (!mesh) return;
    const transform = new THREE.Object3D();
    const color = new THREE.Color();
    let i = 0;
    for (const [x, z] of courts) for (const side of [-1, 1]) {
      const bx = x + side * 5, bz = z - 4.3;
      for (const [dx, y, dz, w, h, d, tint] of [
        [-1.25, 0.32, 0, 0.38, 0.62, 0.72, '#9e8a72'],
        [1.25, 0.32, 0, 0.38, 0.62, 0.72, '#9e8a72'],
        [0, 0.68, 0, 3.15, 0.16, 0.78, '#805d40'],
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
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial map={map} color={map ? '#fff8eb' : '#c9b28c'} roughness={0.95} />
    </mesh>
    <instancedMesh ref={benches} args={[undefined, undefined, courts.length * 12]} castShadow receiveShadow>
      <boxGeometry /><meshStandardMaterial roughness={0.88} />
    </instancedMesh>
  </>;
}
