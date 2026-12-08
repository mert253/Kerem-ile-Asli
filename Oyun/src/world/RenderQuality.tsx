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
    // GTAO re-renders the whole scene for its normal/depth buffer (a third full scene pass after the
    // shadow map and the main pass): on integrated GPUs it alone cost ~1/4 of the frame. High only.
    const ao = quality === 'Yüksek' ? new GTAOPass(scene, camera, 1, 1) : null;
    if (ao) {
      ao.updateGtaoMaterial({ radius: 0.62, thickness: 0.28, distanceFallOff: 0.8, samples: 16 });
      ao.updatePdMaterial({ radius: 4, samples: 8, rings: 2 });
      ao.blendIntensity = 0.68;
    }
    const fxaa = new ShaderPass(FXAAShader);
    // The colour grade runs inside OutputPass, on the same linear input just before tone mapping,
    // instead of as its own full-screen pass: one fewer read+write of the half-float buffer per frame.
    const output = new OutputPass();
    const sample = 'gl_FragColor = texture2D( tDiffuse, vUv );';
    if (!output.material.fragmentShader.includes(sample)) console.warn('OutputPass shader changed; colour grade skipped');
    output.material.fragmentShader = output.material.fragmentShader.replace(sample, `${sample}
      {
        float edge = smoothstep(0.2, 0.78, distance(vUv, vec2(0.5)));
        float luminance = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        gl_FragColor.rgb = mix(vec3(luminance), gl_FragColor.rgb, 1.035);
        gl_FragColor.rgb *= mix(vec3(1.022, 1.008, 0.982), vec3(0.89, 0.92, 0.96), edge * 0.28);
      }`);
    composer.addPass(render);
    if (ao) composer.addPass(ao);
    if (quality === 'Yüksek') composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), qualityProfiles[quality].bloom, 0.34, 1.35));
    composer.addPass(output); composer.addPass(fxaa);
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
