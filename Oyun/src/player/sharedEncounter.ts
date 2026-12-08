import { getObjectives, getTarget, type QuestState } from '../data/routes';

export function sharedEncounter(state: QuestState & { phase: string; finalType?: string | null }) {
  const target = getTarget(state);
  if (['dialogue', 'inner', 'card'].includes(state.phase) && (target?.id === 'meeting' || target?.id === 'dress')) return target;
  if (state.phase === 'final' || (state.phase === 'ending' && state.finalType === 'alternative')) {
    return getObjectives(state).find(objective => objective.id === 'dress');
  }
}
