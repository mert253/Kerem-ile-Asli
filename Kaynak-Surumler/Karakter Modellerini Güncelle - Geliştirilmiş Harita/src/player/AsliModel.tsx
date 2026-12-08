import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useLoader } from '@react-three/fiber';
import { Html } from '../world/WorldLabel';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { withMeshopt } from '../core/gltf';
import { Box3, Mesh, Vector3 } from 'three';
import { CharacterModel, type Motion } from './CharacterModel';

import { gameplayModel } from './modelProfile';
const MODEL_URL = `${import.meta.env.BASE_URL}models/playable/asli-new.glb`;
const HEIGHT = 1.72;

class ModelBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function TemporaryAsli({ failed = false, ...motion }: Motion & { failed?: boolean }) {
  return <group>
    <CharacterModel asli {...motion} />
    {/* Label only on real failure: a floating "loading" caption over every character breaks immersion. */}
    {failed && <Html center position={[0, 2.15, 0]} distanceFactor={16} zIndexRange={[5, 0]}>
      <span role="status" className="pointer-events-none block max-w-56 rounded bg-[#252b24] px-3 py-2 text-center text-sm text-[#f8e7c8]">
        {failed ? 'Aslı modeli yüklenemedi; geçici görünüm kullanılıyor.' : 'Aslı modeli yükleniyor…'}
      </span>
    </Html>}
  </group>;
}

function ImportedAsli({ legacy = false }: { legacy?: boolean }) {
  const gltf = useLoader(GLTFLoader, legacy ? gameplayModel('asli.glb') : MODEL_URL, withMeshopt);
  const fitted = useMemo(() => {
    // Share the lightweight gameplay geometry and textures between instances.
    const scene = gltf.scene.clone(true);
    scene.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(scene);
    const size = bounds.getSize(new Vector3());
    const center = bounds.getCenter(new Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) throw new Error('Aslı modelinin boyutu geçersiz.');
    const scale = HEIGHT / size.y;
    scene.traverse(object => {
      if (object instanceof Mesh) {
        object.userData.motionMesh = true;
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    return {
      scene,
      scale,
      position: [-center.x * scale, -bounds.min.y * scale, -center.z * scale] as [number, number, number],
    };
  }, [gltf.scene]);
  return <group name="uploaded-asli-model" scale={fitted.scale} position={fitted.position} dispose={null}>
    <primitive object={fitted.scene} dispose={null} />
  </group>;
}

export function AsliModel(motion: Motion) {
  // Local boundaries prevent the large GLB request from suspending the world.
  return <ModelBoundary fallback={<ModelBoundary fallback={<TemporaryAsli {...motion} failed />}>
    <Suspense fallback={<TemporaryAsli {...motion} />}><ImportedAsli legacy /></Suspense>
  </ModelBoundary>}>
    <Suspense fallback={<TemporaryAsli {...motion} />}>
      <ImportedAsli />
    </Suspense>
  </ModelBoundary>;
}
