import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { input } from '../core/input';
import { playFootstep } from '../core/audio';
import { useGame } from '../core/store';
import { tuning } from '../data/tuning';
import { cameraFraction, ceilingAt, heightAt, resolveCollisions, safePosition, surfaceAt } from '../world/terrain';
import { getTarget, nearestRegion } from '../data/routes';
import { designFor } from '../world/sceneDesign';
import { Asset } from '../world/Asset';
import { worldBounds } from '../world/assetCatalog';
import { ASLI_MODEL_VARIANT } from './characterIdentity';
import { canReach, useTransfer } from '../quest/carry';
import { CarryActor } from '../world/CarryVisual';
import { characterClearance, characterEye } from './characterScale';
import { sharedEncounter } from './sharedEncounter';
import { advanceGait } from './gait';
import { createMovement, queueJump, stepMovement, type Movement } from './motionPhysics';
import { updateWardrobe } from './wardrobe';
import { CharacterAccessories } from './CharacterAccessories';

const CINEMATIC_PHASES = new Set(['travel', 'dialogue', 'inner', 'card', 'openingSummary']);
const _anchor = new THREE.Vector3(), _dest = new THREE.Vector3(), _eye = new THREE.Vector3(), _look = new THREE.Vector3();
const _dir = new THREE.Vector3(), _desired = new THREE.Vector3(), _offset = new THREE.Vector3();
const _fa: [number, number, number] = [0, 0, 0], _fb: [number, number, number] = [0, 0, 0];
const dead = (v: number) => Math.abs(v) < 0.15 ? 0 : Math.sign(v) * ((Math.abs(v) - 0.15) / 0.85) ** 1.5;
// cameraFraction takes tuples; reuse two scratch tuples instead of toArray().
function fraction(a: THREE.Vector3, b: THREE.Vector3) {
  _fa[0] = a.x; _fa[1] = a.y; _fa[2] = a.z; _fb[0] = b.x; _fb[1] = b.y; _fb[2] = b.z;
  return cameraFraction(_fa, _fb);
}

export function Character({ asli = false, walking = false, movement, player = false }: { asli?: boolean; walking?: boolean; movement?: { current: boolean }; player?: boolean }) {
  return <Asset id={asli ? 'character-asli' : 'character-kerem'} variant={asli ? ASLI_MODEL_VARIANT : undefined} walking={walking} movement={movement} player={player} />;
}

