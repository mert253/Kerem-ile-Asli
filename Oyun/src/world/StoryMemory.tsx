import { SurfaceMaterial } from './SurfaceMaterial';

export const storyMemories = new Set(['promise', 'departure', 'engagement', 'events', 'route', 'memory', 'reminder', 'symbols']);

function Token({ kind, x = 0 }: { kind: string; x?: number }) {
  return <group position={[x, 0.18, 0]}>
    {kind === 'seal' ? <>
      <mesh rotation-x={-Math.PI / 2}><boxGeometry args={[0.7, 0.46, 0.05]} /><SurfaceMaterial color="#d9bf91" /></mesh>
      <mesh position={[0.12, 0.045, 0.1]}><cylinderGeometry args={[0.093, 0.099, 0.045, 12]} /><meshStandardMaterial color="#953740" /></mesh>
    </> : kind === 'ring' ? <>
      <mesh><boxGeometry args={[0.48, 0.12, 0.38]} /><SurfaceMaterial color="#863b50" surface="cloth" /></mesh>
      {[-0.106, 0.106].map(offset => <mesh key={offset} position={[offset, 0.088, 0]} rotation-x={-Math.PI / 3}>
        <torusGeometry args={[0.072, 0.016, 8, 18]} /><meshStandardMaterial color="#e1b566" metalness={0.46} roughness={0.42} />
      </mesh>)}
    </> : kind === 'bundle' ? <>
      <mesh scale={[1, 0.62, 0.78]}><sphereGeometry args={[0.29, 16, 10]} /><SurfaceMaterial color="#815a41" surface="cloth" /></mesh>
      <mesh rotation-y={Math.PI / 2}><torusGeometry args={[0.19, 0.019, 5, 16]} /><meshStandardMaterial color="#c9ad7b" /></mesh>
    </> : kind === 'pass' ? <>
      <mesh position={[0, -0.025, 0]}><boxGeometry args={[0.53, 0.07, 0.44]} /><meshStandardMaterial color="#6f7768" /></mesh>
      {[-1, 1].map((side, i) => <mesh key={side} position={[side * 0.11, 0.13, 0]} rotation-y={i * 0.5}>
        <coneGeometry args={[0.17, 0.33 + i * 0.08, 5]} /><meshStandardMaterial color={i ? '#d0dde0' : '#9aa5a0'} />
      </mesh>)}
    </> : kind === 'staff' ? <>
      <mesh rotation-z={0.25}><cylinderGeometry args={[0.025, 0.033, 0.64, 8]} /><SurfaceMaterial color="#765030" surface="wood" /></mesh>
      <mesh position={[-0.077, 0.31, 0]}><sphereGeometry args={[0.054, 8, 6]} /><meshStandardMaterial color="#aa824f" /></mesh>
    </> : kind === 'bowl' ? <mesh rotation-x={Math.PI}>
      <sphereGeometry args={[0.19, 16, 7, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#5a8983" roughness={0.53} side={2} />
    </mesh> : kind === 'apple' ? <>
      <mesh scale={[1, 0.92, 1]}><sphereGeometry args={[0.14, 16, 10]} /><meshStandardMaterial color="#a94536" /></mesh>
      <mesh position-y={0.135}><cylinderGeometry args={[0.009, 0.014, 0.068, 6]} /><meshStandardMaterial color="#593a2d" /></mesh>
    </> : <group rotation-z={-0.47}>
      <mesh scale={[0.17, 0.21, 0.075]}><sphereGeometry args={[1, 16, 8]} /><SurfaceMaterial color="#b28656" surface="wood" /></mesh>
      <mesh position-y={0.26}><boxGeometry args={[0.045, 0.4, 0.03]} /><meshStandardMaterial color="#694831" /></mesh>
    </group>}
  </group>;
}

const objects: Record<string, string[]> = {
  promise: ['seal'], departure: ['bundle'], engagement: ['ring'],
  events: ['seal', 'bundle', 'ring'], route: ['bundle', 'pass', 'staff'],
  memory: ['bowl', 'pass', 'saz'], reminder: ['bundle', 'staff', 'ring'], symbols: ['apple', 'bowl', 'saz'],
};

export function StoryMemory({ id }: { id: string }) {
  const tokens = objects[id];
  return <group position-y={0.29}>
    <mesh><boxGeometry args={[tokens.length > 1 ? 1.65 : 0.91, 0.12, 0.65]} /><SurfaceMaterial color="#72583f" surface="wood" /></mesh>
    {tokens.map((kind, i) => <Token key={kind} kind={kind} x={(i - (tokens.length - 1) / 2) * 0.52} />)}
  </group>;
}
