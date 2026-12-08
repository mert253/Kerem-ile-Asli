import { useGame } from '../core/store';

/** The source Kerem scan already contains its saz and strap.
 * Saz workshop styles modify that original surface through wardrobe.ts;
 * adding another instrument here would duplicate the baked scan.
 */
export function CharacterAccessories() {
  const equipped = useGame(s => s.equipped);
  return <group name="player-wardrobe-accessories">
    {equipped.includes('cevre') && <group position={[0.26, 0.88, 0.13]} rotation-z={-0.14}>
      <mesh><boxGeometry args={[0.19,0.31,0.024]} /><meshStandardMaterial color="#f0ddba" roughness={0.96} /></mesh>
      {[-0.11,0.11].map(y => <mesh key={y} position={[0,y,0.015]}><boxGeometry args={[0.17,0.021,0.008]} /><meshStandardMaterial color="#8c344c" /></mesh>)}
    </group>}
  </group>;
}
