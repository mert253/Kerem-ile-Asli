type StoryLocation = { character: 'asli' | 'kerem'; scene: number };
type RequestedNPC = 'character-kerem' | 'character-priest' | 'character-hizir' | 'character-pasha' | 'character-dervish';

// Exact story locations, never substring matching on names or dialogue text.
export function requestedQuestCharacter(state: StoryLocation, objectiveId: string): RequestedNPC | null {
  if (state.scene < 0 && objectiveId === 'saplings') return 'character-dervish';
  if (state.character === 'asli' && state.scene === 0 && objectiveId === 'meeting') return 'character-kerem';
  if (state.character === 'asli' && state.scene === 1 && objectiveId === 'listen') return 'character-priest';
  if (state.character === 'kerem' && state.scene === 2 && objectiveId === 'hizir') return 'character-hizir';
  if (state.character === 'kerem' && state.scene === 4 && objectiveId === 'pasha') return 'character-pasha';
  return null;
}
export function priestInGroup(state: StoryLocation, objectiveId: string) {
  return (state.character === 'kerem' && state.scene === 1 && objectiveId === 'divan') ||
    (state.character === 'asli' && state.scene === 4 && objectiveId === 'officer');
}
