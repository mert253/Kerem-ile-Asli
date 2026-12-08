export const opening = [
  {
    speaker: 'Âşık',
    text: 'Vaktiyle İsfahan’da adaletli bir şah yaşardı. Şahın da hazinedarı keşişin de çocuğu yoktu. Gönüllerindeki üzüntüyü gidermek için köşklerle süslü bir bahçe kurdular. Bir ihtiyar, bahçede gezen iki kadına elma ve ayva fidanları verdi. Şahın eşi elmayı, keşişin eşi ayvayı dikti. Yıllar geçti, fidanlar meyve vermedi. Bir gece şahın eşi rüyasında ihtiyarı gördü; elma fidanının meyve verdiğini ve dileğinin gerçekleşeceğini öğrendi. Sabah haberi keşişin eşine ulaştırdı.',
  },
  { speaker: 'Anlatıcı', text: 'Tek elma ikiye bölünür; iki kadın paylaşır ve çocukları olursa evlendirme sözü verir.' },
  { speaker: 'Anlatıcı', text: 'Ahmet Mirza ve Kara Sultan doğar. Yıllar geçer.' },
  { speaker: 'Anlatıcı', text: 'Keşiş, din farklılığı nedeniyle sözünden döner, kızının öldüğü yönünde yanlış haber yayar ve ailesiyle Zengi’ye taşınır.' },
];

export const objectives = [
  { id: 'saplings', title: 'İhtiyarı bul, fidanları al', detail: 'Bahçenin kuzeyindeki elma ağacına git.', position: [0, 0, -65] as [number, number, number], name: 'İhtiyar', action: 'Elma ve ayva fidanlarını al', kind: 'talk' },
  { id: 'apple', title: 'Elma fidanını şahın eşine götür', detail: 'Batı köşkünün terasını ziyaret et.', position: [-43, 0, -6] as [number, number, number], name: 'Şahın eşi', action: 'Elma fidanını ver', kind: 'give' },
  { id: 'quince', title: 'Ayva fidanını keşişin eşine götür', detail: 'Doğu çeşmesinin yanına git.', position: [44, 0, -5] as [number, number, number], name: 'Keşişin eşi', action: 'Ayva fidanını ver', kind: 'give' },
];

export const regions = [
  { name: 'İsfahan', x: -800, z: -450, subtitle: 'Şah Sarayı ve Saray Bahçesi' },
  { name: 'Zengi', x: -350, z: -300, subtitle: 'Bahçe ve Köy' },
  { name: 'Laleli Dağı', x: 250, z: -450, subtitle: 'Karlı yamaçlar' },
  { name: 'Gurbet Yolları', x: 100, z: 20, subtitle: 'Kervan yolu' },
  { name: 'Erzurum', x: 500, z: -200, subtitle: 'Konak ve avlu' },
  { name: 'Kayseri', x: 600, z: 250, subtitle: 'Çarşı ve konak' },
  { name: 'Halep', x: 900, z: 500, subtitle: 'Düğün meydanı' },
];
