import { useMemo, useEffect } from 'react';
import * as T from 'three';
import { surfaceMaterial } from '../world/SurfaceMaterial';
import { landscapeMap } from '../world/landscapeMaterials';
import steppe from './textures/steppe.webp';
import orchard from './textures/orchard.webp';
import trail from './textures/trail.webp';

type Point = [number, number, number];
export type Finish = 'stone' | 'wood' | 'cloth' | 'rug' | 'tile' | 'paving' | 'lattice' | 'steppe' | 'orchard' | 'trail' | 'water';
const soil = { steppe, orchard, trail };
const naturalMaterials = new Map<string, T.MeshStandardMaterial>();
let waterRipples: T.DataTexture | undefined;
function waterTexture() {
  if (waterRipples) return waterRipples;
  const size = 128, bytes = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size * Math.PI * 2, v = y / size * Math.PI * 2;
    const ripple = .5 * Math.sin(5 * v + 1.8 * Math.sin(2*u)) + .3 * Math.cos(7*v - 3*u) + .2 * Math.sin(3 * v + 2*u);
    const light = 194 + 30 * ripple + Math.pow(Math.max(0,ripple),7) * 30;
    const offset = (y*size+x)*4;
    bytes.set([light*.89,light,Math.min(255,light*1.045),255], offset);
  }
  waterRipples = new T.DataTexture(bytes,size,size);
  waterRipples.wrapS = waterRipples.wrapT = T.RepeatWrapping;
  waterRipples.generateMipmaps = true;
  waterRipples.minFilter = T.LinearMipmapLinearFilter;
  waterRipples.magFilter = T.LinearFilter;
  waterRipples.needsUpdate = true;
  return waterRipples;
}
export function galleryMaterial(kind: Finish, color: string) {
  if (kind !== 'steppe' && kind !== 'orchard' && kind !== 'trail' && kind !== 'water') return surfaceMaterial(color, kind);
  const key = kind + color;
  let material = naturalMaterials.get(key);
  if (!material) {
    if (kind === 'water') {
      material = new T.MeshStandardMaterial({ color, map: waterTexture(), bumpMap: waterTexture(), bumpScale:.026, roughness: .31, metalness: .03 });
    } else {
      const texture = new T.TextureLoader().load(soil[kind]);
      texture.colorSpace = T.SRGBColorSpace;
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.anisotropy = 4;
      material = new T.MeshStandardMaterial({ map: texture, color, roughness: .96, side: T.DoubleSide });
    }
    naturalMaterials.set(key, material);
  }
  return material;
}

