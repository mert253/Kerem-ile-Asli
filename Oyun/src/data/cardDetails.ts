import { glossary } from './glossary';
const links: Record<string, [string,string]> = {
  'Yol ipucu': ['Sofu ile haritayı incelemek, Kerem’in bir sonraki arayışına hazırlık sağlar.', 'Gurbet Yolları’nda kervancı ve yolcuları dinle, yol ipucunu ve köylü kızın çevresini incele; Laleli Dağı, Hızır ve Erzurum konağıyla rota sürer.'],
  'Final ipucu': ['Halep’teki hazırlık veya yolculuk değerlendirmesi, büyülü elbisenin son bulmacasına hazırlıktır.', 'Geleneksel son her zaman açık. Altı eşleştirmeyi tamamla ve 30 toplam Hikmet kazanırsan oyuna özgü alternatif kavuşma açılır; harcamalar bu toplamı düşürmez.'],
  'elma-motifi': ['İki kadın elmayı paylaşır ve doğacak çocukları için söz verir.', 'Bir meyvenin doğuş ve aile sözüyle birlikte anılması bir motif örneğidir.'],
  'Olağanüstü doğuş': ['Ahmet Mirza ile Kara Sultan’ın doğuşu, fidanlar ve elmayla ilişkilendirilir.', 'Doğuşun sıradan bir olay yerine sembolik ve olağanüstü olaylarla anlatılması.'],
  Mahlas: ['Zengi bahçesinde Ahmet Mirza Kerem, Kara Sultan Aslı adını benimser.', 'Bir şairin eserinde gerçek adı yerine kullandığı takma ad.'],
  Bade: ['Kerem, rüyasında Kara Sultan’ın sunduğu kâseyi görür.', 'Rüyada sunulan sembolik içeceğin saz ve şiir yeteneğiyle ilişkilendirilmesi.'],
  'Âşıklık': ['Kerem yolculuğunu saz ve sözle anlatır; açılıştaki âşık anlatıcı sözlü kültürü temsil eder.', 'Bir anlatıcının saz eşliğinde hikâye veya şiir söylemesi.'],
  Gurbet: ['Aslı ve Kerem, doğdukları yerden uzakta farklı diyarlara yolculuk eder.', '“Gurbet elde günler geçer” dizesinde yurttan uzakta olma duygusu işlenir.'],
  Hızır: ['Laleli Dağı’ndaki derviş, Kerem ve Sofu’yu Erzurum’a ulaştırır.', 'Darda kalan kahramana olağanüstü bir yardımcının yetişmesi.'],
  'Nazım-nesir': ['Yolculuğun konuşma ve anlatım bölümleri arasında Kerem sazıyla şiir söyler.', 'Düzyazıyla anlatılan olayın ardından dört dizelik bir şiirin gelmesi.'],
  'Çevre': ['Köylü kızlar benzer çevreyi bir keşişten aldıklarını söyleyerek iz gösterir.', 'İşlemeli bir mendil veya örtü; oyuna özgü bırakılan mendille aynı kaynak olayı değildir.'],
  'Koşma': ['Kayseri bulmacasında 11 heceli dize, koşmanın yaygın ölçüsüyle ilişkilendirilir.', '“Uzak diyarlarda kaldı izlerim” 11 hecedir; tek dize tek başına şiir biçimini kanıtlamaz.'],
  'Semai': ['Kayseri bulmacasında 8 heceli dize, semainin yaygın ölçüsüyle ilişkilendirilir.', '“Gurbet elde günler geçer” 8 hecedir; tek dize tek başına şiir biçimini kanıtlamaz.'],
  'Yardımcı karakter': ['Sofu yoldaşlık eder; Hasene Hanım ile Halep Paşası çözümde etkili olur.', 'Ana kahramanın amacına ulaşmasına yardım eden yoldaş veya devlet adamı.'],
  Vuslat: ['Halep’te iki kahramanın evlenmesine yardımcı olunur.', 'Uzun ayrılıktan sonra kavuşma, vuslat kavramıyla anlatılır.'],
  'Sözlü kültür': ['Açılış ve kapanıştaki âşık, hikâyenin anlatıcıdan anlatıcıya taşınmasını temsil eder.', 'Bir halk hikâyesinin farklı anlatıcılardan dinlenmesi ve yeni anlatımlarla yaşaması.'],
  'Trajik son': ['Geleneksel finalde kaynak hikâyenin trajik sonucu sembolik olarak anlatılır.', 'Geleneksel son, bir oyun başarısızlığı değildir; alternatif kavuşma ise oyuna özgü kurgudur.'],
};
export const cardDetails = Object.fromEntries(Object.entries(links).map(([id,[story,example]]) => [id, {
  definition: glossary[id], story, example,
  source: 'Kül ve Deyiş — Tam Oyun Senaryosu, bölümler 3–6 ve 9; senaryoda belirtilen MEB 10. sınıf Türk Dili ve Edebiyatı s.192–194 temelli uyarlama.',
}]));
