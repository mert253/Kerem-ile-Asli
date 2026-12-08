import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { heightAt, mountain, mountainTrail } from './landform';
import { landscapeMap } from './landscapeMaterials';

const mountainSpan = mountain.radius * 2;
const mountainSegments = 144;
const terrainStep = mountainSpan / mountainSegments;
const minX = mountain.x - mountain.radius, minZ = mountain.z - mountain.radius;
function mountainVertexY(x: number, z: number) {
  const h = heightAt(x,z);
  // The flat perimeter goes below the steppe instead of covering it with a square.
  return h - 0.015 - 0.10 * (1 - THREE.MathUtils.smoothstep(h,0,0.9));
}
function renderedHeight(x: number, z: number) {
  if (x < minX || z < minZ || x >= minX+mountainSpan || z >= minZ+mountainSpan) return 0;
  const u=(x-minX)/terrainStep, v=(z-minZ)/terrainStep;
  const gx=Math.floor(u), gz=Math.floor(v), tx=u-gx, tz=v-gz;
  const ax=minX+gx*terrainStep, az=minZ+gz*terrainStep;
  const left=mountainVertexY(ax,az+terrainStep), right=mountainVertexY(ax+terrainStep,az);
  // PlaneGeometry splits every grid cell from top-right to bottom-left.
  if(tx+tz<=1) return Math.max(0,mountainVertexY(ax,az)*(1-tx-tz)+right*tx+left*tz);
  return Math.max(0,mountainVertexY(ax+terrainStep,az+terrainStep)*(tx+tz-1)+right*(1-tz)+left*(1-tx));
}

