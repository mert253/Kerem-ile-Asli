import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { withMeshopt } from '../core/gltf';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { InstancePlacement } from './assetCatalog';
import { DriveProp, PropBoundary } from './DriveProp';

function buildTree(tall: boolean, variant: number, detail = 1) {
  const wooden: THREE.BufferGeometry[] = [];
  const leaves: THREE.BufferGeometry[] = [];
  const rand = (i: number) => {
    const v = Math.sin(i * 72.35 + variant * 3.79) * 41287.14;
    return v - Math.floor(v);
  };
  const paint = (geometry: THREE.BufferGeometry, base: string, seed: number) => {
    const mesh = geometry.index ? geometry.toNonIndexed() : geometry;
    if (mesh !== geometry) geometry.dispose();
    const color = new THREE.Color(base);
    const data = new Float32Array(mesh.attributes.position.count * 3);
    for (let i = 0; i < data.length; i += 9) {
      const light = 0.79 + rand(seed + i) * 0.27;
      for (let j = 0; j < 9 && i + j < data.length; j += 3) {
        data[i + j] = color.r * light; data[i + j + 1] = color.g * light; data[i + j + 2] = color.b * light;
      }
    }
    mesh.setAttribute('color', new THREE.BufferAttribute(data, 3));
    return mesh;
  };
  function limb(from: THREE.Vector3, to: THREE.Vector3, bottom: number, top: number, seed: number) {
    const direction = to.clone().sub(from);
    const mesh = new THREE.CylinderGeometry(top, bottom, direction.length(), 6, 1);
    mesh.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    const midpoint = from.clone().lerp(to, 0.5);
    mesh.translate(midpoint.x, midpoint.y, midpoint.z);
    wooden.push(paint(mesh, '#81674a', seed));
  }
  function cluster(x: number, y: number, z: number, w: number, h: number, depth: number, seed: number, color: string) {
    const mesh = new THREE.IcosahedronGeometry(1, detail);
    const p = mesh.attributes.position;
    for (let j = 0; j < p.count; j++) {
      const wave = 0.94 + 0.13 * Math.sin(p.getX(j) * 8 + p.getY(j) * 6 + p.getZ(j) * 9 + seed);
      p.setXYZ(j, x + p.getX(j) * w * wave, y + p.getY(j) * h * wave, z + p.getZ(j) * depth * wave);
    }
    mesh.computeVertexNormals();
    leaves.push(paint(mesh, color, seed));
  }
  const bend = new THREE.Vector3((variant - 1) * 0.27, 2.04, 0.22);
  const fork = new THREE.Vector3(0.24, tall ? 4.9 : 3.65, -0.13);
  limb(new THREE.Vector3(0, -0.08, 0), bend, tall ? 0.17 : 0.32, 0.20, 1);
  if (detail > 0 && !tall) for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + variant * 0.78;
    limb(new THREE.Vector3(0, 0.31, 0), new THREE.Vector3(Math.cos(a) * 0.59, 0.015, Math.sin(a) * 0.59), 0.12, 0.028, 110 + i);
  }
  limb(bend, fork, 0.21, 0.09, 2);
  limb(fork, new THREE.Vector3(0.11, tall ? 7.8 : 5.6, 0.15), 0.09, 0.035, 3);
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.4 + variant;
    const r = tall ? 0.43 + rand(i + 9) * 0.25 : 0.94 + rand(i + 9) * 0.62;
    const y = tall ? 2.75 + i * 0.72 : 3.78 + rand(i + 20) * 1.98;
    const x = Math.sin(angle) * r + fork.x;
    const z = Math.cos(angle) * r;
    limb(bend.clone().lerp(fork, i / 6), new THREE.Vector3(x, y, z), tall ? 0.08 : 0.13, 0.032, 34 + i);
    const w = tall ? 0.70 + (5 - i) * 0.051 : 0.93 + rand(i + 30) * 0.42;
    cluster(x, y + 0.24, z, w, tall ? 1.40 : 1.11, w * 0.84, i * 7,
      (tall ? ['#495f3d', '#586d42', '#657851'] : ['#557045', '#637e4b', '#758c52'])[(variant + i) % 3]);
    if (detail > 0 && i % 2 === 0) {
      cluster(x + Math.sin(angle) * w * 0.61, y + 0.57, z + Math.cos(angle) * w * 0.61,
        w * 0.43, tall ? 0.65 : 0.51, w * 0.39, i * 13 + 3, tall ? '#61764c' : '#82975c');
    }
  }
  cluster(fork.x, tall ? 6.75 : 5.65, -0.15, tall ? 0.82 : 1.15, tall ? 1.56 : 1.28, 0.92, 65, tall ? '#617750' : '#748951');
  const bark = mergeGeometries(wooden);
  const crown = mergeGeometries(leaves);
  [...wooden, ...leaves].forEach(mesh => mesh.dispose());
  return { bark, crown };
}

// Six shared shapes, two draw calls per populated batch. No textures or extra downloads.
// Built lazily (first use), not at module load.
type TreeShape = ReturnType<typeof buildTree>;
const shapeCache: (TreeShape | undefined)[] = [];
const distantShapeCache: (TreeShape | undefined)[] = [];
const treeShape = (kind: number) => shapeCache[kind] ??= buildTree(kind >= 3, kind % 3);
const distantTreeShape = (kind: number) => distantShapeCache[kind] ??= buildTree(kind >= 3, kind % 3, 0);
const barkMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
const leavesMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93 });
function BuiltTree({ tall = false }: { tall?: boolean }) {
  const shape = treeShape(tall ? 3 : 0);
  return <group dispose={null}>
    <mesh geometry={shape.bark} material={barkMaterial} castShadow receiveShadow />
    <mesh geometry={shape.crown} material={leavesMaterial} castShadow receiveShadow />
  </group>;
}

