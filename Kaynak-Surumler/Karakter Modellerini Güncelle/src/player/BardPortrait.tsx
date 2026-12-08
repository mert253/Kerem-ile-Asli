import { Canvas } from '@react-three/fiber';
import { Asset } from '../world/Asset';

// An isolated, static view makes the opening narrator visible inside its modal.
// The GLTFLoader cache shares the unchanged source with world performers.
export function BardPortrait() {
  return <div role="img" aria-label="Açılışı anlatan Âşık modeli"
    className="pointer-events-none mb-5 h-64 w-full overflow-hidden rounded-lg border border-[#bda879] bg-[#3c382e]">
    <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 0.15, 3.3], fov: 38 }}
      fallback={<p className="p-6 text-sm text-[#f4e9d3]">Âşık modeli için WebGL desteği gerekiyor.</p>}>
      <ambientLight intensity={1.8} />
      <directionalLight position={[3, 4, 5]} intensity={2.5} />
      <Asset id="character-bard" position={[0, -0.9, 0]} />
    </Canvas>
  </div>;
}
