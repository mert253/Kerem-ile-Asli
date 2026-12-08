import { routes } from './routes';
import { shopItems } from './shop';
export const basicCards = ['elma-motifi', 'Olağanüstü doğuş', 'Mahlas', 'Bade', 'Âşıklık', 'Gurbet', 'Hızır', 'Nazım-nesir', 'Çevre', 'Koşma', 'Semai', 'Yardımcı karakter', 'Vuslat', 'Sözlü kültür', 'Trajik son'];
export const glossary: Record<string, string> = {
  'elma-motifi': 'Elma motifi, olağanüstü doğuş ve sözlü kültür. Âşıklar saz ve söz yoluyla anlatıları kuşaklara taşır.',
  'Olağanüstü doğuş': 'Kahramanın doğumunun elma gibi semboller ve olağanüstü olaylarla ilişkilendirilmesi.',
  Mahlas: 'Şairin kullandığı takma ad. Ad alma sahnesinde Ahmet Mirza Kerem, Kara Sultan Aslı adını benimser.',
  Bade: 'Bazı âşıklık anlatılarında rüyada sunulan sembolik içecek; şiir ve saz yeteneğiyle ilişkilendirilir.',
  'Âşıklık': 'Âşıklar saz ve söz yoluyla anlatıları kuşaklara taşır.',
  Gurbet: 'Yurttan uzakta olma. Sıla, memlekete duyulan özlemle ilişkilidir.',
  Hızır: 'Darda kalanlara yardım eden olağanüstü yardımcı. Laleli Dağı’nda Kerem ve Sofu’ya yardım eder.',
  'Nazım-nesir': 'Halk hikâyesinde şiir ile düzyazının birlikte kullanılması.',
  'Çevre': 'İşlemeli mendil veya örtü. Köylü kızların çevresi, keşişin izini gösterir.',
  'Koşma': 'Genellikle 11’li hece ölçüsüyle söylenir. Tek dize, nazım biçimini kesinleştirmez.',
  'Semai': 'Genellikle 8’li hece ölçüsüyle söylenir. Tek dize, nazım biçimini kesinleştirmez.',
  'Yardımcı karakter': 'Kahramanın yolculuğuna veya anlaşmazlığın çözümüne katkıda bulunan kişi. Sofu ve Hasene Hanım bu işlevle ilişkilidir.',
  Vuslat: 'Kavuşma. Halep Paşası, Kerem ile Aslı’nın evlenmesine yardımcı olur.',
  'Sözlü kültür': 'Halk hikâyeleri anlatıcılar aracılığıyla kuşaktan kuşağa aktarılır ve farklı anlatımlara dönüşebilir. Dijital oyun da kültürel mirasın tanıtılmasına katkı sağlayabilir.',
  'Trajik son': 'Kaynak anlatı trajik biçimde biter. Geleneksel son başarısızlık olarak puanlanmaz.',
  'Verilen Söz': 'İki kadın, paylaştıkları elmanın ardından çocukları olursa evlendirme sözü verir.',
  'Final ipucu': 'Geleneksel son her zaman açıktır. Alternatif kavuşma için final bulmacası ve toplam 30 Hikmet gerekir; alternatif son oyuna özgü kurgudur.',
  'Yol ipucu': 'Öne çıkan duraklar: İsfahan, Zengi, Laleli Dağı, Erzurum, Kayseri, Halep. Bu tam tarihî rota değildir.',
};
for (const scenes of Object.values(routes)) for (const scene of scenes) glossary[scene.card] = scene.cardText;
for (const item of shopItems) glossary[item.culture] = item.description;
