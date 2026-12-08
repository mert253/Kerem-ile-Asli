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
  assert.equal(folkTracks.length, 14);
  assert.equal(new Set(folkTracks.map(track => track.url)).size, 14);
  assert(folkTracks.every(track => readFileSync(`public${track.url}`).length > 100000));
  for (const region of regions) {
    const track = folkTracks[trackForRegion(region.name)];
    assert.equal(track.region, region.name);
    assert.equal(folkTracks.filter(item => item.region === region.name).length, 2);
    assert(track.bpm >= 76 && track.bpm <= 120);
    assert(readFileSync(`public${track.url}`).length > 100000);
    assert.equal(musicRegionAt([region.x, 0, region.z], 'İsfahan'), region.name);
  }
  assert.equal(trackForRegion('unknown'), 0);
  const a = regions.find(region => region.name === 'İsfahan')!;
  const b = regions.find(region => region.name === 'Zengi')!;
  assert.equal(musicRegionAt([(a.x + b.x) / 2, 0, (a.z + b.z) / 2], 'İsfahan'), 'İsfahan');
  let notifications = 0;
  const unsubscribe = subscribeMusicStatus(() => { notifications++; });
  setMusic(true);
  assert.equal(FakeAudio.instances.length, 0, 'No playback before gesture');
  assert.equal(unlockAudio(), true);
  let player = FakeAudio.instances[0];
  assert.equal(player.src, folkTracks[0].url);
  assert.equal(player.loop, false);
  assert.equal(player.paused, false);
  player.currentTime = 80;
  player.onended?.();
  player = FakeAudio.instances[1];
  assert.equal(player.currentTime, 0);
  assert.equal(player.src, folkTracks[7].url, 'Advance to the second arrangement in the same region');
  player.currentTime = 12;
  setMusicRegion('İsfahan');
  assert.equal(player.currentTime, 12, 'Repeated location checks must not restart music');
  setMusicRegion('Zengi');
  assert.equal(player.src, folkTracks[7].url, 'Fade out before loading the next region');
  await new Promise(resolve => setTimeout(resolve, 500));
  assert.equal(player.paused, false, 'Outgoing audio plays through the crossfade');
  player = FakeAudio.instances[2];
  assert.equal(player.src, folkTracks[trackForRegion('Zengi')].url);
  assert.equal(player.currentTime, 0);
  assert(getMusicStatus().includes('Zengi'));
  configureAudio({ masterVolume: 0, volume: 0, effects: 0 });
  player.currentTime = 20;
  setMusic(false);
  assert(player.paused);
  setMusic(true);
  assert.equal(player.currentTime, 20, 'Toggle resumes the same region');
  assert.equal(FakeAudio.instances.length, 3, 'Toggling does not create another player');
  setMusicRegion('Kayseri');
  setMusicRegion('Halep');
  fakeDocument.hidden = true;
  listeners.get('visibilitychange')?.();
  assert(player.paused);
  fakeDocument.hidden = false;
  listeners.get('visibilitychange')?.();
  await Promise.resolve();
  player = FakeAudio.instances[3];
  assert.equal(player.src, folkTracks[trackForRegion('Halep')].url);
  assert.equal(player.paused, false);
  player.onerror?.();
  assert(getMusicStatus().includes('yüklenemedi'));
  assert.equal(player.src, folkTracks[trackForRegion('Halep')].url, 'Never substitute an unrelated region on error');
  setMusic(false); setMusic(true);
  assert(notifications > 0);
  unsubscribe();
  disposeAudio();
  assert(player.paused);
  assert.equal(player.src, '');
  assert.equal(listeners.size, 0);
  console.log('PASS: fourteen tracks, two per region, playlist advance, regional crossfades, gesture unlock, visibility and playback controls.');
}
void verify().catch(error => { console.error(error); process.exitCode = 1; });
