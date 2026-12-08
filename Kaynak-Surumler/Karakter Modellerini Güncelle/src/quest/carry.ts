import { create } from 'zustand';

export type Item = 'apple' | 'quince' | 'bag' | 'map' | 'flower1' | 'flower2' | 'flower3';
type Interaction = { mode: 'take' | 'give'; items: Item[] };
export const exchanges: Record<string, Interaction> = {
  saplings: { mode: 'take', items: ['apple', 'quince'] },
  apple: { mode: 'give', items: ['apple'] },
  quince: { mode: 'give', items: ['quince'] },
  bag: { mode: 'take', items: ['bag'] },
  map: { mode: 'take', items: ['map'] },
  flower1: { mode: 'take', items: ['flower1'] },
  flower2: { mode: 'take', items: ['flower2'] },
  flower3: { mode: 'take', items: ['flower3'] },
};
type Progress = { runId: number; scene: number; step: number; flags: Record<string, string> };
export const carryKey = (state: Progress, id: string) => `carry:${state.runId}:${state.scene}:${id}`;
export function exchangeDone(state: Progress, id: string) {
  return state.flags[carryKey(state, id)] === 'done' ||
    (state.scene < 0 && state.step > ['saplings', 'apple', 'quince'].indexOf(id) && ['saplings', 'apple', 'quince'].includes(id));
}
export function inventory(state: Progress): Item[] {
  return Object.entries(exchanges).flatMap(([id, action]) => action.mode === 'take' && exchangeDone(state, id)
    ? action.items.filter(item => !(state.scene < 0 && (item === 'apple' || item === 'quince') && exchangeDone(state, item))) : []);
}
export const itemSide = (item: Item) => item === 'quince' || item === 'bag' ? -1 : 1;
export const itemOffset = (item: Item) => ({ map: 0.115, flower1: -0.085, flower2: 0, flower3: 0.085 } as Partial<Record<Item, number>>)[item] ?? 0;
export function canReach(id: string, origin: [number, number, number], target: [number, number, number]) {
  const exchange = exchanges[id];
  const x = target[0] + (exchange?.mode === 'give' ? 1 : 0);
  return Math.hypot(origin[0] - x, origin[1] - target[1], origin[2] - target[2]) <= (exchange ? 2.2 : 4.5) &&
    Math.abs(origin[1] - target[1]) < 1.7;
}
export type Transfer = Interaction & {
  id: string; start: number; duration: number; target: [number, number, number];
};
export const useTransfer = create<{ current: Transfer | null }>(() => ({ current: null }));
export function transferProgress(t: Transfer) {
  return Math.min(1, Math.max(0, (performance.now() - t.start) / t.duration));
}
