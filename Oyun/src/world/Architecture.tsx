import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoomModel } from './RoomModel';
import { blockMaterial, SurfaceMaterial, surfaceFor, surfaceMaterial, type Surface } from './SurfaceMaterial';
import { BatchedMesh, unitBox } from './batching';
import { palaceGate, portalSoffit } from './courtyardLayout';
import { DressedStone, domeFinial, domeMeridians, glazedDome, portalMuqarnas, towerBalcony, weatheredBrass, windowGrille } from './ArchitecturalDetail';
import { palaceCentralRoof, palaceCrownPlinth, palaceDrumSolids, pavilionStructure, tallEntryArch } from './architectureLayout';

export function Block({ at, size, color = '#d4bd97', surface }: {
  at: [number, number, number]; size: [number, number, number]; color?: string; surface?: Surface;
}) {
  const kind = surface ?? surfaceFor(color);
  return <BatchedMesh geometry={unitBox} material={blockMaterial('#ffffff', kind)} color={color}
    fallbackMaterial={blockMaterial(color, kind)} position={at} scale={size} castShadow receiveShadow />;
}

let archGeometry: THREE.ExtrudeGeometry | null = null;
function sharedArchGeometry() {
  if (archGeometry) return archGeometry;
  const shape = new THREE.Shape();
  shape.moveTo(-1.2, 0); shape.lineTo(-1.2, 2.1);
  shape.quadraticCurveTo(-1.2, 3.2, 0, 3.7);
  shape.quadraticCurveTo(1.2, 3.2, 1.2, 2.1);
  shape.lineTo(1.2, 0); shape.lineTo(0.87, 0); shape.lineTo(0.87, 2.1);
  shape.quadraticCurveTo(0.87, 2.9, 0, 3.3);
  shape.quadraticCurveTo(-0.87, 2.9, -0.87, 2.1);
  shape.lineTo(-0.87, 0); shape.closePath();
  archGeometry = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true,
    bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2, curveSegments: 14 });
  return archGeometry;
}

