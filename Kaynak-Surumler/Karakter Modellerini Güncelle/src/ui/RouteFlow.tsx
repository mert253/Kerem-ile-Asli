import { useEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { ArrowRight, BookOpen, Check, Compass, Feather, Music2, Sprout, Trophy } from 'lucide-react';
import { useGame } from '../core/store';
import { getScene, getTarget, nearestRegion, routes } from '../data/routes';
import { closing } from '../data/storyText';
import { puzzles, testQuestions } from '../data/puzzles';
import { basicCards } from '../data/glossary';
import { PuzzleView, Rhythm } from '../minigames/PuzzleView';
import { playEpilogue } from '../core/audio';
import { Dialog } from './Dialog';
import { AshEnding } from './AshEnding';

const button = 'flex min-h-12 items-center justify-center gap-3 rounded-lg border border-[#a38b5d] px-5 py-3 text-sm leading-6 transition hover:bg-[#c8a24a22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a1f2b] disabled:cursor-not-allowed disabled:border-[#b9ad94] disabled:bg-[#e0d8c8] disabled:text-[#665e4c]';
const primary = `${button} bg-[#7a1f2b] text-[#fff1d7] hover:bg-[#4a0f19]`;
const kayseriSong = { title: 'Şahin Uçtu Kolumdan', file: 'sahin-uctu-kolumdan.mp3' };
const laleliSong = { title: 'Dağlar Himmet Edin', file: 'daglar-himmet-edin.mp3' };

function SazRecital({ song, onPlaying, onClose, playerRef, onFinish }: {
  song: typeof kayseriSong; onPlaying: (playing: boolean) => void; onClose: () => void;
  playerRef?: RefObject<HTMLAudioElement | null>; onFinish?: () => void;
}) {
  const localAudio = useRef<HTMLAudioElement>(null);
  const audio = playerRef ?? localAudio;
  const [failed, setFailed] = useState(false);
  const { masterVolume, volume } = useGame(state => state.settings);
  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const pauseWhenHidden = () => { if (document.hidden) player.pause(); };
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => {
      document.removeEventListener('visibilitychange', pauseWhenHidden);
      player.pause();
      onPlaying(false);
    };
  }, [audio, onPlaying]);
  useEffect(() => {
    if (audio.current) {
      audio.current.volume = masterVolume * volume / 10000;
      audio.current.muted = masterVolume === 0 || volume === 0;
    }
  }, [audio, masterVolume, volume]);
  return <div className="flex flex-wrap items-center justify-between gap-3">
    <audio ref={audio} className="min-h-11 w-full max-w-sm" controls preload="metadata" aria-label={song.title}
      src={`${import.meta.env.BASE_URL}audio/${song.file}`}
      onPlaying={() => onPlaying(true)} onPause={() => onPlaying(false)} onEnded={() => { onPlaying(false); onFinish?.(); }}
      onError={() => { onPlaying(false); setFailed(true); }} />
    {failed && <p role="status">Türkü yüklenemedi.</p>}
    {failed && onFinish ? <button className={button} onClick={onFinish}>Sorulara Geç</button>
      : <button className={button} onClick={onClose}>{onFinish ? 'Dinlemeyi Bırak' : 'Sahneye Dön'}</button>}
  </div>;
}

