import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as T from 'three';

// Compute the broad cloud field per sky vertex so tall cameras and grazing angles
// see the same atmosphere without a fullscreen noise pass.
const skyVertex = `
  varying vec3 radiance;
  uniform vec3 horizon, zenith, sunTint, lightDirection;
  uniform float cloudStrength, openCountry;
  float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float cloudNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
  void main() {
    vec3 d = normalize(position);
    vec3 p = d * vec3(8., 9., 8.);
    float clouds = cloudNoise(p)*.53 + cloudNoise(p*2.11)*.31 + cloudNoise(p*4.1)*.16;
    float elevation = max(d.y, 0.);
    vec3 sky = mix(horizon, zenith, pow(elevation,.53));
    sky = mix(sky, horizon * 1.15, smoothstep(.47,.73,clouds)*cloudStrength*smoothstep(-.04,.16,d.y));
    float facing = max(0.,dot(d,normalize(lightDirection)));
    radiance = sky + sunTint*(.33*pow(facing,13.)+.65*pow(facing,200.));
    vec2 bearing = d.xz / max(.001,length(d.xz));
    float hills = .028 + .055*cloudNoise(vec3(bearing*6.,.3)) + .029*cloudNoise(vec3(bearing*15.,2.));
    float distant = 1.-smoothstep(hills-.008,hills+.008,d.y);
    radiance = mix(radiance, mix(horizon*.71,zenith,.12), openCountry * distant * .82);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`;
const skyFragment = `
  varying vec3 radiance;
  void main() {
    gl_FragColor = vec4(radiance,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
export function GallerySky({ night, horizon, steppe }: { night: boolean; horizon: string; steppe: boolean }) {
  const sphere = useRef<T.Mesh>(null);
  const uniforms = useMemo(() => ({
    horizon: { value: new T.Color(horizon) },
    zenith: { value: new T.Color(night ? '#0c1a31' : steppe ? '#608284' : '#6993ad') },
    sunTint: { value: new T.Color(night ? '#303b59' : '#ffe2a3') },
    lightDirection: { value: new T.Vector3(-.75, .49, .35) },
    cloudStrength: { value: night ? .22 : .65 },
    openCountry: { value: steppe ? 1 : 0 },
  }), [night, horizon, steppe]);
  useFrame(({ camera }) => { sphere.current?.position.copy(camera.position); });
  return <mesh ref={sphere} frustumCulled={false} renderOrder={-1000} raycast={() => null}>
    <sphereGeometry args={[87, 100, 50]} />
    <shaderMaterial side={T.BackSide} depthTest={false} depthWrite={false} uniforms={uniforms} vertexShader={skyVertex} fragmentShader={skyFragment} />
  </mesh>;
}

export function LanternString({ lit }: { lit: boolean }) {
  const geometry = useMemo(() => {
    const points = Array.from({length: 17}, (_, i) => {
      const t = i / 16;
      return new T.Vector3(-12 + t * 24, 5.2 - Math.sin(t * Math.PI) * 1.1, -10.05);
    });
    return new T.TubeGeometry(new T.CatmullRomCurve3(points), 24, .019, 4, false);
  }, []);
  return <group>
    <mesh geometry={geometry}><meshStandardMaterial color="#42372f" /></mesh>
    {[-12,12].map(x=><group key={x} position={[x,5.19,-10.98]}>
      <mesh rotation-x={Math.PI/2}><cylinderGeometry args={[.042,.052,1.96,6]} /><meshStandardMaterial color="#6b5743"/></mesh>
      <mesh position={[0,.15,-.72]}><boxGeometry args={[.15,.63,.14]}/><meshStandardMaterial color="#6b5743"/></mesh>
    </group>)}
    {[-10,-7.5,-5,-2.5,0,2.5,5,7.5,10].map(x => {
      const y = 5.05 - Math.sin((x + 12) / 24 * Math.PI) * 1.1;
      return <group key={x} position={[x,y,-10.05]}>
        <mesh><sphereGeometry args={[.16,8,7]} /><meshStandardMaterial color={lit ? '#ffdb83' : '#786951'} emissive={lit ? '#ffad50' : '#000000'} emissiveIntensity={lit ? 2 : 0} /></mesh>
        <mesh position-y={.14}><coneGeometry args={[.17,.12,8]} /><meshStandardMaterial color="#816239" /></mesh>
      </group>;
    })}
  </group>;
}
