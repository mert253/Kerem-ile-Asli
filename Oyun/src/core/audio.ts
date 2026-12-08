import { folkTracks, trackForRegion } from './folkMusic';

type AudioLevels = { masterVolume: number; volume: number; effects: number };
type LegacyAudioWindow = Window & { webkitAudioContext?: typeof AudioContext };
type Surface = 'stone' | 'grass' | 'earth';

let context: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let effectsBus: GainNode | null = null;
let wind: GainNode | null = null;
let windSource: AudioBufferSourceNode | null = null;
let player: HTMLAudioElement | null = null;
let playerSource: MediaElementAudioSourceNode | null = null;
let trackGain: GainNode | null = null;
let incoming: { audio: HTMLAudioElement; source: MediaElementAudioSourceNode; gain: GainNode } | null = null;
let transition: ReturnType<typeof setTimeout> | undefined;
let trackIndex = 0;
let loadedTrackIndex = -1;
let musicFailed = false;
let musicStatus = 'Müzik kapalı';
const musicListeners = new Set<() => void>();
let musicEnabled = true;
let worldActive = false;
let storyUnderscore = false;
let levels: AudioLevels = { masterVolume: 70, volume: 35, effects: 50 };

const scale = [220, 246.9, 277.2, 329.6, 370, 440, 493.9, 554.4];
const melody = [0, 2, 4, 3, 2, 4, 5, 4, 2, 1, 0, 2];
const clampLevel = (value: number) => Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0)) / 100;

function applyLevels() {
  if (!context || !master || !musicBus || !effectsBus || !wind) return;
  const time = context.currentTime;
  master.gain.setTargetAtTime(clampLevel(levels.masterVolume), time, 0.08);
  musicBus.gain.setTargetAtTime(musicEnabled ? clampLevel(levels.volume) * (storyUnderscore ? 0.34 : 0.84) : 0, time, 0.21);
  effectsBus.gain.setTargetAtTime(clampLevel(levels.effects), time, 0.08);
  wind.gain.setTargetAtTime(worldActive ? (musicEnabled && levels.volume > 0 ? 0.007 : 0.02) : 0, time, 0.3);
}

export const getMusicStatus = () => musicStatus;
export function subscribeMusicStatus(listener: () => void) {
  musicListeners.add(listener);
  return () => { musicListeners.delete(listener); };
}
function reportMusic(status: string) {
  musicStatus = status;
  musicListeners.forEach(listener => listener());
}

/** Called only from a pointer or keyboard gesture; never autoplay audio. */
export function unlockAudio() {
  try {
    if (!context) {
      const Constructor = window.AudioContext || (window as LegacyAudioWindow).webkitAudioContext;
      if (!Constructor) return false;
      context = new Constructor();
      master = context.createGain(); master.gain.value = 0;
      musicBus = context.createGain(); musicBus.gain.value = 0;
      effectsBus = context.createGain(); effectsBus.gain.value = 0;
      wind = context.createGain(); wind.gain.value = 0;
      master.connect(context.destination);
      musicBus.connect(master); effectsBus.connect(master); wind.connect(effectsBus);

      const length = Math.round(context.sampleRate * 2);
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const samples = buffer.getChannelData(0);
      let low = 0;
      for (let i = 0; i < length; i++) {
        low = low * 0.97 + (Math.random() * 2 - 1) * 0.03;
        samples[i] = low * 3;
      }
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 500;
      windSource = context.createBufferSource();
      windSource.buffer = buffer; windSource.loop = true;
      windSource.connect(filter); filter.connect(wind); windSource.start();
      document.addEventListener('visibilitychange', handleVisibility);
    }
    if (context.state === 'running') {
      musicFailed = false;
      applyLevels(); scheduleMusic();
      return true;
    }
    musicFailed = false;
    void context.resume().catch(() => {});
    applyLevels(); scheduleMusic();
    return true;
  } catch {
    disposeAudio();
    return false;
  }
}

export function configureAudio(next: AudioLevels) {
  levels = next;
  applyLevels();
}

export function setAudioActive(active: boolean) {
  worldActive = active;
  applyLevels();
}

export function setStoryUnderscore(active: boolean) {
  storyUnderscore = active;
  applyLevels();
}

export function setMusic(on: boolean) {
  if (on && !musicEnabled) musicFailed = false;
  musicEnabled = on;
  if (!on) {
    clearTimeout(transition); transition = undefined;
    cancelIncoming();
    player?.pause(); reportMusic('Müzik kapalı');
  }
  applyLevels();
  scheduleMusic();
}

