import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useLoader } from '@react-three/fiber';
import { Html } from '../world/WorldLabel';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { withMeshopt } from '../core/gltf';
import { Box3, Mesh, Vector3 } from 'three';
import { CharacterModel, type Motion } from './CharacterModel';
import { uploadedCharacters, type UploadedCharacterId } from './uploadedCharacterCatalog';
import { gameplayModel } from './modelProfile';

class CharacterBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function TemporaryCharacter({ character, failed = false, ...motion }:
  Motion & { character: UploadedCharacterId; failed?: boolean }) {
  const { label } = uploadedCharacters[character];
  return <group>
    <CharacterModel asli={character === 'mother' || character === 'keremMother' ||
      character === 'villageGirl' || character === 'hasene'} {...motion} />
    {/* Label only on real failure: a floating "loading" caption over every character breaks immersion. */}
    {failed && <Html center position={[0, 2.2, 0]} distanceFactor={16} zIndexRange={[5, 0]}>
      <span role="status" className="pointer-events-none block max-w-56 rounded bg-[#252b24] px-3 py-2 text-center text-sm text-[#f8e7c8]">
        {failed ? `${label} modeli yüklenemedi; geçici görünüm kullanılıyor.` : `${label} modeli yükleniyor…`}
      </span>
    </Html>}
  </group>;
}

function CharacterMesh({ character }: { character: UploadedCharacterId }) {
  const definition = uploadedCharacters[character];
  const gltf = useLoader(GLTFLoader, gameplayModel(definition.url), withMeshopt);
  const fitted = useMemo(() => {
    // Clone only the instance hierarchy; share the optimized buffers.
    const scene = gltf.scene.clone(true);
    scene.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(scene);
    const size = bounds.getSize(new Vector3());
    const center = bounds.getCenter(new Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) throw new Error(`${definition.label}: geçersiz model boyutu.`);
    const scale = definition.height / size.y;
    scene.traverse(object => {
      if (object instanceof Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return {
      scene, scale,
      position: [-center.x * scale, -bounds.min.y * scale, -center.z * scale] as [number, number, number],
    };
  }, [gltf.scene, definition.height, definition.label]);
  return <group name={`uploaded-${character}-model`} scale={fitted.scale} position={fitted.position} dispose={null}>
    <primitive object={fitted.scene} dispose={null} />
  </group>;
}

export function UploadedCharacter({ character, ...motion }: Motion & { character: UploadedCharacterId }) {
  // Local suspension/errors never remove the world or affect the other models.
  return <CharacterBoundary key={character} fallback={<TemporaryCharacter character={character} {...motion} failed />}>
    <Suspense fallback={<TemporaryCharacter character={character} {...motion} />}>
      <CharacterMesh character={character} />
    </Suspense>
  </CharacterBoundary>;
}
