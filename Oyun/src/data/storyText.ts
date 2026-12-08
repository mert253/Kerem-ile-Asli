export type Line = { speaker: string; text: string };
const lines = (entries: [string, string][]): Line[] => entries.map(([speaker, text]) => ({ speaker, text }));

// Dialogue and inner voices transcribed verbatim from the supplied scenario.
export const storyText = {
  asli1: {
    dialogue: lines([
      ['Ahmet Mirza', 'Sofu, rüyamda gördüğüm bahçe sanki burasıydı.'],
      ['Sofu', 'Belki de aradığın cevap bu bahçede saklıdır.'],
      ['Kara Sultan', 'Siz kimsiniz? Bu bahçeye nereden geldiniz?'],
      ['Ahmet Mirza', 'İsfahan’dan geldik. Söyler misin, senin aslın nedir?'],
      ['Kara Sultan', 'Kerem eyle, önce sen kendini tanıt.'],
      ['Ahmet Mirza', 'Öyleyse bugünden sonra senin adın Aslı, benim adım Kerem olsun.'],
    ]),
    inner: 'Bir insanın adı değiştiğinde hikâyesi de değişir mi? Bugün duyduğum bu iki kelimeyi unutmayacağım.',
  },
  asli2: {
    dialogue: lines([
      ['Keşiş', 'Şahın isteğine karşı gelmek kolay değil. Fakat bu evliliğe razı değilim.'],
      ['Anne', 'Yıllar önce verdiğimiz sözü ne yapacağız?'],
      ['Keşiş', 'Şahtan biraz mühlet isteyeceğiz. Hazırlıklarımızı tamamlayıp buradan ayrılacağız.'],
      ['Aslı', 'Neden geçmişte verdiğiniz sözden dönüyorsunuz?'],
      ['Keşiş', 'Bu konuda kararımı verdim kızım.'],
    ]),
    inner: 'Demek yıllar önce verilen bir söz varmış. Şimdi o söz, iki ailenin arasındaki anlaşmazlığın sebebi olmuş.',
  },
  asli3: {
    dialogue: lines([
      ['Anne', 'Yolumuz uzun kızım. Bir müddet başka diyarlarda yaşayacağız.'],
      ['Aslı', 'Her gittiğimiz yerde ardımızda başka bir hatıra bırakıyoruz.'],
      ['Anne', 'Gurbetin ne olduğunu insan yurdundan ayrılınca anlarmış.'],
    ]),
    inner: 'Bir yerden ayrılmak yalnızca yolları değiştirmek değilmiş. İnsan bazen hatıralarını da yanında taşırmış.',
  },
  asli4: {
    dialogue: lines([
      ['Anne', 'Bugün dükkâna İsfahan’dan gelen bir delikanlı uğradı. Sonradan onun Kerem olduğunu öğrendim.'],
      ['Aslı', 'Kerem burada mı? Bunca yolu Kayseri’ye kadar mı gelmiş?'],
      ['Anne', 'Baban da geldiğini öğrendi. Şimdi mesele Kayseri beyine kadar ulaşmış.'],
      ['Hasene Hanım', 'Bu meselenin gerçeğini öğrenmeden hüküm vermek doğru olmaz. Kardeşimle birlikte iki tarafı da dinleyeceğiz.'],
    ]),
    inner: 'Belki de yaşananları doğru şekilde anlatmak, bu anlaşmazlığın çözülmesine yardımcı olabilir.',
  },
  asli5: {
    dialogue: lines([
      ['Keşiş', 'Halep’te yeni bir hayat kuracağız. Düğün hazırlıkları tamamlanmak üzere.'],
      ['Aslı', 'Bunca yolculuktan sonra yine benim adıma mı karar verilecek?'],
      ['Görevli', 'Paşamız iki tarafın da durumunu öğrenmiştir. Verilen karar Kerem ile Aslı’nın evlenmesi yönündedir.'],
    ]),
    inner: 'İsfahan’da başlayan hikâyemiz Halep’e kadar ulaştı. Şimdi geçmişte verilen söz yeniden hatırlanıyor.',
  },
  asli6: {
    dialogue: lines([
      ['Aslı', 'Bu elbiseyi babam hazırlatmış. Üzerindeki düğmelerde anlaşılmayan bir özellik var.'],
      ['Kerem', 'Her çözülen düğme yeniden kapanıyor. Bu da yolculuğumuzdaki son engel olmalı.'],
    ]),
    inner: 'Bunca olaydan sonra hikâyenin son sayfasına geldik. Acaba anlatılan kader değiştirilebilir mi?',
  },
  kerem1: {
    dialogue: lines([
      ['Ahmet Mirza', 'Sofu, bu gece öyle bir rüya gördüm ki sanki yıllardır bilmediğim bir hikâyenin kapısı açıldı.'],
      ['Sofu', 'Ne gördün Mirza Bey?'],
      ['Ahmet Mirza', 'Bir bahçe, bir kâse ve daha önce hiç karşılaşmadığım bir kız.'],
      ['Sofu', 'Belki yolculuğumuzda bu rüyanın anlamını öğreniriz.'],
    ]),
    inner: 'Rüyamda gördüğüm yüz şimdi karşımda. Demek bazı hikâyeler bir rüyayla başlarmış.',
  },
  kerem2: {
    dialogue: lines([
      ['Şah', 'Yıllar önce iki aile arasında bir söz verilmişti. Şimdi o sözün gereğini konuşmanın vakti geldi.'],
      ['Keşiş', 'Şahım, bize hazırlıklarımızı tamamlamak için biraz mühlet veriniz.'],
      ['Şah', 'Öyle olsun.'],
      ['Sofu', 'Mirza Bey, keşiş ailesiyle birlikte Zengi’den ayrılmış.'],
      ['Kerem', 'Nereye gittiklerini bilen biri var mı?'],
      ['Sofu', 'Yolculara ve kervancılara sorabiliriz. Yalnız değilsin, birlikte arayacağız.'],
    ]),
    inner: 'İsfahan’da başlayan bu hikâye artık başka diyarlara uzanacak. Her yolun bize öğreteceği bir şey olmalı.',
  },
  kerem3: {
    dialogue: lines([
      ['Kerem', 'Sofu, burada konaklayan yolculara keşişi soralım.'],
      ['Sofu', 'Her yolcunun bildiği başka bir haber olabilir.'],
      ['Köylü kız', 'Bu işlemeli kumaşın bir benzeri bizde de var.'],
      ['Kerem', 'Nereden aldığınızı hatırlıyor musunuz?'],
      ['Köylü kız', 'Buradan geçen bir keşiş satmıştı.'],
      ['Sofu', 'Demek doğru yönde ilerliyoruz.'],
      ['Sofu', 'Hava açılmadı Mirza Bey. Bir müddet burada beklemeliyiz.'],
      ['Kerem', 'Öyleyse sözümüzü sazımıza bırakalım.'],
      ['Derviş', 'Ey yolcular, bu dağ başında ne ararsınız?'],
      ['Kerem', 'Erzurum’a ulaşmak istiyoruz.'],
      ['Derviş', 'Gelin, sizi gideceğiniz yere ulaştırayım.'],
    ]),
    inner: 'Dağlar, yollar ve gurbet… İnsan bazen anlatamadığını sazın tellerinde buluyor.',
  },
  kerem4: {
    dialogue: lines([
      ['Sofu', 'Mirza Bey, keşiş burada olduğunu öğrenmiş.'],
      ['Kerem', 'Öyleyse yaşananları Kayseri beyine anlatmalıyız.'],
      ['Hasene Hanım', 'Senin hakkında farklı şeyler söylendiğini duydum. Gerçeği kendi ağzından dinlemek isterim.'],
      ['Kerem', 'İsfahan’da başlayan bir sözün peşinden geldim. Yaşananları başından itibaren anlatabilirim.'],
    ]),
    inner: 'Yolları aşmak yetmedi. Şimdi yaşananları doğru sözlerle anlatabilmek gerekiyor.',
  },
  kerem5: {
    dialogue: lines([
      ['Halep Paşası', 'Sizi tanıdım Mirza Bey. Vaktiyle İsfahan’da hizmetinizde bulunmuştum. Sizi buralara getiren nedir?'],
      ['Kerem', 'İsfahan’dan ayrıldığımız günden bu yana birçok şehir gezdik. Şimdi yaşanan anlaşmazlığın çözülmesini istiyoruz.'],
      ['Halep Paşası', 'Öyleyse meseleyi öğrenip gerekeni yapalım.'],
      ['Sofu', 'Bunca yolculuktan sonra bir tanıdığa rastlamak ne büyük kolaylık.'],
    ]),
    inner: 'İsfahan’dan Halep’e uzanan yolların sonunda geçmişten bir tanıdıkla karşılaştık.',
  },
  kerem6: {
    dialogue: lines([
      ['Kerem', 'Bu elbisenin düğmeleri her çözüldüğünde yeniden kapanıyor.'],
      ['Aslı', 'Belki de bu, hikâyemizin son düğümüdür.'],
    ]),
    inner: 'Bir rüyayla başlayan yolculuğun sonuna geldik. Şimdi anlatılacak son bir hikâye kaldı.',
  },
};

export const closing: Line = {
  speaker: 'Ahmet Mirza — Kerem',
  text: 'İsfahan’da bir elmayla başlayan hikâyeyi dinledin. Zengi’nin bahçelerini, Laleli Dağı’nın türkülerini, Kayseri ve Halep’in yollarını öğrendin. Ben Ahmet Mirza; halkın dilinde Kerem diye anıldım. Bu hikâye nice anlatıcının sazında ve sözünde yeniden hayat buldu. Bir hikâye anlatıldıkça unutulmaz.',
};