export function TreeModel({ tall = false }: { tall?: boolean }) {
  return <DriveProp name="pine" size={tall ? 8.5 : 6} fallback={<BuiltTree tall={tall} />} />;
}

function TreeBatch({ items, kind, shrubs, shadows }: { items: InstancePlacement[]; kind: number; shrubs: boolean; shadows: boolean }) {
  const bark = useRef<THREE.InstancedMesh>(null);
  const crown = useRef<THREE.InstancedMesh>(null);
  const shape = shrubs || !shadows ? distantTreeShape(kind) : treeShape(kind);
  useLayoutEffect(() => {
    const transform = new THREE.Object3D();
    const tint = new THREE.Color();
    items.forEach((item, i) => {
      transform.position.set(...item.position);
      transform.rotation.y = item.rotation ?? i * 2.399;
      transform.scale.set(...item.scale);
      transform.updateMatrix();
      bark.current?.setMatrixAt(i, transform.matrix);
      crown.current?.setMatrixAt(i, transform.matrix);
      crown.current?.setColorAt(i, tint.setScalar(0.83 + (i % 7) * 0.035));
    });
    for (const mesh of [bark.current, crown.current]) if (mesh) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [items, items.length, shape, shrubs]);
  if (!items.length) return null;
  return <group dispose={null}>
    {!shrubs && <instancedMesh ref={bark} args={[shape.bark, barkMaterial, items.length]} receiveShadow />}
    <instancedMesh ref={crown} args={[shape.crown, leavesMaterial, items.length]} castShadow={!shrubs && shadows} receiveShadow />
  </group>;
}

type TreeInstancesProps = { items: InstancePlacement[]; style?: 'mixed' | 'tall' | 'shrubs'; shadows?: boolean };

function BuiltTrees({ items, style = 'mixed', shadows = true }: TreeInstancesProps) {
  const batches = useMemo(() => {
    const bins: InstancePlacement[][] = Array.from({ length: 6 }, () => []);
    items.forEach((item, i) => bins[i % 3 + (style === 'tall' || (style === 'mixed' && i % 5 < 2) ? 3 : 0)].push(item));
    return bins;
  }, [items, style]);
  return <group>{batches.map((batch, kind) => <TreeBatch key={kind} items={batch} kind={kind} shrubs={style === 'shrubs'} shadows={shadows} />)}</group>;
}

// One InstancedMesh per 90 m grid cell instead of one for the whole world: a world-sized batch has a
// world-sized bounding sphere, so every pine was drawn even behind the camera and into the
// player-centred shadow map each frame. Per-cell batches let both frustums cull them.
const PINE_CELL = 90;
function PineBatch({ items, style = 'mixed', shadows = true }: TreeInstancesProps) {
  const cells = useMemo(() => {
    const map = new Map<string, { item: InstancePlacement; index: number }[]>();
    items.forEach((item, index) => {
      const key = `${Math.floor(item.position[0] / PINE_CELL)}:${Math.floor(item.position[2] / PINE_CELL)}`;
      let cell = map.get(key);
      if (!cell) map.set(key, cell = []);
      cell.push({ item, index });
    });
    return [...map.entries()];
  }, [items]);
  return <group>{cells.map(([key, cell]) => <PineCell key={key} cell={cell} style={style} shadows={shadows} />)}</group>;
}

function PineCell({ cell, style, shadows }: { cell: { item: InstancePlacement; index: number }[]; style: TreeInstancesProps['style']; shadows: boolean }) {
  const { scene } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/props/pine-distant.glb`, withMeshopt);
  const batch = useRef<THREE.InstancedMesh>(null);
  const pine = useMemo(() => {
    const root = scene.clone(true);
    root.updateMatrixWorld(true);
    const mesh = root.getObjectByProperty('isMesh', true) as THREE.Mesh | undefined;
    if (!mesh) throw new Error('Çam modeli boş.');
    const bounds = new THREE.Box3().setFromObject(root);
    const center = bounds.getCenter(new THREE.Vector3());
    const scale = 1 / (bounds.max.y - bounds.min.y);
    const matrix = new THREE.Matrix4().makeScale(scale, scale, scale)
      .multiply(new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z))
      .multiply(mesh.matrixWorld);
    return { mesh, matrix };
  }, [scene]);
  useLayoutEffect(() => {
    const instance = batch.current;
    if (!instance) return;
    const transform = new THREE.Object3D();
    const matrix = new THREE.Matrix4();
    cell.forEach(({ item, index: i }, slot) => {
      const height = style === 'tall' || i % 5 < 2 ? 8.5 : 6;
      transform.position.set(...item.position);
      transform.rotation.y = item.rotation ?? i * 2.399;
      transform.scale.set(...item.scale).multiplyScalar(height);
      transform.updateMatrix();
      instance.setMatrixAt(slot, matrix.multiplyMatrices(transform.matrix, pine.matrix));
    });
    instance.instanceMatrix.needsUpdate = true;
    instance.computeBoundingSphere();
  }, [cell, pine, style]);
  return <instancedMesh ref={batch} args={[pine.mesh.geometry, pine.mesh.material, cell.length]} castShadow={shadows} receiveShadow dispose={null} />;
}

export function TreeInstances(props: TreeInstancesProps) {
  if (!props.items.length) return null;
  const fallback = <BuiltTrees {...props} />;
  if (props.style === 'shrubs') return fallback;
  return <PropBoundary fallback={fallback}><Suspense fallback={fallback}><PineBatch {...props} /></Suspense></PropBoundary>;
}
