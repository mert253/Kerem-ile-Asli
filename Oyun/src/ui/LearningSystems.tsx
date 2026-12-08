import { useEffect, useRef, useState } from 'react';
import { useGame, hintKey } from '../core/store';
import { collectionOffers, defaultSazStyle, dialogueUnlocks, hintPrices, notebookLines, notebookThemes, preTestQuestions, syllableCount, type HintKind, type SazStyle } from '../data/learning';
import { testQuestions } from '../data/puzzles';
import regionMusic from '../data/regionMusic.json';
import { regions } from '../data/dialogues';
import { Dialog } from './Dialog';

const button = 'min-h-11 rounded-lg border border-[#a38b5d] px-4 py-3 text-sm leading-6 hover:bg-[#c8a24a22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a1f2b] disabled:cursor-not-allowed disabled:opacity-50';
const primary = `${button} bg-[#7a1f2b] text-[#fff1d7] hover:bg-[#4a0f19]`;

export function AssessmentSummary() {
  const pre = useGame(s => s.preTestScore), post = useGame(s => s.testScore);
  return <div className="my-5 rounded-lg border border-[#b49a64] p-4 text-sm leading-7">
    <h3 className="mb-2 text-lg">Öğrenme yolculuğun</h3>
    <p>Ön test: {pre === null ? 'İsteğe bağlı test yapılmadı' : `${pre}/6`} · Son test: {post === null ? 'Henüz yapılmadı' : `${post}/6`}</p>
    {pre !== null && post !== null && <p>Değişim: {post - pre > 0 ? '+' : ''}{post - pre} doğru yanıt. Bu, oyun içi örnek değerlendirmedir; bilimsel başarı ölçümü değildir.</p>}
  </div>;
}

export function Assessment({ mode, onClose }: { mode: 'pre' | 'post'; onClose: () => void }) {
  const game = useGame();
  const [begun, setBegun] = useState(mode === 'post');
  const [index, setIndex] = useState(0), [score, setScore] = useState(0), [answer, setAnswer] = useState('');
  const questions = mode === 'pre' ? preTestQuestions : testQuestions;
  const question = questions[index];
  return <Dialog title={mode === 'pre' ? 'Yolculuktan önce' : 'Halk edebiyatı son testi'} eyebrow="İSTEĞE BAĞLI · 6 SORULUK EĞİTSEL DEĞERLENDİRME" onClose={onClose} wide>
    {!begun ? <div className="space-y-5"><p className="text-base leading-8">Hikâyeye başlamadan önce bildiklerini görmek ister misin? Son testte aynı kazanımları benzer zorlukta yeniden değerlendirebilirsin. Sonuç hikâyeyi, puanları veya final seçeneklerini etkilemez.</p><p className="text-sm leading-7">Örnek sorular öğretmen incelemesine açıktır. Sonuçlar yalnızca bu tarayıcıda tutulur; araştırma verisi gönderilmez.</p><div className="flex flex-wrap gap-3"><button className={primary} onClick={() => setBegun(true)}>Ön Teste Başla</button><button className={button} onClick={onClose}>Testi Atla · Karakter Seç</button></div></div> : index < questions.length ? <div className="space-y-5">
      <p className="text-sm">{index + 1}/{questions.length}</p><h3 className="text-xl leading-8">{question.prompt}</h3>
      <div className="grid gap-3">{question.options.map((_, i) => question.options[(i + index) % question.options.length]).map(option => <button key={option} disabled={!!answer} aria-pressed={answer === option} className={`${button} text-left ${answer === option ? 'border-[#7a1f2b] bg-[#7a1f2b11]' : ''}`} onClick={() => { setAnswer(option); if (option === question.answer) setScore(value => value + 1); }}>{option}</button>)}</div>
      {answer && <><p role="status" className="text-sm leading-7">{mode === 'post' ? `${answer === question.answer ? 'Doğru.' : `Doğru yanıt: ${question.answer}.`} ${question.explanation}` : 'Yanıtın kaydedildi. Açıklamaları son testte görebilirsin.'}</p><button className={primary} onClick={() => { if (index + 1 === questions.length) { if (mode === 'pre') game.savePreTest(score); else game.saveTest(score); } setIndex(index + 1); setAnswer(''); }}>{index + 1 === questions.length ? 'Değerlendirmeyi Tamamla' : 'Sonraki Soru'}</button></>}
    </div> : <div className="space-y-5"><p className="text-center text-5xl">{score}/{questions.length}</p><AssessmentSummary /><p className="text-sm leading-7">Sonuç bu tarayıcıya kaydedildi. Test bilimsel geçerlik iddiası taşımaz ve oyun ödüllerini değiştirmez.</p><button className={`${primary} w-full`} onClick={onClose}>{mode === 'pre' ? 'Karakter Seçimine Geç' : 'Sonuçlara Dön'}</button></div>}
  </Dialog>;
}

