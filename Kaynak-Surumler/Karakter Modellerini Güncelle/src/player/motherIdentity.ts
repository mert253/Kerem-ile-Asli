type StoryLocation = { character: 'asli' | 'kerem'; scene: number };
export function motherAtEncounter(state: StoryLocation, objectiveId: string): 'solo' | 'group' | 'shop' | null {
  if (state.scene < 0 && objectiveId === 'quince') return 'solo';
  if (state.character === 'asli' && state.scene === 1 && objectiveId === 'listen') return 'group';
  if (state.character === 'asli' && [2, 3].includes(state.scene) && objectiveId === 'mother') return 'solo';
  if (state.character === 'kerem' && state.scene === 3 && objectiveId === 'shop') return 'shop';
  return null;
}
export function showMotherAtEncounter(state: StoryLocation, objectiveId: string, activeObjectiveId: string) {
  return motherAtEncounter(state, objectiveId) !== null &&
    (state.scene < 0 || state.character === 'kerem' || objectiveId === activeObjectiveId);
}
