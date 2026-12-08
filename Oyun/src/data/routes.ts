import { objectives, regions } from './dialogues';
import { storyText, type Line } from './storyText';
import { objectivePosition } from '../world/roomLayout';

export type Position = [number, number, number];
export type Objective = {
  id: string; title: string; detail: string; position: Position; name: string;
  action: string; kind: string; lines?: Line[]; reflection?: boolean; puzzle?: string;
};
export type Choice = { label: string; h: number; s: number; card?: string; rhythm?: boolean };
export type Scene = {
  id: keyof typeof storyText; title: string; region: string; description: string;
  card: string; cardText: string; inner: string; tasks: Objective[];
  reward: { h: number; s: number }; choices: [Choice, Choice] | null;
  resolution?: string; extra?: { title: string; threshold: number; currency: 'H' | 'S'; text: string };
};
export function origin(region: string): Position {
  const entry = regions.find(r => r.name === region)!;
  return [entry.x, 0, entry.z];
}
export function point(region: string, x: number, z: number): Position {
  const base = origin(region); return [base[0] + x, 0, base[2] + z];
}
function task(id: string, name: string, region: string, x: number, z: number, kind = 'inspect', extra: Partial<Objective> = {}): Objective {
  return {
    id, name, title: `${name} — ${kind === 'talk' ? 'konuş' : kind === 'puzzle' ? 'bulmacayı çöz' : 'incele'}`,
    detail: `${region} içindeki altın işareti izle.`, position: point(region, x, z),
    action: kind === 'talk' ? `${name} ile konuş` : kind === 'puzzle' ? 'Bilgi bulmacasını aç' : `${name}: incele`,
    kind, ...extra,
  };
}
function scene(id: Scene['id'], title: string, region: string, description: string, card: string, cardText: string, tasks: Objective[], choices: [Choice, Choice] | null, extra: Partial<Scene> = {}): Scene {
  return { id, title, region, description, card, cardText, tasks, choices, inner: storyText[id].inner, reward: { h: 10, s: 0 }, ...extra };
}
const dialogue = (id: keyof typeof storyText, start?: number, end?: number) => ({
  lines: storyText[id].dialogue.slice(start, end), reflection: start === undefined || start === 0,
});
const puzzle = (id: string) => ({ puzzle: id });
const H = (label: string, card?: string): Choice => ({ label, h: 5, s: 0, card });
const S = (label: string, card?: string): Choice => ({ label, h: 0, s: 5, card });