export function PaidHints({ questionIndex = 0, definition, companion, onEliminate }: { questionIndex?: number; definition: string; companion: string; onEliminate?: () => void }) {
  const game = useGame();
  const applied = useRef('');
  const elimination = hintKey(game, 'eliminate', questionIndex);
  const boughtElimination = game.hintPurchases.includes(elimination);
  useEffect(() => { if (boughtElimination && onEliminate && applied.current !== elimination) { applied.current = elimination; onEliminate(); } }, [boughtElimination, elimination, onEliminate]);
  const labels = { eliminate: 'İki yanlış şıkkı ele', definition: 'Tanımı tekrar göster', companion: 'Yoldaşın açıklaması' };
  const kinds: HintKind[] = onEliminate ? ['eliminate','definition','companion'] : ['definition','companion'];
  return <aside className="space-y-3 rounded-lg border border-[#c0ab82] bg-[#c8a24a0a] p-3">
    <p className="text-sm font-bold">İsteğe bağlı ipuçları · {game.hikmet} H / {game.sevda} S</p>
    <div className="flex flex-wrap gap-2">{kinds.map(kind => {
      const price = hintPrices[kind], purchased = game.hintPurchases.includes(hintKey(game, kind, questionIndex));
      const affordable = game.hikmet >= price.h && game.sevda >= price.s;
      return <button key={kind} disabled={purchased || !affordable} className={button} onClick={() => game.purchaseHint(kind, questionIndex)}>{labels[kind]} · {purchased ? 'Açıldı' : `${price.h || price.s} ${price.h ? 'Hikmet' : 'Sevda'}`}</button>;
    })}</div>
    {game.hintPurchases.includes(hintKey(game,'definition',questionIndex)) && <p role="status" className="text-sm leading-7"><strong>Kavram: </strong>{definition}</p>}
    {game.hintPurchases.includes(hintKey(game,'companion',questionIndex)) && <p role="status" className="text-sm leading-7"><strong>Yoldaşın: </strong>{companion}</p>}
    <p className="text-xs leading-6">Puanın yoksa ücretsiz yeniden deneyebilirsin. Aynı soruda aynı ipucu yalnızca bir kez ücretlendirilir; toplam kazanılan puanın azalmaz.</p>
  </aside>;
}

export function MastersCouncil() {
  const game = useGame(), [feedback, setFeedback] = useState('');
  const earned = game.owned.includes('usta-sazi');
  if (earned) return <div className="space-y-3 rounded-lg border border-[#9e813e] p-4"><h3 className="text-xl">Ustaların sazı koleksiyonunda</h3><p className="text-sm leading-7">Gurbeti dayanışmayla karşılayan dörtlüğü seçtin. Özel saz görünümü, +5 Hikmet ve +5 Sevda bir kez kazanıldı. Sazı Âşığın Heybesi’nden takıp kişiselleştirebilirsin.</p></div>;
  return <div className="space-y-4 rounded-lg border border-[#9e813e] p-4"><h3 className="text-xl">Ustaların Meclisi · Karşılıklı söz</h3><p className="text-sm leading-7">Usta, “Gurbet elde sözüm kaldı; yol arkadaşlığına ne dersin?” diye soruyor. Gurbet ve dayanışma temasını sürdüren dörtlüğü seç. Bu etkinlik oyun için yazılmış bir uyarlamadır.</p>
    {[
      'Gurbet elde bir yolum var / Yol üstünde hatıram var / Dost yolunda çiçek açar / Her türkünün bir izi var',
      'Yalnız sayı söyleyelim / Ne yol ne de dost bilelim / Geçmiş sözü görmeyelim / Bu konuyu değiştirelim',
      'Bütün yollar bitti derim / Ne dost ne de söz isterim / Her anlatı aynı sanır / Hatırayı terk ederim',
    ].map((poem,index) => <button key={poem} className={`${button} block w-full whitespace-pre-line text-left`} onClick={() => { if (game.completeCouncil(index)) setFeedback('Uygun karşılık! Ustaların sazını ve atışma ödülünü kazandın.'); else setFeedback(index === 0 ? 'Meclis, Kerem’in Halep sahnesi sonunda 25 toplam Sevda ile açılır.' : 'Ustanın gurbet ve dostluk temasını koruyan karşılığı ara. Ücretsiz yeniden deneyebilirsin.'); }}>{poem.split(' / ').join('\n')}</button>)}
    {feedback && <p role="status" className="text-sm leading-7">{feedback}</p>}
  </div>;
}