// Dress both visible faces of the existing pointed arch with voussoirs. The UV
// follows the curve, so the joints run toward the centre of the opening.
function archFacing() {
  const edges: [THREE.Vector2, THREE.Vector2][] = [];
  const curve = (x: number, shoulder: number, tip: number, t: number) =>
    new THREE.Vector2(-x * (1 - t * t), (1 - t) ** 2 * 2.1 + 2 * t * (1 - t) * shoulder + t * t * tip);
  edges.push([new THREE.Vector2(-1.2, 0), new THREE.Vector2(-0.87, 0)]);
  for (let i = 0; i <= 16; i++) edges.push([curve(1.2, 3.2, 3.7, i / 16), curve(0.87, 2.9, 3.3, i / 16)]);
  for (const [outer, inner] of edges.slice(0, -1).reverse()) {
    edges.push([new THREE.Vector2(-outer.x, outer.y), new THREE.Vector2(-inner.x, inner.y)]);
  }
  const vertices: number[] = [], uv: number[] = [], indices: number[] = [];
  for (const z of [0.339, -0.039]) {
    let metres = 0;
    edges.forEach(([outer, inner], i) => {
      if (i) metres += outer.distanceTo(edges[i - 1][0]);
      const a = vertices.length / 3;
      vertices.push(outer.x, outer.y, z, inner.x, inner.y, z);
      uv.push(metres / 3.6, 1, metres / 3.6, 0);
      if (i && z > 0) indices.push(a - 2, a - 1, a, a - 1, a + 1, a);
      if (i && z < 0) indices.push(a, a - 1, a - 2, a, a + 1, a - 1);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
const facing = archFacing();

export function ArchModel({ color = '#e6d2ac' }: { color?: string }) {
  const kind = surfaceFor(color);
  const trim = surfaceMaterial('#fff4df', color === '#477f7a' ? 'tile' : 'arch-stone');
  return <>
    <BatchedMesh geometry={sharedArchGeometry()} material={surfaceMaterial('#ffffff', kind)} color={color}
      fallbackMaterial={surfaceMaterial(color, kind)} castShadow receiveShadow />
    <BatchedMesh geometry={facing} material={trim} receiveShadow />
  </>;
}

export function DomeModel() {
  return <group>
    <mesh castShadow receiveShadow><cylinderGeometry args={[1, 1.025, 0.35, 48]} /><SurfaceMaterial color="#fffbeb" surface="tile" /></mesh>
    <mesh geometry={glazedDome} castShadow receiveShadow dispose={null}>
      <SurfaceMaterial color="#f2ffff" surface="dome" />
    </mesh>
    <BatchedMesh geometry={domeMeridians} material={weatheredBrass} receiveShadow />
    <BatchedMesh geometry={domeFinial} material={weatheredBrass} position={[0, 1.53, 0]} castShadow />
    {[-0.1, 0, 0.1].map(y => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[1.01, 0.012, 3, 24]} /><meshStandardMaterial color="#d9bc75" />
    </mesh>)}
  </group>;
}

function Lattice({ x, z, y = 3 }: { x: number; z: number; y?: number }) {
  return <group position={[x, y, z]}>
    <Block at={[0, 0, 0]} size={[2.3, 3.7, 0.12]} color="#fff0d2" surface="lattice" />
    <BatchedMesh geometry={windowGrille} material={blockMaterial('#b39668', 'wood')} position={[0, 0, .11]} castShadow receiveShadow />
    {[-1, 1].map(side => <DressedStone key={side} at={[side * 1.18, 0, .09]}
      size={[.12, 3.89, .23]} color="#c7b187" radius={.025} />)}
    {[-1, 1].map(side => <DressedStone key={side} at={[0, side * 1.89, .09]}
      size={[2.48, .12, .23]} color="#c7b187" radius={.025} />)}
    {[-0.7, 0, 0.7].map(dx => <Block key={dx} at={[dx, 0, 0.1]} size={[0.055, 3.6, 0.07]} color="#c7b185" />)}
    {[-1.2, -0.4, 0.4, 1.2].map(dy => <Block key={dy} at={[0, dy, 0.1]} size={[2.3, 0.055, 0.07]} color="#c7b185" />)}
  </group>;
}

function TilePanel({ at, size }: { at: [number, number, number]; size: [number, number] }) {
  const [width, height] = size;
  const geometry = useMemo(() => {
    const panel = new THREE.PlaneGeometry(width, height);
    const uv = panel.attributes.uv;
    const motifSize = Math.min(1.8, height * 3);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * width / motifSize, uv.getY(i) * height / motifSize);
    }
    return panel;
  }, [width, height]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh position={at} geometry={geometry} receiveShadow>
    <SurfaceMaterial color="#ffffff" surface="tile" />
  </mesh>;
}

function portalFace(top: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-palaceGate.halfWidth, top);
  for (let i = 0; i <= 32; i++) {
    const x = palaceGate.halfWidth * (2 * i / 32 - 1);
    shape.lineTo(x, portalSoffit(x));
  }
  shape.lineTo(palaceGate.halfWidth, top);
  shape.closePath();
  return shape;
}
const gateMasonry = new THREE.ExtrudeGeometry(portalFace(palaceGate.top), { depth: palaceGate.depth, bevelEnabled: false });
const gateMosaic = new THREE.ShapeGeometry(portalFace(9.20));

export function PalaceModel() {
  return <group>
    {[-1, 1].map(side => <group key={side}>
      <group position={[side * 10, 0, 0]}><RoomModel variant={side < 0 ? 'isf-divan' : 'isf-music'} /></group>
      <Block at={[side * 10, 8.5, 0]} size={[14.5, 0.55, 13]} />
      {[-6.15, 6.15].map(z => <group key={z} rotation={[0, z < 0 ? Math.PI : 0, 0]}>
        {[6, 10, 14].map(x => <group key={x}>
          {x !== 10 && <Lattice x={side * x} z={6.32} />}
          <group position={[side * x, 0, 6.3]} scale={x === 10 ? [tallEntryArch.scaleX,tallEntryArch.scaleY,tallEntryArch.scaleZ] : 1.35}><ArchModel /></group>
        </group>)}
        <Block at={[side * 10, 7.65, 6.18]} size={[14, 0.4, 0.18]} color="#3b817b" />
        <TilePanel at={[side * 10, 7.65, 6.28]} size={[13.85, 0.35]} />
        <Block at={[side * 10, 7.34, 6.22]} size={[14.0, 0.12, 0.20]} color="#b49b74" />
        <Block at={[side * 10, 7.97, 6.22]} size={[14.0, 0.15, 0.23]} color="#d1bc95" />
        {Array.from({ length: 9 }, (_, i) => <Block key={i} at={[side * 10 - 6 + i * 1.5, 8.9, 6.1]} size={[0.65, 0.5, 0.7]} />)}
      </group>)}
      <group position={[side * 22, 0, 1]}>
        <mesh position={[0, 7.5, 0]} castShadow receiveShadow><cylinderGeometry args={[1.2, 1.5, 15, 48]} /><SurfaceMaterial color="#dccba9" surface="stone" /></mesh>
        <mesh castShadow receiveShadow>
          <latheGeometry args={[[[1.43, 9.98], [1.53, 10.04], [1.65, 10.19], [1.69, 10.29], [1.56, 10.36]].map(([r, y]) => new THREE.Vector2(r, y)), 48]} />
          <SurfaceMaterial color="#dbc9a4" surface="plaster" />
        </mesh>
        <BatchedMesh geometry={towerBalcony} material={surfaceMaterial('#d9c7a2', 'plaster')} castShadow receiveShadow />
        {[4, 10.5, 12.5].map(y => <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[y === 10.5 ? 1.38 : 1.47, y === 10.5 ? 1.38 : 1.47, 0.28, 48]} />
          <SurfaceMaterial color={y === 10.5 ? '#f3f7e9' : '#dfcba6'} surface={y === 10.5 ? 'tile' : 'plaster'} />
        </mesh>)}
        {[3.73, 4.26, 12.26, 12.74, 14.63].map(y => <mesh key={y} position-y={y} rotation-x={Math.PI / 2} material={weatheredBrass}>
          <torusGeometry args={[y < 5 ? 1.44 : 1.25, .024, 6, 48]} />
        </mesh>)}
        <group position={[0, 15, 0]} scale={1.4}><DomeModel /></group>
      </group>
    </group>)}
    <mesh position-z={palaceGate.front - palaceGate.depth} geometry={gateMasonry}
      material={blockMaterial('#d9bd96', 'stone')} castShadow receiveShadow dispose={null} />
    <mesh position-z={palaceGate.front + 0.016} geometry={gateMosaic}
      material={surfaceMaterial('#f2ecdb', 'tile')} receiveShadow dispose={null} />
    {[-1, 1].map(side => <group key={side}>
      <DressedStone at={[side * 3.47, 6.09, 6.12]} size={[.46, 12.18, .52]} color="#d9c5a4" radius={.045} />
      <DressedStone at={[side * 3.17, 6.04, 6.38]} size={[.105, 12.08, .13]} color="#9d8961" radius={.018} />
      <TilePanel at={[side * 3.47, 6.14, 6.391]} size={[.285, 11.64]} />
      {[.36, 1.02].map(y => <DressedStone key={y} at={[side * 3.47, y, 6.17]} size={[.74, .21, .66]} color="#bfaa87" />)}
      <DressedStone at={[side * 3.47, 11.96, 6.19]} size={[.82, .34, .76]} color="#d5c3a2" />
    </group>)}
    <DressedStone at={[0, 12.29, 6.17]} size={[7.92, .28, .72]} color="#d8c4a4" radius={.045} />
    <DressedStone at={[0, 12.49, 6.16]} size={[8.10, .12, .83]} color="#ab9673" radius={.018} />
    <BatchedMesh geometry={portalMuqarnas} material={surfaceMaterial('#d7c4a2', 'plaster')} castShadow receiveShadow />
    <TilePanel at={[0, 10.15, 6.015]} size={[5.25, 1.31]} />
    <Block at={[0, 9.22, 6.035]} size={[6.02, 0.08, 0.10]} color="#cab388" />
    {[-1, 1].map(side => <Block key={side} at={[side * 2.75, 10.15, 6.04]} size={[0.13, 1.6, 0.12]} color="#e4c389" />)}
    <Block at={[palaceCentralRoof.x,palaceCentralRoof.y,palaceCentralRoof.z]} size={[palaceCentralRoof.w,palaceCentralRoof.h,palaceCentralRoof.d]} color="#d8c4a0" />
    <Block at={[0, 6.7, -5.2]} size={[6, 3, 1.6]} color="#d9bd96" />
    <group position={[0, 0, 6.25]} scale={palaceGate.archScale}><ArchModel color="#477f7a" /></group>
    <group position={[0, 0, -6.2]} scale={2.1}><ArchModel /></group>
    {palaceDrumSolids.map((part,i) => <Block key={`drum:${i}`} at={[part.x,part.y+part.h/2,part.z]} size={[part.w,part.h,part.d]} color="#d8c4a0" />)}
    <Block at={[palaceCrownPlinth.x,palaceCrownPlinth.y,palaceCrownPlinth.z]} size={[palaceCrownPlinth.w,palaceCrownPlinth.h,palaceCrownPlinth.d]} />
    <group position={[0, 12.8, 0]} scale={5.1}><DomeModel /></group>
    <Block at={[0, 0.025, 0]} size={[4.4, 0.04, 11.5]} color="#fff8ed" surface="rug" />
    {[-1.95, 1.95].map(x => <Block key={x} at={[x, 0.05, 0]} size={[0.1, 0.02, 11.5]} color="#c8a76c" />)}
    <mesh position={[0, 5.3, 0]}><octahedronGeometry args={[0.5]} /><meshStandardMaterial color="#e4bd70" emissive="#b0792b" emissiveIntensity={0.7} /></mesh>
    <Block at={[0, 6.6, 0]} size={[0.05, 2, 0.05]} color="#6d5639" />
  </group>;
}

