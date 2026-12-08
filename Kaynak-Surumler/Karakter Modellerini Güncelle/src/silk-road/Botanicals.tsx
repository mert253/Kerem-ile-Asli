import { useEffect, useMemo } from 'react';
import * as T from 'three';

type Point = [number, number, number];
const tau = Math.PI * 2;

function sequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Combine the individual leaf blades, twigs and petals into one static mesh.
function botanicalMesh() {
  const positions: number[] = [], colors: number[] = [];
  const tint = new T.Color();
  function triangle(a: Point, b: Point, c: Point, color: string, shade = 1) {
    tint.set(color).multiplyScalar(shade);
    positions.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
  }
  function leaf([x, y, z]: Point, angle: number, length: number, width: number, rise: number, color: string, shade: number) {
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const base: Point = [x, y, z], tip: Point = [x + dx * length, y + rise, z + dz * length];
    const left: Point = [x + dx * length * .45 - dz * width, y + rise * .66, z + dz * length * .45 + dx * width];
    const right: Point = [x + dx * length * .45 + dz * width, y + rise * .59, z + dz * length * .45 - dx * width];
    triangle(base, tip, left, color, shade);
    triangle(base, right, tip, color, shade * .84);
  }
  function branch(a: Point, b: Point, thickness: number, end: number) {
    const axis = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u = new T.Vector3(0, 0, 1).cross(axis).normalize();
    const v = new T.Vector3().crossVectors(axis, u);
    const ring = (p: Point, r: number, i: number): Point => {
      const ca = Math.cos(i * tau / 7) * r, sa = Math.sin(i * tau / 7) * r;
      return [p[0] + u.x * ca + v.x * sa, p[1] + u.y * ca + v.y * sa, p[2] + u.z * ca + v.z * sa];
    };
    for (let i = 0; i < 7; i++) {
      const p = ring(a, thickness, i), q = ring(a, thickness, i + 1), s = ring(b, end, i), t = ring(b, end, i + 1);
      triangle(p, q, s, '#695a46', i % 3 * .12 + .75);
      triangle(q, t, s, '#695a46', i % 3 * .12 + .75);
    }
  }
  function geometry() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }
  return { leaf, branch, geometry };
}

const gardenMaterial = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .83 });
const treeMeshes = new Map<string, T.BufferGeometry>();
function treeGeometry(cypress: boolean, variant: number, blossom: boolean) {
  const key = `${cypress}:${variant}:${blossom}`;
  const cached = treeMeshes.get(key);
  if (cached) return cached;
  const mesh = botanicalMesh(), rand = sequence(247 + variant * 47);
  if (cypress) {
    mesh.branch([0, 0, 0], [.04, 5.55, .03], .18, .008);
    for (let layer = 0; layer < 34; layer++) {
      const height = layer / 33;
      const radius = (.1 + .72 * Math.pow(Math.sin(Math.PI * Math.pow(height, .68)), .72)) * (1 - .37 * height);
      const y = .45 + height * 4.79;
      for (let i = 0; i < 26; i++) {
        const angle = i * tau / 26 + layer * 1.75 + rand() * .2;
        const r = radius * (.78 + rand() * .26), length = .12 + rand() * .16;
        const color = ['#314432', '#41563a', '#546747', '#3a4d35'][i % 4];
        mesh.leaf([Math.cos(angle) * r, y, Math.sin(angle) * r], angle + rand() - .5, length, .105 + rand() * .07, .18 + rand() * .46, color, .68 + rand() * .5);
      }
    }
  } else {
    mesh.branch([0, 0, 0], [.07, 1.62, -.04], .21, .13);
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.39996 + rand() * .4;
      const radius = .63 + rand() * .63;
      const center: Point = [Math.cos(angle) * radius, 2.65 + rand() * .73, Math.sin(angle) * radius];
      const fork: Point = [center[0] * .63, 1.65 + rand() * .5, center[2] * .63];
      mesh.branch([.07, 1.09 + rand() * .4, -.04], fork, .105, .065);
      mesh.branch(fork, center, .065, .019);
      for (let j = 0; j < 135; j++) {
        const around = rand() * tau, v = rand() * 2 - 1;
        const r = Math.sqrt(1 - v * v) * (.65 + rand() * .22);
        const p: Point = [center[0] + Math.cos(around) * r, center[1] + v * .69, center[2] + Math.sin(around) * r];
        const color = ['#45603b', '#647d46', '#536b3c', '#768342'][j % 4];
        mesh.leaf(p, around + rand() - .5, .24 + rand() * .16, .055 + rand() * .051, rand() * .3 - .09, color, .7 + (v + 1) * .15 + rand() * .24);
        if (blossom && j % 5 === 0) {
          const blush = j % 3 ? '#d8acaf' : '#f1d8c8';
          for (let petal=0; petal<5; petal++) mesh.leaf(p, petal*tau/5, .113, .049, .046, blush, .86 + .12*v);
        }
      }
    }
  }
  const geometry = mesh.geometry();
  treeMeshes.set(key, geometry);
  return geometry;
}