export function Notebook() {
  const game = useGame(), [draft,setDraft] = useState([...game.notebook]), [saved,setSaved] = useState(false);
  return <div className="space-y-5"><p className="text-sm leading-7">Doğa, gurbet, dostluk ve kültür temalarından dört dize seç. Bütün seçenekler sekiz hecelidir ve dize sonlarında “ar” ortak sesini taşır. Bu tek başına bir nazım biçimini kanıtlamaz; dizeler oyun için özgün yazılmıştır.</p>
    {notebookLines.map((choices,row) => <label key={row} className="block text-sm">{row+1}. dize<select aria-label={`${row+1}. dize`} className="mt-2 min-h-12 w-full rounded border border-[#ae966b] bg-[#fff8e8] px-3 text-[#30291e]" value={draft[row]} onChange={e => {setDraft(draft.map((value,index) => index === row ? Number(e.target.value) : value));setSaved(false);}}>{choices.map((line,index) => <option key={line} value={index}>{notebookThemes[index]} · {line}</option>)}</select></label>)}
    <article className="rounded-lg border border-[#ad9569] bg-[#fff7e3] p-5 text-[#30291e]"><h3 className="mb-4 text-xl">Benim dörtlüğüm</h3>{draft.map((value,row) => <p key={row} className="text-base leading-9">{notebookLines[row][value]} <span className="text-xs text-[#796443]">({syllableCount(notebookLines[row][value])} hece)</span></p>)}</article>
    <button className={primary} onClick={() => {game.saveNotebook(draft);setSaved(true);}}>Dörtlüğü Defterime Kaydet</button>{saved && <p role="status" className="text-sm">Dörtlüğün bu tarayıcıya kaydedildi. Sonraki oynanışlarda da defterinde kalır.</p>}
    {game.keremMemories.length > 0 && <div className="rounded-lg border border-[#b49a64] p-4"><h3 className="mb-2 text-xl">Kerem’den kalan kültür hatıraları</h3><p className="text-sm leading-7">{game.keremMemories.map(id => ({ saz: 'Saraydaki saz', map: 'Yol haritası', bag: 'Yolculuk çantası' })[id as 'saz'|'map'|'bag']).join(' · ')}. {game.character === 'asli' ? 'Kerem’in keşifleri bu Aslı rotasında ek hatıra açtı.' : 'Bu keşiflerin sonraki Aslı oynanışına ek hatıra bırakacak.'} Bu, oyuna özgü Kader Aktarımıdır.</p></div>}
    <UnlockedMemories />
  </div>;
}

