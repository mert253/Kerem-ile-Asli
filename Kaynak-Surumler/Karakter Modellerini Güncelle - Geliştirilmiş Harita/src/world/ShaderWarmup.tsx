import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';

// Shader programs are compiled by the driver on first use, which blocked the main thread for
// several seconds on world entry. When the scene's content changes (entry, streamed region, a model
// finishing loading) this compiles the new programs with KHR_parallel_shader_compile via
// renderer.compileAsync and holds rendering on the previous frame until they are ready, so the UI,
// input and audio stay responsive instead of freezing.
export const renderGate = { hold: false };

function countObjects(scene: THREE.Object3D) {
  let count = 0;
  scene.traverseVisible(() => { count++; });
  return count;
}

export function ShaderWarmup({ onFirstReady, onReadyChange }: {
  onFirstReady?: () => void; onReadyChange?: (ready: boolean) => void;
}) {
  const { gl, scene, camera } = useThree();
  const state = useRef({ timer: 0, objects: -1, pending: false, first: true, active: true, generation: 0 });
  useEffect(() => {
    const current = state.current;
    current.active = true;
    return () => {
      current.active = false; current.generation++;
      renderGate.hold = false;
    };
  }, []);
  // Priority -0.5: after the batcher (-1) has added its instanced meshes, before rendering (1).
  useFrame((_, delta) => {
    const s = state.current;
    s.timer -= delta;
    if (s.pending || s.timer > 0) return;
    s.timer = 0.5;
    const objects = countObjects(scene);
    if (objects === s.objects) return;
    s.objects = objects;
    const before = gl.info.programs?.length ?? 0;
    const generation = s.generation;
    const compiling = gl.compileAsync(scene, camera);
    const created = (gl.info.programs?.length ?? 0) > before;
    const finish = () => {
      if (!s.active || s.generation !== generation) return;
      s.pending = false; renderGate.hold = false;
      onReadyChange?.(true);
      if (s.first) { s.first = false; onFirstReady?.(); }
    };
    if (!created) { finish(); return; }
    s.pending = true; renderGate.hold = true;
    onReadyChange?.(false);
    compiling.then(finish, finish);
  }, -0.5);
  return null;
}