export function setMusicRegion(region: string) {
  const next = trackForRegion(region);
  if (folkTracks[next].region === folkTracks[trackIndex].region) return;
  trackIndex = next;
  musicFailed = false;
  clearTimeout(transition); transition = undefined;
  cancelIncoming();
  if (!player || !musicEnabled || document.hidden) return;
  if (loadedTrackIndex === next) { scheduleMusic(); return; }
  reportMusic(`Geçiş: ${folkTracks[next].region} · ${folkTracks[next].title}`);
  transition = setTimeout(() => {
    transition = undefined;
    scheduleMusic();
  }, 350);
}

function release(audio: HTMLAudioElement, source: MediaElementAudioSourceNode, gain: GainNode) {
  audio.onplaying = null; audio.onerror = null; audio.onended = null;
  audio.pause(); audio.removeAttribute('src'); audio.load();
  source.disconnect(); gain.disconnect();
}
function cancelIncoming() {
  const next = incoming;
  incoming = null;
  if (next) release(next.audio, next.source, next.gain);
}
function advanceRegionalTrack() {
  if (!musicEnabled || document.hidden || loadedTrackIndex !== trackIndex) return;
  const next = folkTracks.findIndex((track, index) => index !== trackIndex && track.region === folkTracks[trackIndex].region);
  if (next < 0) return;
  trackIndex = next;
  scheduleMusic();
}

function crossfade() {
  if (!context || !musicBus || incoming) return;
  const index = trackIndex;
  const track = folkTracks[index];
  const audio = new Audio(track.url);
  audio.loop = track.loop;
  audio.onended = advanceRegionalTrack;
  const gain = context.createGain(); gain.gain.value = 0;
  const source = context.createMediaElementSource(audio);
  source.connect(gain); gain.connect(musicBus);
  const slot = incoming = { audio, source, gain };
  const failed = () => {
    if (incoming !== slot) return;
    cancelIncoming();
    musicFailed = true;
    reportMusic(`${track.region} ezgisi başlatılamadı; önceki ezgi devam ediyor.`);
  };
  audio.onerror = failed;
  audio.onplaying = () => {
    if (incoming !== slot || !context) return;
    const old = player && playerSource && trackGain ? { audio: player, source: playerSource, gain: trackGain } : null;
    incoming = null;
    player = audio; playerSource = source; trackGain = gain; loadedTrackIndex = index;
    const time = context.currentTime;
    gain.gain.setTargetAtTime(1, time, 0.23);
    if (old) {
      old.audio.onplaying = null; old.audio.onerror = null; old.audio.onended = null;
      old.gain.gain.cancelScheduledValues(time);
      old.gain.gain.setTargetAtTime(0, time, 0.23);
      setTimeout(() => release(old.audio, old.source, old.gain), 1100);
    }
    const playing = () => reportMusic(`Çalıyor: ${track.title}`);
    audio.onplaying = playing;
    audio.onerror = () => { musicFailed = true; reportMusic(`${track.region} ezgisi yüklenemedi.`); };
    playing();
  };
  void audio.play().catch(failed);
}

function pluck(frequency: number, delay = 0, volume = 0.25, duration = 1.1, destination = effectsBus) {
  if (!context || context.state !== 'running' || document.hidden || !destination) return;
  const time = context.currentTime + delay;
  const fundamental = context.createOscillator();
  const harmonic = context.createOscillator();
  const harmonicGain = context.createGain();
  const envelope = context.createGain();
  fundamental.type = 'triangle'; harmonic.type = 'sawtooth';
  fundamental.frequency.value = frequency; harmonic.frequency.value = frequency * 2.005;
  harmonicGain.gain.value = 0.25;
  envelope.gain.setValueAtTime(0.0008, time);
  envelope.gain.linearRampToValueAtTime(volume, time + 0.01);
  envelope.gain.exponentialRampToValueAtTime(0.0008, time + duration);
  fundamental.connect(envelope); harmonic.connect(harmonicGain);
  harmonicGain.connect(envelope); envelope.connect(destination);
  fundamental.onended = () => { fundamental.disconnect(); envelope.disconnect(); };
  harmonic.onended = () => { harmonic.disconnect(); harmonicGain.disconnect(); };
  fundamental.start(time); harmonic.start(time);
  fundamental.stop(time + duration + 0.05); harmonic.stop(time + duration + 0.05);
}