export function UnlockedMemories() {
  const game = useGame();
  const descriptions: Record<string,string> = {
    'Gizli Hatıra Mektubu':'Elma ve iki aile arasında verilen söz, geçmişteki anlaşmayı simgeler. İlk taşınma ile nişan sonrası ayrılış farklı olaylardır.',
    'Sofu anlatısı':'Sofu, gurbet yolunda haberleri birleştiren sadık yoldaştır. Yurt özlemi, halk şiirinde sık işlenen bir temadır.',
    'Geçmişin Tanığı':'Hasene Hanım ve Kayseri beyi iki tarafı dinleyerek gerçeği araştırır; yardımcı kişiler olayın çözümünde etkilidir.',
    'Ozanın Öğüdü':'Şiirin ölçüsünü düşünürken heceleri say. Koşma genellikle 11’li, semai genellikle 8’lidir; tek dize kesin biçim kanıtı değildir. Bu öğüt şiir sorularında bir yanlış seçeneği eler.',
    'Özel şiir performansı':'Gurbet elde günler geçer: 8 hece. Uzak diyarlarda kaldı izlerim: 11 hece. Saz ve söz aynı duyguyu farklı yollardan taşır.',
    'Ustaların Meclisi':'Meclis, Kerem’in Halep sahnesi sonunda karşılıklı dörtlük seçme etkinliği olarak açılır. Ödül satın alınmaz; uygun karşılıkla kazanılır.',
    'Anlatıcının hatırası':'Aynı halk hikâyesi farklı anlatıcıların dilinde değişebilir. İki rota ve bütün temel kartlar tamamlandığında sözlü anlatım varyantlarına ilişkin genişletilmiş hatıra açılır.',
  };
  return <section className="space-y-3 border-t border-[#baa57d] pt-5"><h3 className="text-xl">Hatıra ve ek konuşmalar</h3><p className="text-sm leading-6">Eşikler toplam kazanılan puana bakar; bu konuşmaları açmak bakiyeden düşmez.</p>{Object.entries(dialogueUnlocks).map(([title,unlock]) => {
    const eligible = game.totalHikmet >= (unlock.h || 0) && game.totalSevda >= (unlock.s || 0), open = game.unlockedDialogues.includes(title);
    return <article key={title} className="rounded border border-[#b9a27b] p-3"><button className={`${button} w-full text-left`} disabled={!eligible} onClick={() => game.unlockDialogue(title)}>{title} · {open ? 'Açıldı' : `${unlock.h || unlock.s} toplam ${unlock.h ? 'Hikmet' : 'Sevda'}`}</button>{open && <p className="mt-3 text-sm leading-7">{descriptions[title]}</p>}</article>;
  })}</section>;
}

