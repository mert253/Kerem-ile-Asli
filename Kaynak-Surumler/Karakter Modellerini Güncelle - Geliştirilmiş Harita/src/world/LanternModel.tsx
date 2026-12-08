import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { nightAmount } from './dayCycle';

const frameParts: THREE.BufferGeometry[] = [];
function collar(y: number, radius: number, height: number) {
  const geometry = new THREE.CylinderGeometry(radius, radius, height, 6);
  geometry.translate(0, y, 0);
  frameParts.push(geometry);
}
collar(0.12, 0.29, 0.12);
collar(0.20, 0.27, 0.055);
collar(0.93, 0.24, 0.065);
for (let i = 0; i < 6; i++) {
  const angle = i * Math.PI / 3;
  const geometry = new THREE.CylinderGeometry(0.013, 0.019, 0.73, 5);
  geometry.translate(Math.sin(angle) * 0.237, 0.57, Math.cos(angle) * 0.237);
  frameParts.push(geometry);
}
const cap = new THREE.ConeGeometry(0.30, 0.26, 6);
cap.translate(0, 1.08, 0);
frameParts.push(cap);
collar(1.25, 0.033, 0.11);
const frame = mergeGeometries(frameParts);
frameParts.forEach(part => part.dispose());
const glass = new THREE.CylinderGeometry(0.20, 0.245, 0.70, 6, 1, true);
glass.translate(0, 0.57, 0);
const burner = new THREE.SphereGeometry(0.075, 8, 6);
burner.scale(1, 1.7, 1);
burner.translate(0, 0.53, 0);
const brass = new THREE.MeshStandardMaterial({ color: '#745835', metalness: 0.68, roughness: 0.39 });
const panes = new THREE.MeshStandardMaterial({
  color: '#c79b53', emissive: '#f7b74e', emissiveIntensity: 0.22,
  transparent: true, opacity: 0.64, roughness: 0.25, side: THREE.DoubleSide, depthWrite: false,
});
const wick = new THREE.MeshBasicMaterial({
  color: '#ffdc87', transparent: true, opacity: 0.4, depthWrite: false,
});

export function LanternModel() {
  useFrame(({ clock }) => {
    const night = nightAmount(clock.elapsedTime);
    panes.emissiveIntensity = 0.22 + night * 1.5;
    wick.opacity = 0.4 + night * 0.6;
  });
  return <group>
    <mesh geometry={frame} material={brass} castShadow receiveShadow dispose={null} />
    <mesh geometry={glass} material={panes} dispose={null} />
    <mesh geometry={burner} material={wick} dispose={null} />
  </group>;
}