export function PavilionModel() {
  return <group>
    <Block at={[0, pavilionStructure.roofY, 0]} size={[22, pavilionStructure.roofHeight, 13]} />
    <Block at={[0, pavilionStructure.soffitY, 0]} size={[21.5, pavilionStructure.soffitHeight, 12.5]} color="#f2efdf" surface="tile" />
    <group position={[0, 7, 0]} scale={3}><DomeModel /></group>
    {[-5.5, 5.5].map(z => <group key={z}>
      {[-9, -4.5, 0, 4.5, 9].map(x => <group key={x}>
        <Block at={[x, pavilionStructure.columnHeight/2, z]} size={[0.6, pavilionStructure.columnHeight, 0.6]} />
        <DressedStone at={[x, 0.2, z]} size={[0.9, 0.4, 0.9]} color="#d7c5a5" radius={.04} />
        <DressedStone at={[x, .48, z]} size={[.73, .13, .73]} color="#c1ae8c" radius={.025} />
        <DressedStone at={[x, pavilionStructure.columnHeight-.15, z]} size={[.82, .30, .82]} color="#d4c2a0" radius={.035} />
      </group>)}
      {[-6.75, -2.25, 2.25, 6.75].map(x => <group key={x} position={[x, 0, z]} scale={[1.75, 1.55, 1]}>
        <ArchModel />
      </group>)}
    </group>)}
    <Block at={[0, 0.025, 0]} size={[15, 0.04, 7]} color="#fff5e7" surface="rug" />
    {[-3, 3].map(z => <Block key={z} at={[0, 0.05, z]} size={[14, 0.02, 0.15]} color="#c9ac70" />)}
  </group>;
}

