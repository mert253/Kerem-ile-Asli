import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { useGame } from '../core/store';
import { qualityProfiles } from './renderProfiles';
import { compactGraphics } from '../player/modelProfile';
import { renderGate } from './ShaderWarmup';

export function RenderQuality() {
  const { gl, scene, camera, size, viewport } = useThree();
  const quality = useGame(state => state.settings.quality);
  const touch = compactGraphics();
  const enabled = quality !== 'Düşük' && !touch;
  useEffect(() => {
    if (!enabled) return;
    const previous = scene.environment;
    const generator = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const environment = generator.fromScene(room, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.22;
    room.dispose(); generator.dispose();
    return () => {
      scene.environment = previous;
      scene.environmentIntensity = 1;
      environment.dispose();
    };
  }, [gl, scene, enabled]);
  const pipeline = useRef<{ composer: EffectComposer; fxaa: ShaderPass } | null>(null);
  // Cap the post-processing pixel ratio; the bloom pass already works at half resolution internally.
  const resize = () => {
    const current = pipeline.current;
    if (!current) return;
    const dpr = Math.min(gl.getPixelRatio(), 1.5);
    current.composer.setPixelRatio(dpr);
    current.composer.setSize(size.width, size.height);
    current.fxaa.uniforms.resolution.value.set(1 / (size.width * dpr), 1 / (size.height * dpr));
  };
  // GPU resources are created in an effect (not during render) so they are always disposed with it.
  useLayoutEffect(() => {
    if (!enabled) return;
    const composer = new EffectComposer(gl);
    const render = new RenderPass(scene, camera);
    const ao = new GTAOPass(scene, camera, 1, 1);
    ao.updateGtaoMaterial({ radius: 0.62, thickness: 0.28, distanceFallOff: 0.8, samples: quality === 'Yüksek' ? 16 : 8 });
    ao.updatePdMaterial({ radius: 4, samples: 8, rings: 2 });
    ao.blendIntensity = 0.68;
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), qualityProfiles[quality].bloom, 0.34, 1.35);
    const fxaa = new ShaderPass(FXAAShader);
    const grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
        void main() {
          vec4 color = texture2D(tDiffuse, vUv);
          float edge = smoothstep(0.2, 0.78, distance(vUv, vec2(0.5)));
          float luminance = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722));
          color.rgb = mix(vec3(luminance), color.rgb, 1.035);
          color.rgb *= mix(vec3(1.022, 1.008, 0.982), vec3(0.89, 0.92, 0.96), edge * 0.28);
          gl_FragColor = color;
        }`,
    });
    composer.addPass(render); composer.addPass(ao);
    if (quality === 'Yüksek') composer.addPass(bloom);
    else bloom.dispose();
    composer.addPass(grade); composer.addPass(new OutputPass()); composer.addPass(fxaa);
    pipeline.current = { composer, fxaa };
    resize();
    return () => {
      pipeline.current = null;
      composer.passes.forEach(pass => pass.dispose());
      composer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, enabled, quality]);
  useLayoutEffect(resize, [size.width, size.height, gl, viewport.dpr]);
  // Priority 1 owns rendering; low/mobile still render exactly once per frame.
  useFrame((_, delta) => {
    if (renderGate.hold) return;
    if (pipeline.current) pipeline.current.composer.render(delta);
    else gl.render(scene, camera);
  }, 1);
  return null;
}
