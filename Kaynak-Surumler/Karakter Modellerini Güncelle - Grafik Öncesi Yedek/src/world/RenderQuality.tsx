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
import { useGame } from '../core/store';
import { qualityProfiles } from './renderProfiles';
import { compactGraphics } from '../player/modelProfile';
import { renderGate } from './ShaderWarmup';

export function RenderQuality() {
  const { gl, scene, camera, size, viewport } = useThree();
  const quality = useGame(state => state.settings.quality);
  const touch = compactGraphics();
  const enabled = quality === 'Yüksek' && !touch;
  useEffect(() => {
    if (!enabled) return;
    const previous = scene.environment;
    const generator = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const environment = generator.fromScene(room, 0.04);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.4;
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
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), qualityProfiles[quality].bloom, 0.4, 1.25);
    const fxaa = new ShaderPass(FXAAShader);
    const grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
        void main() {
          vec4 color = texture2D(tDiffuse, vUv);
          float edge = smoothstep(0.2, 0.78, distance(vUv, vec2(0.5)));
          color.rgb *= mix(vec3(1.025, 1.01, 0.99), vec3(0.88, 0.90, 0.93), edge * 0.38);
          gl_FragColor = color;
        }`,
    });
    composer.addPass(render); composer.addPass(bloom);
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
    if (renderGate.hold) return; // keep the previous frame while new shaders compile in parallel
    if (pipeline.current) pipeline.current.composer.render(delta);
    else gl.render(scene, camera);
  }, 1);
  return null;
}
