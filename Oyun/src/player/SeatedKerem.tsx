import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { withMeshopt } from '../core/gltf';
import { Box3, Float32BufferAttribute, MathUtils, Mesh, Vector3 } from 'three';
import { gameplayModel } from './modelProfile';

// Pose a private copy of the unrigged scan; the uploaded GLB stays untouched.
export function SeatedKerem({ motion }: { motion: { current: number } }) {
  const { scene } = useLoader(GLTFLoader, gameplayModel('/models/kerem.glb'), withMeshopt);
  const pulseMeshes = useRef<Mesh[]>([]);
  const model = useMemo(() => {
    const root = scene.clone(true);
    const box = new Box3().setFromObject(root);
    const center = box.getCenter(new Vector3());
    const height = box.max.y - box.min.y;
    const meshes: Mesh[] = [];
    root.traverse(object => {
      if (!(object instanceof Mesh)) return;
      const geometry = object.geometry.clone();
      const positions = geometry.getAttribute('position');
      const strum = new Float32Array(positions.count * 3);
      for (let i = 0; i < positions.count; i++) {
        const x = (positions.getX(i) - center.x) / height;
        const y = (positions.getY(i) - box.min.y) / height;
        const z = (positions.getZ(i) - center.z) / height;
        const leg = Math.max(0, 0.47 - y);
        const thigh = Math.min(leg, 0.24);
        const shin = Math.max(0, leg - 0.24);
        const side = Math.sign(x);
        const arm = MathUtils.smoothstep(Math.abs(x), 0.15, 0.29) *
          MathUtils.smoothstep(y, 0.39, 0.53) * (1 - MathUtils.smoothstep(y, 0.70, 0.79));
        const hand = MathUtils.smoothstep(Math.abs(x), 0.22, 0.31) * arm;
        positions.setXYZ(i,
          (x - side * arm * (side < 0 ? 0.14 : 0.025) + side * thigh * 0.22) * 1.8,
          (y - 0.31 + leg - thigh * 0.17 - shin * 0.51 - arm * 0.055) * 1.8,
          (z + thigh * 0.88 - shin * 0.49 + arm * 0.19) * 1.8);
        strum[i * 3 + 1] = hand * (side < 0 ? 0.075 : 0.012);
        strum[i * 3 + 2] = hand * (side < 0 ? -0.055 : 0.015);
      }
      geometry.morphTargetsRelative = true;
      geometry.morphAttributes.position = [new Float32BufferAttribute(strum, 3)];
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
      object.geometry = geometry;
      object.updateMorphTargets();
      meshes.push(object);
    });
    return { root, meshes };
  }, [scene]);
  useEffect(() => {
    pulseMeshes.current = model.meshes;
    return () => { pulseMeshes.current = []; model.meshes.forEach(mesh => mesh.geometry.dispose()); };
  }, [model]);
  useFrame(() => {
    for (const mesh of pulseMeshes.current) {
      if (mesh.morphTargetInfluences) mesh.morphTargetInfluences[0] = motion.current;
    }
  });
  return <primitive object={model.root} dispose={null} />;
}