export function FinishedBox({ at, size, color, turn = 0, finish = 'stone' }: {
  at: Point; size: Point; color: string; turn?: number; finish?: Finish;
}) {
  const [w, h, d] = size;
  const geometry = useMemo(() => {
    const box = new T.BoxGeometry(w, h, d);
    if (finish === 'rug' || finish === 'lattice' || finish === 'cloth') return box;
    const uv = box.getAttribute('uv'), normal = box.getAttribute('normal');
    const scale = finish === 'tile' ? 1.4 : finish === 'wood' ? 2.5 : 4.5;
    for (let i = 0; i < uv.count; i++) {
      const side = Math.abs(normal.getX(i)) > .9, top = Math.abs(normal.getY(i)) > .9;
      uv.setXY(i, uv.getX(i) * (side ? d : w) / scale, uv.getY(i) * (top ? d : h) / scale);
    }
    return box;
  }, [w, h, d, finish]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh position={at} rotation-y={turn} geometry={geometry} material={galleryMaterial(finish, color)} castShadow={h > .2 && w < 100} receiveShadow dispose={null} />;
}

function arcBand() {
  const point = (t: number, outer: boolean) => {
    // A pair of circular arcs meets at a shallow point above the opening.
    const half = t < .5 ? 1 - t * 2 : t * 2 - 1;
    return [(t < .5 ? -1 : 1) * half * (outer ? 2.19 : 1.41),
      Math.sqrt(Math.max(0, 4 - (1 + half) ** 2)) * (outer ? 1.27 : .86)];
  };
  const pos: number[] = [], colors: number[] = [], uvs: number[] = [];
  const tint = new T.Color();
  function face(a: number[], b: number[], c: number[], d: number[], color: string) {
    tint.set(color);
    for (const p of [a,b,c,a,c,d]) { pos.push(...p); colors.push(tint.r,tint.g,tint.b); uvs.push(p[0] / 1.6, p[1] / 1.6); }
  }
  for (let i = 0; i < 22; i++) {
    const lo = point(i / 22, false), hi = point(i / 22, true);
    const l2 = point((i + 1) / 22, false), h2 = point((i + 1) / 22, true);
    const color = i % 3 === 0 ? '#baa789' : i % 3 === 1 ? '#efe2c7' : '#dfd2b7';
    face([...lo,.402],[...l2,.402],[...h2,.402],[...hi,.402],color);
    face([...hi,-.402],[...h2,-.402],[...l2,-.402],[...lo,-.402],color);
    face([...lo,-.402],[...l2,-.402],[...l2,.402],[...lo,.402],color);
    face([...hi,.402],[...h2,.402],[...h2,-.402],[...hi,-.402],color);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}
const arch = arcBand();
const archivolt = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: .87 });
function makeSpandrel() {
  const outline = new T.Shape();
  outline.moveTo(-2.19, 0);
  for (let i = 0; i <= 44; i++) {
    const t = i / 44, half = Math.abs(2 * t - 1);
    outline.lineTo((2 * t - 1) * 2.19, Math.sqrt(Math.max(0, 4 - (1 + half) ** 2)) * 1.27);
  }
  outline.lineTo(2.19, 2.4);
  outline.lineTo(-2.19, 2.4);
  outline.closePath();
  const geometry = new T.ExtrudeGeometry(outline, { depth: .56, bevelEnabled: false });
  geometry.translate(0,0,-.28);
  return geometry;
}
const spandrel = makeSpandrel();
export function Archivolt({ tiled }: { tiled: boolean }) {
  return <group position-y={3.16}>
    <mesh geometry={arch} material={tiled ? galleryMaterial('tile', '#f8f2dc') : archivolt} castShadow receiveShadow dispose={null} />
    <mesh geometry={spandrel} material={galleryMaterial(tiled ? 'tile' : 'stone', tiled ? '#e7d6a7' : '#c9b59b')} castShadow receiveShadow dispose={null} />
    <FinishedBox at={[0,2.41,0]} size={[4.5,.12,.69]} color="#d4bc94" />
  </group>;
}

export type Clearing = { x:number; z:number; halfWidth:number; halfDepth:number };
export function Hill({ at, size, color, seed, clearings }: { at: Point; size: Point; color: string; seed: number; clearings: readonly Clearing[] }) {
  const [cx,cy,cz] = at, [sx,sy,sz] = size;
  const geometry = useMemo(() => {
    const hill = new T.SphereGeometry(1, 48, 26);
    const positions = hill.getAttribute('position'), colors: number[] = [];
    const uv = hill.getAttribute('uv');
    const hue = new T.Color(color);
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
      const fold = Math.sin(x * 12 + z * 5 + seed) * Math.cos(z * 7 - y * 3 + seed * .61);
      const ridge = .36 * Math.sin(x * 5 + z * 7 + seed) + .21 * Math.cos(z * 12 - x * 5 + seed) + .22 * fold;
      const lift = 1 + .24 * ridge;
      let elevation = y + Math.max(0, y) * (.44 * ridge + .09 * Math.sin(x * 22 + z * 12));
      // Grade only the render mesh beside existing houses, trees and caravan tracks.
      // Their map coordinates and the original hillside centres stay authoritative.
      const worldY = cy + elevation * sy;
      if (worldY > -.24) {
        const wx = cx + x * lift * sx, wz = cz + z * lift * sz;
        let distance = Infinity;
        for (const c of clearings) {
          const dx = Math.max(0,Math.abs(wx-c.x)-c.halfWidth), dz = Math.max(0,Math.abs(wz-c.z)-c.halfDepth);
          distance = Math.min(distance, Math.hypot(dx,dz));
        }
        const slope = T.MathUtils.smoothstep(distance,.75,5);
        elevation = (-.24 + (worldY+.24) * slope - cy) / sy;
      }
      positions.setXYZ(i, x * lift, elevation, z * lift);
      uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 3.8);
      const light = .68 + .26 * y + .27 * ridge + .08 * Math.sin(y * 35 + x * 8 + fold);
      colors.push(hue.r * light, hue.g * light, hue.b * light);
    }
    hill.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    hill.computeVertexNormals();
    return hill;
  }, [seed, color, clearings, cx,cy,cz,sx,sy,sz]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const strata = landscapeMap('strata');
  return <mesh geometry={geometry} position={at} scale={size} receiveShadow><meshStandardMaterial vertexColors map={strata} bumpMap={strata} bumpScale={.1} roughness={1} /></mesh>;
}
