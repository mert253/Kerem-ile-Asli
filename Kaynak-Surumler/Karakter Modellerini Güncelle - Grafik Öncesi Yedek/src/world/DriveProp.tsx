import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { withMeshopt } from '../core/gltf';
import { Box3, Group, Mesh, Vector3 } from 'three';
import { useGame } from '../core/store';
import { compactGraphics } from '../player/modelProfile';

export type DrivePropName = 'saz' | 'bag' | 'map' | 'bowl' | 'sapling' | 'flowers' | 'dress' |
  'lantern-pole' | 'fish-stall' | 'hearth' | 'feed-sack' | 'clay-stall' | 'carpet-stall' | 'pine';
type Point = [number, number, number];

export class PropBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

const highDetailProps = new Set<DrivePropName>(['fish-stall', 'clay-stall', 'carpet-stall']);

function LoadedProp({ name, size, rotation, grounded, high = false }: {
  name: DrivePropName; size: number; rotation?: Point; grounded: boolean; high?: boolean;
}) {
  const { scene } = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}models/props/${high ? 'high/' : ''}${name}.glb`, withMeshopt);
  const [x, y, z] = rotation ?? [0, 0, 0];
  const model = useMemo(() => {
    const pivot = new Group();
    const clone = scene.clone(true);
    if (high) clone.traverse(object => {
      if (object instanceof Mesh) { object.castShadow = true; object.receiveShadow = true; }
    });
    pivot.rotation.set(x, y, z);
    pivot.add(clone);
    const bounds = new Box3().setFromObject(pivot);
    const extent = bounds.getSize(new Vector3());
    const center = bounds.getCenter(new Vector3());
    if (grounded) center.y = bounds.min.y;
    const scale = size / (Math.max(extent.x, extent.y, extent.z) || 1);
    const root = new Group();
    root.scale.setScalar(scale);
    pivot.position.copy(center.negate());
    root.add(pivot);
    return root;
  }, [scene, x, y, z, size, grounded, high]);
  return <primitive object={model} dispose={null} />;
}

export function DriveProp({ fallback = null, errorFallback = fallback, grounded = true, ...props }: {
  name: DrivePropName; size: number; rotation?: Point; grounded?: boolean; fallback?: ReactNode; errorFallback?: ReactNode;
}) {
  const high = useGame(state => state.settings.quality === 'Yüksek') && !compactGraphics() && highDetailProps.has(props.name);
  const standard = <PropBoundary key={props.name} fallback={errorFallback}>
    <Suspense fallback={fallback}><LoadedProp {...props} grounded={grounded} /></Suspense>
  </PropBoundary>;
  return high ? <PropBoundary key={`${props.name}:high`} fallback={standard}>
    <Suspense fallback={standard}><LoadedProp {...props} grounded={grounded} high /></Suspense>
  </PropBoundary> : standard;
}
