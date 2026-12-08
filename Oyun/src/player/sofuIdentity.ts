type StoryLocation = { character: 'asli' | 'kerem'; scene: number };
export function sofuEncounter(state: StoryLocation, objectiveId: string): 'solo' | 'meeting' | 'divan' | null {
  if (state.character === 'kerem' && state.scene === 0 && objectiveId === 'sofu') return 'solo';
  if (state.character === 'asli' && state.scene === 0 && objectiveId === 'meeting') return 'meeting';
  if (state.character === 'kerem' && state.scene === 1 && objectiveId === 'divan') return 'divan';
  return null;
}
export function showSofuAtEncounter(state: StoryLocation, objectiveId: string, activeObjectiveId: string) {
  return sofuEncounter(state, objectiveId) !== null &&
    (state.character === 'asli' || objectiveId === activeObjectiveId);
}
export function sofuFollowerVisible(state: StoryLocation, activeObjectiveId: string) {
  return state.character === 'kerem' && sofuEncounter(state, activeObjectiveId) === null;
}