export function RouteFlow({ onPause, ashStep, onAshStep, sazScene, startSaz, closeSaz, onPluck, sazRecital, onRecitalPlaying }: {
  onPause: () => void; ashStep: number; onAshStep: (step: number) => void; sazScene: boolean;
  startSaz: (recital?: boolean) => void; closeSaz: () => void; onPluck: (string: number) => void;
  sazRecital: boolean; onRecitalPlaying: (playing: boolean) => void;
}) {
  const game = useGame();
  const scene = getScene(game);
  const target = getTarget(game);
  const [extra, setExtra] = useState(false);
  const [epilogue, setEpilogue] = useState(false);
  const [heardLaleli, setHeardLaleli] = useState(false);
  const laleliPlayer = useRef<HTMLAudioElement>(null);
  useEffect(() => { setHeardLaleli(false); }, [game.scene, game.step]);
  useEffect(() => { setExtra(false); }, [game.scene]);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const nativeButton = event.target instanceof HTMLButtonElement;
      if (event.repeat || nativeButton || !['Enter', 'Space'].includes(event.code)) return;
      if (game.phase === 'dialogue') { event.preventDefault(); game.advanceDialogue(); }
      if (game.phase === 'inner' || game.phase === 'card') { event.preventDefault(); game.advancePresentation(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [game.phase, game.dialogueIndex, game.scene, game.step]);
  if (game.phase === 'explore' || game.phase === 'finished') return null;
  const common = {
    onClose: onPause, dismissible: false, wide: true,
    cinematic: ['travel', 'dialogue', 'inner', 'card', 'openingSummary'].includes(game.phase),
  };
  const heading = scene ? `${game.scene + 1} / 6 · ${scene.title}` : 'ORTAK AÇILIŞ';
  if (game.phase === 'openingSummary') return <Dialog {...common} title="Bir tohum, bir başlangıç" eyebrow="FİDAN GÖREVİ TAMAMLANDI">
    <Sprout className="mb-5 h-10 w-10 text-[#3e7c4f]" /><p className="text-lg leading-8">Fidanlar doğru kişilere ulaştı. +5 Hikmet ve elma motifi kartı kaydedildi.</p>
    <p className="my-5 text-base leading-7">Sıradaki sahne: <strong>{routes[game.character][0].title}</strong>. {game.character === 'asli' ? 'Kara Sultan’ın gözünden Zengi bahçesine gidiyoruz.' : 'Ahmet Mirza’nın gözünden sarayda başlayan rüyaya dönüyoruz.'}</p>
    <button className={`${primary} w-full`} onClick={game.beginRoute}>Rotaya Devam Et<ArrowRight className="h-4 w-4" /></button>
  </Dialog>;
  if (!scene) return null;
  if (game.phase === 'travel') return <Dialog {...common} title={game.step === 0 ? scene.title : `${nearestRegion(target.position).name} yolculuğu`} eyebrow={`YOLCULUK GEÇİŞİ · ${game.scene + 1} / 6`}>
    <Compass className="mb-5 h-10 w-10 text-[#957030]" /><p className="text-base leading-8">{game.step === 0 ? scene.description : `Sıradaki hedef: ${target.name}.`}</p>
    <p className="mb-6 mt-4 text-sm leading-7 text-[#6b5c42]">Stilize kültürel harita — tam tarihî rota değildir. Yolculuk geçişi sahne akışına bağlıdır; haritada serbest hızlı seyahat yoktur.</p>
    {game.character === 'kerem' && game.scene === 2 && game.destiny && <p className="mb-5 rounded-lg border border-[#c8a24a] p-4 text-sm">Kader Aktarımı · Aslı’dan kalan ipucu: {game.destiny}</p>}
    <button className={`${primary} w-full`} onClick={game.arrive}>Yolculuğu Tamamla<ArrowRight className="h-4 w-4" /></button>
  </Dialog>;
  if (game.phase === 'dialogue') {
    const line = target.lines?.[game.dialogueIndex];
    if (!line) return null;
    return <Dialog {...common} title={line.speaker} eyebrow={`DİYALOG · ${heading}`} tone={target.id === 'zindan' || target.id === 'snow' ? 'dark' : 'light'}>
      <p className="min-h-24 text-lg leading-9">{line.text}</p><div className="mt-6 flex items-center justify-between gap-4"><span className="text-sm">{game.dialogueIndex + 1}/{target.lines!.length}</span><button className={primary} onClick={game.advanceDialogue}>Devam Et<ArrowRight className="h-4 w-4" /></button></div>
    </Dialog>;
  }
  if (game.phase === 'inner') return <Dialog {...common} title="İç ses" eyebrow={heading}>
    <div className="border-l-4 border-[#6b4c9a] bg-[#6b4c9a0d] p-5"><Feather className="mb-3 h-6 w-6 text-[#6b4c9a]" /><p className="text-lg italic leading-9 text-[#533578]">{scene.inner}</p></div><button className={`${primary} mt-6 w-full`} onClick={game.advancePresentation}>Edebiyat Kartını Aç<BookOpen className="h-4 w-4" /></button>
  </Dialog>;
  if (game.phase === 'card') return <Dialog {...common} title={scene.card} eyebrow="EDEBİYAT KARTI">
    <BookOpen className="mb-5 h-10 w-10 text-[#3e7c4f]" /><p className="text-lg leading-9">{scene.cardText}</p><p className="my-4 text-sm text-[#65563d]">Hikâye bağlantısı: {scene.title} · Kaynak: kullanıcı senaryosu ve MEB s. 192–194.</p><button className={`${primary} mt-6 w-full`} onClick={game.advancePresentation}>Sandığa Kaydet ve Devam Et<Check className="h-4 w-4" /></button>
  </Dialog>;
  if (game.phase === 'bonus') return <Dialog {...common} title={puzzles.rhythm.title} eyebrow={`BİLGİ VE KEŞİF · ${heading}`}>
    <Rhythm key={`${scene.id}-bonus`} onDone={() => {
      if (game.pendingChoice) game.chooseBranch(game.pendingChoice, true);
    }} />
  </Dialog>;
  if (game.phase === 'puzzle' && target?.puzzle && puzzles[target.puzzle]) {
    const puzzle = puzzles[target.puzzle];
    const laleli = scene.id === 'kerem3' && target.id === 'poem';
    const recital = laleli && sazScene && sazRecital;
    return <Dialog {...common} subtitles={recital} title={recital ? `Kerem · ${laleliSong.title}` : puzzle.title}
      eyebrow={recital ? undefined : `BİLGİ VE KEŞİF · ${heading}`} onClose={recital ? closeSaz : onPause}>
      {recital ? <SazRecital song={laleliSong} playerRef={laleliPlayer} onPlaying={onRecitalPlaying} onClose={closeSaz}
        onFinish={() => { setHeardLaleli(true); closeSaz(); }} />
      : laleli && !heardLaleli ? <div className="space-y-4">
        <p className="text-base leading-7">Kerem’in türküsünü dinle. Türkü bitince sorular açılacak.</p>
        <button className={`${primary} w-full`} onClick={() => {
          flushSync(() => startSaz(true));
          void laleliPlayer.current?.play().catch(() => { /* Native controls allow retrying playback. */ });
        }}><Music2 className="h-5 w-5" />{laleliSong.title} Türküsünü Dinle</button>
      </div> :
        <PuzzleView key={`${scene.id}-${target.id}-${game.phase}`} puzzle={puzzle} onDone={game.solvePuzzle} />
      }
    </Dialog>;
  }
  if (game.phase === 'choice') return <Dialog {...common} title="Bu yolculukta senin seçimin" eyebrow={heading}>
    <p className="mb-5 text-base leading-7">Ana görev tamamlandı. +{scene.reward.h} Hikmet{scene.reward.s ? ` · +${scene.reward.s} Sevda` : ''}. İki seçim de aynı hikâye akışına bağlanır.</p>
    <div className="grid gap-4 md:grid-cols-2">{scene.choices!.map((choice, index) => <button key={choice.label} className={`${button} flex-col items-start p-5 text-left`} onClick={() => game.chooseBranch(index === 0 ? 'A' : 'B')}><span className="text-xs font-bold tracking-wider text-[#7a1f2b]">SEÇENEK {index === 0 ? 'A' : 'B'}</span><span className="text-base">{choice.label}</span><span className="text-sm text-[#476340]">+{choice.h || choice.s} {choice.h ? 'Hikmet' : 'Sevda'}{choice.card ? ` · ${choice.card}` : ''}</span></button>)}</div>
  </Dialog>;
  if (game.phase === 'summary') {
    if (sazScene && sazRecital) return <Dialog key="recital" {...common} subtitles title="Kerem · Şahin Uçtu Kolumdan" onClose={closeSaz}>
      <SazRecital song={kayseriSong} onPlaying={onRecitalPlaying} onClose={closeSaz} />
    </Dialog>;
    if (sazScene) return <Dialog key="saz" {...common} subtitles title="Kayseri · Sazı Çal" onClose={closeSaz}>
      <Rhythm compact onPluck={onPluck} onDone={closeSaz} />
    </Dialog>;
    const choice = scene.choices?.[game.flags[scene.id] === 'A' ? 0 : 1];
    const unlocked = scene.extra ? (scene.extra.currency === 'H' ? game.totalHikmet : game.totalSevda) >= scene.extra.threshold : false;
    return <Dialog {...common} title={scene.title} eyebrow="SAHNE ÖZETİ · OTOMATİK KAYDEDİLDİ">
      {scene.id === 'kerem4' && game.flags.kerem4 === 'B' && <div className="mb-5 grid gap-2 sm:grid-cols-2">
        <button className={button} onClick={() => startSaz()}><Music2 className="h-5 w-5" />Sazı Çal</button>
        <button className={button} onClick={() => startSaz(true)}><Music2 className="h-5 w-5" />Şahin Uçtu Kolumdan’ı Dinle</button>
      </div>}
      <p className="mb-5 flex items-center gap-3 text-lg text-[#3e7c4f]"><Check className="h-6 w-6" />{scene.tasks.length}/{scene.tasks.length} hedef tamamlandı</p>
      <p className="text-base leading-8">{scene.resolution || 'Görev tamamlandı, puan bir kez verildi ve seçimin kaydedildi.'}</p>
      <div className="my-5 grid grid-cols-2 gap-4"><div className="rounded-lg bg-[#c8a24a17] p-4"><p className="text-3xl">+{scene.reward.h + (choice?.h || 0)}</p><p className="mt-1 text-sm">Hikmet</p></div><div className="rounded-lg bg-[#7a1f2b0a] p-4"><p className="text-3xl">+{scene.reward.s + (choice?.s || 0)}</p><p className="mt-1 text-sm">Sevda</p></div></div>
      <p className="mb-4 text-sm leading-7">Seçimin: {choice?.label} · Yeni kart: {scene.card}</p>
      {scene.extra && <div className="mb-5"><button disabled={!unlocked} className={`${button} w-full`} onClick={() => setExtra(!extra)}>{scene.extra.title} · {unlocked ? 'Ek bilgiyi aç / kapat' : `${scene.extra.threshold} toplam ${scene.extra.currency === 'H' ? 'Hikmet' : 'Sevda'} gerekir`}</button>{extra && <p className="mt-3 rounded-lg border border-[#bda67a] p-4 text-sm leading-7">{scene.extra.text}</p>}</div>}
      <button className={`${primary} w-full`} onClick={game.nextScene}>Sıradaki Sahne: {routes[game.character][game.scene + 1].title}<ArrowRight className="h-4 w-4" /></button>
    </Dialog>;
  }
  if (game.phase === 'final') return <Dialog {...common} title="Hikâyenin son sayfası" eyebrow="FİNAL SEÇİMİ · 6 / 6">
    <p className="mb-5 text-base leading-8">Altı kavram eşleştirildi; sembolik düğümler aydınlandı. Geleneksel son başarısızlık değildir.</p>
    <div className="space-y-4"><button className={`${primary} w-full`} onClick={() => game.chooseFinal('traditional')}>Geleneksel Son · Her Zaman Açık</button><button disabled={game.totalHikmet < 30} className={`${button} w-full flex-col`} onClick={() => game.chooseFinal('alternative')}><span>Alternatif Kavuşma</span><span className="text-sm">{game.totalHikmet < 30 ? `30 toplam Hikmet gerekir · Sende ${game.totalHikmet}` : '30 toplam Hikmet + tamamlanan bulmaca'}</span></button></div>
    <p className="mt-5 rounded-lg border border-[#a98950] p-4 text-sm leading-7">Alternatif son oyuna özgü kurgudur; kaynak hikâyenin sonu değildir. Geleneksel sonda ayrıntılı zarar gösterilmez.</p>
  </Dialog>;
  if (game.phase === 'ending' && game.finalType === 'traditional') return <Dialog {...common} subtitles title="Geleneksel son" tone="dark">
    <AshEnding step={ashStep} onStep={onAshStep} reduced={game.settings.reducedMotion} button={`${primary} aria-disabled:cursor-wait aria-disabled:bg-[#38252e]`} onDone={game.showClosing} />
  </Dialog>;
  if (game.phase === 'ending') return <Dialog {...common} title="Oyuna özgü alternatif son" eyebrow="ANLATICI" tone="dark">
    <div className="py-8 text-center"><p className="text-xl leading-10">Bu son oyuna özgü kurgudur. İki kahraman hayatta kalır.</p><p className="mt-5 text-base leading-8">Alternatif kavuşma, geleneksel kaynak anlatıdan ayrılır.</p></div><button className={`${primary} w-full`} onClick={game.showClosing}>Sazın Sahibine Dön<Music2 className="h-4 w-4" /></button>
  </Dialog>;
  if (game.phase === 'closing') return <Dialog {...common} title="Sazın sahibi" eyebrow={closing.speaker} tone="dark">
    <p className="text-lg leading-9">{closing.text}</p><p className="my-5 text-sm leading-7">Kerem’in görünmesi sembolik üst anlatıdır; kaynak olayların devamı değildir.</p>
    <button disabled={game.totalSevda < 30} className={`${button} mb-4 w-full text-inherit`} onClick={() => { playEpilogue(); setEpilogue(true); }}><Music2 className="h-5 w-5" />{game.totalSevda >= 30 ? 'Sazlı Epilogu Dinle' : `Sazlı Epilog · 30 toplam Sevda gerekir (${game.totalSevda}/30)`}</button>
    {epilogue && <p role="status" className="mb-4 text-sm">[Sazlı epilog: sözsüz ezgi]</p>}<button className={`${primary} w-full`} onClick={game.finishRoute}>Sonuçları Gör<Trophy className="h-4 w-4" /></button>
  </Dialog>;
  return null;
}

function TestScreen({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0); const [score, setScore] = useState(0); const [answer, setAnswer] = useState('');
  const game = useGame(); const question = testQuestions[index];
  return <Dialog title="Halk edebiyatı son testi" eyebrow="ÖĞRETMEN İNCELEMESİ GEREKTİREN ÖRNEK SORULAR" onClose={onClose} wide>
    {index < testQuestions.length ? <div className="space-y-5"><p className="text-xs">{index + 1}/{testQuestions.length}</p><p className="text-xl leading-8">{question.prompt}</p><div className="grid gap-3">{question.options.map(option => <button key={option} disabled={!!answer} className={`${button} ${answer === option ? 'border-[#7a1f2b] bg-[#7a1f2b11]' : ''}`} onClick={() => { setAnswer(option); if (option === question.answer) setScore(value => value + 1); }}>{option}</button>)}</div>{answer && <><p role="status" className="text-sm leading-7">{answer === question.answer ? 'Doğru.' : `Doğru yanıt: ${question.answer}.`} {question.explanation}</p><button className={`${primary} w-full`} onClick={() => { if (index + 1 === testQuestions.length) game.saveTest(score); setIndex(index + 1); setAnswer(''); }}>Devam Et</button></>}</div> : <div className="text-center"><p className="text-5xl">{score}/{testQuestions.length}</p><p className="my-5 text-sm leading-7">Sonuç bu tarayıcıya kaydedildi. Araştırma verisi gönderilmedi. Bu test bilimsel geçerlik iddiası taşımaz.</p><button className={`${primary} w-full`} onClick={onClose}>Sonuçlara Dön</button></div>}
  </Dialog>;
}

export function Results() {
  const game = useGame(); const [test, setTest] = useState(false);
  const found = basicCards.filter(card => game.cards.includes(card)).length;
  const achievements = [
    ['Gurbet Yolcusu', game.scene >= 2], ['Halk Edebiyatı Kâşifi', game.totalHikmet >= 30],
    ['Sazın ve Sözün Ustası', game.totalSevda >= 30], ['Kültürün İzinde', game.completedRoutes.length === 2],
  ] as const;
  return <div className="dlg-dark ui-screen-in absolute inset-0 z-30 overflow-y-auto bg-[#180e16ed] p-5 text-[#f4e9d3] md:p-10">
    <div className="mx-auto max-w-4xl py-6">
      <p className="mb-4 text-xs tracking-[0.3em] text-[#dec17d]">BİR HİKÂYE ANLATILDIKÇA UNUTULMAZ</p><h1 className="mb-3 text-4xl md:text-6xl">{game.character === 'asli' ? 'Aslı' : 'Kerem'} rotası tamamlandı</h1><p className="text-base leading-8">{game.finalType === 'traditional' ? 'Geleneksel son' : 'Oyuna özgü alternatif kavuşma'} · {game.scene + 1}/6 sahne · Otomatik kaydedildi</p>
      <div className="my-7 grid grid-cols-2 gap-4 md:grid-cols-4">{[['Toplam Hikmet', game.totalHikmet], ['Toplam Sevda', game.totalSevda], ['Temel kartlar', `${found}/${basicCards.length}`], ['Biten rotalar', `${game.completedRoutes.length}/2`]].map(([label, value]) => <div key={label} className="rounded-xl border border-[#c8a24a66] bg-[#f4e9d308] p-5"><p className="text-3xl text-[#e5c783]">{value}</p><p className="mt-2 text-sm">{label}</p></div>)}</div>
      <p className="mb-5 text-sm">Harcanabilir bakiye: {game.hikmet} Hikmet · {game.sevda} Sevda. Mağaza harcamaları final hakkını düşürmez.</p>
      <div className="grid gap-3 md:grid-cols-2">{achievements.map(([title, earned]) => <div key={title} className={`flex items-center gap-3 rounded-lg border p-4 text-sm ${earned ? 'border-[#c8a24a] text-[#f1d797]' : 'border-[#c5b99c44] text-[#d3c9b4]'}`}><Trophy aria-hidden="true" className="h-5 w-5 shrink-0" />{title}<span className="ml-auto text-xs">{earned ? 'Kazanıldı' : 'Henüz açılmadı'}</span></div>)}</div>
      <p className="my-5 text-sm leading-7">Rota bitirme: +10 Hikmet, +10 Sevda. İki rotayı ilk kez tamamlayınca ayrıca +15 Hikmet, +15 Sevda. {game.destiny && `Kader Aktarımı: ${game.destiny}.`}</p>
      <div className="flex flex-wrap gap-3"><button className={`${primary} border-[#c8a24a]`} onClick={() => game.choose(game.character === 'asli' ? 'kerem' : 'asli')}>Diğer Karakterle Yeni Oyun<ArrowRight className="h-4 w-4" /></button><button className={`${button} text-[#f4e9d3]`} onClick={() => setTest(true)}>Son Test{game.testScore !== null ? ` · ${game.testScore}/6` : ''}</button><button className={`${button} text-[#f4e9d3]`} onClick={() => game.setScreen('menu')}>Ana Menü</button></div>
      {game.completedRoutes.length === 2 && <p className="mt-6 rounded-lg border border-[#c8a24a66] p-5 text-base leading-8">Anlatıcının hafızası · Halk hikâyeleri farklı anlatıcıların sazında ve sözünde yeni anlatımlara dönüşebilir. İki bakış açısını da tamamladın.</p>}
    </div>
    {test && <TestScreen onClose={() => setTest(false)} />}
  </div>;
}
