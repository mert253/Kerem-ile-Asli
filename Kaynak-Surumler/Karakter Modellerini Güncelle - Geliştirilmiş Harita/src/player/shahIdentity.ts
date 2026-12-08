// Bind the imported model only to the existing Isfahan divan encounter.
// Do not use name fragments: "Şahın eşi", Bey and Pasha are different people.
export function isIsfahanShah(state: { character: 'asli' | 'kerem'; scene: number }, objectiveId: string) {
  return state.character === 'kerem' && state.scene === 1 && objectiveId === 'divan';
}