export function InstrumentWorkshop() {
  const game = useGame();
  const available = game.owned.includes('saz') || game.owned.includes('usta-sazi');
  const style = game.sazStyle || defaultSazStyle;
  const labels = { wood: 'Ahşap', color: 'Renk', ornament: 'Süsleme', strap: 'Kayış' };
  const options = { wood: [['ceviz','Ceviz'],['kiraz','Kiraz']], color: [['dogal','Doğal'],['bordo','Bordo'],['turkuaz','Turkuaz']], ornament: [['sade','Sade'],['yildiz','Yıldız']], strap: [['deri','Deri görünümü'],['dokuma','Dokuma görünümü']] };
  return <section className="mt-6 space-y-4 border-t border-[#baa57d] pt-5"><h3 className="text-xl">Saz atölyesi</h3><p className="text-sm leading-7">{available ? 'Koleksiyonundaki sazın görünümünü ücretsiz kişiselleştir. Seçimler oyundaki saz görünümüne uygulanır.' : 'Ceviz görünümlü sazı edinince veya Ustaların Meclisi ödülünü kazanınca atölye açılır.'}</p>
    {game.owned.includes('usta-sazi') && <button disabled={game.character !== 'kerem'} aria-pressed={game.character === 'kerem' && game.equipped.includes('usta-sazi')} className={button} onClick={() => game.equip('usta-sazi')}>{game.character !== 'kerem' ? 'Ustaların Sazı · Kerem için' : game.equipped.includes('usta-sazi') ? 'Ustaların sazı seçili · Çıkar' : 'Ustaların Sazını Kullan'}</button>}
    <div className="grid gap-4 sm:grid-cols-2">{(Object.keys(options) as (keyof SazStyle)[]).map(key => <label key={key} className="block text-sm">{labels[key]}<select aria-label={`Saz ${labels[key].toLocaleLowerCase('tr')}`} disabled={!available} value={style[key]} onChange={e => game.configureSaz({ [key]: e.target.value })} className="mt-2 min-h-11 w-full rounded border border-[#ae966b] bg-[#fff8e8] px-3 text-[#30291e] disabled:opacity-50">{options[key].map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>)}</div>
  </section>;
}

export function CulturalCollection() {
  const game = useGame(), [track,setTrack] = useState(regionMusic[0].id);
  const song = regionMusic.find(item => item.id === track)!;
  const audio = useRef<HTMLAudioElement>(null);
  useEffect(() => { if (audio.current) { audio.current.volume = game.settings.masterVolume * game.settings.volume / 10000; audio.current.muted = game.settings.masterVolume === 0 || game.settings.volume === 0; } }, [track, game.settings.masterVolume, game.settings.volume]);
  useEffect(() => { const player = audio.current; const hidden = () => { if (document.hidden) player?.pause(); }; document.addEventListener('visibilitychange',hidden); return () => { document.removeEventListener('visibilitychange',hidden); player?.pause(); }; }, [track]);
  return <section className="mt-6 space-y-4 border-t border-[#baa57d] pt-5"><h3 className="text-xl">Özel koleksiyon</h3><p className="text-sm leading-7">Ana hikâye ve yön bulma haritası ücretsizdir. Aşağıdaki ek içerikler senaryodaki prototip önerilerinin oyun içi uyarlamasıdır; bir kez edinildiğinde sonraki oynanışlarda kalır.</p>
    {(Object.keys(collectionOffers) as (keyof typeof collectionOffers)[]).map(id => {
      const item = collectionOffers[id], owned = game.owned.includes(id), affordable = game.hikmet >= item.h && game.sevda >= item.s;
      return <article key={id} className="space-y-3 rounded border border-[#b9a27b] p-4"><h4 className="text-lg">{item.title}</h4>{!owned ? <button className={button} disabled={!affordable} onClick={() => game.purchaseCollection(id)}>{item.h || item.s} {item.h ? 'Hikmet' : 'Sevda'} · {affordable ? 'Koleksiyona Ekle' : 'Bakiye Yetersiz'}</button> : id === 'special-memory' ? <div><div aria-hidden="true" className="mb-3 flex items-center justify-center gap-3 text-3xl"><span>🌱</span><span>→</span><span>🍎</span><span>→</span><span>🤝</span></div><p className="text-sm leading-7">İki fidan, tek elma ve verilen söz: hatıra, kahramanların olağanüstü doğuşunu iki ailenin anlaşmasıyla bağlar. Elma motifi bir gerçek doğum açıklaması olarak sunulmaz; halk anlatısının sembolüdür.</p></div> : id === 'song-analysis' ? <div className="space-y-3"><label className="block text-sm">Oyun ezgisi<select aria-label="Koleksiyondaki oyun ezgisi" className="ml-3 min-h-11 rounded border border-[#ae966b] bg-[#fff8e8] px-3 text-[#30291e]" value={track} onChange={e => setTrack(e.target.value)}>{regionMusic.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><audio ref={audio} key={track} controls preload="none" aria-label={song.title} className="w-full" src={`${import.meta.env.BASE_URL}audio/regions/${song.id}.mp3`} /><p className="text-sm leading-7">{song.region} · {song.bpm} BPM. Bu özgün sentetik oyun ezgisidir; tarihî bir icra kaydı veya anonim türkü olarak sunulmaz. Telli/nefesli tınıları ve düzenli vuruşları dinleyip bölümün atmosferiyle karşılaştır. Kaynak: oyun içi nota verisi ve public/audio/CREDITS.md.</p></div> : <div className="space-y-3"><p className="text-sm leading-7">İran, Azerbaycan, Ermenistan, Gürcistan ve Anadolu, senaryoda anılan genel coğrafyalardır. Aşağıdaki oyun durakları kesin tarihî güzergâh iddiası taşımaz.</p><ol className="grid gap-3 sm:grid-cols-2">{regions.map((region,index) => <li key={region.name} className="rounded border border-[#bba783] p-3"><h5 className="font-bold">{index+1}. {region.name}</h5><p className="mt-1 text-sm leading-6">{region.subtitle}</p></li>)}</ol></div>}</article>;
    })}
  </section>;
}