export function HouseModel({ color = '#c3b08e' }: { color?: string }) {
  return <group>
    <Block at={[0, 4, 0]} size={[14, 8, 11]} color={color} />
    <Block at={[0, 8, 0]} size={[14.8, 0.5, 11.8]} color="#e0ccaa" />
    <mesh position={[0, 1.7, 5.56]} castShadow><boxGeometry args={[1.8, 3.4, 0.12]} /><SurfaceMaterial color="#705037" surface="wood" /></mesh>
    {[-1, 1].map(side => <Block key={side} at={[side * 1.03, 1.74, 5.65]} size={[0.28, 3.48, 0.27]} color="#a28a6d" />)}
    <Block at={[0, 3.55, 5.66]} size={[2.38, 0.29, 0.31]} color="#d4b997" />
    <Block at={[0, 0.17, 5.72]} size={[2.65, 0.34, 0.52]} color="#a9977d" />
    <mesh position={[0.56, 1.57, 5.66]}><torusGeometry args={[0.11, 0.023, 6, 12]} /><meshStandardMaterial color="#a18450" metalness={0.6} roughness={0.56} /></mesh>
    {[-3.7, 3.7].map(x => <group key={x}>
      <Block at={[x, 6.28, 5.56]} size={[1.52, 1.13, 0.09]} color="#514337" />
      {[-0.44, 0, 0.44].map(dx => <Block key={dx} at={[x + dx, 6.28, 5.65]} size={[0.11, 1.14, 0.12]} color="#a88e6d" />)}
      <Block at={[x, 5.68, 5.69]} size={[1.86, 0.18, 0.42]} color="#d5bea0" />
    </group>)}
    {[-4.5, 4.5].map(x => <Lattice key={x} x={x} z={5.57} y={4} />)}
    {[-1, 1].map(side => <group key={side}>
      <group position={[side * 7.04, 0, 0]} rotation-y={side * Math.PI / 2}>
        {[-2.9, 2.9].map(z => <group key={z} position={[z, 3.8, 0]}>
          <Block at={[0, 0, 0.03]} size={[1.28, 1.78, 0.10]} color="#d5c8ac" surface="lattice" />
          <Block at={[0, -0.92, 0.10]} size={[1.54, 0.12, 0.25]} color="#c6b494" />
          <Block at={[0, 0.94, 0.09]} size={[1.48, 0.17, 0.19]} color="#ab9477" />
        </group>)}
      </group>
      <Block at={[side * 6.85, 8.5, 0]} size={[0.42, 0.56, 11.42]} color="#d3bc98" />
      <Block at={[0, 8.5, side * 5.5]} size={[13.28, 0.56, 0.42]} color="#d3bc98" />
    </group>)}
  </group>;
}
