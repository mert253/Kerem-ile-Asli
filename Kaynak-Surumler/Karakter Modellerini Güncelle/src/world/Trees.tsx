import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { InstancePlacement } from './assetCatalog';
import { landscapeMap } from './landscapeMaterials';
import { treeShape, type Plant } from './treeGeometry';
import { pbrMap } from './PbrMaps';

type Leaf = 'orchard' | 'roses' | 'cypress';
const leafMaterials: Partial<Record<Leaf, THREE.MeshStandardMaterial>> = {};
const bodyMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96 });
let woodMaterial: THREE.MeshStandardMaterial | undefined;
function trunkMaterial(kind: Plant) {
  if (kind === 'cypress') return bodyMaterial;
  return woodMaterial ??= new THREE.MeshStandardMaterial({
    map: pbrMap('bark', 'color'), normalMap: pbrMap('bark', 'normal'),
    normalScale: new THREE.Vector2(.65, .65), roughnessMap: pbrMap('bark', 'arm'),
    aoMap: pbrMap('bark', 'arm'), aoMapIntensity: .65,
    vertexColors: true, roughness: .96,
  });
}
function leafMaterial(leaf: Leaf) {
  return leafMaterials[leaf] ??= new THREE.MeshStandardMaterial({
    map: landscapeMap(leaf), vertexColors: true, roughness: .83,
    emissive: '#17210d', emissiveIntensity: .14,
    side: THREE.DoubleSide, alphaTest: .27, alphaToCoverage: true,
  });
}

export function TreeModel({ tall = false }: { tall?: boolean }) {
  const kind = tall ? 'cypress' : 'orchard';
  const shape = treeShape(kind, 0);
  return <group dispose={null}>
    <mesh geometry={shape.body} material={trunkMaterial(kind)} castShadow receiveShadow />
    <mesh geometry={shape.foliage} material={leafMaterial(kind)} castShadow receiveShadow />
  </group>;
}

type Style = 'mixed' | 'tall' | 'orchard' | 'shrubs' | 'roses';
type Batch = {
  kind: Plant; seed: number; leaf: Leaf; distanceCull: boolean;
  items: { item: InstancePlacement; index: number; scale: number }[];
};
const forestCell = 90;

function FoliageBatch({ batch, shadows }: { batch: Batch; shadows: boolean }) {
  const body = useRef<THREE.InstancedMesh>(null);
  const foliage = useRef<THREE.InstancedMesh>(null);
  const shape = treeShape(batch.kind, batch.seed);
  useLayoutEffect(() => {
    const trunk=body.current, crown=foliage.current;
    if (!trunk || !crown) return;
    const pose = new THREE.Object3D(), color = new THREE.Color();
    batch.items.forEach(({item, index, scale}, slot) => {
      pose.position.set(...item.position);
      pose.rotation.y = item.rotation ?? index * 2.39996;
      pose.scale.set(...item.scale).multiplyScalar(scale);
      pose.updateMatrix();
      trunk.setMatrixAt(slot, pose.matrix); crown.setMatrixAt(slot, pose.matrix);
      const light = .91 + .12 * (.5 + .5 * Math.sin(index * 3.17));
      color.setRGB(light,light * (.97 + .03 * Math.cos(index)),light * (.92 + .06 * Math.sin(index*2.07)));
      crown.setColorAt(slot,color);
    });
    for (const mesh of [trunk,crown]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [batch, shape]);
  useFrame(({ camera }) => {
    // The far silhouette contains the full evergreen crown; needle sprays can
    // drop out once they are subpixel. Woodland transforms are in world space.
    const mesh=foliage.current;
    if (batch.distanceCull && mesh?.boundingSphere) {
      const sphere=mesh.boundingSphere;
      mesh.visible=camera.position.distanceToSquared(sphere.center) < (180+sphere.radius)**2;
    }
  });
  return <group dispose={null}>
    <instancedMesh ref={body} args={[shape.body, trunkMaterial(batch.kind), batch.items.length]} castShadow={shadows && batch.kind !== 'scrub'} receiveShadow />
    <instancedMesh ref={foliage} args={[shape.foliage, leafMaterial(batch.leaf), batch.items.length]} castShadow={shadows && batch.kind !== 'scrub'} receiveShadow />
  </group>;
}

export function TreeInstances({ items, style = 'mixed', shadows = true }: { items: InstancePlacement[]; style?: Style; shadows?: boolean }) {
  const batches = useMemo(() => {
    const groups = new Map<string,Batch>();
    const woodland = !shadows && style === 'mixed';
    items.forEach((item,index) => {
      const short = style === 'shrubs' || style === 'roses';
      const tall = style === 'tall' || (style === 'mixed' && index % 5 < 2);
      const kind: Plant = short ? 'scrub' : woodland || tall ? 'cypress' : 'orchard';
      const leaf: Leaf = style === 'roses' ? 'roses' : kind === 'cypress' ? 'cypress' : 'orchard';
      const seed = woodland ? 0 : index % 3;
      const cell = woodland ? `${Math.floor(item.position[0]/forestCell)}/${Math.floor(item.position[2]/forestCell)}` : '';
      const key = `${cell}/${kind}/${seed}`;
      let group = groups.get(key);
      if (!group) {
        group = {kind,leaf,seed,distanceCull:woodland,items:[]};
        groups.set(key,group);
      }
      group.items.push({item,index,scale:woodland && !tall ? 6 / 8.3 : 1});
    });
    return [...groups.entries()];
  },[items,style,shadows]);
  return <group>{batches.map(([key,batch]) => <FoliageBatch key={key} batch={batch} shadows={shadows} />)}</group>;
}