export function RoadRibbon({ points, width = 6, color = '#b7a282', offset = 0.014 }: { points: [number, number][]; width?: number; color?: string; offset?: number }) {
  const geometry = useMemo(() => {
    const vertices: number[] = [];
    const indices: number[] = [];
    const colors: number[] = [];
    const uvs: number[] = [];
    const opacity: number[] = [];
    const rails = [-1, -0.7, -0.47, 0, 0.47, 0.7, 1];
    const base = new THREE.Color(color);
    const winter = new THREE.Color('#d8dbcc'), swatch=new THREE.Color();
    const samples: [number,number][] = [];
    points.forEach(([x,z], index) => {
      if(index===0) {samples.push([x,z]); return;}
      const [prevX,prevZ]=points[index-1];
      // In particular the four-vertex shelter approach used to cut a chord
      // through the hillside between its widely spaced control points.
      const steps=Math.max(1,Math.ceil(Math.hypot(x-prevX,z-prevZ)/2));
      for(let j=1;j<=steps;j++) samples.push([prevX+(x-prevX)*j/steps,prevZ+(z-prevZ)*j/steps]);
    });
    let traveled = 0;
    samples.forEach(([x, z], i) => {
      const next = samples[Math.min(i + 1, samples.length - 1)];
      const prev = samples[Math.max(0, i - 1)];
      traveled += Math.hypot(x - prev[0], z - prev[1]);
      const length = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
      const dx = -(next[1] - prev[1]) / length * width / 2;
      const dz = (next[0] - prev[0]) / length * width / 2;
      const edge = 1 + Math.sin(traveled * 0.18) * 0.04 + Math.cos(traveled * 0.56) * 0.022;
      rails.forEach((side, column) => {
        const px = x + side * dx * edge; const pz = z + side * dz * edge;
        const h=renderedHeight(px,pz);
        vertices.push(px, h + offset, pz);
        uvs.push(side * width / 8, traveled / 4);
        opacity.push(column === 0 || column === rails.length - 1 ? 0 : 1);
        const tone = [0.72, 1.03, 0.88, 1.07, 0.88, 1.03, 0.72][column] + Math.sin(i * 1.44 + column) * 0.037;
        swatch.copy(base).lerp(winter,THREE.MathUtils.smoothstep(h,18,76));
        colors.push(swatch.r * tone, swatch.g * tone, swatch.b * tone);
      });
      if (i) for (let column = 0; column < rails.length - 1; column++) {
        const j = i * rails.length + column;
        indices.push(j - rails.length, j - rails.length + 1, j, j - rails.length + 1, j + 1, j);
      }
    });
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    mesh.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    mesh.setAttribute('shoulder', new THREE.Float32BufferAttribute(opacity, 1));
    mesh.setIndex(indices); mesh.computeVertexNormals();
    return mesh;
  }, [points, width, color, offset]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const track = landscapeMap('track');
  return <mesh geometry={geometry} receiveShadow renderOrder={1}><meshStandardMaterial vertexColors roughness={0.97}
    map={track} bumpMap={track} bumpScale={0.045}
    transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1.5} onBeforeCompile={shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float shoulder; varying float pathCover;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\npathCover = shoulder;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float pathCover;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float grit = dot(sampledDiffuseColor.rgb, vec3(0.3, 0.6, 0.1));
          diffuseColor.a *= smoothstep(0.04, 0.82, pathCover + (grit - 0.51) * 0.48);`);
    }} /></mesh>;
}
export function MountainTerrain() {
  const geometry = useMemo(() => {
    const mesh = new THREE.PlaneGeometry(mountainSpan, mountainSpan, mountainSegments, mountainSegments);
    mesh.rotateX(-Math.PI / 2); mesh.translate(mountain.x, 0, mountain.z);
    const positions = mesh.attributes.position;
    const uvs = mesh.attributes.uv;
    const colors: number[] = [];
    const snowCover: number[] = [];
    const rock = new THREE.Color('#747d80'), snow = new THREE.Color('#edf5fb');
    const lower = new THREE.Color('#9b967e'), shade = new THREE.Color();
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i); const z = positions.getZ(i);
      const h = heightAt(x, z);
      positions.setY(i, mountainVertexY(x,z));
      uvs.setXY(i, (x + h * 0.32) / 11, (z - h * 0.48) / 11);
      const slope = Math.hypot(heightAt(x + 2, z) - h, heightAt(x, z + 2) - h) / 2;
      const drift = Math.sin(x * 0.08 + z * 0.034) * 8 + Math.cos(z * 0.11) * 4;
      const cover = THREE.MathUtils.smoothstep(h + drift - slope * 24, 24, 59);
      snowCover.push(cover);
      shade.copy(lower).lerp(rock, THREE.MathUtils.smoothstep(h + slope * 45, 18, 55)).lerp(snow, cover);
      shade.multiplyScalar(0.94 + Math.sin(x * 0.41 + z * 0.38) * 0.065);
      colors.push(shade.r, shade.g, shade.b);
    }
    mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    mesh.setAttribute('snowCover', new THREE.Float32BufferAttribute(snowCover, 1));
    mesh.computeVertexNormals(); mesh.computeBoundingSphere();
    return mesh;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const stone = landscapeMap('strata');
  return <group>
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors map={stone} bumpMap={stone} bumpScale={0.11} roughness={0.96}
        onBeforeCompile={shader => {
          shader.vertexShader = shader.vertexShader.replace('#include <common>',
            '#include <common>\nattribute float snowCover; varying float mountainSnow;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nmountainSnow = snowCover;');
          shader.fragmentShader = shader.fragmentShader.replace('#include <common>',
            '#include <common>\nvarying float mountainSnow;')
            .replace('#include <map_fragment>', `#include <map_fragment>
              float powder = smoothstep(0.12, 0.94, mountainSnow);
              float fineDrift = dot(sampledDiffuseColor.rgb, vec3(0.29, 0.54, 0.17));
              vec3 snow = vec3(0.78, 0.85, 0.88) * (0.93 + fineDrift * 0.12);
              diffuseColor.rgb = mix(diffuseColor.rgb, snow, powder * 0.96);`);
        }} />
    </mesh>
    <RoadRibbon points={mountainTrail} width={5} color="#b5b7aa" />
    <RoadRibbon points={[[220, -395], [220, -380], [185, -380], [185, -400]]} width={3} color="#b5b7aa" />
  </group>;
}
