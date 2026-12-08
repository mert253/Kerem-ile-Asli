import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { heightAt, mountainTrail } from './landform';

export function RoadRibbon({ points, width = 6, color = '#b7a282' }: { points: [number, number][]; width?: number; color?: string }) {
  const geometry = useMemo(() => {
    const vertices: number[] = [];
    const indices: number[] = [];
    const colors: number[] = [];
    const rails = [-1, -0.7, -0.47, 0, 0.47, 0.7, 1];
    const base = new THREE.Color(color);
    points.forEach(([x, z], i) => {
      const next = points[Math.min(i + 1, points.length - 1)];
      const prev = points[Math.max(0, i - 1)];
      const length = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
      const dx = -(next[1] - prev[1]) / length * width / 2;
      const dz = (next[0] - prev[0]) / length * width / 2;
      const edge = 1 + Math.sin(i * 0.58) * 0.057 + Math.cos(i * 1.73) * 0.028;
      rails.forEach((side, column) => {
        const px = x + side * dx * edge; const pz = z + side * dz * edge;
        vertices.push(px, heightAt(px, pz) + 0.07, pz);
        const tone = [0.72, 1.03, 0.88, 1.07, 0.88, 1.03, 0.72][column] + Math.sin(i * 1.44 + column) * 0.037;
        colors.push(base.r * tone, base.g * tone, base.b * tone);
      });
      if (i) for (let column = 0; column < rails.length - 1; column++) {
        const j = i * rails.length + column;
        indices.push(j - rails.length, j, j - rails.length + 1, j - rails.length + 1, j, j + 1);
      }
    });
    const mesh = new THREE.BufferGeometry();
    mesh.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    mesh.setIndex(indices); mesh.computeVertexNormals();
    return mesh;
  }, [points, width, color]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} /></mesh>;
}
export function MountainTerrain() {
  const geometry = useMemo(() => {
    const mesh = new THREE.PlaneGeometry(500, 500, 144, 144);
    mesh.rotateX(-Math.PI / 2); mesh.translate(250, 0, -450);
    const positions = mesh.attributes.position;
    const colors: number[] = [];
    const rock = new THREE.Color('#747d80'), snow = new THREE.Color('#edf5fb');
    const lower = new THREE.Color('#9b967e'), shade = new THREE.Color();
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i); const z = positions.getZ(i);
      const h = heightAt(x, z);
      positions.setY(i, h - 0.015);
      const slope = Math.hypot(heightAt(x + 2, z) - h, heightAt(x, z + 2) - h) / 2;
      const drift = Math.sin(x * 0.08 + z * 0.034) * 8 + Math.cos(z * 0.11) * 4;
      const cover = THREE.MathUtils.smoothstep(h + drift - slope * 24, 24, 59);
      shade.copy(lower).lerp(rock, THREE.MathUtils.smoothstep(h + slope * 45, 18, 55)).lerp(snow, cover);
      shade.multiplyScalar(0.94 + Math.sin(x * 0.41 + z * 0.38) * 0.065);
      colors.push(shade.r, shade.g, shade.b);
    }
    mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    mesh.computeVertexNormals(); mesh.computeBoundingSphere();
    return mesh;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <group>
    <mesh geometry={geometry} receiveShadow><meshStandardMaterial vertexColors roughness={1} flatShading /></mesh>
    <RoadRibbon points={mountainTrail} width={5} color="#b5b7aa" />
    <RoadRibbon points={[[220, -395], [220, -380], [185, -380], [185, -400]]} width={3} color="#b5b7aa" />
  </group>;
}
