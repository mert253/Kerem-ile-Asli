import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { folkTracks, musicRegionAt, trackForRegion } from '../src/core/folkMusic';
import { regions } from '../src/data/dialogues';
import {
  configureAudio, disposeAudio, getMusicStatus, setMusic, setMusicRegion,
  subscribeMusicStatus, unlockAudio,
} from '../src/core/audio';

class FakeNode {
  gain = {
    value: 0, setTargetAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {},
  };
  frequency = { value: 0 };
  type = '';
  buffer: unknown;
  loop = false;
  connect() {}
  disconnect() {}
  start() {}
  stop() {}
}
class FakeContext {
  state = 'running';
  currentTime = 0;
  sampleRate = 1000;
  destination = new FakeNode();
  createGain() { return new FakeNode(); }
  createBiquadFilter() { return new FakeNode(); }
  createBufferSource() { return new FakeNode(); }
  createMediaElementSource() { return new FakeNode(); }
  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
  async close() { this.state = 'closed'; }
}
class FakeAudio {
  static instances: FakeAudio[] = [];
  src = '';
  preload = '';
  loop = false;
  paused = true;
  currentTime = 0;
  error: unknown = null;
  onplaying: (() => void) | null = null;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(src = '') { this.src = src; FakeAudio.instances.push(this); }
  async play() { this.paused = false; this.onplaying?.(); }
  pause() { this.paused = true; }
  removeAttribute() { this.src = ''; }
  load() {}
}
const listeners = new Map<string, () => void>();
const fakeDocument = {
  hidden: false,
  addEventListener: (name: string, listener: () => void) => listeners.set(name, listener),
  removeEventListener: (name: string) => listeners.delete(name),
};
Object.assign(globalThis, {
  window: { AudioContext: FakeContext }, Audio: FakeAudio, document: fakeDocument,
});

async function verify() {
  assert.equal(folkTracks.length, 1);
  assert.equal(folkTracks[0].title, 'Toprağa Yazılı');
  const url = folkTracks[0].url;
  assert(readFileSync('public/audio/topraga-yazili.mp3').length > 100000);
  for (const region of regions) {
    assert.equal(trackForRegion(region.name), 0);
    assert.equal(musicRegionAt([region.x, 0, region.z], 'İsfahan'), region.name);
  }
  let notifications = 0;
  const unsubscribe = subscribeMusicStatus(() => { notifications++; });
  setMusic(true);
  assert.equal(FakeAudio.instances.length, 0, 'No playback before gesture');
  assert.equal(unlockAudio(), true);
  const player = FakeAudio.instances[0];
  assert(player, 'The first gesture must start music even when AudioContext starts running');
  assert.equal(player.src, url);
  assert.equal(player.loop, true);
  assert.equal(player.paused, false);
  player.currentTime = 12;
  setMusicRegion('Zengi');
  assert.equal(player.currentTime, 12, 'Crossing regions must not restart the shared song');
  configureAudio({ masterVolume: 0, volume: 0, effects: 0 });
  setMusic(false); assert(player.paused);
  setMusic(true); assert.equal(player.currentTime, 12);
  assert.equal(FakeAudio.instances.length, 1);
  fakeDocument.hidden = true; listeners.get('visibilitychange')?.(); assert(player.paused);
  fakeDocument.hidden = false; listeners.get('visibilitychange')?.(); await Promise.resolve();
  assert.equal(player.paused, false);
  player.onerror?.(); assert(getMusicStatus().includes('yüklenemedi'));
  setMusic(false); setMusic(true); assert(notifications > 0);
  unsubscribe(); disposeAudio();
  assert(player.paused); assert.equal(player.src, ''); assert.equal(listeners.size, 0);
  console.log('PASS: preserved looping song; first gesture, region continuity, toggles, visibility, error feedback and disposal.');
}
void verify().catch(error => { console.error(error); process.exitCode = 1; });
