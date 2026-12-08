import { Asset } from './Asset';
import type { Objective } from '../data/routes';
import { SurfaceMaterial } from './SurfaceMaterial';
import { StoryMemory, storyMemories } from './StoryMemory';
import { DriveProp, type DrivePropName } from './DriveProp';

type Kind = 'saz' | 'paper' | 'bag' | 'cloth' | 'vessel' | 'flower' | 'apple' | 'sapling' | 'map' | 'cards';
const objects: Record<string, Kind> = {
  saz: 'saz', music: 'saz', poem: 'saz', bag: 'bag', departure: 'bag', caravan: 'bag',
  inn: 'vessel', fountain: 'vessel', bowl: 'vessel', bade: 'vessel', dream: 'vessel',
  motifs: 'cloth', fabric: 'cloth', market: 'cloth', knots: 'cloth',
  symbols: 'apple', engagement: 'apple',
  saplings: 'sapling', apple: 'sapling', quince: 'sapling',
  map: 'map', route: 'map', journey: 'map', clue: 'map', window: 'map',
  events: 'cards', names: 'cards', questions: 'cards', memory: 'cards', reminder: 'cards',
};

export function QuestObject({ objective }: { objective: Objective }) {
  if (objective.id === 'market') return null;
  const kind = objective.id.startsWith('flower') ? 'flower' : objects[objective.id] ?? 'paper';
  const prop: { name: DrivePropName; size: number; rotation?: [number, number, number] } | undefined =
    kind === 'saz' ? { name: 'saz', size: 1.35, rotation: [-Math.PI / 2, 0, -Math.PI / 2] } :
    kind === 'bag' ? { name: 'bag', size: 0.95 } :
    kind === 'map' ? { name: 'map', size: 1.05, rotation: [-Math.PI / 2, 0, 0] } :
    ['bowl', 'bade'].includes(objective.id) ? { name: 'bowl', size: 0.65 } :
    kind === 'sapling' ? { name: 'sapling', size: 1 } :
    kind === 'flower' ? { name: 'flowers', size: 0.65 } : undefined;
  if (!prop) return <BuiltQuestObject objective={objective} kind={kind} />;
  return <DriveProp {...prop} fallback={<BuiltQuestObject objective={objective} kind={kind} />} />;
}