export function CharacterController({ active, paused }: { active: boolean; paused: boolean }) {
  const body = useRef<THREE.Group>(null);
  const vecs = useRef<{ position: THREE.Vector3; previous: THREE.Vector3; velocity: THREE.Vector3; targetCamera: THREE.Vector3; renderedPrevious: THREE.Vector3 } | null>(null);
  if (!vecs.current) {
    const start = new THREE.Vector3(...useGame.getState().safePosition);
    vecs.current = { position: start, previous: start.clone(), velocity: new THREE.Vector3(), targetCamera: new THREE.Vector3(), renderedPrevious: new THREE.Vector3() };
  }
  const { position, previous, velocity, targetCamera, renderedPrevious } = vecs.current;
  const accumulator = useRef(0);
  const simulation = useRef<Movement | null>(null);
  if (!simulation.current) simulation.current = createMovement(position, previous, velocity);
  const movement = simulation.current;
  const saveTimer = useRef(0);
  // Footsteps follow the same distance-driven gait phase as the leg animation: heel strikes at 0 and π.
  const footPhase = useRef(0);
  const footFall = useRef(false);
  const initialized = useRef(false);
  const { camera } = useThree();
  const character = useGame(s => s.character);
  const settings = useGame(s => s.settings);
  const screen = useGame(s => s.screen);
  const walk = useRef(false);
  const running = useRef(false);
  const cinematicKey = useRef('');
  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const gameState = useGame.getState();
    input.locomotion.active = active && !paused && gameState.screen === 'game' && gameState.phase === 'explore';
    updateWardrobe(gameState.equipped, gameState.character, gameState.sazStyle);
    if (!input.locomotion.active) { input.locomotion.speed = 0; input.locomotion.verticalSpeed = 0; }
    if (!active) {
      initialized.current = false;
      const t = settings.reducedMotion ? 0 : state.clock.elapsedTime * 0.025;
      camera.position.set(44 + Math.sin(t) * 2, 16.5, 38 + Math.cos(t) * 2);
      camera.lookAt(4, 5, -24);
      if (camera instanceof THREE.PerspectiveCamera && camera.fov !== 48) {
        camera.fov = 48; camera.updateProjectionMatrix();
      }
      if (body.current) body.current.visible = false;
      return;
    }
    if (!initialized.current || input.reset) {
      position.set(...safePosition(useGame.getState().safePosition));
      previous.copy(position); velocity.set(0, 0, 0);
      footPhase.current = 0;
      footFall.current = false;
      Object.assign(movement, { grounded: true, coyote: 0, jumpBuffer: 0, jumpTime: 0, landing: 0, travelled: 0 });
      saveTimer.current = 0;
      initialized.current = true; input.reset = false;
      accumulator.current = 0;
      body.current?.position.copy(position);
      renderedPrevious.copy(position);
      camera.position.copy(position).add(_offset.set(0, 2.6, 4));
    }
    const pos = position;
    const transfer = useTransfer.getState().current;
    const target = getTarget(useGame.getState());
    if (input.focusTarget && target) {
      input.yaw = Math.atan2(pos.x - target.position[0], pos.z - target.position[2]);
      input.pitch = 0.08; input.focusTarget = false;
    }
    if (transfer) {
      input.locomotion.active = false;
      walk.current = false; running.current = false;
      accumulator.current = 0;
      velocity.set(0, 0, 0);
      const point = transfer?.target ?? target?.position;
      if (body.current && point) {
        const angle = Math.atan2(point[0] + (transfer?.mode === 'give' ? 1 : 0) - pos.x, point[2] - pos.z);
        const turn = angle - body.current.rotation.y;
        body.current.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-delta * 16));
      }
    } else if (!paused && screen === 'game') {
      const pad = navigator.getGamepads?.()[0];
      let mx = input.moveX + Number(input.keys.has('KeyD') || input.keys.has('ArrowRight')) - Number(input.keys.has('KeyA') || input.keys.has('ArrowLeft'));
      let mz = input.moveY + Number(input.keys.has('KeyW') || input.keys.has('ArrowUp')) - Number(input.keys.has('KeyS') || input.keys.has('ArrowDown'));
      let run = input.run || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
      if (pad) {
        mx += dead(pad.axes[0] || 0); mz -= dead(pad.axes[1] || 0);
        input.yaw -= dead(pad.axes[2] || 0) * delta * 2;
        input.pitch += dead(pad.axes[3] || 0) * delta * 1.3 * (settings.invertY ? -1 : 1);
        run ||= pad.buttons[4]?.pressed || pad.buttons[5]?.pressed;
      }
      input.pitch = THREE.MathUtils.clamp(input.pitch, -1.22, 1.3);
      if (input.jump) { queueJump(movement); input.jump = false; }
      const length = Math.max(1, Math.hypot(mx, mz)); mx /= length; mz /= length;
      running.current = run;
      const speed = run ? tuning.run : input.keys.has('KeyC') || input.keys.has('ControlLeft') ? tuning.crouch : tuning.walk;
      const x = (mx * Math.cos(input.yaw) - mz * Math.sin(input.yaw)) * speed;
      const z = (-mx * Math.sin(input.yaw) - mz * Math.cos(input.yaw)) * speed;
      // Catch up to a quarter-second at a fixed 60 Hz; low FPS must not slow the character's world speed.
      accumulator.current += Math.min(rawDelta, 0.25);
      const jumpHeld = input.jumpHeld || input.keys.has('Space') || !!pad?.buttons[0]?.pressed;
      while (accumulator.current >= tuning.step) {
        stepMovement(movement, { x, z, jumpHeld });
        pos.x = THREE.MathUtils.clamp(pos.x, worldBounds.minX, worldBounds.maxX);
        pos.z = THREE.MathUtils.clamp(pos.z, worldBounds.minZ, worldBounds.maxZ);
        if (movement.grounded) {
          const before = footPhase.current;
          const after = advanceGait(before, movement.travelled, Math.hypot(velocity.x, velocity.z));
          footPhase.current = after;
          if (after < before || Math.floor(after / Math.PI) !== Math.floor(before / Math.PI)) footFall.current = true;
        }
        accumulator.current -= tuning.step;
      }
      Object.assign(input.locomotion, { grounded: movement.grounded, verticalSpeed: velocity.y,
        speed: Math.hypot(velocity.x, velocity.z), landing: movement.landing });
      if (footFall.current) {
        footFall.current = false;
        const region = nearestRegion([pos.x, 0, pos.z]);
        const localX = pos.x - region.x; const localZ = pos.z - region.z;
        const stone = Math.abs(localX) < 6 || Math.abs(localZ) < 5 || (region.name === 'İsfahan' && Math.abs(localX) < 22 && Math.abs(localZ + 27) < 8);
        playFootstep(Math.hypot(velocity.x, velocity.z), stone ? 'stone' : 'grass');
      }
      if (body.current) {
        body.current.position.lerpVectors(previous, pos, accumulator.current / tuning.step);
        const dx = body.current.position.x - renderedPrevious.x;
        const dz = body.current.position.z - renderedPrevious.z;
        renderedPrevious.copy(body.current.position);
        const moving = Math.hypot(dx, dz) > Math.max(delta * 0.2, 0.0001);
        walk.current = moving && Math.abs(pos.y - surfaceAt(pos.x, pos.z, pos.y)) < 0.08;
        // Face the input direction (so pushing into a wall still turns the character toward it);
        // fall back to the actual motion, e.g. while sliding to a stop.
        const steering = Math.hypot(x, z) > 0.3;
        if (steering || moving) {
          const angle = steering ? Math.atan2(x, z) : Math.atan2(dx, dz);
          body.current.rotation.y += Math.atan2(Math.sin(angle - body.current.rotation.y), Math.cos(angle - body.current.rotation.y)) * (1 - Math.exp(-delta * 12));
        }
      }
      saveTimer.current += delta;
      if (saveTimer.current > 5 && Math.abs(pos.y - surfaceAt(pos.x, pos.z, pos.y)) < 0.03) { useGame.getState().savePosition([pos.x, pos.y, pos.z]); saveTimer.current = 0; }
    } else { accumulator.current = 0; walk.current = false; running.current = false; velocity.x = 0; velocity.z = 0; }
    input.position = [pos.x, pos.y, pos.z];
    input.distance = target ? Math.hypot(pos.x - target.position[0], pos.y - target.position[1], pos.z - target.position[2]) : 0;
    input.nearest = target && canReach(target.id, input.position, target.position) ? target.id : '';
    const game = useGame.getState();
    const pair = active && paused ? sharedEncounter(game) : undefined;
    if (body.current) body.current.visible = !pair && (!input.firstPerson || !!transfer);
    if (pair) {
      const [x, y, z] = pair.position;
      camera.position.set(x, y + 2.05, z + 4.3);
      camera.lookAt(x - (pair.id === 'meeting' ? 0.38 : 0), y + 1.03, z);
      if (camera instanceof THREE.PerspectiveCamera && camera.fov !== 55) { camera.fov = 55; camera.updateProjectionMatrix(); }
      return;
    }
    if (CINEMATIC_PHASES.has(game.phase)) {
      const profile = designFor(game);
      const establishing = game.phase === 'travel' || game.phase === 'openingSummary';
      if (establishing) _anchor.set(profile.center[0], profile.center[1], profile.center[2]);
      else if (target) _anchor.set(target.position[0], target.position[1], target.position[2]);
      else _anchor.copy(pos);
      _anchor.y = Math.max(_anchor.y, heightAt(_anchor.x, _anchor.z));
      const dream = profile.key === 'dream';
      _dest.set(_anchor.x + (establishing ? 48 : dream ? 5 : 8), _anchor.y + (establishing ? 20 : 4.8), _anchor.z + (establishing ? 72 : 12));
      _dest.y = Math.max(_dest.y, heightAt(_dest.x, _dest.z) + 3);
      _eye.set(_anchor.x, _anchor.y + 1.5, _anchor.z);
      if (!establishing) _dest.lerpVectors(_eye, _dest, fraction(_eye, _dest));
      const key = `${game.character}-${game.scene}-${game.step}-${establishing}`;
      if (cinematicKey.current !== key || settings.reducedMotion) camera.position.copy(_dest);
      else camera.position.lerp(_dest, 1 - Math.exp(-delta * 3));
      cinematicKey.current = key;
      if (!establishing) camera.position.lerpVectors(_eye, camera.position, fraction(_eye, camera.position));
      camera.lookAt(_anchor.x, _anchor.y + (establishing ? 0 : 1.3), _anchor.z + (establishing ? -20 : 0));
      if (camera instanceof THREE.PerspectiveCamera) {
        const fov = establishing ? 53 : 48;
        if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      }
      return;
    }
    cinematicKey.current = '';
    const rendered = body.current?.position || pos;
    _look.set(rendered.x, rendered.y + characterEye, rendered.z);
    _dir.set(-Math.sin(input.yaw) * Math.cos(input.pitch), -Math.sin(input.pitch), -Math.cos(input.yaw) * Math.cos(input.pitch));
    const firstPerson = input.firstPerson && !transfer;
    if (firstPerson) _desired.copy(_look);
    else _desired.copy(_look).addScaledVector(_dir, -3.2).add(_offset.set(Math.cos(input.yaw) * 0.5, 0.25, -Math.sin(input.yaw) * 0.5));
    _desired.lerpVectors(_look, _desired, fraction(_look, _desired));
    targetCamera.copy(_desired);
    camera.position.lerp(targetCamera, settings.reducedMotion || firstPerson ? 1 : 1 - Math.exp(-delta * 16));
    // Recheck after smoothing: a rotating camera must not sweep through a corner.
    camera.position.lerpVectors(_look, camera.position, fraction(_look, camera.position));
    camera.lookAt(_look.x + _dir.x * 15, _look.y + _dir.y * 15, _look.z + _dir.z * 15);
    if (camera instanceof THREE.PerspectiveCamera) {
      const fov = THREE.MathUtils.damp(camera.fov, settings.fov + (walk.current && running.current ? 5 : 0), 7, delta);
      if (Math.abs(camera.fov - fov) > 0.015) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    }
  }, -2);
  return <group ref={body}><CarryActor actor="player"><Character asli={character === 'asli'} movement={walk} player /><CharacterAccessories /></CarryActor></group>;
}