export function TreeCrown({ x, z, cypress, blossom = false }: { x: number; z: number; cypress: boolean; blossom?: boolean }) {
  const variant = Math.abs(Math.trunc(x + z * 11)) % 3;
  return <mesh rotation-y={(x + z) * .34} geometry={treeGeometry(cypress, variant, blossom)} material={gardenMaterial} castShadow receiveShadow dispose={null} />;
}

export function GroundPlants({ index, road }: { index: number; road: T.CatmullRomCurve3 }) {
  const geometry = useMemo(() => {
    const dry = index < 2, rand = sequence(7 + index * 43);
    const mesh = botanicalMesh();
    const roadPoints = road.getPoints(70);
    for (let clump = 0; clump < (dry ? 2100 : 780); clump++) {
      const x = (rand() - .5) * (dry ? 80 : 30), z = (rand() - .5) * (dry ? 78 : 33);
      if (dry && roadPoints.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 3.5)) continue;
      if (!dry && (Math.abs(x) < 2.1 || Math.abs(z) < 2.0)) continue;
      const flowering = !dry && (Math.abs(x) < 3.55 || Math.abs(z) < 3.5);
      const color = (dry ? ['#a18a51', '#8b7947', '#b49a61'] : ['#566a39', '#708146', '#798348'])[clump % 3];
      const scale = dry ? .4 + rand() * .7 : .7 + rand() * .8;
      for (let j = 0; j < 8; j++) {
        const angle = rand() * tau;
        mesh.leaf([x + (rand() - .5) * .16, .005, z + (rand() - .5) * .16], angle, (.08 + rand() * .28) * scale, (.016 + rand() * .028) * scale, (.09 + rand() * .26) * scale, color, .75 + rand() * .38);
      }
      if (flowering) {
        const petals = ['#ab4652', '#c87974', '#ddd2ab', '#cd9b50'];
        const height = .16 + rand() * .15;
        for (let j = 0; j < 5; j++) mesh.leaf([x, height, z], j * tau / 5, .095, .041, .065, petals[clump % 4], .94 + rand() * .12);
      }
    }
    if (!dry) {
      const blooms = index === 2 ? ['#b96d81','#cc948e','#ead6bf'] : ['#ad5255','#b76864','#e3c5a6','#c99d58'];
      // Plant coherent groups on either side of the original axial paths.
      for (const axis of [0,1]) for (const side of [-1,1]) for (const end of [-1,1]) {
        for (let clump=0;clump<28;clump++) {
          const across = side * (2.04 + rand() * .53);
          const along = end * (2.65 + clump * .45 + rand() * .23);
          const x = axis ? along : across, z = axis ? across : along;
          const flowerColor = blooms[(Math.floor(clump/4)+axis+Number(side>0)) % blooms.length];
          for (let j=0; j<20; j++) {
            const angle = rand()*tau, radius = rand()*.46;
            const px = x+Math.cos(angle)*radius, pz = z+Math.sin(angle)*radius;
            const rise = .24+.37*(1-radius/.5)+rand()*.1;
            mesh.leaf([px,.05,pz],angle,.15+rand()*.18,.06+rand()*.06,rise, j%2?'#59683b':'#3f5738', .87+rand()*.23);
            if(j%3===0) for(let k=0;k<5;k++) {
              mesh.leaf([px,rise*.92,pz], k*tau/5 + angle, .093, .049, .055, flowerColor, .9+rand()*.18);
            }
          }
        }
      }
    }
    return mesh.geometry();
  }, [index, road]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={gardenMaterial} receiveShadow dispose={null} />;
}