export const routes: Record<'asli' | 'kerem', Scene[]> = {
  asli: [
    scene('asli1', 'Zengi bahçesi', 'Zengi',
      'Kara Sultan, ailesiyle Zengi’ye taşınmıştır. Bahçede Sofu ile gelen Ahmet Mirza’yla karşılaşır.',
      'Mahlas ve ad alma', 'Halk anlatılarında kahramanların yeni adlar kazanması; mahlas, şairin kullandığı takma addır.',
      [
        task('flower1', 'Birinci çiçek', 'Zengi', -45, 20),
        task('flower2', 'İkinci çiçek', 'Zengi', 45, 20),
        task('flower3', 'Üçüncü çiçek', 'Zengi', 0, -50),
        task('meeting', 'Ahmet Mirza ve Sofu', 'Zengi', -50, -5, 'talk', dialogue('asli1')),
        task('names', 'Ad alma', 'Zengi', 45, -40, 'puzzle', puzzle('names')),
      ],
      [S('Kerem’le açıkça konuş; aile geçmişi hakkında soru sor'), H('Sofu’dan bilgi edin')],
      { resolution: 'İsim konuşması sonucunda Aslı ve Kerem adları benimsenir.' }),
    scene('asli2', 'Keşişin kararı', 'Zengi',
      'Şahın isteğiyle keşiş nişanı kabul eder, mühlet ister ve ailesiyle Zengi’den ayrılmayı planlar.',
      'Engel motifi', 'Kahramanların amaçlarına ulaşmasını güçleştiren kişi veya durum; anlatının düğümünü oluşturur.',
      [
        task('listen', 'Keşiş ve anne', 'Zengi', -50, -5, 'talk', dialogue('asli2')),
        task('promise', 'Eski söz hatırası', 'Zengi', 40, 25),
        task('departure', 'İsfahan’dan ayrılış hatırası', 'Zengi', -30, 55),
        task('engagement', 'Nişan hatırası', 'Zengi', 35, -50),
        task('events', 'Olayların sırası', 'Zengi', -40, -55, 'puzzle', puzzle('events')),
      ], [H('Annesinden geçmişi öğren', 'Verilen Söz'), S('Babasıyla konuş')],
      { extra: { title: 'Gizli Hatıra Mektubu', threshold: 15, currency: 'H', text: 'Elma fidanı ve iki aile arasında verilen söz, geçmişteki anlaşmanın simgesidir. İlk ayrılış ile nişan sonrası ayrılış farklı olaylardır.' } }),
    scene('asli3', 'Gurbet yolları', 'Gurbet Yolları',
      'Kervan yola çıkar. İran, Azerbaycan, Ermenistan, Gürcistan ve Anadolu genel coğrafyaları gösterilir; kesin tarihî güzergâh iddiası kurulmaz.',
      'Gurbet ve sıla', 'Yurttan uzakta olma ve memlekete özlem; han, kervan ve çeşme kültürü.',
      [
        task('mother', 'Anne', 'Gurbet Yolları', -45, 15, 'talk', dialogue('asli3')),
        task('caravan', 'Kervan', 'Gurbet Yolları', 40, 40),
        task('inn', 'Han', 'Gurbet Yolları', 40, -35),
        task('fountain', 'Çeşme', 'Gurbet Yolları', -50, -40),
        task('gurbet', 'Gurbet ve sıla', 'Gurbet Yolları', 15, 45, 'puzzle', puzzle('gurbet')),
      ], [S('Nakışlı mendili çeşmede bırak'), H('Yolcuya haber emanet et')]),
    scene('asli4', 'Kayseri ve Hasene Hanım', 'Kayseri',
      'Aslı’nın annesi dişçidir. Kaynakta yer alan diş olayı kısa, ayrıntısız anlatıcı geçişiyle aktarılır. Keşiş Kerem’i zindana attırır.',
      'Yardımcı karakter ve nazım-nesir', 'Yardımcı karakter ve nazım-nesir birlikteliği. Fiziksel zarar sevginin ölçüsü olarak sunulmaz.',
      [
        task('window', 'Pencereden çarşı gözlemi', 'Kayseri', -45, 20, 'observe'),
        task('mother', 'Anne', 'Kayseri', 45, 20, 'talk', dialogue('asli4', 0, 3)),
        task('events', 'Olay kartları', 'Kayseri', 0, -50, 'puzzle', puzzle('events')),
        task('hasene', 'Hasene Hanım', 'Kayseri', -50, -30, 'talk', dialogue('asli4', 3)),
        task('questions', 'Hasene Hanım’ın soruları', 'Kayseri', 40, -40, 'puzzle', puzzle('hasene')),
      ], [S('Hasene Hanım’dan yardım iste'), H('Bilgi parçalarıyla olayları açıkla')],
      { resolution: 'Kayseri beyi ve kardeşi Hasene Hanım gerçeği öğrenip evlilik kararı verir; keşiş tekrar ayrılır.', extra: { title: 'Geçmişin Tanığı', threshold: 15, currency: 'H', text: 'Kayseri beyi ve Hasene Hanım iki tarafı da dinleyerek gerçeği öğrenir. Halk hikâyelerinde yardımcı kişiler çözümde etkili olabilir.' } }),
    scene('asli5', 'Halep ve düğün', 'Halep',
      'Keşiş Halep’e yerleşir, Aslı’yı kendi dininden biriyle evlendirmeye çalışır. Halep paşası Kerem’i İsfahan’dan tanır ve iki kahramanın evlenmesine yardım eder.',
      'Vuslat ve yardımcı devlet adamı', 'Vuslat ve yardımcı devlet adamı: paşa olayın çözümünde etkilidir.',
      [
        task('market', 'Çarşı', 'Halep', -45, 20),
        task('fabric', 'Kumaş tezgâhı', 'Halep', 45, 20),
        task('music', 'Müzik alanı', 'Halep', 0, -50),
        task('officer', 'Paşanın görevlisi', 'Halep', -50, -30, 'talk', dialogue('asli5')),
      ], [H('Düğün hazırlıklarını incele', 'Final ipucu'), S('Ozanları dinle', 'Düğün ezgisi')]),
    scene('asli6', 'Büyülü elbise ve final', 'Halep',
      'Keşişin hazırlattığı elbisenin düğmeleri olağanüstü biçimde yeniden kapanır. Kamera yalnızca kumaş ve sembolik düğümlere odaklanır.',
      'Trajik son ve olağanüstülük', 'Trajik son ve olağanüstülük: kaynak anlatı trajik biçimde biter.',
      [
        task('dress', 'Büyülü elbise', 'Halep', -45, 20, 'talk', dialogue('asli6')),
        task('symbols', 'Elma, rüya ve saz', 'Halep', 45, 20),
        task('reminder', 'Kervan, Hızır ve düğün', 'Halep', 0, -50, 'inspect', { lines: [{ speaker: 'Anlatıcı', text: 'Ak sakallı derviş gelir; Hızır olduğu anlaşılır, onları atıyla Erzurum’da bir konağa ulaştırır ve kaybolur.' }] }),
        task('knots', 'Altı sembolik düğüm', 'Halep', -50, -30, 'puzzle', puzzle('knotsAsli')),
      ], null, { reward: { h: 0, s: 0 } }),
  ],
  kerem: [
    scene('kerem1', 'Rüyadan gerçeğe', 'İsfahan',
      'Ahmet Mirza rüyasında Kara Sultan’ın sunduğu aşk şerbetini görür. Uyandığında Sofu ile Zengi’ye gider ve bahçede Kara Sultan’la karşılaşır. Yeni adlarını alırlar.',
      'Bade içme', 'Bazı âşıklık anlatılarında rüyada sunulan sembolik içecek; şiir ve saz yeteneğiyle ilişkilendirilir.',
      [
        task('sofu', 'Sofu', 'İsfahan', -45, 20, 'talk', dialogue('kerem1')),
        task('bowl', 'Rüyadaki kâse', 'İsfahan', 45, 20),
        task('dream', 'Kâse, bahçe ve Kara Sultan', 'İsfahan', 0, -60, 'puzzle', puzzle('dream')),
        task('meeting', 'Kara Sultan', 'Zengi', -45, 20, 'talk', { lines: storyText.asli1.dialogue }),
        task('bade', 'Bade motifi', 'Zengi', 45, -40, 'puzzle', puzzle('bade')),
      ], [H('Sofu’ya rüyayı anlat'), { ...S('Saz tellerine doğru zamanda dokunarak ritim eğitimini tamamla'), rhythm: true }]),
    scene('kerem2', 'Sarayda verilen söz', 'İsfahan',
      'Şah keşişin eski sözünü hatırlatır. Keşiş mühlet ister, ailesiyle Zengi’den ayrılır. Sofu Kerem’e haber verir.',
      'Sofu — sadık yoldaş', 'Sofu: sadık yoldaş ve yardımcı karakter.',
      [
        task('divan', 'Şah, keşiş ve Sofu', 'İsfahan', -45, 20, 'talk', dialogue('kerem2')),
        task('saz', 'Saz', 'İsfahan', 45, 20),
        task('map', 'Harita', 'İsfahan', 0, -60),
        task('bag', 'Yolculuk çantası', 'İsfahan', -50, -5),
      ], [H('Sofu ile haritayı incele', 'Yol ipucu'), S('Saraydaki ozanla konuş', 'Saray ezgisi')],
      { extra: { title: 'Ozanın Öğüdü', threshold: 15, currency: 'S', text: 'Koşma genellikle 11’li, semai genellikle 8’li hece ölçüsüyle söylenir; tek dize nazım biçimini kesinleştirmez.' } }),
    scene('kerem3', 'Sofu ile arayış, Laleli Dağı ve Hızır', 'Gurbet Yolları',
      'Kervancılar, köylüler ve yolcularla konuşulur. Köylü kızlar işlemeli çevrenin benzerini bir keşişten aldıklarını söyler.',
      'Çevre, gurbet ve Hızır', 'Çevre: işlemeli mendil/örtü. Gurbet, nazım-nesir birlikteliği ve Hızır motifi.',
      [
        task('travellers', 'Kervancı ve yolcular', 'Gurbet Yolları', -45, 20, 'talk', dialogue('kerem3', 0, 2)),
        task('clue', 'Yol ipucu', 'Gurbet Yolları', 45, 20),
        task('cloth', 'Köylü kız ve çevre', 'Gurbet Yolları', 0, -50, 'talk', dialogue('kerem3', 2, 6)),
        task('snow', 'Kaya sığınağı', 'Laleli Dağı', -45, 20, 'talk', { lines: [{ speaker: 'Anlatıcı', text: 'Laleli Dağı’nda hava bozulur; Kerem ve Sofu üç gün üç gece bekler.' }, ...storyText.kerem3.dialogue.slice(6, 8)] }),
        task('poem', 'Saz ve şiir', 'Laleli Dağı', 45, 20, 'puzzle', puzzle('poem')),
        task('hizir', 'Ak sakallı derviş', 'Laleli Dağı', 0, -50, 'talk', dialogue('kerem3', 8)),
        task('erzurum', 'Erzurum konağı', 'Erzurum', -45, 20, 'inspect', { lines: [{ speaker: 'Anlatıcı', text: 'Hızır olduğu anlaşılır, onları atıyla Erzurum’da bir konağa ulaştırır ve kaybolur.' }] }),
      ], [H('Hızır motifini araştır', 'Hızır motifi'), S('Erzurum konağında saz çal', 'Erzurum ezgisi')],
      { reward: { h: 10, s: 5 } }),
    scene('kerem4', 'Kayseri, zindan ve Hasene Hanım', 'Kayseri',
      'Kerem Kayseri’de Aslı’yı bulur; annesinin dükkânına gider. Kaynaktaki diş olayı kısa ve ayrıntısız anlatılır, etkileşimli görev yapılmaz. Keşiş Kerem’i zindana attırır.',
      'Koşma ve semai', 'Koşma genellikle 11’li, semai genellikle 8’li hece ölçüsüyle söylenir; tek dize nazım biçimini kesinleştirmez.',
      [
        task('shop', 'Aslı’nın annesinin dükkânı', 'Kayseri', -45, 20),
        task('zindan', 'Konak görevlileri', 'Kayseri', 45, 20, 'talk', { ...dialogue('kerem4', 0, 2), lines: [{ speaker: 'Anlatıcı', text: 'Keşiş Kerem’i zindana attırır.' }, ...storyText.kerem4.dialogue.slice(0, 2)] }),
        task('events', 'Olay kartları', 'Kayseri', 0, -50, 'puzzle', puzzle('events')),
        task('hasene', 'Hasene Hanım', 'Kayseri', -50, -30, 'talk', dialogue('kerem4', 2)),
        task('syllables', 'Hece sayısı', 'Kayseri', 40, -40, 'puzzle', puzzle('syllables')),
      ], [H('Olayları kronolojik anlat'), S('Sazlı deyiş söyle')],
      { resolution: 'Kayseri beyi ve Hasene Hanım evlilik kararı alır; keşiş yeniden ayrılır.', extra: { title: 'Özel şiir performansı', threshold: 15, currency: 'S', text: 'Gurbet elde günler geçer (8); Uzak diyarlarda kaldı izlerim (11).' } }),
    scene('kerem5', 'Halep Paşası ve vuslat', 'Halep',
      'Halep’te Kerem paşanın İsfahan’da kendi hizmetinde bulunan kişilerden biri olduğunu öğrenir. Paşa evliliğe yardımcı olur.',
      'Vuslat ve kültürel coğrafya', 'Yardımcı devlet adamı, vuslat ve kültürel coğrafya.',
      [
        task('market', 'Halep çarşısı', 'Halep', -45, 20),
        task('pasha', 'Halep Paşası', 'Halep', 45, 20, 'talk', dialogue('kerem5')),
        task('route', 'Yol hatıraları', 'Halep', 0, -50),
        task('journey', 'Durakların sırası', 'Halep', -50, -30, 'puzzle', puzzle('journey')),
      ], [H('Sofu ile yolculuğu değerlendir', 'Final ipucu'), S('Ozanlarla saz etkinliği', 'Halep ezgisi')],
      { extra: { title: 'Ustaların Meclisi', threshold: 25, currency: 'S', text: 'Atışma, âşıkların karşılıklı şiir söylemesine dayanır. Tarihî icra biçimleri ayrıca kaynaklandırılmalıdır.' } }),
    scene('kerem6', 'Büyülü elbise ve final', 'Halep',
      'Düğün gerçekleşir. Olağanüstü elbise son engeldir. Kamera kumaşın motiflerine odaklanır.',
      'Trajik son ve sözlü anlatı', 'Trajik son, olağanüstülük ve sözlü anlatının kalıcılığı.',
      [
        task('dress', 'Büyülü elbise', 'Halep', -45, 20, 'talk', dialogue('kerem6')),
        task('motifs', 'Kumaşın motifleri', 'Halep', 45, 20),
        task('memory', 'Yolculuğun hatıraları', 'Halep', 0, -50),
        task('knots', 'Bade, mahlas, gurbet, dörtlük, Hızır ve vuslat', 'Halep', -50, -30, 'puzzle', puzzle('knotsKerem')),
      ], null, { reward: { h: 0, s: 0 } }),
  ],
};

export type QuestState = { character: 'asli' | 'kerem'; scene: number; step: number };
export const getScene = (state: QuestState) => state.scene >= 0 ? routes[state.character][state.scene] : undefined;
export const getObjectives = (state: QuestState): Objective[] => {
  const tasks = getScene(state)?.tasks;
  if (!tasks) return objectives.map(o => ({ ...o, position: point('İsfahan', o.position[0], o.position[2]) }));
  return tasks.map(item => {
    const region = nearestRegion(item.position).name;
    return { ...item, position: objectivePosition(region, item.id, item.position) };
  });
};
export const getTarget = (state: QuestState) => getObjectives(state)[state.step];
export const nearestRegion = (position: Position) => [...regions].sort((a, b) => Math.hypot(a.x - position[0], a.z - position[2]) - Math.hypot(b.x - position[0], b.z - position[2]))[0];
