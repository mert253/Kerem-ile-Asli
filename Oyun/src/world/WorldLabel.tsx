import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// A small replacement for drei's <Html> (only the props this game uses).
// drei unmounts its private React DOM root synchronously inside the 3D renderer's commit, which
// React 19 rejects ("Attempted to synchronously unmount a root while React was already rendering")
// and which can throw `removeChild` errors. Here the root is released on the next task instead.
const world = new THREE.Vector3();
const toCamera = new THREE.Vector3();
const forward = new THREE.Vector3();
const projected = new THREE.Vector3();

export function Html({ children, position = [0, 0, 0], center = false, distanceFactor, maxScale = Infinity, zIndexRange = [16777271, 0] }: {
  children: ReactNode; position?: [number, number, number]; center?: boolean;
  distanceFactor?: number; maxScale?: number; zIndexRange?: [number, number];
}) {
  const { gl, camera, size } = useThree();
  const anchor = useRef<THREE.Group>(null);
  const host = useRef<HTMLDivElement | null>(null);
  const root = useRef<Root | null>(null);

  useLayoutEffect(() => {
    const parent = gl.domElement.parentNode;
    if (!parent) return;
    // Each mount owns its container, including StrictMode's immediate remount.
    const element = document.createElement('div');
    element.style.cssText = 'position:absolute;top:0;left:0;pointer-events:none;will-change:transform;transform-origin:0 0;';
    host.current = element;
    parent.appendChild(element);
    const created = createRoot(element);
    root.current = created;
    return () => {
      root.current = null;
      host.current = null;
      element.remove();
      setTimeout(() => created.unmount(), 0);
    };
  }, [gl]);

  useLayoutEffect(() => {
    root.current?.render(<div style={center ? { transform: 'translate3d(-50%,-50%,0)' } : undefined}>{children}</div>);
  });

  useFrame(() => {
    const group = anchor.current;
    const element = host.current;
    if (!group || !element) return;
    group.getWorldPosition(world);
    toCamera.copy(world).sub(camera.position);
    const facing = toCamera.dot(camera.getWorldDirection(forward)) > 0;
    projected.copy(world).project(camera);
    const visible = facing && Math.abs(projected.x) <= 1.2 && Math.abs(projected.y) <= 1.2 && projected.z < 1;
    element.style.display = visible ? 'block' : 'none';
    if (!visible) return;
    const x = (projected.x * 0.5 + 0.5) * size.width;
    const y = (-projected.y * 0.5 + 0.5) * size.height;
    let scale = 1;
    const distance = toCamera.length();
    if (distanceFactor && camera instanceof THREE.PerspectiveCamera) {
      scale = Math.min(maxScale, distanceFactor / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance));
    }
    const [front, back] = zIndexRange;
    const z = Math.round(front - THREE.MathUtils.clamp(distance / camera.far, 0, 1) * (front - back));
    element.style.zIndex = String(z);
    element.style.transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
  });

  return <group ref={anchor} position={position} />;
}
