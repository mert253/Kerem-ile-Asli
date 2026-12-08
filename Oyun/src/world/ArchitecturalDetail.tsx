import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BatchedMesh } from './batching';
import { blockMaterial, surfaceFor, type Surface } from './SurfaceMaterial';

const boxes = new Map<string, THREE.BufferGeometry>();
export function DressedStone({ at, size, color = '#d4bd97', surface, radius = 0.035 }: {
  at: [number, number, number]; size: [number, number, number]; color?: string;
  surface?: Surface; radius?: number;
}) {
  const key = size.join('/') + '/' + radius;
  let geometry = boxes.get(key);
  if (!geometry) {
    geometry = new RoundedBoxGeometry(...size, 1, Math.min(radius, ...size.map(value => value * 0.19)));
    boxes.set(key, geometry);
  }
  const kind = surface ?? surfaceFor(color);
  return <BatchedMesh geometry={geometry} material={blockMaterial('#ffffff', kind)} color={color}
    fallbackMaterial={blockMaterial(color, kind)} position={at} castShadow receiveShadow />;
}

export const domeProfile = [
  [1, .15], [1.014, .29], [.99, .45], [.93, .65], [.81, .85],
  [.64, 1.03], [.43, 1.19], [.22, 1.32], [.07, 1.39], [0, 1.41],
].map(([r, y]) => new THREE.Vector2(r, y));
export const glazedDome = new THREE.LatheGeometry(domeProfile, 64);
export const domeFinial = new THREE.LatheGeometry([
  [0.009, 0], [.04, .04], [.048, .07], [.018, .12], [.025, .16], [.008, .28], [0, .32],
].map(([r, y]) => new THREE.Vector2(r, y)), 12);

function meridians() {
  const positions: number[] = [], faces: number[] = [];
  for (let rib = 0; rib < 16; rib++) {
    const angle = rib * Math.PI / 8;
    const start = positions.length / 3;
    for (const point of domeProfile) {
      for (const offset of [-.004, .004]) {
        const a = angle + offset;
        positions.push(Math.sin(a) * (point.x + .005), point.y, Math.cos(a) * (point.x + .005));
      }
    }
    for (let i = 0; i < domeProfile.length - 1; i++) {
      const a = start + i * 2;
      faces.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}
export const domeMeridians = meridians();
export const weatheredBrass = new THREE.MeshStandardMaterial({
  color: '#a99b65', metalness: .58, roughness: .48, side: THREE.DoubleSide,
});
function balcony() {
  const pieces: THREE.BufferGeometry[] = [];
  for (const y of [10.32, 10.89]) {
    const ring = new THREE.TorusGeometry(1.56, y < 10.5 ? .09 : .06, 6, 48);
    ring.rotateX(Math.PI / 2); ring.translate(0, y, 0); pieces.push(ring);
  }
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    const stem = new THREE.LatheGeometry([
      new THREE.Vector2(.045, 0), new THREE.Vector2(.033, .12),
      new THREE.Vector2(.072, .23), new THREE.Vector2(.035, .39),
      new THREE.Vector2(.045, .53),
    ], 8);
    stem.translate(Math.sin(angle) * 1.56, 10.34, Math.cos(angle) * 1.56);
    pieces.push(stem);
  }
  const geometry = mergeGeometries(pieces)!;
  pieces.forEach(piece => piece.dispose());
  return geometry;
}
export const towerBalcony = balcony();

function muqarnasCells() {
  const pieces: THREE.BufferGeometry[] = [];
  for (let row = 0; row < 3; row++) {
    const count = 9 - row * 2;
    for (let i = 0; i < count; i++) {
      const cell = new THREE.ConeGeometry(.20 + row * .018, .31 + row * .055, 4, 1, false, Math.PI / 4);
      const x = (i - (count - 1) / 2) * .43;
      const y = 8.64 + row * .37 - Math.abs(x) * .055;
      cell.rotateZ(Math.PI);
      cell.translate(x, y, 6.19 + row * .075);
      pieces.push(cell);
    }
  }
  const geometry = mergeGeometries(pieces)!;
  pieces.forEach(piece => piece.dispose());
  return geometry;
}
export const portalMuqarnas = muqarnasCells();

function grille() {
  const pieces: THREE.BufferGeometry[] = [];
  const halfWidth = 1.08, halfHeight = 1.72;
  for (const slope of [-1, 1]) {
    for (let intercept = -2.56; intercept <= 2.56; intercept += .32) {
      const ends: THREE.Vector2[] = [];
      for (const x of [-halfWidth, halfWidth]) {
        const y = slope * x + intercept;
        if (Math.abs(y) <= halfHeight) ends.push(new THREE.Vector2(x, y));
      }
      for (const y of [-halfHeight, halfHeight]) {
        const x = (y - intercept) / slope;
        if (Math.abs(x) < halfWidth) ends.push(new THREE.Vector2(x, y));
      }
      if (ends.length !== 2) continue;
      const [a, b] = ends;
      const strip = new THREE.BoxGeometry(a.distanceTo(b), .029, .052);
      strip.rotateZ(Math.atan2(b.y - a.y, b.x - a.x));
      strip.translate((a.x + b.x) / 2, (a.y + b.y) / 2, 0);
      pieces.push(strip);
    }
  }
  const geometry = mergeGeometries(pieces)!;
  pieces.forEach(piece => piece.dispose());
  return geometry;
}
export const windowGrille = grille();
