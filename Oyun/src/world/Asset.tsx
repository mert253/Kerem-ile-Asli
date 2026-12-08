import { useEffect, useMemo, useRef, type ComponentType } from 'react';
import type { ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { ArchModel, Block, DomeModel, HouseModel, PalaceModel, PavilionModel } from './Architecture';
import { CharacterModel, type Motion } from '../player/CharacterModel';
import { AsliModel } from '../player/AsliModel';
import { ShahModel } from '../player/ShahModel';
import { SofuModel } from '../player/SofuModel';
import { UploadedCharacter } from '../player/UploadedCharacter';
import { ASLI_MODEL_VARIANT } from '../player/characterIdentity';
import { PropModel } from './PropModel';
import { RoomModel } from './RoomModel';
import { CharacterPresentation } from '../player/CharacterPresentation';
import { SurfaceMaterial } from './SurfaceMaterial';
import { TreeInstances } from './Trees';
import { outcropMaterial, outcropShape } from './weatheredRock';
import { DriveProp } from './DriveProp';
import type { AssetId, InstancePlacement } from './assetCatalog';
export type { InstancePlacement } from './assetCatalog';

export type AssetOptions = Motion & { color?: string; variant?: string };
type Model = ComponentType<AssetOptions>;
const models: Record<AssetId, Model> = {
  palace: PalaceModel, pavilion: PavilionModel, arch: ArchModel, dome: DomeModel, house: HouseModel,
  interior: RoomModel,
  tree: props => <PropModel {...props} kind="tree" />,
  rock: props => <PropModel {...props} kind="rock" />,
  fountain: props => <PropModel {...props} kind="fountain" />,
  lantern: props => <DriveProp name="lantern-pole" size={2.65} fallback={<PropModel {...props} kind="lantern" />} />,
  pot: props => <PropModel {...props} kind="pot" />,
  stall: props => <DriveProp name={props.variant === 'textile' ? 'carpet-stall' : props.variant === 'fish' ? 'fish-stall' : 'clay-stall'}
    size={4.85} fallback={<PropModel {...props} kind="stall" />} />,
  caravan: props => <PropModel {...props} kind="caravan" />,
  bowl: props => <PropModel {...props} kind="bowl" />,
  dress: props => <PropModel {...props} kind="dress" />,
  relic: props => <PropModel {...props} kind="relic" />,
  'character-asli': props => props.variant === ASLI_MODEL_VARIANT
    ? <AsliModel {...props} />
    : <CharacterModel {...props} asli />,
  'character-kerem': props => <UploadedCharacter {...props} character="kerem" />,
  'character-npc-male': props => <UploadedCharacter {...props} character="genericMan" />,
  'character-village-girl': props => <UploadedCharacter {...props} character="villageGirl" />,
  'character-hasene': props => <UploadedCharacter {...props} character="hasene" />,
  'character-priest': props => <UploadedCharacter {...props} character="priest" />,
  'character-hizir': props => <UploadedCharacter {...props} character="dervish" />,
  'character-dervish': props => <UploadedCharacter {...props} character="dervish" />,
  'character-mother': props => <UploadedCharacter {...props} character="mother" />,
  'character-kerem-mother': props => <UploadedCharacter {...props} character="keremMother" />,
  'character-bard': props => <UploadedCharacter {...props} character="bard" />,
  'character-pasha': props => <UploadedCharacter {...props} character="pasha" />,
  'character-shah': ShahModel,
  'character-sofu': SofuModel,
};
export function Asset({ id, color, variant, walking, movement, player = false, ...transform }:
  Omit<ThreeElements['group'], 'children' | 'color' | 'id'> & AssetOptions & { id: AssetId }) {
  const Model = models[id];
  return <group {...transform} name={`asset:${id}`} userData={{ assetId: id }}>
    {Model ? id.startsWith('character-') ?
      <CharacterPresentation player={player} rigLegs={id === 'character-kerem'} dress={id === 'character-asli' || id === 'character-mother' ||
        id === 'character-kerem-mother' || id === 'character-village-girl' || id === 'character-hasene'}>
        <Model color={color} variant={variant} walking={walking} movement={movement} player={player} />
      </CharacterPresentation> :
      <Model color={color} variant={variant} walking={walking} movement={movement} /> :
      <Block at={[0, 0.5, 0]} size={[1, 1, 1]} color="#8c587c" />}
  </group>;
}

// World-spanning rock sets were one InstancedMesh each, with a bounding sphere over a kilometre wide:
// neither the camera nor the 84 m shadow frustum could cull them, so every shadow-map pass drew every
// rock in the world. Splitting them into cells lets both passes skip what they cannot see.
const ROCK_CELL = 160;
function chunkPlacements(items: InstancePlacement[], cell: number) {
  const cells = new Map<string, InstancePlacement[]>();
  for (const item of items) {
    const key = `${Math.floor(item.position[0] / cell)}/${Math.floor(item.position[2] / cell)}`;
    let group = cells.get(key);
    if (!group) cells.set(key, group = []);
    group.push(item);
  }
  return [...cells.entries()];
}

export function AssetInstances({ id, items, color, distant = false }: {
  id: 'tree' | 'rock' | 'house'; items: InstancePlacement[]; color?: string; distant?: boolean;
}) {
  const groups = useMemo(() => id === 'rock' && !distant ? chunkPlacements(items, ROCK_CELL) : [['all', items] as const],
    [id, distant, items]);
  if (id === 'tree') return <TreeInstances items={items} />;
  const parts = id === 'house' ? [
    { y: 4, size: [14, 8, 11], color: color || '#bdaf92', geometry: 'masonry' },
    { y: 0.48, size: [14.08, 0.96, 11.08], color: '#8b8170', geometry: 'box' },
    { y: 7.67, size: [14.35, 0.24, 11.35], color: '#635343', geometry: 'box' },
    { y: 8.05, size: [14.65, 0.42, 11.65], color: '#a48c70', geometry: 'box' },
    ...[-1, 1].flatMap(side => [
      { y: 8.49, z: side * 5.4, size: [13.4, 0.55, 0.42], color: '#b59e80', geometry: 'box' },
      { y: 8.49, x: side * 6.91, size: [0.42, 0.55, 11.22], color: '#b59e80', geometry: 'box' },
    ]),
    { y: 8.75, x: 4.9, z: -2.6, size: [1.03, 1.5, 1.04], color: '#8d7862', geometry: 'box' },
    { y: 1.77, z: 5.55, size: [1.85, 3.08, 0.16], color: '#745337', geometry: 'door' },
    { x: 0.57, y: 1.67, z: 5.67, size: [0.16, 0.21, 0.075], color: '#46392a', geometry: 'box' },
    { y: 0.20, z: 5.59, size: [2.18, 0.24, 0.27], color: '#8b7964', geometry: 'box' },
    { y: 3.36, z: 5.57, size: [2.35, 0.25, 0.22], color: '#806345', geometry: 'box' },
    ...[-4.35, 4.35].flatMap(x => [
      { x, y: 4.82, z: 5.53, size: [1.72, 1.66, 0.12], color: '#403931', geometry: 'box' },
      { x, y: 3.93, z: 5.6, size: [2.03, 0.21, 0.3], color: '#ccba9d', geometry: 'box' },
      { x, y: 4.82, z: 5.61, size: [0.12, 1.65, 0.11], color: '#907355', geometry: 'box' },
    ]),
  ] : [{ y: 0, size: [1, 1, 1], color: color || '#a3a391', geometry: distant ? 'ridge' : 'rock' }];
  return <group name={`asset:instances:${id}`}>
    {groups.map(([cell, cellItems]) => parts.map((part, i) => <InstancePart key={`${cell}:${i}`} items={cellItems} part={part} />))}
  </group>;
}

function InstancePart({ items, part }: {
  items: InstancePlacement[];
  part: { x?: number; y: number; z?: number; size: number[]; color: string; geometry: string };
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const placement = new THREE.Object3D();
    const matrix = new THREE.Matrix4();
    const local = new THREE.Matrix4().compose(new THREE.Vector3(part.x || 0, part.y, part.z || 0),
      new THREE.Quaternion(), new THREE.Vector3(...part.size as [number, number, number]));
    items.forEach((item, i) => {
      placement.position.set(...item.position);
      placement.rotation.set(0, item.rotation || 0, 0);
      placement.scale.set(...item.scale);
      placement.updateMatrix();
      mesh.setMatrixAt(i, matrix.copy(placement.matrix).multiply(local));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items, part.x, part.y, part.z, part.size.join(',')]);
  if (!items.length) return null;
  if (part.geometry === 'rock' || part.geometry === 'ridge') return <instancedMesh ref={ref}
    args={[outcropShape(part.geometry === 'ridge'), outcropMaterial(part.color), items.length]}
    castShadow={part.geometry === 'rock'} receiveShadow dispose={null} />;
  return <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    {part.geometry === 'masonry' || part.geometry === 'door'
      ? <SurfaceMaterial color={part.color} surface={part.geometry === 'door' ? 'wood' : 'stone'} />
      : <meshStandardMaterial color={part.color} roughness={1} flatShading />}
  </instancedMesh>;
}
