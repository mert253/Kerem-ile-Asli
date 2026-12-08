type StoryLocation = { character: 'asli' | 'kerem'; scene: number };

// Exact encounters only; the question puzzle remains an object, not another NPC.
export function requestedSupportingCharacter(state: StoryLocation, objectiveId: string) {
  if (state.character === 'kerem' && state.scene === 2 && objectiveId === 'cloth') {
    return 'character-village-girl' as const;
  }
  if (state.scene === 3 && objectiveId === 'hasene') return 'character-hasene' as const;
  return null;
}

// The opening apple recipient is the Shah's wife, not the priest's wife.
export function isKeremsMother(state: StoryLocation, objectiveId: string) {
  return state.scene < 0 && objectiveId === 'apple';
}

// Visual-only performers: no tasks, interactions, dialogue or rewards are added.
// Local region coordinates avoid doorways and the central music-room passage.
export const bardPlacements = [
  { region: 'İsfahan', position: [24, 0, -38] as [number, number, number] },
  { region: 'Halep', position: [3, 0, -50] as [number, number, number] },
] as const;

export function showRegionalBard(state: StoryLocation, region: string) {
  return region === 'İsfahan' ? state.scene >= 0 :
    region === 'Halep' && (state.scene === 4 || state.scene === 5);
}
