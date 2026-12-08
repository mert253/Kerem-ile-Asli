import { useState } from 'react';
import { BookOpen, Check, Music2, ShoppingBag } from 'lucide-react';
import { useGame } from '../core/store';
import { basicCards, glossary } from '../data/glossary';
import { shopItems } from '../data/shop';
import { cardDetails } from '../data/cardDetails';
import { playEpilogue } from '../core/audio';
import { CulturalCollection, InstrumentWorkshop, UnlockedMemories } from './LearningSystems';

const button = 'flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#ad9569] px-4 py-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a1f2b] hover:bg-[#c8a24a18] disabled:cursor-not-allowed disabled:bg-[#ded5c3] disabled:text-[#62583f]';
export function Codex() {
  const game = useGame(); const [selected, setSelected] = useState(game.cards[0] || '');
  return <div className={`${game.equipped.includes('frame') ? 'rounded-xl border-2 border-[#a57c2e] p-4 ring-1 ring-inset ring-[#c8a24a]' : ''} ${game.equipped.includes('kilim') ? 'bg-[repeating-linear-gradient(45deg,#c8a24a0d_0px,#c8a24a0d_8px,transparent_8px,transparent_16px)]' : ''}`}>
    <p className="mb-5 text-sm text-[#68583e]">{game.cards.length} kart · {basicCards.filter(card => game.cards.includes(card)).length}/{basicCards.length} temel kart · Yerel koleksiyon</p>
    {!game.cards.length ? <div className="py-8 text-center"><BookOpen className="mx-auto mb-4 h-12 w-12 text-[#80704b]" /><p className="text-base leading-7">Hikâyedeki bilgi kartları burada birikir. İlk görevi tamamlayarak başla.</p></div> : <div className="grid gap-5 md:grid-cols-[1fr_1.4fr]">
      <div className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">{game.cards.map(card => <button key={card} aria-pressed={selected === card} className={`${button} justify-start text-left ${selected === card ? 'border-[#3e7c4f] bg-[#3e7c4f12]' : ''}`} onClick={() => setSelected(card)}><BookOpen className="h-4 w-4 shrink-0" />{card === 'elma-motifi' ? 'Elma motifi' : card}</button>)}</div>
      <article className="rounded-lg border border-[#93a783] bg-[#3e7c4f0a] p-5"><p className="text-xs tracking-wider text-[#3e7c4f]">EDEBİYAT VE KÜLTÜR KARTI</p><h3 className="my-4 text-2xl">{selected === 'elma-motifi' ? 'Elma motifi' : selected}</h3><p className="text-base leading-8">{cardDetails[selected]?.definition || glossary[selected] || (selected.includes('ezgisi') ? 'Bu kayıt, senaryodaki saz ve ezgi etkinliğinde açıldı. Çalan ezgi oyun için sentezlenmiştir; tarihî ezgi iddiası taşımaz.' : 'Bu hatıra, seçtiğin yol ve tamamladığın kültür göreviyle koleksiyonuna eklendi.')}</p>{cardDetails[selected] && <div className="mt-4 space-y-3 text-sm leading-7"><p><strong>Hikâye bağlantısı: </strong>{cardDetails[selected].story}</p><p><strong>Örnek: </strong>{cardDetails[selected].example}</p><p><strong>Kaynak: </strong>{cardDetails[selected].source}</p></div>}{selected.includes('ezgisi') && <button className={`${button} mt-5 w-full`} onClick={playEpilogue}><Music2 className="h-4 w-4" />Ezgi Dinle</button>}<p className="mt-6 border-t border-[#a9b39a] pt-4 text-xs leading-6 text-[#5c684f]">Kaynak: “Kül ve Deyiş — Tam Oyun Senaryosu”; MEB 10. sınıf Türk Dili ve Edebiyatı, s. 192–194 temelli uyarlama. Bilgi ve görseller öğretmen incelemesine açıktır.</p></article>
    </div>}
    <UnlockedMemories />
    <CulturalCollection />
  </div>;
}
export function Shop() {
  const game = useGame();
  return <div>
    <div className="mb-5 flex items-center gap-3 border-b border-[#c7b693] pb-4"><ShoppingBag className="h-6 w-6 shrink-0 text-[#806529]" /><p className="text-sm">{game.hikmet} Hikmet · {game.sevda} Sevda<br /><span className="text-[#68583f]">Toplam kazanılan: {game.totalHikmet} H · {game.totalSevda} S</span></p></div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{shopItems.map(item => {
      const owned = game.owned.includes(item.id); const equipped = game.equipped.includes(item.id);
      const balance = item.currency === 'H' ? game.hikmet : game.sevda;
      const canEquip = item.character === 'both' || item.character === game.character;
      const avatarLabel = item.character === 'asli' ? 'Aslı için' : item.character === 'kerem' ? 'Kerem için' : 'İki karakter için';
      return <article key={item.id} className="flex flex-col rounded-lg border border-[#bca77f] p-4"><ShoppingBag className="mb-3 h-7 w-7 text-[#7a1f2b]" /><h3 className="text-lg">{item.name}</h3><p className="mt-1 text-xs font-bold text-[#7a1f2b]">{avatarLabel}</p><p className="mb-4 mt-2 flex-1 text-sm leading-6 text-[#66583e]">{item.description}</p><p className="mb-3 text-sm">{owned ? 'Koleksiyonunda' : `${item.price} ${item.currency === 'H' ? 'Hikmet' : 'Sevda'}`}</p>{owned ? <button disabled={!canEquip} aria-pressed={canEquip && equipped} className={button} onClick={() => game.equip(item.id)}>{canEquip && equipped && <Check className="h-4 w-4" />}{!canEquip ? `${avatarLabel} · Diğer rotada kullan` : equipped ? 'Seçili · Çıkar' : 'Görünümü Kullan'}</button> : <button disabled={balance < item.price} className={button} onClick={() => game.purchase(item.id)}>{balance < item.price ? `${item.price - balance} ${item.currency === 'H' ? 'Hikmet' : 'Sevda'} daha gerekir` : 'Satın Al'}</button>}</article>;
    })}</div><InstrumentWorkshop /><p className="mt-5 text-sm leading-7 text-[#67583f]">Gerçek para yoktur. Alışveriş toplam kazanılan puanı ve final kilitlerini düşürmez. Görünümler bu tarayıcıda saklanır; tarihî kıyafetler ayrıca kaynak incelemesi gerektirir.</p>
  </div>;
}
