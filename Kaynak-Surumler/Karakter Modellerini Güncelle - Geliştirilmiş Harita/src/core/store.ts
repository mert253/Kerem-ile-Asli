import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { getScene, getTarget, origin, point, type Position } from '../data/routes';
import { shopItems } from '../data/shop';
import { input } from './input';
import { safePosition } from '../world/terrain';
import { carryKey, exchanges } from '../quest/carry';

export type Screen = 'menu' | 'characterSelect' | 'game' | 'results';
export type Phase = 'explore' | 'openingSummary' | 'travel' | 'dialogue' | 'inner' | 'card' | 'puzzle' | 'choice' | 'bonus' | 'summary' | 'final' | 'ending' | 'closing' | 'finished';
export type Settings = {
  sensitivity: number; fov: number; masterVolume: number; volume: number; effects: number;
  invertY: boolean; reducedMotion: boolean; contrast: boolean; hints: boolean; touch: boolean;
  textSize: 'S' | 'M' | 'L'; quality: 'Düşük' | 'Orta' | 'Yüksek';
};
const safeStorage: StateStorage = {
  getItem: key => { try { return localStorage.getItem(key); } catch { return null; } },
  setItem: (key, value) => { try { localStorage.setItem(key, value); } catch { /* Session remains playable. */ } },
  removeItem: key => { try { localStorage.removeItem(key); } catch { /* Storage may be blocked. */ } },
};
export type State = {
  screen: Screen; character: 'asli' | 'kerem'; started: boolean; introSeen: boolean;
  scene: number; step: number; phase: Phase; dialogueIndex: number; runId: number;
  hikmet: number; sevda: number; totalHikmet: number; totalSevda: number;
  claimedRewards: string[]; cards: string[]; flags: Record<string, string>;
  completedRoutes: string[]; metaRewards: string[]; owned: string[]; equipped: string[];
  destiny: string; finalType: 'traditional' | 'alternative' | null; pendingChoice: 'A' | 'B' | null;
  testScore: number | null; safePosition: Position; settings: Settings;
  setScreen: (screen: Screen) => void; choose: (character: 'asli' | 'kerem') => void;
  finishIntro: () => void; complete: (id: string) => boolean; advanceDialogue: () => void;
  advancePresentation: () => void; solvePuzzle: () => void;
  chooseBranch: (choice: 'A' | 'B', rhythmDone?: boolean) => void;
  beginRoute: () => void; nextScene: () => void; arrive: () => void;
  chooseFinal: (type: 'traditional' | 'alternative') => void;
  showClosing: () => void; finishRoute: () => void;
  savePosition: (p: Position) => void; recover: (nearTarget?: boolean) => void;
  configure: (patch: Partial<Settings>) => void; saveCard: (id?: string) => void;
  purchase: (id: string) => boolean; equip: (id: string) => void; saveTest: (score: number) => void;
};
const unique = (values: string[]) => Array.from(new Set(values));
const keyFor = (s: State, suffix: string) => `${s.runId}:${s.character}:${s.scene}:${suffix}`;
function reward(s: State, id: string, h: number, v: number) {
  const repeat = s.claimedRewards.includes(id);
  return {
    hikmet: s.hikmet + (repeat ? 0 : h), sevda: s.sevda + (repeat ? 0 : v),
    totalHikmet: s.totalHikmet + (repeat ? 0 : h), totalSevda: s.totalSevda + (repeat ? 0 : v),
    claimedRewards: unique([...s.claimedRewards, id]),
  };
}
const sceneCards: Record<string, string[]> = {
  asli1: ['Mahlas'], asli2: ['Engel motifi'], asli3: ['Gurbet', 'Çevre'],
  asli4: ['Yardımcı karakter', 'Nazım-nesir'], asli5: ['Vuslat'], asli6: ['Trajik son', 'Hızır'],
  kerem1: ['Bade', 'Mahlas', 'Âşıklık'], kerem2: ['Yardımcı karakter'],
  kerem3: ['Gurbet', 'Çevre', 'Hızır', 'Nazım-nesir'], kerem4: ['Koşma', 'Semai'],
  kerem5: ['Vuslat'], kerem6: ['Trajik son'],
};
function advanceTask(s: State): Partial<State> {
  const current = getTarget(s);
  const nextStep = s.step + 1;
  const next = getTarget({ ...s, step: nextStep });
  if (next) {
    const travel = current && Math.hypot(current.position[0] - next.position[0], current.position[2] - next.position[2]) > 250;
    return { step: nextStep, phase: travel ? 'travel' : 'explore', dialogueIndex: 0 };
  }
  const scene = getScene(s);
  if (!scene) return {
    ...reward(s, 'opening-reward', 5, 0), step: nextStep, phase: 'openingSummary',
    cards: unique([...s.cards, 'elma-motifi', 'Olağanüstü doğuş']),
  };
  return {
    ...reward(s, keyFor(s, 'main'), scene.reward.h, scene.reward.s),
    step: nextStep, phase: scene.choices ? 'choice' : 'final',
    cards: unique([...s.cards, scene.card, ...(sceneCards[scene.id] || [])]),
  };
}

