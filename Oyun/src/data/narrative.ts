export type MemorySymbol = 'palace' | 'crown' | 'book' | 'garden' | 'elder' | 'apple' | 'quince' | 'dream' | 'people' | 'journey' | 'mountain' | 'staff' | 'city' | 'woman' | 'saz';
export type MemoryBeat = { label: string; symbol: MemorySymbol; index: number; word: string };
type MemorySeed = { label: string; symbol: MemorySymbol; word: string };
const openingSeeds: MemorySeed[] = [
  { label: 'İsfahan', symbol: 'palace', word: 'İsfahan' },
  { label: 'Şah', symbol: 'crown', word: 'şah' },
  { label: 'Keşiş', symbol: 'book', word: 'keşiş' },
  { label: 'Bahçe', symbol: 'garden', word: 'bahçe' },
  { label: 'İhtiyar', symbol: 'elder', word: 'ihtiyar' },
  { label: 'Elma', symbol: 'apple', word: 'elma' },
  { label: 'Ayva', symbol: 'quince', word: 'ayva' },
  { label: 'Rüya', symbol: 'dream', word: 'rüya' },
];
const closingSeeds: MemorySeed[] = [
  { label: 'Elma', symbol: 'apple', word: 'elma' }, { label: 'Rüya', symbol: 'dream', word: 'rüya' },
  { label: 'Zengi', symbol: 'garden', word: 'Zengi' }, { label: 'Kervan', symbol: 'journey', word: 'kervan' },
  { label: 'Laleli Dağı', symbol: 'mountain', word: 'Laleli' }, { label: 'Hızır', symbol: 'staff', word: 'Hızır' },
  { label: 'Kayseri', symbol: 'city', word: 'Kayseri' }, { label: 'Hasene Hanım', symbol: 'woman', word: 'Hasene' },
  { label: 'Halep', symbol: 'palace', word: 'Halep' },
];
export function memoryBeats(text: string, mode: 'opening' | 'closing', page: number): MemoryBeat[] {
  const seeds: MemorySeed[] = mode === 'closing' ? closingSeeds : page === 0 ? openingSeeds : page === 1 ? [
    { label: 'Paylaşılan elma', symbol: 'apple', word: 'elma' }, { label: 'Verilen söz', symbol: 'people', word: 'sözü' },
  ] : page === 2 ? [
    { label: 'Ahmet Mirza', symbol: 'people', word: 'Ahmet' }, { label: 'Kara Sultan', symbol: 'woman', word: 'Kara' },
    { label: 'Yıllar geçer', symbol: 'dream', word: 'Yıllar' },
  ] : [
    { label: 'Keşiş', symbol: 'book', word: 'Keşiş' }, { label: 'Yola çıkış', symbol: 'journey', word: 'taşınır' },
    { label: 'Zengi', symbol: 'garden', word: 'Zengi' },
  ];
  const lower = text.toLocaleLowerCase('tr');
  const beats = seeds.map((seed, i) => {
    const found = lower.indexOf(seed.word.toLocaleLowerCase('tr'));
    return { ...seed, index: found >= 0 ? found : Math.floor(text.length * i / seeds.length) };
  });
  return mode === 'opening' ? beats.sort((a,b) => a.index-b.index) : beats;
}
export function activeWord(beats: readonly MemoryBeat[], charIndex: number) {
  let selected = 0;
  beats.forEach((beat, i) => { if (beat.index <= charIndex) selected = i; });
  return selected;
}
export function branchEcho(state: { character: string; scene: number; flags: Record<string, string> }) {
  if (state.character !== 'asli' || state.scene !== 1) return null;
  if (state.flags.asli1 === 'A') return {
    kind: 'dialogue' as const, title: 'Kerem’le konuşmanın ardından', speaker: 'Anne',
    text: 'İsfahan’da iki aile arasında bir söz verilmişti. Paylaşılan elma, o sözün ve geçmişimizin simgesi. Şimdi yaşananları bu eski sözü hatırlayarak dinle.',
  };
  if (state.flags.asli1 === 'B') return {
    kind: 'clue' as const, title: 'Sofu’dan öğrendiğin ipucu', speaker: 'Sofu',
    text: 'İki ayrılışı birbirine karıştırma: önce İsfahan’dan Zengi’ye taşınıldı. Zengi’de karşılaşmadan ve nişandan sonra keşiş mühlet isteyip yeniden ayrıldı.',
  };
  return null;
}
export function retryExplanation(kind: 'quiz' | 'order' | 'match', explanation: string) {
  return `${kind === 'match' ? 'Bu eşleşme henüz doğru değil.' : kind === 'order' ? 'Olayların sırası henüz doğru değil.' : 'Bu yanıt henüz doğru değil.'} ${explanation} Yeniden deneyebilirsin; puan kaybı yok.`;
}

export function eliminateWrongAnswers(options: readonly string[], correct: string, count = 2) {
  return options.filter(option => option !== correct).slice(0, Math.max(0, count));
}
