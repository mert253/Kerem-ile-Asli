import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SceneryKey } from './sceneDesign';
import { nightAmount } from './dayCycle';

// A camera-centred horizon sits behind the playable terrain. The two repeating
// noise samples in the sky are baked, so cloud cover costs no per-pixel noise loop.
const vertex = `
  varying vec3 direction;
  void main() {
    direction = position;
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = clip.xyww;
  }`;

const fragment = `
  uniform sampler2D weather;
  uniform vec3 haze, zenith, sunlight, sunDirection;
  uniform float night, cover;
  varying vec3 direction;
  const float TAU = 6.2831853;
  void main() {
    vec3 ray = normalize(direction);
    float altitude = max(ray.y, 0.0);
    float rise = smoothstep(-0.035, 0.8, ray.y);
    float alignment = max(dot(ray, sunDirection), 0.0);
    vec3 sky = mix(haze, zenith, pow(rise, 0.57));

    // View a low, broken cloud layer from underneath, narrowing at the horizon.
    vec2 plane = ray.xz / (altitude + 0.12) * 0.105;
    float clouds = texture2D(weather, plane + vec2(0.28, 0.14)).r;
    float fine = texture2D(weather, plane * 2.7 + vec2(0.13, 0.34)).r;
    float density = smoothstep(0.46, 0.74, clouds * 0.8 + fine * 0.2 + cover);
    vec3 cloud = mix(haze * 0.77, mix(vec3(1.05), sunlight, 0.3), 1.0 - density * 0.8);
    sky = mix(sky, cloud, density * smoothstep(-0.02, 0.16, altitude) * (0.60 - night * 0.50));
    sky += sunlight * (pow(alignment, 14.0) * 0.13 + pow(alignment, 160.0) * 0.23
           + smoothstep(0.99966, 0.99988, alignment) * 1.8) * (1.0 - night);

    // Three ridgelines, each with its own summit spacing, rock faces and aerial haze.
    float u = atan(ray.z, ray.x) / TAU;
    for (int i = 0; i < 3; i++) {
      float layer = float(i);
      float h = texture2D(weather, vec2(u * 2.0, 0.11 + layer * 0.26)).g;
      float summit = 0.017 + (0.114 - 0.029 * layer) * h * h;
      float visible = 1.0 - smoothstep(summit - 0.0015, summit + 0.0015, ray.y);
      float facets = texture2D(weather, vec2(u * 5.0 - ray.y * 1.7, ray.y * 2.0 + layer * 0.3)).r;
      vec3 stone = mix(haze, zenith * 0.54, 0.27 + 0.13 * layer);
      stone *= 0.94 + (facets - 0.4) * (0.17 + layer * 0.05);
      sky = mix(sky, stone, visible);
    }
    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

const daytime: Record<SceneryKey, string> = {
  palace: '#4c7f9f', garden: '#5e919c', caravan: '#527b8a', inn: '#628594',
  mountain: '#527c9a', bazaar: '#5a8695', courtyard: '#607f9a', dream: '#676b92',
};

let skyTexture: THREE.Texture | undefined;
function weatherMap() {
  if (!skyTexture) {
    skyTexture = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'materials/sky/weather.webp');
    skyTexture.wrapS = skyTexture.wrapT = THREE.RepeatWrapping;
  }
  return skyTexture;
}

export function RegionalSky({ region, fogColor, sunColor, active, reducedMotion }: {
  region: SceneryKey; fogColor: string; sunColor: string; active: boolean; reducedMotion: boolean;
}) {
  const values = useMemo(() => ({
    weather: { value: weatherMap() }, night: { value: 0 }, cover: { value: 0 },
    haze: { value: new THREE.Color(fogColor) }, zenith: { value: new THREE.Color(daytime[region]) },
    sunlight: { value: new THREE.Color(sunColor) }, sunDirection: { value: new THREE.Vector3() },
  // Each scene transition blends from the last palette.
  }), []);
  const colors = useMemo(() => ({
    target: new THREE.Color(), nightSky: new THREE.Color('#202d4b'),
    dusk: new THREE.Color('#9b8588'), nightHaze: new THREE.Color('#52647c'),
  }), []);
  useFrame(({ clock }, delta) => {
    const night = active && region !== 'dream' ? nightAmount(clock.elapsedTime) : 0;
    const twilight = Math.sin(night * Math.PI);
    const blend = reducedMotion ? 1 : 1 - Math.exp(-delta * 2);
    values.night.value = night;
    values.cover.value = THREE.MathUtils.lerp(values.cover.value, region === 'caravan' || region === 'mountain' ? 0.06 : -0.025, blend);
    values.zenith.value.lerp(colors.target.set(daytime[region]).lerp(colors.dusk, twilight * 0.46).lerp(colors.nightSky, night), blend);
    values.haze.value.lerp(colors.target.set(fogColor).lerp(colors.nightHaze, night), blend);
    values.sunlight.value.set(sunColor);
    values.sunDirection.value.set(-49, 50 - twilight * 28, 35).normalize();
  });
  return <mesh frustumCulled={false} renderOrder={999} raycast={() => {}}>
    <sphereGeometry args={[1, 40, 20]} />
    <shaderMaterial side={THREE.BackSide} depthWrite={false} fog={false}
      uniforms={values} vertexShader={vertex} fragmentShader={fragment} />
  </mesh>;
}