export const useGame = create<State>()(persist((set, get) => ({
  screen: 'menu', character: 'asli', started: false, introSeen: false,
  scene: -1, step: 0, phase: 'explore', dialogueIndex: 0, runId: 0,
  hikmet: 0, sevda: 0, totalHikmet: 0, totalSevda: 0,
  claimedRewards: [], cards: [], flags: {}, completedRoutes: [], metaRewards: [],
  owned: [], equipped: [], destiny: '', finalType: null, pendingChoice: null,
  testScore: null, safePosition: point('İsfahan', 0, 34),
  settings: {
    sensitivity: 1, fov: 72, masterVolume: 70, volume: 35, effects: 50,
    invertY: false, reducedMotion: false, contrast: false, hints: true,
    touch: false, textSize: 'M', quality: 'Orta',
  },
  setScreen: screen => set({ screen }),
  choose: character => {
    const state = get();
    const bonus = state.completedRoutes.length > 0 && !state.completedRoutes.includes(character) ? 10 : 0;
    input.reset = true; input.yaw = 0; input.pitch = 0.13;
    set({
      character, started: true, screen: 'game', introSeen: false, scene: -1, step: 0,
      phase: 'explore', dialogueIndex: 0, runId: state.runId + 1,
      hikmet: bonus, sevda: bonus, totalHikmet: bonus, totalSevda: bonus,
      claimedRewards: bonus ? ['destiny-transfer'] : [], flags: {}, finalType: null,
      pendingChoice: null, testScore: null, safePosition: point('İsfahan', 0, 34),
    });
  },
  finishIntro: () => set({ introSeen: true }),
  complete: id => {
    const state = get(); const target = getTarget(state);
    if (state.phase !== 'explore' || target?.id !== id) return false;
    const carried: Partial<State> = exchanges[id] ? { flags: { ...state.flags, [carryKey(state, id)]: 'done' } } : {};
    if (target.lines?.length) set({ ...carried, phase: 'dialogue', dialogueIndex: 0 });
    else if (target.puzzle) set({ ...carried, phase: 'puzzle' });
    else set({ ...advanceTask(state), ...carried });
    return true;
  },
  advanceDialogue: () => {
    const state = get(); if (state.phase !== 'dialogue') return;
    const target = getTarget(state);
    if (state.dialogueIndex + 1 < (target?.lines?.length || 0)) set({ dialogueIndex: state.dialogueIndex + 1 });
    else if (target?.reflection) set({ phase: 'inner' });
    else set(advanceTask(state));
  },
  advancePresentation: () => {
    const state = get();
    if (state.phase === 'inner') set({ phase: 'card' });
    else if (state.phase === 'card') {
      const scene = getScene(state);
      set({ ...advanceTask(state), cards: unique([...state.cards, ...(scene ? [scene.card, ...(sceneCards[scene.id] || [])] : [])]) });
    }
  },
  solvePuzzle: () => {
    const state = get(); if (state.phase !== 'puzzle') return;
    set(advanceTask(state));
  },
  chooseBranch: (branch, rhythmDone = false) => {
    const state = get();
    if (state.phase !== 'choice' && !(state.phase === 'bonus' && rhythmDone && state.pendingChoice === branch)) return;
    const scene = getScene(state);
    const choice = scene?.choices?.[branch === 'A' ? 0 : 1]; if (!choice) return;
    if (choice.rhythm && !rhythmDone) { set({ phase: 'bonus', pendingChoice: branch }); return; }
    set({
      ...reward(state, keyFor(state, 'choice'), choice.h, choice.s),
      flags: { ...state.flags, [scene!.id]: branch },
      cards: choice.card ? unique([...state.cards, choice.card]) : state.cards,
      destiny: scene!.id === 'asli3' ? (branch === 'A' ? 'Nakışlı mendil' : 'Yolcuya emanet edilen haber') : state.destiny,
      pendingChoice: null, phase: 'summary',
    });
  },
  beginRoute: () => {
    const state = get(); if (state.scene !== -1 || state.step < 3) return;
    input.reset = true;
    set({ scene: 0, step: 0, phase: 'travel', safePosition: point(state.character === 'asli' ? 'Zengi' : 'İsfahan', 0, 34) });
  },
  nextScene: () => {
    const state = get(); if (state.phase !== 'summary' || state.scene >= 5) return;
    const next = getScene({ ...state, scene: state.scene + 1 })!;
    input.reset = true;
    set({ scene: state.scene + 1, step: 0, phase: 'travel', safePosition: point(next.region, 0, 34), dialogueIndex: 0 });
  },
  arrive: () => {
    const state = get(); if (state.phase !== 'travel') return;
    const target = getTarget(state); if (!target) return;
    const base = state.step === 0 ? origin(getScene(state)!.region) : target.position;
    const position = safePosition([base[0], base[1], base[2] + (state.step === 0 ? 34 : 18)]);
    input.reset = true; input.yaw = 0; input.pitch = 0.13;
    set({ phase: 'explore', safePosition: position });
  },
  chooseFinal: finalType => {
    const state = get();
    if (state.phase !== 'final' || (finalType === 'alternative' && state.totalHikmet < 30)) return;
    set({ finalType, phase: 'ending' });
  },
  showClosing: () => { if (get().phase === 'ending') set({ phase: 'closing' }); },
  finishRoute: () => {
    const state = get(); if (state.phase !== 'closing') return;
    const completedRoutes = unique([...state.completedRoutes, state.character]);
    const both = completedRoutes.length === 2 && !state.metaRewards.includes('both-routes');
    set({
      ...reward(state, keyFor(state, 'route-finished'), 10 + (both ? 15 : 0), 10 + (both ? 15 : 0)),
      completedRoutes, metaRewards: both ? [...state.metaRewards, 'both-routes'] : state.metaRewards,
      phase: 'finished', screen: 'results', cards: unique([...state.cards, 'Sözlü kültür']),
    });
  },
  savePosition: safePosition => set({ safePosition }),
  recover: (nearTarget = false) => {
    const state = get(); const target = getTarget(state);
    const base = nearTarget && target ? target.position : state.scene < 0 ? origin('İsfahan') : origin(getScene(state)!.region);
    input.reset = true;
    set({ safePosition: safePosition([base[0] + (nearTarget ? 1 : 0), base[1], base[2] + (nearTarget ? 1 : 34)]) });
  },
  configure: patch => set({ settings: { ...get().settings, ...patch } }),
  saveCard: id => set({ cards: unique([...get().cards, id || getScene(get())?.card || 'elma-motifi']) }),
  purchase: id => {
    const state = get(); const item = shopItems.find(i => i.id === id);
    if (!item || state.owned.includes(id)) return false;
    const balance = item.currency === 'H' ? state.hikmet : state.sevda;
    if (balance < item.price) return false;
    set({
      hikmet: state.hikmet - (item.currency === 'H' ? item.price : 0),
      sevda: state.sevda - (item.currency === 'S' ? item.price : 0),
      owned: [...state.owned, id], cards: unique([...state.cards, item.culture]),
    }); return true;
  },
  equip: id => {
    const state = get(); if (!state.owned.includes(id)) return;
    set({ equipped: state.equipped.includes(id) ? state.equipped.filter(i => i !== id) : [...state.equipped, id] });
  },
  saveTest: testScore => set({ testScore }),
}), {
  name: 'kerem-asli-v1', storage: createJSONStorage(() => safeStorage),
  version: 2,
  migrate: persisted => persisted as State,
  merge: (persisted, current) => {
    const saved = persisted as Partial<State> | undefined;
    const legacy = !!saved && saved.scene === undefined;
    const merged = {
      ...current, ...saved,
      screen: 'menu' as Screen,
      ...(legacy ? {
        scene: -1, phase: (saved.step || 0) >= 3 ? 'openingSummary' as Phase : 'explore' as Phase,
        totalHikmet: saved.hikmet || 0,
        safePosition: point('İsfahan', saved.safePosition?.[0] || 0, saved.safePosition?.[2] ?? 34),
      } : {}),
      settings: { ...current.settings, ...saved?.settings },
    } as State;
    const needsTarget: Phase[] = ['explore', 'travel', 'dialogue', 'inner', 'card', 'puzzle'];
    const characterOk = merged.character === 'asli' || merged.character === 'kerem';
    const sceneOk = Number.isInteger(merged.scene) && merged.scene >= -1 && merged.scene <= 5;
    const stepOk = Number.isInteger(merged.step) && merged.step >= 0;
    const valid = characterOk && sceneOk && stepOk && (merged.scene < 0 || !!getScene(merged)) &&
      (!needsTarget.includes(merged.phase) || !!getTarget(merged));
    if (valid) return merged;
    return { ...merged, character: merged.character === 'kerem' ? 'kerem' : 'asli', scene: -1, step: 0, phase: 'explore', dialogueIndex: 0, pendingChoice: null, safePosition: current.safePosition };
  },
  partialize: state => {
    const { screen: _screen, ...rest } = state;
    return Object.fromEntries(Object.entries(rest).filter(([, value]) => typeof value !== 'function'));
  },
}));
