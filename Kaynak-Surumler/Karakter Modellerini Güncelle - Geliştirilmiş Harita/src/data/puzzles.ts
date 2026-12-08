export type Question = { prompt: string; options: string[]; answer: string; explanation: string };
export type Puzzle =
  | { kind: 'match'; title: string; pairs: [string, string][] }
  | { kind: 'order'; title: string; items: string[]; explanation: string }
  | { kind: 'quiz'; title: string; questions: Question[] }
  | { kind: 'rhythm'; title: string };

const motifs: [string, string][] = [
  ['Elma', 'Olağanüstü doğuş ve verilen söz'],
  ['Rüya', 'Kahramana yol gösteren düş'],
  ['Saz', 'Sözlü anlatının müzikle aktarımı'],
  ['Kervan', 'Birlikte yolculuk eden topluluk'],
  ['Hızır', 'Darda kalanlara yardım eden olağanüstü yardımcı'],
  ['Düğün', 'Evlenme çevresindeki gelenek ve törenler'],
];
const terms: [string, string][] = [
  ['Bade', 'Rüyada sunulan sembolik içecek'],
  ['Mahlas', 'Şairin kullandığı takma ad'],
  ['Gurbet', 'Yurttan uzakta olma'],
  ['Dörtlük', 'Dört dizeden oluşan nazım birimi'],
  ['Hızır', 'Darda kalanlara yardım eden olağanüstü yardımcı'],
  ['Vuslat', 'Kavuşma'],
];
export const eventOrder = ['İki aile arasında söz verilmesi', 'Keşişin İsfahan’dan ayrılması', 'Zengi’de karşılaşma', 'Nişanın kabul edilmesi', 'Keşişin mühlet isteyip yeniden ayrılması'];
export const journeyOrder = ['İsfahan', 'Zengi', 'Laleli Dağı', 'Erzurum', 'Kayseri', 'Halep'];
const bade: Question = {
  prompt: 'Âşıklık anlatılarında rüyada sunulan sembolik içecek hangi motifle anılır?',
  options: ['Bade içme', 'Gurbet', 'Mahlas', 'Vuslat'], answer: 'Bade içme',
  explanation: 'Bade içme, rüyada sunulan sembolik içecektir; şiir ve saz yeteneğiyle ilişkilendirilir.',
};
export const puzzles: Record<string, Puzzle> = {
  names: { kind: 'match', title: 'Eski ve yeni adları eşleştir', pairs: [['Ahmet Mirza', 'Kerem'], ['Kara Sultan', 'Aslı']] },
  events: { kind: 'order', title: 'Verilen sözün izini sür', items: eventOrder, explanation: 'İlk taşınma İsfahan’dan Zengi’yedir. Nişandan sonra mühlet istenmesi ve ikinci ayrılış yaşanır.' },
  gurbet: { kind: 'match', title: 'Yolun sözcükleri', pairs: [['Gurbet', 'Yurttan uzakta olma'], ['Sıla', 'Memlekete duyulan özlem'], ['Han', 'Yolcuların konakladığı yapı'], ['Kervan', 'Birlikte yolculuk eden topluluk']] },
  hasene: {
    kind: 'quiz', title: 'Hasene Hanım’ın üç sorusu',
    questions: [
      { prompt: 'Kerem’in ilk adı?', options: ['Ahmet Mirza', 'Sofu', 'İsa', 'Derviş'], answer: 'Ahmet Mirza', explanation: 'Ahmet Mirza, Zengi’deki ad konuşmasından sonra Kerem adını alır.' },
      { prompt: 'Anlaşmazlığın nedeni?', options: ['Din farklılığı ve sözden dönülmesi', 'Kervanın gecikmesi', 'Sazın kaybolması', 'Havanın bozulması'], answer: 'Din farklılığı ve sözden dönülmesi', explanation: 'Keşiş, din farklılığı nedeniyle verdiği sözden döner.' },
      { prompt: 'Verilen sözü simgeleyen meyve?', options: ['Ayva', 'Elma', 'Nar', 'Üzüm'], answer: 'Elma', explanation: 'Paylaşılan elma, olağanüstü doğuşu ve aileler arasında verilen sözü simgeler.' },
    ],
  },
  dream: { kind: 'order', title: 'Rüyanın görselleri', items: ['Kâse', 'Bahçe', 'Kara Sultan'], explanation: 'Senaryodaki görsel dizisi: Kâse, bahçe ve Kara Sultan.' },
  bade: { kind: 'quiz', title: 'Bir rüyanın anlamı', questions: [bade] },
  poem: {
    kind: 'quiz', title: 'Laleli Dağı’nda saz ve söz',
    questions: [
      { prompt: 'Dağ başında ince bir kar / Yol üstünde hatıram var / Bir saz çalar, sözüm uçar / Her türkünün bir öyküsü var.\nBu şiirin nazım birimi nedir?', options: ['Dörtlük', 'Beyit', 'Paragraf', 'Dize'], answer: 'Dörtlük', explanation: 'Dört dizeden oluşan nazım birimi dörtlüktür. Bu, senaryo için yazılmış özgün bir dörtlüktür.' },
      { prompt: '“Dağ başında ince bir kar” dizesi kaç hecedir?', options: ['7', '8', '10', '11'], answer: '8', explanation: 'Dağ (1) + ba-şın-da (3) + in-ce (2) + bir (1) + kar (1) = 8.' },
      { prompt: '“kar” ve “var” sözcüklerindeki ortak sesler hangileridir?', options: ['ar', 'ka', 'va', 'ır'], answer: 'ar', explanation: 'Dize sonlarındaki “kar” ve “var” sözcüklerinin ortak sesleri “ar”dır. Dörtlüğün bütün dizeleri aynı hece sayısında değildir.' },
    ],
  },
  syllables: { kind: 'match', title: 'Hece sayısını bul', pairs: [['Gurbet elde günler geçer', '8 hece · Semainin yaygın ölçüsü'], ['Uzak diyarlarda kaldı izlerim', '11 hece · Koşmanın yaygın ölçüsü']] },
  journey: { kind: 'order', title: 'Yolculuğun durakları', items: journeyOrder, explanation: 'Öne çıkan durakların oyun sırası budur; bu tam tarihî rota değildir.' },
  knotsAsli: { kind: 'match', title: 'Altı sembolik düğümü aydınlat', pairs: motifs },
  knotsKerem: { kind: 'match', title: 'Son altı kavram', pairs: terms },
  rhythm: { kind: 'rhythm', title: 'Saz tellerine doğru zamanda dokun' },
};
export const testQuestions: Question[] = [
  { prompt: 'Kerem’in ilk adı?', options: ['Ahmet Mirza', 'Sofu', 'Derviş'], answer: 'Ahmet Mirza', explanation: 'Yeni adı Kerem’dir.' },
  { prompt: 'Şiir ve düzyazının birlikte kullanımı?', options: ['Nazım ve nesir birlikteliği', 'Yalnızca nazım', 'Yalnızca nesir'], answer: 'Nazım ve nesir birlikteliği', explanation: 'Halk hikâyelerinde şiir ve düzyazı bir arada kullanılır.' },
  { prompt: 'Laleli Dağı’nda yardım eden?', options: ['Hızır', 'Şah', 'Keşiş'], answer: 'Hızır', explanation: 'Ak sakallı dervişin Hızır olduğu anlaşılır.' },
  { prompt: 'Gurbet ne demektir?', options: ['Yurttan uzakta olma', 'Kavuşma', 'Takma ad'], answer: 'Yurttan uzakta olma', explanation: 'Sıla ise memleket özlemiyle ilişkilidir.' },
  { prompt: 'Koşmanın yaygın ölçüsü?', options: ['11’li', '8’li', '5’li'], answer: '11’li', explanation: 'Koşma genellikle 11’li, semai genellikle 8’li ölçüyle söylenir. Tek dize biçimi kesinleştirmez.' },
  { prompt: 'Alternatif final hangi kaynağa ait?', options: ['Oyuna özgü kurgu', 'Ders kitabındaki geleneksel son', 'Tarihî belge'], answer: 'Oyuna özgü kurgu', explanation: 'Alternatif kavuşma, geleneksel kaynak sondan açıkça ayrılır.' },
];
