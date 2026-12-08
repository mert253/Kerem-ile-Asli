import type { Question } from './puzzles';
export type HintKind = 'eliminate' | 'definition' | 'companion';
export type SazStyle = { wood: 'ceviz' | 'kiraz'; color: 'dogal' | 'bordo' | 'turkuaz'; ornament: 'sade' | 'yildiz'; strap: 'deri' | 'dokuma' };
export const defaultSazStyle: SazStyle = { wood: 'ceviz', color: 'dogal', ornament: 'sade', strap: 'deri' };
export const hintPrices = { eliminate: { h: 10, s: 0 }, definition: { h: 5, s: 0 }, companion: { h: 0, s: 10 } } as const;
export const notebookLines = [
  ['Dağ başında ince bir kar', 'Gurbet elde bir yolum var', 'Dostluk ile açar bahar', 'Sazda saklı bir diyar var'],
  ['Her tepede eser rüzgâr', 'Yol üstünde hatıram var', 'Dost sesinde umut yaşar', 'Kilimlerde renkli diyar'],
  ['Bir saz çalar sözüm uçar', 'Uzak yolda umut arar', 'Dost yolunda çiçek açar', 'Eski sözler yolumu sar'],
  ['Her türkünün bir izi var', 'Yurdum için gönlüm yanar', 'Dostluk ile gönül açar', 'Her nakışta bir hayat var'],
] as const;
export const notebookThemes = ['Doğa', 'Gurbet', 'Dostluk', 'Kültür'] as const;
export const syllableCount = (line: string) => (line.match(/[aeıioöuüâîû]/gi) || []).length;
export const validNotebook = (lines: unknown): lines is number[] => Array.isArray(lines) && lines.length === 4 && lines.every((value, row) => Number.isInteger(value) && value >= 0 && value < notebookLines[row].length);
export const dialogueUnlocks: Record<string, { h?: number; s?: number; card: string }> = {
  'Gizli Hatıra Mektubu': { h: 15, card: 'elma-motifi' },
  'Sofu anlatısı': { s: 10, card: 'Gurbet' },
  'Geçmişin Tanığı': { h: 15, card: 'Yardımcı karakter' },
  'Ozanın Öğüdü': { s: 15, card: 'Âşıklık' },
  'Özel şiir performansı': { s: 15, card: 'Koşma' },
  'Ustaların Meclisi': { s: 25, card: 'Atışma' },
  'Anlatıcının hatırası': { h: 30, card: 'Sözlü kültür' },
};
export const preTestQuestions: Question[] = [
  { prompt: 'Kerem adını almadan önce kahramana nasıl seslenilirdi?', options: ['Sofu', 'Ahmet Mirza', 'Hasene'], answer: 'Ahmet Mirza', explanation: 'Zengi bahçesindeki karşılaşmada Ahmet Mirza, Kerem adını alır.' },
  { prompt: 'Bir anlatıda şiirle düzyazının bir arada kullanılması nasıl adlandırılır?', options: ['Yalnız nazım', 'Nazım ve nesir birlikteliği', 'Yalnız nesir'], answer: 'Nazım ve nesir birlikteliği', explanation: 'Halk hikâyeleri şiir ve düzyazıyı bir araya getirebilir.' },
  { prompt: 'Laleli Dağı’ndaki ak sakallı yardımcı hangi motifle ilişkilidir?', options: ['Keşiş', 'Şah', 'Hızır'], answer: 'Hızır', explanation: 'Darda kalan yolculara yardım eden dervişin Hızır olduğu anlaşılır.' },
  { prompt: 'Kişinin yurdundan uzakta yaşaması hangi kavramla anlatılır?', options: ['Mahlas', 'Gurbet', 'Vuslat'], answer: 'Gurbet', explanation: 'Gurbet, yurttan uzakta olmayı anlatır.' },
  { prompt: 'Koşma için yaygın olarak hangi hece ölçüsü öğretilir?', options: ['8’li', '11’li', '5’li'], answer: '11’li', explanation: 'Koşma genellikle 11’li, semai genellikle 8’li hece ölçüsüyle söylenir.' },
  { prompt: 'Oyundaki alternatif kavuşma, hangi içerik türüdür?', options: ['Tarihî belge', 'Oyuna özgü kurgu', 'Kaynağın geleneksel sonu'], answer: 'Oyuna özgü kurgu', explanation: 'Alternatif kavuşma oyun tasarımıdır; geleneksel trajik sondan ayrılır.' },
];

export const collectionOffers = {
  'special-memory': { title: 'Elmanın özel hatırası', h: 10, s: 0, card: 'Özel elma hatırası' },
  'song-analysis': { title: 'Oyun ezgileri ve çözümleme', h: 0, s: 15, card: 'Ezgi çözümlemesi' },
  'city-atlas': { title: 'Kültürel harita ve şehir kartları', h: 25, s: 0, card: 'Kültür coğrafyası' },
} as const;
export type CollectionOffer = keyof typeof collectionOffers;

export function normalizedSazStyle(value: unknown): SazStyle {
  const saved = value && typeof value === 'object' ? value as Partial<SazStyle> : {};
  return {
    wood: saved.wood === 'kiraz' ? 'kiraz' : 'ceviz',
    color: saved.color === 'bordo' || saved.color === 'turkuaz' ? saved.color : 'dogal',
    ornament: saved.ornament === 'yildiz' ? 'yildiz' : 'sade',
    strap: saved.strap === 'dokuma' ? 'dokuma' : 'deri',
  };
}