function scheduleMusic() {
  if (!context || !musicBus || !musicEnabled || document.hidden ||
    musicFailed || transition !== undefined) return;
  if (!player) {
    player = new Audio();
    player.preload = 'none';
    player.onended = advanceRegionalTrack;
    trackGain = context.createGain();
    playerSource = context.createMediaElementSource(player);
    playerSource.connect(trackGain); trackGain.connect(musicBus);
    player.onplaying = () => {
      musicFailed = false;
      const track = folkTracks[loadedTrackIndex < 0 ? trackIndex : loadedTrackIndex];
      reportMusic(`Çalıyor: ${track.title}`);
    };
    player.onerror = () => {
      musicFailed = true;
      reportMusic(`${folkTracks[trackIndex].region} ezgisi yüklenemedi. Müziği kapatıp tekrar açabilirsin.`);
    };
    loadMusicTrack();
  } else if (loadedTrackIndex !== trackIndex) {
    if (player.paused && !player.ended && !player.error) resumeMusic();
    if (player.error) loadMusicTrack();
    else crossfade();
  } else if (player.paused) {
    if (player.error) loadMusicTrack();
    else resumeMusic();
  }
}

function loadMusicTrack() {
  if (!player) return;
  reportMusic(`Yükleniyor: ${folkTracks[trackIndex].region} · ${folkTracks[trackIndex].title}`);
  loadedTrackIndex = trackIndex;
  player.loop = folkTracks[trackIndex].loop;
  player.src = folkTracks[trackIndex].url;
  player.currentTime = 0;
  if (trackGain && context) {
    trackGain.gain.cancelScheduledValues(context.currentTime);
    trackGain.gain.setValueAtTime(0, context.currentTime);
  }
  if (musicEnabled && !document.hidden) resumeMusic();
}

function resumeMusic() {
  const pendingPlayer = player;
  if (!pendingPlayer) return;
  if (trackGain && context) trackGain.gain.setTargetAtTime(1, context.currentTime, 0.8);
  void pendingPlayer.play().catch(error => {
    if (player !== pendingPlayer || !musicEnabled || document.hidden) return;
    // Load errors are handled by onerror; do not overwrite their useful status.
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      reportMusic('Türküyü başlatmak için ses düğmesine tekrar dokun.');
    }
  });
}

export function playFootstep(speed: number, surface: Surface) {
  if (!context || !effectsBus || !worldActive || context.state !== 'running' || document.hidden) return;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = surface === 'stone' ? 'triangle' : 'sine';
  oscillator.frequency.value = (surface === 'stone' ? 115 : surface === 'grass' ? 65 : 85) + Math.random() * 20;
  const time = context.currentTime;
  envelope.gain.setValueAtTime((surface === 'grass' ? 0.045 : 0.07) * (speed > 5 ? 1.4 : 1) *
    (musicEnabled && levels.volume > 0 ? 0.13 : 0.38), time);
  envelope.gain.exponentialRampToValueAtTime(0.0005, time + 0.085);
  oscillator.connect(envelope); envelope.connect(effectsBus);
  oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  oscillator.start(time); oscillator.stop(time + 0.09);
}

export function playDing() {
  pluck(880, 0, 0.18, 0.5);
  pluck(1318, 0.08, 0.14, 0.6);
}

export function playSazString(string: number) {
  const frequency = [293.66, 220, 146.83][string];
  if (frequency) pluck(frequency, 0, 0.3, 0.85);
}

export function playEpilogue() {
  if (!context || context.state !== 'running') return;
  melody.forEach((note, index) => pluck(scale[note], index * 0.42, 0.18, 1.1));
}

function handleVisibility() {
  if (!context) return;
  if (document.hidden) {
    clearTimeout(transition); transition = undefined;
    cancelIncoming();
    player?.pause();
    void context.suspend().catch(() => {});
  } else {
    musicFailed = false;
    void context.resume().then(scheduleMusic).catch(() => {});
  }
}

export function disposeAudio() {
  clearTimeout(transition); transition = undefined;
  cancelIncoming();
  if (player) {
    player.pause();
    player.onended = null; player.onerror = null; player.onplaying = null;
    player.removeAttribute('src'); player.load();
  }
  playerSource?.disconnect();
  trackGain?.disconnect();
  player = null; playerSource = null; trackGain = null;
  trackIndex = 0; loadedTrackIndex = -1; musicFailed = false;
  reportMusic('Müzik kapalı');
  document.removeEventListener('visibilitychange', handleVisibility);
  try { windSource?.stop(); } catch { /* The source may already be stopped. */ }
  windSource?.disconnect();
  if (context) void context.close().catch(() => {});
  context = null; master = null; musicBus = null;
  effectsBus = null; wind = null; windSource = null;
}
