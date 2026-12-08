import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useLoader } from '@react-three/fiber';
import { Html } from '../world/WorldLabel';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { withMeshopt } from '../core/gltf';
import { Box3, Mesh, Vector3 } from 'three';
import { CharacterModel, type Motion } from './CharacterModel';

import { gameplayModel } from './modelProfile';
const MODEL_URL = gameplayModel('sofu.glb');
const HEIGHT = 1.78;

class SofuBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function TemporarySofu({ failed = false, ...motion }: Motion & { failed?: boolean }) {
  return <group>
    <CharacterModel {...motion} />
    {/* Label only on real failure: a floating "loading" caption over every character breaks immersion. */}
    {failed && <Html center position={[0, 2.15, 0]} distanceFactor={16} zIndexRange={[5, 0]}>
      <span role="status" className="pointer-events-none block max-w-56 rounded bg-[#252b24] px-3 py-2 text-center text-sm text-[#f8e7c8]">
        {failed ? 'Sofu modeli yüklenemedi; geçici görünüm kullanılıyor.' : 'Sofu modeli yükleniyor…'}
      </span>
    </Html>}
  </group>;
}

function ImportedSofu() {
  const gltf = useLoader(GLTFLoader, MODEL_URL, withMeshopt);
  const fitted = useMemo(() => {
    // Each appearance has its own transform; the gameplay buffers are shared.
    const scene = gltf.scene.clone(true);
    scene.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(scene);
    const size = bounds.getSize(new Vector3());
    const center = bounds.getCenter(new Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) throw new Error('Sofu modelinin boyutu geçersiz.');
    const scale = HEIGHT / size.y;
    scene.traverse(object => {
      if (object instanceof Mesh) {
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
  return <group name="uploaded-sofu-model" scale={fitted.scale} position={fitted.position} dispose={null}>
    <primitive object={fitted.scene} dispose={null} />
  </group>;
}

export function SofuModel(motion: Motion) {
  // The supplied file has no rig or clips. Existing companion movement remains;
  // do not invent a skeletal animation or change another character's loader.
  return <SofuBoundary fallback={<TemporarySofu {...motion} failed />}>
    <Suspense fallback={<TemporarySofu {...motion} />}>
      <ImportedSofu />
    </Suspense>
  </SofuBoundary>;
}
