import * as THREE from 'three';
import { landscapeMap } from './landscapeMaterials';

let rock: THREE.BufferGeometry | undefined;
let ridge: THREE.BufferGeometry | undefined;
const materials = new Map<string, THREE.MeshStandardMaterial>();

function mountainRidge() {
  const shape = new THREE.PlaneGeometry(2.15, 2.06, 32, 26);
  shape.rotateX(-Math.PI / 2);
  const pos = shape.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  // A narrow backbone with descending spurs, cut by erosion on each flank.
  // These distant meshes keep the original ring anchors and extent.
  for (let i=0; i<pos.count; i++) {
    const x=pos.getX(i), z=pos.getZ(i);
    const axis=.13*Math.sin(x*4.1)+.07*Math.sin(x*9.5+.4);
    const across=Math.abs(z-axis);
    const peak=Math.max(
      .93 * Math.exp(-(((x + .27) * 1.84) ** 2)),
      .74 * Math.exp(-(((x - .39) * 2.62) ** 2)),
      .53 * Math.exp(-(((x + .70) * 3.13) ** 2)),
    ) + .026 * Math.sin(x * 12.6 + .6);
    const ravine=Math.abs(Math.sin(x*11+z*2.9+Math.sin(z*4.2)*.7));
    const sideFall=across*(1.04+.37*ravine+.14*Math.sin(x*14-z*4));
    const spine=peak-sideFall+.039*Math.cos(x*19+z*5)+.026*Math.sin(z*17-.4);
    const outer=THREE.MathUtils.smoothstep(Math.max(Math.abs(x)/1.075,Math.abs(z)/1.03),.76,1);
    const h=THREE.MathUtils.lerp(spine,-.48,outer);
    pos.setY(i,h);
    const shale=.87+.10*Math.sin(h*20-x*2.3)-.08*ravine;
    const crest=THREE.MathUtils.smoothstep(h,.42,.9);
    colors.set([shale+.07*crest,shale+.05*crest,shale+.06*crest],i*3);
  }
  shape.setAttribute('color',new THREE.BufferAttribute(colors,3));
  shape.computeVertexNormals(); shape.computeBoundingSphere();
  return shape;
}

export function outcropShape(distant = false) {
  if (distant) return ridge ??= mountainRidge();
  if (rock) return rock;
  const shape = new THREE.IcosahedronGeometry(1, 5);
  const positions = shape.attributes.position;
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const angle = Math.atan2(z, x);
    const crest = Math.max(0, y);
    const fold = Math.sin(angle * 5 + y * 2) * 0.09 + Math.cos(angle * 7 - y * 4) * 0.05;
    const fracture = Math.sin(x * 13 + z * 9 + y * 5) * Math.cos(y * 11 - x * 5);
    const radius = 1 + (1 - y * y) * fold + fracture * 0.045 - crest * 0.28;
    positions.setXYZ(i, x * radius + crest * crest * 0.15, y * (0.91 + 0.09 * x) + fracture * 0.07, z * radius);
    const warm = 0.5 + 0.5 * Math.cos((y - x * 0.44 + z * 0.1) * 16 + Math.sin(z * 5));
    const light = 0.77 + 0.19 * crest + 0.08 * fracture;
    colors.set([light * (0.98 + warm * 0.13), light * (0.98 + warm * 0.04), light * (1.05 - warm * 0.10)], i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  const normals = shape.attributes.normal;
  const face = new THREE.Vector3(), smooth = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    face.fromBufferAttribute(normals, i);
    smooth.fromBufferAttribute(positions, i).normalize();
    face.lerp(smooth, .67).normalize();
    normals.setXYZ(i, face.x, face.y, face.z);
  }
  shape.computeBoundingSphere();
  rock = shape;
  return shape;
}

export function outcropMaterial(color: string) {
  const shared = materials.get(color);
  if (shared) return shared;
  const stone = landscapeMap('strata');
  const mat = new THREE.MeshStandardMaterial({
    color, map: stone, bumpMap: stone, bumpScale: 0.10, vertexColors: true, roughness: 0.96,
  });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float ridgeHaze;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
      float rockSize = length(modelMatrix[0].xyz);
      #ifdef USE_INSTANCING
        rockSize *= length(instanceMatrix[0].xyz);
      #endif
      ridgeHaze = smoothstep(35.0, 70.0, rockSize);
      vMapUv *= mix(clamp(rockSize * 0.61, 1.0, 16.0), 4.4, ridgeHaze);
      vBumpMapUv = vMapUv;`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float ridgeHaze;')
      .replace('#include <map_fragment>', `vec3 rockBase = diffuseColor.rgb;
        #include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, rockBase, ridgeHaze * 0.68);`)
      .replace('#include <opaque_fragment>', `
        #ifdef USE_FOG
          outgoingLight = mix(outgoingLight, fogColor * vec3(0.77, 0.88, 1.04), ridgeHaze * 0.46);
        #endif
        #include <opaque_fragment>`);
  };
  materials.set(color, mat);
  return mat;
}