function BuiltQuestObject({ objective, kind }: { objective: Objective; kind: Kind }) {
  const wood = '#6c4832';
  const petal = ({ flower1: '#a34f63', flower2: '#d5a649', flower3: '#8875a2' } as Record<string, string>)[objective.id];
  if (storyMemories.has(objective.id)) return <StoryMemory id={objective.id} />;
  if (kind === 'sapling') return <group position={[-0.65, 0, 0.35]}>
    {(objective.id === 'saplings' ? [-0.26, 0.26] : [0]).map((x, i) => <group key={x} position-x={x}>
      <Asset id="pot" scale={0.45} color={i || objective.id === 'quince' ? '#9b6946' : '#a8543c'} />
      <mesh position-y={0.377}><cylinderGeometry args={[0.092, 0.092, 0.024, 12]} /><meshStandardMaterial roughness={1} color="#514032" /></mesh>
      <mesh position-y={0.66} rotation-z={0.08} castShadow><cylinderGeometry args={[0.012, 0.025, 0.65, 7]} /><meshStandardMaterial color="#6d4d31" /></mesh>
      {[-1, 1, -1, 1].map((side, n) => <mesh key={n} position={[side * 0.073, 0.56 + n * 0.115, n % 2 * 0.03]} rotation-z={side * 0.56} scale={[0.115, 0.022, 0.05]} castShadow>
        <sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color={i || objective.id === 'quince' ? '#687744' : '#486939'} />
      </mesh>)}
      {[-1, 1].map((side, j) => <group key={side} position={[side * 0.075, 0.66 + j * 0.14, 0]} rotation-z={side * -0.72}>
        <mesh><cylinderGeometry args={[0.004, 0.009, 0.21, 5]} /><meshStandardMaterial color="#6f6341" /></mesh>
        <mesh position-y={0.125} scale={[0.05, 0.095, 0.018]}><sphereGeometry args={[1, 10, 6]} /><meshStandardMaterial color="#6f8a46" /></mesh>
      </group>)}
    </group>)}
  </group>;
  if (kind === 'flower') return <group>
    {[0, 1, 2].map(i => <group key={i} position={[(i - 1) * 0.25, 0, (i % 2) * 0.2]} rotation-z={(i - 1) * 0.19} scale={1 - i * 0.12}>
      <mesh position-y={0.28}><cylinderGeometry args={[0.012, 0.019, 0.56, 7]} /><meshStandardMaterial color="#40603b" /></mesh>
      <mesh position={[0.08, 0.21, 0]} rotation-z={0.6} scale={[0.12, 0.034, 0.055]}><sphereGeometry args={[1, 10, 6]} /><meshStandardMaterial color="#597a45" /></mesh>
      {Array.from({ length: 7 }, (_, n) => {
        const a = n * Math.PI * 2 / 7;
        return <mesh key={n} position={[Math.cos(a) * 0.065, 0.56, Math.sin(a) * 0.065]} rotation-y={-a} scale={[0.085, 0.026, 0.048]}><sphereGeometry args={[1, 10, 6]} /><meshStandardMaterial color={petal} /></mesh>;
      })}
      <mesh position-y={0.581} scale={[0.039, 0.022, 0.039]}><sphereGeometry args={[1, 10, 6]} /><meshStandardMaterial color="#79532d" /></mesh>
      {[0, 1, 2, 3, 4].map(n => <mesh key={n} position={[Math.cos(n * 1.257) * 0.027, 0.603, Math.sin(n * 1.257) * 0.027]}>
        <sphereGeometry args={[0.008, 5, 4]} /><meshStandardMaterial color="#d8ad54" />
      </mesh>)}
    </group>)}
  </group>;
  return <group>
    <mesh position-y={0.145} castShadow receiveShadow><boxGeometry args={[1.35, 0.29, 0.9]} /><SurfaceMaterial color={wood} surface="wood" /></mesh>
    {[-0.3, 0, 0.3].map(z => <mesh key={z} position={[0, 0.307, z]} receiveShadow><boxGeometry args={[1.39, 0.031, 0.29]} /><SurfaceMaterial color="#8d6648" surface="wood" /></mesh>)}
    {[-0.44, 0.44].map(x => <mesh key={x} position={[x, 0.16, 0.456]}><boxGeometry args={[0.055, 0.29, 0.027]} /><meshStandardMaterial color="#392e27" metalness={0.35} /></mesh>)}
    {kind === 'map' ? <group position-y={0.342} rotation-y={0.13}>
      <mesh receiveShadow><boxGeometry args={[0.95, 0.033, 0.64]} /><meshStandardMaterial color="#d4b783" roughness={1} /></mesh>
      {[-0.44, 0.44].map(x => <mesh key={x} position-x={x} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.041, 0.041, 0.65, 12]} /><meshStandardMaterial color="#af8b5c" /></mesh>)}
      {[-0.24, -0.09, 0.09, 0.24].map((x, i) => <mesh key={x} position={[x, 0.019, Math.sin(i * 1.25) * 0.09]} rotation-y={i % 2 ? 0.45 : -0.48}><boxGeometry args={[0.18, 0.004, 0.015]} /><meshStandardMaterial color="#805445" /></mesh>)}
    </group> : kind === 'cards' ? <group position-y={0.34}>
      {[-0.32, 0, 0.32].map((x, i) => <group key={x} position={[x, i * 0.009, 0]} rotation-y={(i - 1) * 0.22}>
        <mesh castShadow><boxGeometry args={[0.29, 0.025, 0.48]} /><meshStandardMaterial color="#c4a16c" /></mesh>
        <mesh position-y={0.015} rotation-y={Math.PI / 4}><boxGeometry args={[0.1, 0.005, 0.1]} /><meshStandardMaterial color={['#7b483c', '#52635a', '#895e36'][i]} /></mesh>
      </group>)}
    </group> : kind === 'vessel' ? <Asset id="pot" position={[0.1, 0.32, 0]} scale={0.85} /> :
      kind === 'apple' ? <group position={[-0.15, 0.48, 0]}>
        <mesh castShadow scale={[0.17, 0.16, 0.17]}><sphereGeometry args={[1, 20, 12]} /><meshStandardMaterial color="#a64430" roughness={0.54} /></mesh>
        <mesh position-y={0.158} rotation-z={0.24}><cylinderGeometry args={[0.012, 0.016, 0.085, 6]} /><meshStandardMaterial color="#493222" /></mesh>
      </group> : kind === 'saz' ? <group position={[0.08, 0.46, 0]} rotation-y={0.44}>
        <mesh position-x={-0.35} scale={[0.35, 0.16, 0.26]} castShadow><sphereGeometry args={[1, 24, 14]} /><meshStandardMaterial color="#92603a" roughness={0.57} /></mesh>
        <mesh position={[-0.35, 0.147, 0]} scale={[0.32, 0.018, 0.234]}><sphereGeometry args={[1, 20, 10]} /><meshStandardMaterial color="#c09357" roughness={0.65} /></mesh>
        <mesh position={[0.27, 0.116, 0]}><boxGeometry args={[0.90, 0.073, 0.092]} /><SurfaceMaterial color="#704327" surface="wood" /></mesh>
        <mesh position={[-0.49, 0.167, 0]}><boxGeometry args={[0.022, 0.017, 0.115]} /><meshStandardMaterial color="#5f4130" /></mesh>
        <mesh position={[-0.27, 0.169, 0]} rotation-x={-Math.PI / 2}><ringGeometry args={[0.043, 0.061, 16]} /><meshStandardMaterial color="#714b33" /></mesh>
        {[0.04, 0.15, 0.255, 0.35, 0.44, 0.52, 0.60].map(x => <mesh key={x} position={[x, 0.155, 0]}><boxGeometry args={[0.006, 0.005, 0.092]} /><meshStandardMaterial color="#b8a17f" /></mesh>)}
        {[-0.026, 0, 0.026].map(z => <mesh key={z} position={[0.057, 0.168, z]}><boxGeometry args={[1.19, 0.004, 0.004]} /><meshStandardMaterial color="#e5d4ab" /></mesh>)}
        {[-1, 1].map(side => <mesh key={side} position={[0.67, 0.116, side * 0.061]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.018, 0.022, 0.063, 8]} /><meshStandardMaterial color="#594432" /></mesh>)}
      </group> : kind === 'bag' ? <group position-y={0.55}>
        <mesh scale={[0.43, 0.28, 0.32]} castShadow><sphereGeometry args={[1, 20, 12]} /><meshStandardMaterial color="#806749" roughness={1} /></mesh>
        <mesh rotation-y={Math.PI / 2} scale={[0.74, 0.67, 1]}><torusGeometry args={[0.42, 0.023, 7, 24]} /><meshStandardMaterial color="#b4a17a" roughness={1} /></mesh>
      </group> : [0, 1, 2].map(i => <mesh key={i} position={[(i - 1) * 0.09, 0.344 + i * 0.043, 0]} rotation-y={i * 0.15 - 0.2} castShadow>
        <boxGeometry args={[0.88 - i * 0.1, 0.043, 0.56 - i * 0.07]} />
        <meshStandardMaterial color={(kind === 'cloth' ? ['#435e55', '#955343', '#bd9a65'] : ['#7b5139', '#ac8154', '#dbc69a'])[i]} roughness={0.94} />
      </mesh>)}
  </group>;
}
