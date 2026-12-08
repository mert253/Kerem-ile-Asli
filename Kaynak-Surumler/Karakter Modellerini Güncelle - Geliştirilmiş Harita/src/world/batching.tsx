import { createContext, useContext, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Automatic instancing for static scenery.
// Each <BatchedMesh> leaves only an empty transform anchor in the scene graph and registers it
// here. Every (geometry, material, shadow flags) combination is drawn as ONE InstancedMesh, so
// hundreds of shared-geometry blocks/arches cost a handful of draw calls instead of one each.
// Registration follows React's lifecycle (mount, unmount, Suspense hide/reveal), so streamed
// regions add and remove their instances automatically. Anchors are assumed static: their world
// matrix is sampled when their batch is rebuilt.

type Entry = { anchor: THREE.Object3D; color: THREE.Color | null };
type Batch = {
  geometry: THREE.BufferGeometry; material: THREE.Material;
  castShadow: boolean; receiveShadow: boolean;
  entries: Set<Entry>; mesh: THREE.InstancedMesh | null; dirty: boolean;
};

// One shared unit box: BoxGeometry UVs span 0..1 per face at any size, so scaling it per block is visually identical.
export const unitBox = new THREE.BoxGeometry(1, 1, 1);

const scratch = new THREE.Matrix4();
const inverseRoot = new THREE.Matrix4();

function visibleChain(object: THREE.Object3D) {
  for (let node: THREE.Object3D | null = object; node; node = node.parent) if (!node.visible) return false;
  return true;
}

class Batcher {
  batches = new Map<string, Batch>();
  dirty = false;

  add(entry: Entry, geometry: THREE.BufferGeometry, material: THREE.Material, castShadow: boolean, receiveShadow: boolean) {
    const key = `${geometry.uuid}|${material.uuid}|${castShadow ? 1 : 0}${receiveShadow ? 1 : 0}`;
    let batch = this.batches.get(key);
    if (!batch) {
      batch = { geometry, material, castShadow, receiveShadow, entries: new Set(), mesh: null, dirty: true };
      this.batches.set(key, batch);
    }
    batch.entries.add(entry);
    batch.dirty = this.dirty = true;
    return () => { batch.entries.delete(entry); batch.dirty = this.dirty = true; };
  }

  flush(root: THREE.Group) {
    if (!this.dirty) return;
    this.dirty = false;
    root.updateWorldMatrix(true, false);
    inverseRoot.copy(root.matrixWorld).invert();
    for (const batch of this.batches.values()) {
      if (!batch.dirty) continue;
      batch.dirty = false;
      let count = 0;
      for (const entry of batch.entries) if (visibleChain(entry.anchor)) count++;
      let mesh = batch.mesh;
      if (mesh && (count > mesh.instanceMatrix.count || count === 0)) {
        root.remove(mesh); mesh.dispose(); mesh = batch.mesh = null; // dispose() frees instance buffers only, never the shared geometry
      }
      if (count === 0) continue;
      if (!mesh) {
        mesh = batch.mesh = new THREE.InstancedMesh(batch.geometry, batch.material, Math.max(16, 2 ** Math.ceil(Math.log2(count))));
        mesh.castShadow = batch.castShadow; mesh.receiveShadow = batch.receiveShadow;
        mesh.matrixAutoUpdate = false;
        root.add(mesh);
      }
      let index = 0;
      for (const entry of batch.entries) {
        if (!visibleChain(entry.anchor)) continue;
        entry.anchor.updateWorldMatrix(true, false);
        mesh.setMatrixAt(index, scratch.multiplyMatrices(inverseRoot, entry.anchor.matrixWorld));
        if (entry.color) mesh.setColorAt(index, entry.color);
        index++;
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.count = index;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.computeBoundingBox();
    }
  }

  dispose(root: THREE.Group | null) {
    for (const batch of this.batches.values()) if (batch.mesh) { root?.remove(batch.mesh); batch.mesh.dispose(); batch.mesh = null; }
    this.batches.clear();
  }
}

const BatchContext = createContext<Batcher | null>(null);

export function BatchRoot({ children }: { children: ReactNode }) {
  const batcher = useMemo(() => new Batcher(), []);
  const root = useRef<THREE.Group>(null);
  // Priority -1: rebuild before the default (0) frame subscribers and before rendering.
  useFrame(() => { if (root.current) batcher.flush(root.current); }, -1);
  useLayoutEffect(() => { const node = root.current; return () => batcher.dispose(node); }, [batcher]);
  return <>
    <group ref={root} />
    <BatchContext.Provider value={batcher}>{children}</BatchContext.Provider>
  </>;
}

type Transform = {
  position?: [number, number, number]; rotation?: [number, number, number];
  scale?: [number, number, number] | number;
};

// `color` tints this instance (multiplied with the material colour, exactly like material.color),
// so many differently coloured blocks can share ONE white base material and therefore one batch.
// `fallbackMaterial` is used outside a BatchRoot, where no instancing happens.
export function BatchedMesh({ geometry, material, color, fallbackMaterial, castShadow = false, receiveShadow = false, position, rotation, scale }: Transform & {
  geometry: THREE.BufferGeometry; material: THREE.Material; color?: string; fallbackMaterial?: THREE.Material;
  castShadow?: boolean; receiveShadow?: boolean;
}) {
  const batcher = useContext(BatchContext);
  const anchor = useRef<THREE.Object3D>(null);
  const [px, py, pz] = position ?? [0, 0, 0];
  const [rx, ry, rz] = rotation ?? [0, 0, 0];
  const [sx, sy, sz] = typeof scale === 'number' ? [scale, scale, scale] : scale ?? [1, 1, 1];
  useLayoutEffect(() => {
    if (!batcher || !anchor.current) return;
    return batcher.add({ anchor: anchor.current, color: color ? new THREE.Color(color) : null }, geometry, material, castShadow, receiveShadow);
    // The transform values are deps so a moved anchor is re-sampled (re-registration marks it dirty).
  }, [batcher, geometry, material, color, castShadow, receiveShadow, px, py, pz, rx, ry, rz, sx, sy, sz]);
  // Outside a BatchRoot (e.g. a portrait canvas) fall back to an ordinary mesh.
  if (!batcher) return <mesh geometry={geometry} material={fallbackMaterial ?? material} castShadow={castShadow} receiveShadow={receiveShadow}
    position={position} rotation={rotation} scale={scale} dispose={null} />;
  return <object3D ref={anchor} position={position} rotation={rotation} scale={scale} />;
}
