import * as THREE from 'three';

type SkinnedEntry = { geometry: THREE.BufferGeometry; users: number };
// One skinned geometry per shared source geometry; rigs share it and it is
// disposed only when the last rig using it goes away.
const skinnedGeometries = new WeakMap<THREE.BufferGeometry, SkinnedEntry>();

function acquireSkinnedGeometry(source: THREE.BufferGeometry): SkinnedEntry {
  const cached = skinnedGeometries.get(source);
  if (cached) { cached.users++; return cached; }
  const position = source.attributes.position;
  const geometry = source.clone();
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox!;
  const x = (bounds.min.x + bounds.max.x) / 2;
  const h = bounds.max.y - bounds.min.y;
  const joints = new Uint16Array(position.count * 4), weights = new Float32Array(joints.length);
  for (let i = 0; i < position.count; i++) {
    const y = (position.getY(i) - bounds.min.y) / h, dx = (position.getX(i) - x) / h;
    const leg = (1 - THREE.MathUtils.smoothstep(y, 0.42, 0.55)) *
      (1 - THREE.MathUtils.smoothstep(Math.abs(dx), 0.15, 0.235) * THREE.MathUtils.smoothstep(y, 0.34, 0.43));
    const shin = 1 - THREE.MathUtils.smoothstep(y, 0.22, 0.31);
    const foot = 1 - THREE.MathUtils.smoothstep(y, 0.041, 0.087);
    const first = dx < 0 ? 1 : 4;
    const o = i * 4;
    joints[o] = 0; joints[o + 1] = first; joints[o + 2] = first + 1; joints[o + 3] = first + 2;
    weights[o] = 1 - leg; weights[o + 1] = leg * (1 - shin); weights[o + 2] = leg * shin * (1 - foot); weights[o + 3] = leg * shin * foot;
  }
  geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  const entry = { geometry, users: 1 };
  skinnedGeometries.set(source, entry);
  return entry;
}

export function createLegRig(source: THREE.Mesh) {
  const sourceGeometry = source.geometry;
  const entry = acquireSkinnedGeometry(sourceGeometry);
  const geometry = entry.geometry;
  const bounds = geometry.boundingBox!;
  const { x, z } = bounds.getCenter(new THREE.Vector3());
  const h = bounds.max.y - bounds.min.y;
  const hips = new THREE.Bone();
  const bones = [hips];
  const legs = [-1, 1].map(side => {
    const thigh = new THREE.Bone(), shin = new THREE.Bone(), foot = new THREE.Bone();
    thigh.position.set(x + side * h * 0.081, bounds.min.y + h * 0.49, z);
    shin.position.set(0, -h * 0.225, 0);
    foot.position.set(0, -h * 0.208, 0);
    hips.add(thigh); thigh.add(shin); shin.add(foot);
    bones.push(thigh, shin, foot);
    return { thigh, shin, foot };
  });
  const mesh = new THREE.SkinnedMesh(geometry, source.material);
  mesh.position.copy(source.position); mesh.quaternion.copy(source.quaternion); mesh.scale.copy(source.scale);
  mesh.castShadow = source.castShadow; mesh.receiveShadow = source.receiveShadow;
  // Keep frustum culling (characters behind the camera or outside the shadow frustum are skipped),
  // with a static sphere padded for the leg swing instead of a per-frame skinned bounds pass.
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  mesh.boundingSphere = geometry.boundingSphere!.clone();
  mesh.boundingSphere.radius *= 1.2;
  mesh.frustumCulled = true;
  mesh.add(hips);
  source.parent!.add(mesh);
  mesh.updateWorldMatrix(true, true);
  const skeleton = new THREE.Skeleton(bones);
  mesh.bind(skeleton);
  source.visible = false;
  let disposed = false;
  return {
    mesh,
    source,
    // air: 0..1 airborne tuck, land: landing absorb impulse (same convention as the gait shader).
    pose(phase: number, amount: number, air = 0, land = 0) {
      legs.forEach(({ thigh, shin, foot }, side) => {
        const t = (phase / (Math.PI * 2) + side * 0.5) % 1;
        const swing = THREE.MathUtils.smoothstep(t, 0.53, 0.74) * (1 - THREE.MathUtils.smoothstep(t, 0.78, 1));
        const settle = THREE.MathUtils.smoothstep(t, 0, 0.09) * (1 - THREE.MathUtils.smoothstep(t, 0.11, 0.26));
        const walk = 1 - air;
        thigh.rotation.x = Math.cos(t * Math.PI * 2) * -0.34 * amount * walk + air * (side === 0 ? -0.3 : 0.11) - land * 0.2;
        shin.rotation.x = (swing * 0.72 + settle * 0.12) * amount * walk + air * 0.5 + land * 0.4;
        foot.rotation.x = -(thigh.rotation.x + shin.rotation.x) * (1 - swing * 0.72);
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      source.visible = true;
      mesh.removeFromParent(); skeleton.dispose();
      if (--entry.users <= 0) { geometry.dispose(); skinnedGeometries.delete(sourceGeometry); }
    },
  };
}
