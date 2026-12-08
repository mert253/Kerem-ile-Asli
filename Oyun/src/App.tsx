import { PickupMemories, ObjectMemory } from './ui/ObjectMemory';
import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import {
  ArrowLeft, ArrowRight, BookOpen, Check, Compass,
  Flower2, Fullscreen, HelpCircle, Info, Leaf, Map, Maximize2,
  Mountain, Music2, Pause, Play, RotateCcw, ScrollText, Settings2, ShieldCheck,
  ShoppingBag, Sprout, Sun, Volume2, VolumeX,
} from 'lucide-react';
import { useGame } from './core/store';
import { clearInput, input } from './core/input';
import { configureAudio, disposeAudio, getMusicStatus, playDing, setAudioActive, setMusic, setMusicRegion, setStoryUnderscore, subscribeMusicStatus, unlockAudio } from './core/audio';
import { folkTracks, musicRegionAt } from './core/folkMusic';
import { opening, regions } from './data/dialogues';
import { getObjectives, getScene, getTarget, nearestRegion, routes } from './data/routes';
import { literatureCard } from './data/cards';
import { interact } from './quest/questEngine';
import { inspectionNotes } from './data/inspectionNotes';
import { canReach, useTransfer } from './quest/carry';
import { Dialog, usePresence } from './ui/Dialog';
import { RouteFlow, Results } from './ui/RouteFlow';
import { Codex, Shop } from './ui/CollectionPanels';
import { Assessment, Notebook } from './ui/LearningSystems';
import { OpeningMemory } from './ui/NarrativeMemory';
import { regionRadii, roadLinks, worldBounds } from './world/assetCatalog';
import { rooms } from './world/roomLayout';
import { buildingLayout } from './world/sceneDesign';
import { mountainTrail } from './world/landform';
import { GraphicsBoundary } from './ui/GraphicsBoundary';

const World = lazy(() => import('./world/World'));
const BardPortrait = lazy(() => import('./player/BardPortrait').then(module => ({ default: module.BardPortrait })));

type Panel = 'settings' | 'codex' | 'shop' | 'help' | 'about' | 'pause' | 'map' | 'quests' | 'notebook' | null;
const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e2bd6e] focus-visible:ring-offset-2 focus-visible:ring-offset-[#29291f]';
const goldButton = `flex min-h-12 items-center justify-center gap-3 rounded-sm bg-[#c8a24a] px-6 py-3 text-sm font-bold text-[#241e14] transition-colors hover:bg-[#e0bd6b] disabled:cursor-not-allowed disabled:bg-[#b9b0a0] ${focus}`;
const quietButton = `flex min-h-11 items-center justify-center gap-2 rounded-sm border border-current/25 px-4 py-2 text-sm transition-colors hover:bg-current/5 ${focus}`;

function Ornament({ light = false }: { light?: boolean }) {
  return <div aria-hidden="true" className={`flex items-center gap-3 ${light ? 'text-[#d9bb7b]' : 'text-[#b39860]'}`}><span className="h-px w-12 bg-current/45" /><span className="text-xs">◇</span><span className="h-px w-12 bg-current/45" /></div>;
}

function MenuBackdrop() {
  const [failed, setFailed] = useState(false);
  return <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#202c27]">
    {failed ? <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"
      role="img" aria-label="Saray bahçesinin yedek çizimi" className="h-full w-full">
      <defs>
        <linearGradient id="garden-sky" x2="0" y2="1">
          <stop stopColor="#c49c75" /><stop offset="1" stopColor="#394e43" />
        </linearGradient>
      </defs>
      <path fill="url(#garden-sky)" d="M0 0h1600v900H0z" />
      <path fill="#354638" d="M0 540 260 370 510 530 850 350 1200 520 1600 410V900H0z" />
      <path fill="#b59b73" d="M920 350h420v330H920z" />
      <path fill="#49817b" d="M1020 350c0-160 210-160 210 0z" />
      <path fill="#253a32" d="M1065 680V485c0-90 120-90 120 0v195z" />
      <path fill="#294d49" d="m800 680-160 220h740l-160-220z" />
      {[160, 310, 1410, 1520].map(x => <path key={x} fill="#1e3329"
        d={`M${x} 720q-85-190 0-470 85 280 0 470`} />)}
    </svg> : <img src={`${import.meta.env.BASE_URL}environments/menu-palace.png`} alt=""
      aria-hidden="true" fetchPriority="high" decoding="async"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover object-[65%_center] md:object-center" />}
    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,20,18,0.48)_0%,transparent_26%,transparent_63%,rgba(12,20,18,0.84)_100%)]" />
    {failed && <p role="status" className="absolute right-4 top-24 max-w-64 rounded bg-[#18251f] px-4 py-3 text-sm text-[#f4e9d3]">
      Arka plan görseli yüklenemedi; yedek çizim gösteriliyor.
    </p>}
  </div>;
}

function MainMenu({ open, music, toggleMusic }: { open: (p: Panel) => void; music: boolean; toggleMusic: () => void }) {
  const { started, phase, character, scene, cardCount, setScreen } = useGame(useShallow(s => ({ started: s.started, phase: s.phase, character: s.character, scene: s.scene, cardCount: s.cards.length, setScreen: s.setScreen })));
  const game = { started, phase, character, scene, step: 0, cards: { length: cardCount }, setScreen };
  return <div className="absolute inset-0 flex flex-col bg-[linear-gradient(90deg,rgba(27,13,18,0.97)_0%,rgba(36,17,23,0.91)_22%,rgba(54,28,29,0.56)_43%,rgba(43,30,26,0.06)_73%)]">
    <header className="flex items-center justify-between px-6 pt-6 md:px-12 md:pt-9 lg:px-16 [@media(max-height:780px)]:pt-3">
      <a href="#" onClick={e => { e.preventDefault(); open('about'); }} className={`flex min-h-11 items-center gap-3 text-[#efdfbc] ${focus}`} aria-label="Kerem ile Aslı hakkında">
        <span className="flex h-10 w-10 rotate-45 items-center justify-center rounded-sm border border-[#d4b37488]"><Flower2 strokeWidth={1} className="h-6 w-6 -rotate-45" /></span>
        <span className="ml-1 text-xs leading-5 tracking-[0.19em]">BİR ANADOLU<br />HİKÂYESİ</span>
      </a>
      <div className="flex items-center gap-3">
        <span className="mr-3 hidden text-xs tracking-[0.16em] text-[#f1e1c5] md:block">TÜRKÇE <span className="ml-2 text-[#d6bd85]">TR</span></span>
        <button onClick={toggleMusic} aria-label={music ? 'Müziği kapat' : 'Müziği aç'} aria-pressed={music} className={`flex h-11 w-11 items-center justify-center rounded-full border border-[#f4e9d333] bg-[#222c2499] text-[#f4e9d3] ${focus}`}>{music ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}</button>
        <button onClick={() => document.fullscreenElement ? void document.exitFullscreen() : void document.documentElement.requestFullscreen?.().catch(() => {})} aria-label="Tam ekranı aç veya kapat" className={`flex h-11 w-11 items-center justify-center rounded-full border border-[#f4e9d333] bg-[#222c2499] text-[#f4e9d3] ${focus}`}><Fullscreen className="h-4 w-4" /></button>
      </div>
    </header>
    <main className="flex min-h-0 flex-1 overflow-y-auto px-7 py-5 md:px-12 lg:px-16 [@media(max-height:780px)]:py-2">
      <div className="my-auto w-full max-w-[540px] animate-reveal [@media(max-height:550px)]:grid [@media(max-height:550px)]:max-w-3xl [@media(max-height:550px)]:grid-cols-2 [@media(max-height:550px)]:gap-x-8">
        <div className="mb-5 flex items-center gap-3 text-[#ddc794] [@media(max-height:780px)]:mb-3 [@media(max-height:550px)]:col-start-1"><span className="h-px w-8 bg-[#c8a24a]" /><p className="text-xs tracking-[0.3em]">SAZDAN SÖZE, NESİLDEN NESİLE</p></div>
        <h1 className="text-[clamp(52px,6.8vw,104px)] leading-[0.93] tracking-[-0.045em] text-[#f7edd7] [@media(max-height:780px)]:text-[64px] [@media(max-height:550px)]:col-start-1 [@media(max-height:550px)]:text-[56px]">Kerem <span className="relative mx-1 inline-block align-middle text-[0.36em] italic tracking-normal text-[#d7ba79]">ile</span><br /><span className="inline-block pt-2">Aslı</span><span className="ml-5 inline-block align-middle text-[0.35em] text-[#c8a24a]">❧</span></h1>
        <p className="mt-6 max-w-[360px] text-base leading-7 text-[#e4ddc8] [@media(max-height:780px)]:mt-3 [@media(max-height:550px)]:col-start-1 [@media(max-height:550px)]:text-sm [@media(max-height:550px)]:leading-6">Bir sazın izinde, bir sevdanın peşinde.<br />Hikâyeyi yaşa. Kültürünü keşfet.</p>
        <div className="mb-7 mt-6 [@media(max-height:780px)]:my-4 [@media(max-height:550px)]:hidden"><Ornament light /></div>
        <nav aria-label="Ana menü" className="flex w-full max-w-[310px] flex-col gap-1.5 [@media(max-height:550px)]:col-start-2 [@media(max-height:550px)]:row-span-4 [@media(max-height:550px)]:row-start-1 [@media(max-height:550px)]:gap-0">
          <button onClick={() => { useGame.getState().savePreTest(null); game.setScreen('pretest'); }} className={`group flex min-h-[56px] items-center gap-4 rounded-sm border border-[#ddbf78] bg-[#c8a24a] px-5 text-[#252419] shadow-[0_4px_30px_#0002] transition hover:bg-[#ddbd71] ${focus}`}><Play fill="currentColor" strokeWidth={1} className="h-4 w-4" /><span className="flex-1 text-left text-base font-bold">Yolculuğa Başla</span><ArrowRight strokeWidth={1.5} className="h-5 w-5 transition-transform group-hover:translate-x-1" /></button>
          <MenuButton icon={<RotateCcw />} disabled={!game.started} onClick={() => { input.reset = true; game.setScreen(game.phase === 'finished' ? 'results' : 'game'); }}>Devam Et{game.started && <span className="ml-auto text-xs text-[#e4d2a6]">{getScene(game)?.region || 'İsfahan'}</span>}</MenuButton>
          <MenuButton icon={<BookOpen />} onClick={() => open('codex')}>Âşıklar Sandığı<span className="ml-auto text-xs text-[#d7c398]">{String(game.cards.length).padStart(2, '0')}</span></MenuButton>
          <MenuButton icon={<ShoppingBag />} onClick={() => open('shop')}>Âşığın Heybesi</MenuButton>
          <MenuButton icon={<BookOpen />} onClick={() => open('notebook')}>Âşığın Defteri</MenuButton>
          <MenuButton icon={<Settings2 />} onClick={() => open('settings')}>Ayarlar</MenuButton>
        </nav>
      </div>
    </main>
    <div className="pointer-events-none absolute bottom-29 right-10 hidden max-w-72 rounded-sm bg-[#14251ed9] p-4 text-right text-[#fff0d3] lg:block">
      <div className="mb-3 flex items-center justify-end gap-2 text-xs tracking-[0.22em]"><span className="h-px w-8 bg-[#e4c98b]" />HİKÂYENİN BAŞLADIĞI YER</div>
      <p className="text-3xl">İsfahan Bahçeleri</p><p className="mt-2 text-sm text-[#f5e4c5]">Her büyük yolculuk, bir tohumla başlar.</p>
    </div>
    <footer className="mx-6 flex min-h-[76px] shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[#e7d1a533] py-3 text-[#dddbc9] md:mx-12 lg:mx-16 [@media(max-height:550px)]:min-h-12 [@media(max-height:550px)]:py-0">
      <a href="?ipek-yolu" className={`flex min-h-11 items-center gap-2 text-sm text-[#f4e9d3] ${focus}`}><Compass className="h-4 w-4" />İpek Yolu Sahneleri</a>
      <div className="flex items-center gap-3"><ShieldCheck strokeWidth={1.3} className="h-5 w-5 text-[#d4ba7a]" /><p className="text-xs tracking-wide">Türk halk edebiyatından ilhamla<span className="hidden md:inline"> · Bir kültürel miras yolculuğu</span></p></div>
      <div className="flex items-center gap-5"><button className={`flex min-h-11 items-center gap-2 text-xs ${focus}`} onClick={() => open('help')}><HelpCircle className="h-4 w-4" />Nasıl Oynanır?</button><button className={`flex min-h-11 items-center gap-2 text-xs ${focus}`} onClick={() => open('about')}><Info className="h-4 w-4" />Hakkında</button><span className="hidden text-xs text-[#d5cfba] lg:inline">İki rota · 12 sahne</span></div>
    </footer>
  </div>;
}

function MenuButton({ icon, children, onClick, disabled }: { icon: ReactNode; children: ReactNode; onClick: () => void; disabled?: boolean }) {
  return <button disabled={disabled} onClick={onClick} className={`flex min-h-11 items-center gap-4 rounded-sm px-5 py-2 text-left text-base text-[#f0e6ce] transition hover:bg-[#eee3c512] disabled:cursor-not-allowed disabled:text-[#aaa996] ${focus}`}><span className="[&>svg]:h-[18px] [&>svg]:w-[18px] [&>svg]:shrink-0 [&>svg]:stroke-[1.3]">{icon}</span>{children}</button>;
}

function CharacterSelect({ back }: { back: () => void }) {
  const [selected, setSelected] = useState<'asli' | 'kerem'>('asli');
  return <section className="ui-screen-in absolute inset-0 flex flex-col items-center justify-center overflow-y-auto bg-[#19231ded] p-6 text-[#f4e9d3] backdrop-blur-sm [@media(max-height:780px)]:justify-start">
    <button onClick={back} className={`absolute left-5 top-4 flex min-h-11 items-center gap-2 text-sm ${focus}`}><ArrowLeft className="h-4 w-4" />Ana menü</button>
    <p className="mb-4 mt-10 text-xs tracking-[0.3em] text-[#d8bd7e]">KADERİN İKİ YÜZÜ</p><h2 className="mb-3 text-center text-4xl md:text-5xl">Hangi gönülle yola çıkacaksın?</h2><p className="mb-7 text-center text-base text-[#e0dac8]">Aynı hikâye. İki farklı bakış.</p>
    <div className="grid w-full max-w-3xl grid-cols-2 gap-4 md:gap-6">
      {([{ id: 'asli', name: 'Aslı', role: 'Gözlem ve araştırma', symbol: Flower2, desc: 'Dünyayı dikkatle oku, kültürün izlerini keşfet.' }, { id: 'kerem', name: 'Kerem', role: 'Saz, yolculuk ve söz', symbol: Music2, desc: 'Sözün ve sazın rehberliğinde yola çık.' }] as const).map(c => <button key={c.id} aria-pressed={selected === c.id} onClick={() => setSelected(c.id)} className={`relative flex min-h-64 flex-col items-center justify-start rounded-sm border p-5 pt-8 text-center transition md:min-h-80 ${selected === c.id ? 'border-[#d5b46b] bg-[#c7a24a15]' : 'border-[#f4e9d333] bg-[#f4e9d305]'} ${focus}`}>
        {selected === c.id && <Check className="absolute right-4 top-4 h-5 w-5 text-[#dec383]" />}
        <div className={`mb-5 flex h-24 w-24 items-center justify-center rounded-full border ${c.id === 'asli' ? 'border-[#bb7c80] bg-[#7a1f2b55]' : 'border-[#95a18a] bg-[#587c5155]'}`}><c.symbol strokeWidth={0.8} className="h-12 w-12 text-[#e3c88e]" /></div>
        <h3 className="text-3xl">{c.name}</h3><p className="mb-3 mt-2 text-sm text-[#e4c889]">{c.role}</p><p className="max-w-56 text-sm leading-6 text-[#dfd9c9]">{c.desc}</p>
      </button>)}
    </div>
    <div className="mt-7 flex items-center gap-5"><button className={goldButton} onClick={() => { input.reset = true; useGame.getState().choose(selected); }}>Hikâyeye Adım At<ArrowRight className="h-4 w-4" /></button></div>
    <p className="mt-4 text-center text-xs text-[#d7d0be]">Her rotada 6 sahne · Bulmacalar, seçimler ve iki final · Kayıt bu tarayıcıda tutulur.</p>
  </section>;
}

function Settings() {
  const s = useGame(state => state.settings);
  const configure = useGame(state => state.configure);
  const musicStatus = useSyncExternalStore(subscribeMusicStatus, getMusicStatus, getMusicStatus);
  const sliders = [
    { label: 'Ana ses', key: 'masterVolume', min: 0, max: 100, value: s.masterVolume, unit: '%' },
    { label: 'Anlatıcı sesi', key: 'voiceVolume', min: 0, max: 100, value: s.voiceVolume, unit: '%' },
    { label: 'Müzik', key: 'volume', min: 0, max: 100, value: s.volume, unit: '%' },
    { label: 'Efekt', key: 'effects', min: 0, max: 100, value: s.effects, unit: '%' },
    { label: 'Bakış hassasiyeti', key: 'sensitivity', min: 0.2, max: 2, value: s.sensitivity, unit: '×' },
    { label: 'Görüş alanı', key: 'fov', min: 60, max: 100, value: s.fov, unit: '°' },
  ] as const;
  return <div className="space-y-5">
    {sliders.map(item => <label key={item.key} className="block text-sm"><span className="mb-2 flex justify-between">{item.label}<span className="tabular-nums">{item.value}{item.unit}</span></span><input aria-label={item.label} type="range" min={item.min} max={item.max} step={item.key === 'sensitivity' ? 0.1 : 1} value={item.value} onChange={e => configure({ [item.key]: Number(e.target.value) })} className="min-h-11 w-full accent-[#7a1f2b]" /></label>)}
    <div className="grid grid-cols-2 gap-4">
      <label className="text-sm">Grafik<select value={s.quality} onChange={e => configure({ quality: e.target.value as typeof s.quality })} className="mt-2 min-h-11 w-full rounded border border-[#ab9672] bg-transparent px-2"><option>Düşük</option><option>Orta</option><option>Yüksek</option></select></label>
      <label className="text-sm">Metin boyutu<select value={s.textSize} onChange={e => configure({ textSize: e.target.value as typeof s.textSize })} className="mt-2 min-h-11 w-full rounded border border-[#ab9672] bg-transparent px-2"><option>S</option><option>M</option><option>L</option></select></label>
    </div>
    {([{ key: 'invertY', label: 'Y eksenini ters çevir' }, { key: 'reducedMotion', label: 'Hareketi azalt' }, { key: 'contrast', label: 'Yüksek karşıtlık' }, { key: 'hints', label: 'Kontrol ipuçlarını göster' }, { key: 'touch', label: 'Dokunmatik kontrolleri kullan' }] as const).map(item => <label key={item.key} className="flex min-h-11 items-center justify-between gap-4 border-t border-[#c8bda5] pt-2 text-sm">{item.label}<input type="checkbox" checked={s[item.key]} onChange={e => configure({ [item.key]: e.target.checked })} className="h-5 w-5 accent-[#7a1f2b]" /></label>)}
    <div className="rounded border border-[#bda879] p-4 text-sm text-[#51432d]">
      <p className="font-bold">Arka plan müziği</p>
      <p role="status" className="mt-2">{musicStatus}</p>
      <ul className="mt-3 space-y-3">{folkTracks.map(track => <li key={track.url}>
        {track.title} · {track.region}
      </li>)}</ul>
    </div>
    <p className="text-sm leading-6 text-[#66553b]">Grafik: Yüksek ayarda daha keskin görüntü, yumuşak gölge ve hafif ışık parlaması kullanılır. Takılma olursa Orta veya Düşük seç. Karakterlerin yürüyüşü prosedüreldir; yüklenen dosyalarda iskelet yoktur. Hareketi azalt seçeneği bu hareketleri de durdurur.</p>
    <p className="text-sm leading-6 text-[#66553b]">Dil: Türkçe. Arka plan müziği döngüde çalar; ana menüdeki ses düğmesiyle açılıp kapatılabilir. Efekt ayarı rüzgârı, adımları ve görev seslerini kontrol eder. Ayarlar bu tarayıcıya kaydedilir.</p>
  </div>;
}

function WorldMap() {
  const quest = useGame(useShallow(s => ({ character: s.character, scene: s.scene, step: s.step })));
  const activeRegion = nearestRegion(input.position).name;
  const target = getTarget(quest);
  const mapX = (x: number) => 5 + (x - worldBounds.minX) / (worldBounds.maxX - worldBounds.minX) * 90;
  const mapZ = (z: number) => 8 + (z - worldBounds.minZ) / (worldBounds.maxZ - worldBounds.minZ) * 82;
  const [zoom, setZoom] = useState(1);
  const [ping, setPing] = useState<[number, number] | null>(null);
  return <div>
    <p className="mb-4 text-sm text-[#67583f]">Serbest keşif · Altın: sıradaki hedef · Beyaz: konumun · İşaret koymak ışınlamaz. Stilize harita tarihî rota iddiası taşımaz.</p>
    <div className="relative h-[45vh] min-h-64 overflow-auto rounded border border-[#b3a07d] bg-[#d5c6a7]" onWheel={e => setZoom(v => Math.max(1, Math.min(2.5, v - e.deltaY * 0.001)))}>
      <div role="button" tabIndex={0} aria-label="Haritaya işaret koy" onKeyDown={e => { if (e.key === 'Enter') setPing(ping ? null : [48, 52]); }} onClick={e => { const rect = e.currentTarget.getBoundingClientRect(); setPing(ping ? null : [(e.clientX - rect.left) / rect.width * 100, (e.clientY - rect.top) / rect.height * 100]); }} className="relative min-h-full origin-top-left cursor-crosshair bg-[radial-gradient(ellipse_at_20%_25%,#8e9b7166,transparent_35%),radial-gradient(ellipse_at_70%_60%,#98856566,transparent_45%)]" style={{ width: `${zoom * 100}%`, height: `${zoom * 45}vh` }}>
        <svg viewBox="0 0 1000 700" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {regions.map(r => <ellipse key={r.name} cx={mapX(r.x) * 10} cy={mapZ(r.z) * 7} rx={regionRadii[r.name] / 2300 * 900} ry={regionRadii[r.name] / 1540 * 574} fill={r.name === 'Laleli Dağı' ? '#d9dfd3' : '#89916c'} fillOpacity="0.25" stroke="#8e8061" strokeDasharray="3 5" />)}
          {roadLinks.map(([from, to]) => {
            const a = regions.find(r => r.name === from)!; const b = regions.find(r => r.name === to)!;
            return <line key={from + to} x1={mapX(a.x) * 10} y1={mapZ(a.z) * 7} x2={mapX(b.x) * 10} y2={mapZ(b.z) * 7} stroke="#92784f" strokeWidth="3" />;
          })}
          <path d={mountainTrail.map(([x, z], i) => `${i ? 'L' : 'M'}${mapX(x) * 10},${mapZ(z) * 7}`).join(' ')} fill="none" stroke="#8a8c7c" strokeWidth="2" />
          {target && <line x1={mapX(input.position[0]) * 10} y1={mapZ(input.position[2]) * 7} x2={mapX(target.position[0]) * 10} y2={mapZ(target.position[2]) * 7} stroke="#7a5724" strokeWidth="2" strokeDasharray="4 5" />}
        </svg>
        {regions.map(r => <div key={r.name} style={{ left: `${mapX(r.x)}%`, top: `${mapZ(r.z)}%` }} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-center">
          <div className={`mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-full ${r.name === activeRegion ? 'border-2 border-dashed border-[#7a1f2b] bg-[#f4e9d3] text-[#7a1f2b]' : 'text-[#6b624d]'}`}>{r.name === activeRegion ? <Compass className="h-5 w-5" /> : <Mountain className="h-5 w-5" />}</div>
          <p className="whitespace-nowrap text-sm font-bold">{r.name}</p><p className="text-xs text-[#645c49]">{r.name === activeRegion ? 'Buradasın' : r.subtitle}</p>
        </div>)}
        <span className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#344334] bg-white" style={{ left: `${mapX(input.position[0])}%`, top: `${mapZ(input.position[2])}%` }} />
        {target && <span className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-xl font-bold text-[#694515]" style={{ left: `${mapX(target.position[0])}%`, top: `${mapZ(target.position[2])}%` }}>◆</span>}
        {ping && <div className="pointer-events-none absolute text-[#2f5d8a]" style={{ left: `${ping[0]}%`, top: `${ping[1]}%` }}><Map className="h-6 w-6" /><span className="whitespace-nowrap text-xs">İşaretin</span></div>}
        <span className="absolute right-4 top-4 text-sm">K ↑</span>
      </div>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-[#64583f]">Tıkla: işaret koy / kaldır · Tekerlek: yakınlaştır</p><div className="flex gap-2"><button aria-label="Haritayı uzaklaştır" className={quietButton} onClick={() => setZoom(v => Math.max(1, v - 0.25))}>−</button><button aria-label="Haritayı yakınlaştır" className={quietButton} onClick={() => setZoom(v => Math.min(2.5, v + 0.25))}>+</button></div></div>
  </div>;
}

function TouchControls({ action }: { action: () => void }) {
  const start = useRef<[number, number] | null>(null);
  const look = useRef<[number, number] | null>(null);
  const [stick, setStick] = useState([0, 0]);
  const [run, setRun] = useState(false);
  return <div className="pointer-events-none absolute inset-0 z-20 touch-none">
    <div className="pointer-events-auto absolute inset-y-24 right-0 w-1/2" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); look.current = [e.clientX, e.clientY]; }} onPointerMove={e => { if (!look.current) return; const s = useGame.getState().settings; input.yaw -= (e.clientX - look.current[0]) * 0.005 * s.sensitivity; input.pitch += (e.clientY - look.current[1]) * 0.005 * s.sensitivity * (s.invertY ? -1 : 1); look.current = [e.clientX, e.clientY]; }} onPointerUp={() => { look.current = null; }} onPointerCancel={() => { look.current = null; }} />
    <div className="pointer-events-auto absolute bottom-8 left-6 flex h-28 w-28 items-center justify-center rounded-full border border-[#ead7ad66] bg-[#17221a77]" aria-label="Yürümek için sanal çubuk" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); start.current = [e.clientX, e.clientY]; }} onPointerMove={e => { if (!start.current) return; const dx = Math.max(-42, Math.min(42, e.clientX - start.current[0])); const dy = Math.max(-42, Math.min(42, e.clientY - start.current[1])); input.moveX = dx / 42; input.moveY = -dy / 42; input.run = run || Math.hypot(dx, dy) > 36; setStick([dx, dy]); }} onPointerUp={() => { start.current = null; input.moveX = 0; input.moveY = 0; input.run = run; setStick([0, 0]); }} onPointerCancel={() => { start.current = null; clearInput(); setStick([0, 0]); }}>
      <span className="h-12 w-12 rounded-full border border-[#dfc58c] bg-[#e3d2af66]" style={{ transform: `translate(${stick[0]}px,${stick[1]}px)` }} />
    </div>
    <div className="pointer-events-auto absolute bottom-7 right-5 flex items-end gap-3">
      <div className="flex flex-col gap-2"><button className={`${quietButton} h-14 min-w-14 bg-[#18231bd9] text-[#f4e9d3]`} onClick={() => { input.firstPerson = !input.firstPerson; }} aria-label="Kamerayı değiştir"><Maximize2 className="h-5 w-5" /></button><button aria-pressed={run} className={`${quietButton} h-14 min-w-14 bg-[#18231bd9] text-[#f4e9d3]`} onClick={() => { setRun(!run); input.run = !run; }}>{run ? 'Yürü' : 'Koş'}</button></div>
      <button className={`${quietButton} h-16 bg-[#18231bd9] text-[#f4e9d3]`} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); input.jump = true; input.jumpHeld = true; navigator.vibrate?.(10); }} onPointerUp={() => { input.jumpHeld = false; }} onPointerCancel={() => { input.jumpHeld = false; }} onLostPointerCapture={() => { input.jumpHeld = false; }} onClick={e => { if (e.detail === 0) input.jump = true; }}>Zıpla</button><button className={`${goldButton} h-20 w-20 rounded-full px-1`} onClick={() => { navigator.vibrate?.(10); action(); }}>Etkileş</button>
    </div>
  </div>;
}

const CompassStrip = memo(function CompassStrip({ heading, x, y, z }: { heading: number; x: number; y: number; z: number }) {
  const quest = useGame(useShallow(s => ({ character: s.character, scene: s.scene, step: s.step })));
  const target = useMemo(() => getTarget(quest), [quest.character, quest.scene, quest.step]);
  const normalize = (angle: number) => ((angle % 360) + 360) % 360;
  const delta = (angle: number) => normalize(angle - heading + 180) - 180;
  const bearing = target ? normalize(Math.atan2(target.position[0] - x, z - target.position[2]) * 180 / Math.PI) : 0;
  const distance = target ? Math.round(Math.hypot(target.position[0] - x, target.position[1] - y, target.position[2] - z)) : 0;
  const height = target ? target.position[1] - y : 0;
  const reached = target && canReach(target.id, [x, y, z], target.position);
  const offset = delta(bearing);
  const directions: Record<number, string> = { 0: 'K', 45: 'KD', 90: 'D', 135: 'GD', 180: 'G', 225: 'GB', 270: 'B', 315: 'KB' };
  return <div role="img" aria-label={`Pusula: ${heading} derece.${target ? ` ${target.name}, ${distance} metre, yön ${Math.round(bearing)} derece, yükseklik farkı ${Math.round(height)} metre.` : ' Tüm açılış hedefleri tamamlandı.'}`} className="relative col-span-2 row-start-2 h-16 min-w-0 overflow-hidden rounded-xl border border-[#c8a24a66] bg-[#1e0e12ed] lg:col-span-1 lg:col-start-2 lg:row-start-1">
    <div aria-hidden="true" className="absolute inset-x-4 top-1 h-7 overflow-hidden">
      {Array.from({ length: 24 }, (_, index) => index * 15).map(angle => {
        const difference = delta(angle);
        if (Math.abs(difference) > 64) return null;
        return <span key={angle} className="absolute top-0 -translate-x-1/2 text-xs text-[#f4e9d3]" style={{ left: `${50 + difference / 120 * 100}%` }}>
          {directions[angle] || angle}<span className={`mx-auto mt-1 block w-px bg-[#e6d2ac] ${angle % 45 === 0 ? 'h-2' : 'h-1'}`} />
        </span>;
      })}
      <span className="absolute left-1/2 top-0 h-7 w-px bg-[#e8bd60]" />
    </div>
    {target ? <span aria-hidden="true" className="absolute bottom-1 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded bg-[#2d1720] px-2 py-1 text-xs text-[#ffe2a0]" style={{ left: `${Math.max(20, Math.min(80, 50 + offset / 120 * 100))}%` }}><span className="text-base">{offset < -60 ? '‹' : offset > 60 ? '›' : '◇'}</span>{reached ? 'Vardın' : `${distance} m`}{Math.abs(height) >= 1.7 && ` · ${height > 0 ? '↑' : '↓'} ${Math.round(Math.abs(height))} m`}</span> : <span className="absolute inset-x-0 bottom-2 text-center text-xs text-[#e4d4b6]">Bahçe keşfi</span>}
  </div>;
});

const MiniMap = memo(function MiniMap({ x, z, heading }: { x: number; z: number; heading: number; step?: number }) {
  const quest = useGame(useShallow(s => ({ character: s.character, scene: s.scene, step: s.step })));
  const target = useMemo(() => getTarget(quest), [quest.character, quest.scene, quest.step]);
  const region = nearestRegion([x, 0, z]);
  const layout = useMemo(() => <>
    <path d="M0 -75V70 M-60 -5H62" stroke="#b6a279" strokeWidth="10" />
    {buildingLayout(region.name).map((b, i) => <rect key={i} x={b.x - b.w / 2} y={b.z - b.d / 2} width={b.w} height={b.d} fill="#a99b7e" />)}
    {rooms.filter(room => room.region === region.name).map(room => <g key={room.id}>
      <rect x={room.x - room.w / 2} y={room.z - room.d / 2} width={room.w} height={room.d} fill="#c5b38a" stroke="#e2d2ab" strokeWidth="1" />
      {(room.levels || 1) > 1 && <path d={`M${room.x + room.w / 2 + 2} ${room.z + room.d / 2 + 6}V${room.z - room.d / 2 - 2}`} stroke="#e5c369" strokeWidth="3" />}
    </g>)}
    {region.name === 'Laleli Dağı' && <>
      {[50, 100, 150, 200, 250].map(r => <circle key={r} r={r} fill="none" stroke="#9da896" strokeWidth="2" />)}
      <path d={mountainTrail.map(([px, pz], i) => `${i ? 'L' : 'M'}${px - region.x},${pz - region.z}`).join(' ')} fill="none" stroke="#d5cda9" strokeWidth="4" />
    </>}
    {region.name === 'İsfahan' && <circle cx="0" cy="5" r="6" fill="#6bada7" stroke="#e3d0ac" strokeWidth="2" />}
  </>, [region.name, region.x, region.z]);
  let dx = target ? (target.position[0] - x) * 0.6 : 0;
  let dz = target ? (target.position[2] - z) * 0.6 : 0;
  const length = Math.hypot(dx, dz);
  if (length > 57) { dx *= 57 / length; dz *= 57 / length; }
  return <svg viewBox="0 0 144 144" role="img" aria-label={`Kuzey sabit mini harita. Konum ${Math.round(x)}, ${Math.round(z)}. ${target ? `Hedef: ${target.name}.` : 'Açılış tamamlandı.'}`} className="h-full w-full">
    <defs><clipPath id="garden-minimap"><circle cx="72" cy="72" r="71" /></clipPath></defs>
    <g clipPath="url(#garden-minimap)">
      <rect width="144" height="144" fill="#354735" />
      <g transform={`translate(${72 - (x - region.x) * 0.6},${72 - (z - region.z) * 0.6}) scale(0.6)`}>
        {layout}
      </g>
      {target && <g transform={`translate(${72 + dx},${72 + dz})`}><path d="M0 -6L6 0L0 6L-6 0Z" fill="#f6d16f" stroke="#372919" strokeWidth="1.5" /></g>}
      <g transform={`translate(72,72) rotate(${heading})`}><path d="M0 -8L5 6L0 3L-5 6Z" fill="#fff6df" stroke="#20231c" strokeWidth="1.5" /></g>
    </g>
    <text x="72" y="17" textAnchor="middle" fill="#fff0cb" fontSize="12" fontFamily="Georgia">K</text>
  </svg>;
});

function HUD({ open, touch, act, notice, soundActive }: { open: (p: Panel) => void; touch: boolean; act: () => void; notice: string; soundActive: boolean }) {
  const hud = useGame(useShallow(s => ({ hikmet: s.hikmet, sevda: s.sevda, totalHikmet: s.totalHikmet, totalSevda: s.totalSevda, character: s.character, scene: s.scene, step: s.step, phase: s.phase, hints: s.settings.hints })));
  const game = { ...hud, settings: { hints: hud.hints }, recover: (near?: boolean) => useGame.getState().recover(near), saveCard: () => useGame.getState().saveCard() };
  const transfer = useTransfer(state => state.current);
  const audio = useSyncExternalStore(subscribeMusicStatus, getMusicStatus, getMusicStatus);
  const [telemetry, setTelemetry] = useState(() => {
    const position = input.reset ? useGame.getState().safePosition : input.position;
    const target = getTarget(useGame.getState())?.position;
    return { distance: target ? Math.round(Math.hypot(...position.map((value, axis) => value - target[axis]))) : 0,
      yaw: 0, x: position[0], y: position[1], z: position[2], moving: false };
  });
  const [card, setCard] = useState(false);
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    setWaiting(0); if (game.phase !== 'explore') return;
    const timer = setInterval(() => setWaiting(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, [game.scene, game.step, game.phase]);
  useEffect(() => {
    const timer = setInterval(() => setTelemetry(previous => {
      if (input.reset) return previous;
      const [x, y, z] = input.position;
      const distance = Math.round(input.distance);
      const yaw = Math.round(((-input.yaw * 180 / Math.PI) % 360 + 360) % 360);
      const moving = Math.hypot(x - previous.x, z - previous.z) > 0.015;
      // Same state object when nothing visible changed: a standing player no longer re-renders the HUD 8×/s.
      if (!moving && !previous.moving && distance === previous.distance && yaw === previous.yaw && Math.abs(y - previous.y) < 0.01) return previous;
      return { distance, yaw, x, y, z, moving };
    }), 120);
    return () => clearInterval(timer);
  }, []);
  const target = useMemo(() => getTarget(hud), [hud.character, hud.scene, hud.step]);
  const scene = useMemo(() => getScene(hud), [hud.character, hud.scene]);
  const taskCount = useMemo(() => getObjectives(hud).length, [hud.character, hud.scene]);
  return <div className="pointer-events-none absolute inset-0 z-10 p-4 text-[#f4e9d3] md:p-6 [@media(max-height:550px)]:p-2">
    <div className="grid grid-cols-[1fr_auto] items-start gap-4 lg:grid-cols-[1fr_1.1fr_1fr] [@media(max-height:550px)]:gap-2">
      <div className="flex items-center gap-3"><button aria-label="Duraklat" onClick={() => open('pause')} className={`pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[#d4bc7b66] bg-[#18231de6] ${focus}`}><Pause className="h-5 w-5" /></button><div className="rounded border border-[#d4bc7b44] bg-[#18231de6] px-4 py-2 [@media(max-height:550px)]:flex [@media(max-height:550px)]:items-center [@media(max-height:550px)]:gap-3 [@media(max-height:550px)]:py-1"><span className="text-xs text-[#dfcb9e]">HİKMET</span><p className="text-xl tabular-nums">{game.hikmet}<span className="ml-4 text-xs text-[#e5decd]">Sevda {game.sevda}</span></p><p className="text-xs text-[#dfd5bd] [@media(max-height:550px)]:hidden">Toplam {game.totalHikmet} H · {game.totalSevda} S</p></div></div>
      <CompassStrip heading={telemetry.yaw} x={telemetry.x} y={telemetry.y} z={telemetry.z} />
      <div className="pointer-events-auto flex justify-end gap-2"><button aria-label="Görev günlüğü" className={`${quietButton} bg-[#18231de6] px-3`} onClick={() => open('quests')}><ScrollText className="h-5 w-5" /></button><button aria-label="Haritayı aç" className={`${quietButton} bg-[#18231de6] px-3`} onClick={() => open('map')}><Map className="h-5 w-5" /></button><button aria-label="Âşıklar Sandığı" className={`${quietButton} bg-[#18231de6] px-3`} onClick={() => open('codex')}><BookOpen className="h-5 w-5" /></button></div>
    </div>
    <div className="mt-5 flex justify-between gap-6 [@media(max-height:550px)]:mt-2">
      <div className="max-w-72 self-start rounded-sm border-l-2 border-[#d7b66b] bg-[#18231de6] p-4 [@media(max-height:550px)]:p-2">
        <p className="text-xs tracking-[0.17em] text-[#e4c982]">{scene ? `${game.character === 'asli' ? 'ASLI' : 'KEREM'} ROTASI · ${game.scene + 1}/6` : 'ORTAK AÇILIŞ'} · {Math.min(game.step, taskCount)}/{taskCount} HEDEF</p><h2 className="mb-3 mt-2 text-xl [@media(max-height:550px)]:hidden">{scene?.title || 'Kaderin İki Yüzü'}</h2>
        <p role={notice || transfer ? 'status' : undefined} className="flex items-start gap-2 text-sm leading-6"><span className="text-[#f0cb76]">◇</span>{transfer ? (transfer.mode === 'give' ? 'Eşya uzatılıyor…' : 'Eşya alınıyor…') : notice || target?.title || 'Fidanlar doğru kişilere ulaştı.'}</p>
        <p className="mt-2 text-xs text-[#dfd5bd] [@media(max-height:550px)]:hidden">{target ? `${telemetry.distance} metre · ${target.detail}` : 'Görev tamamlandı · Otomatik kaydedildi'}</p>
        <p className="mt-2 text-xs text-[#e4c982]">Yükseklik {Math.round(telemetry.y)} m{target && target.position[1] - telemetry.y > 2 && target.position[1] < 10 ? ' · Üst kat: sağ dış merdiveni kullan' : ''}</p>
        {waiting >= 90 && <p className="mt-3 text-sm text-[#f3d28a]">Q ile hedefe bakabilirsin.</p>}{waiting >= 180 && <button className={`${quietButton} pointer-events-auto mt-3 w-full bg-[#293321]`} onClick={() => game.recover(true)}>Yardım · Hedefin Yakınına Dön</button>}
      </div>
      <div className="hidden flex-col items-end gap-4 md:flex [@media(max-height:550px)]:gap-2">
        <button onClick={() => open('map')} aria-label="Mini harita, büyük haritayı aç" className={`pointer-events-auto relative h-36 w-36 overflow-hidden rounded-full [@media(max-height:550px)]:h-24 [@media(max-height:550px)]:w-24 border-2 border-[#d5bc7b] bg-[#354735ef] ${focus}`}>
          <MiniMap x={telemetry.x} z={telemetry.z} heading={telemetry.yaw} />
        </button>
        <button onClick={() => setCard(!card)} aria-expanded={card} className={`pointer-events-auto flex min-h-11 items-center gap-2 rounded-sm border border-[#a5b59088] bg-[#23422ce6] px-3 text-sm ${focus}`}><Leaf className="h-4 w-4" /><span className="[@media(max-height:550px)]:sr-only">Edebiyat Kartı</span></button>
        {card && <div className="pointer-events-auto max-h-[45vh] w-64 overflow-y-auto rounded-sm bg-[#f4e9d3] p-5 text-[#2f3827]"><p className="text-xs text-[#476640]">EDEBİYAT KARTI</p><h3 className="my-2 text-xl">{scene?.card || literatureCard.title}</h3><p className="text-sm leading-6">{scene?.cardText || literatureCard.text}</p><button className={`${quietButton} mt-3 w-full`} onClick={() => { game.saveCard(); setCard(false); }}>Sandığa kaydet<Check className="h-4 w-4" /></button></div>}
      </div>
    </div>
    {(soundActive || audio.startsWith('Çalıyor:')) && <p className={`absolute left-1/2 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 truncate rounded bg-[#1e0e12ed] px-3 py-1 text-xs text-[#f4e9d3] ${touch ? 'bottom-1' : 'bottom-16'}`}>{audio.startsWith('Çalıyor:') ? audio.split(' · ').slice(0, 2).join(' · ') : telemetry.moving ? 'Ayak sesleri · Hafif rüzgâr' : 'Ortam: hafif rüzgâr'}</p>}
    {!touch && !transfer && target && canReach(target.id, [telemetry.x, telemetry.y, telemetry.z], target.position) && <button onClick={act} className={`pointer-events-auto absolute bottom-24 left-1/2 flex min-h-12 -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-sm border border-[#dabc76] bg-[#19231bef] px-5 text-base ${focus}`}><span className="rounded border border-[#dabc76] px-2 py-1 text-sm">E</span>{target.action}</button>}
    {!touch && game.settings.hints && game.phase === 'explore' && <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[#f0e4cd]"><p className="rounded bg-[#18231de6] px-3 py-2">W A S D · Yürü <span className="mx-2">/</span> Shift · Koş <span className="mx-2">/</span> Space · Zıpla <span className="mx-2">/</span> E · Etkileş</p><p className="rounded bg-[#18231de6] px-3 py-2">M · Harita <span className="mx-2">/</span> V · Kamera <span className="mx-2">/</span> ESC · Duraklat</p></div>}
  </div>;
}

export default function App() {
  const core = useGame(useShallow(s => ({ screen: s.screen, character: s.character, scene: s.scene, step: s.step, phase: s.phase, flags: s.flags, introSeen: s.introSeen, runId: s.runId, settings: s.settings, finalType: s.finalType, claimedCount: s.claimedRewards.length })));
  const game = { ...core, claimedRewards: { length: core.claimedCount }, setScreen: useGame.getState().setScreen, finishIntro: useGame.getState().finishIntro, recover: useGame.getState().recover };
  const [panel, setPanel] = useState<Panel>(null);
  const { shown: shownPanel, leaving: panelLeaving } = usePresence(panel, game.settings.reducedMotion ? 0 : 180);
  const [inspectionId, setInspectionId] = useState<string | null>(null);
  const [music, setMusicState] = useState(true);
  const [storyPage, setStoryPage] = useState(0);
  const [notice, setNotice] = useState('');
  const [highlight, setHighlight] = useState(false);
  const [locked, setLocked] = useState(false);
  const [pointerFallback, setPointerFallback] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [portrait, setPortrait] = useState(false);
  const gameArea = useRef<HTMLDivElement>(null);
  const touchDevice = game.settings.touch || (typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
  const touch = touchDevice || pointerFallback;
  const inGame = game.screen === 'game';
  const [ashStep, setAshStep] = useState(0);
  const [sazPlaying, setSazPlaying] = useState(false);
  const [sazRecital, setSazRecital] = useState(false);
  const [recitalPlaying, setRecitalPlaying] = useState(false);
  const [sazHit, setSazHit] = useState<{ string: number; id: number } | null>(null);
  const sazScene = inGame && game.character === 'kerem' && sazPlaying && (
    (game.scene === 3 && game.phase === 'summary' && game.flags.kerem4 === 'B') ||
    (game.scene === 2 && game.phase === 'puzzle' && getTarget(game)?.id === 'poem' && sazRecital)
  );
  useEffect(() => { if (!sazScene) { setSazPlaying(false); setSazHit(null); setSazRecital(false); } }, [sazScene]);
  const pluckSaz = useCallback((string: number) => setSazHit(hit => ({ string, id: (hit?.id ?? 0) + 1 })), []);
  const ashScene = inGame && game.phase === 'ending' && game.finalType === 'traditional';
  useEffect(() => { if (!ashScene) setAshStep(0); }, [ashScene]);
  const story = inGame && !game.introSeen;
  const inspectedTarget = inGame && game.phase === 'explore' && inspectionId ? getTarget(game) : null;
  const inspecting = inspectedTarget?.id === inspectionId && !!inspectedTarget;
  const paused = !inGame || !!panel || inspecting || story || portrait || game.phase !== 'explore' || (!touch && !locked);
  const close = useCallback(() => setPanel(null), []);
  const open = useCallback((p: Panel) => {
    const state = useGame.getState();
    if (p === 'shop' && state.screen === 'game' && state.phase === 'explore' && ['Gurbet Yolları', 'Laleli Dağı'].includes(nearestRegion(input.position).name)) {
      setNotice('Heybeyi güvenli bir yerleşimde veya ana menüde açabilirsin.'); return;
    }
    document.exitPointerLock?.(); clearInput(); setPanel(p);
  }, []);
  const performAction = useCallback(() => {
    if (useTransfer.getState().current) return;
    const before = useGame.getState();
    const target = getTarget(before);
    if (interact()) {
      playDing();
      const state = useGame.getState();
      const transfer = useTransfer.getState().current;
      setNotice(!transfer && state.phase === 'explore' ? `Tamamlandı: ${target?.name}` : '');
      if (state.phase !== 'explore') { document.exitPointerLock?.(); clearInput(); }
    } else setNotice('Etkileşim için görev işaretine yaklaş.');
  }, []);
  const closeInspection = useCallback(() => setInspectionId(null), []);
  const act = useCallback(() => {
    const state = useGame.getState();
    const target = getTarget(state);
    if (state.phase === 'explore' && !useTransfer.getState().current && target && inspectionNotes[target.id] &&
        (target.kind === 'inspect' || target.kind === 'observe' || target.id === 'dress') &&
        canReach(target.id, input.position, target.position)) {
      document.exitPointerLock?.();
      clearInput();
      setInspectionId(target.id);
      return;
    }
    performAction();
  }, [performAction]);
  useEffect(() => { closeInspection(); }, [inGame, game.runId, game.scene, game.step, closeInspection]);
  useEffect(() => {
    if (game.phase !== 'explore') { document.exitPointerLock?.(); clearInput(); }
  }, [game.phase]);
  useEffect(() => {
    const media = matchMedia('(orientation: portrait)');
    const update = () => setPortrait(touchDevice && media.matches);
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, [touchDevice]);
  useEffect(() => { configureAudio(game.settings); }, [game.settings.masterVolume, game.settings.volume, game.settings.effects]);
  useEffect(() => { setMusic(music && !recitalPlaying); }, [music, recitalPlaying]);
  useEffect(() => { setAudioActive(inGame && !paused); }, [inGame, paused]);
  useEffect(() => { setStoryUnderscore(inGame && (story || ['dialogue', 'inner', 'ending', 'closing'].includes(game.phase))); }, [inGame, story, game.phase]);
  useEffect(() => {
    if (!inGame) { setMusicRegion('İsfahan'); return; }
    let region = 'İsfahan';
    const updateRegion = () => {
      const state = useGame.getState();
      region = musicRegionAt(input.reset ? state.safePosition : input.position, region);
      setMusicRegion(region);
    };
    updateRegion();
    const timer = setInterval(updateRegion, 750);
    return () => clearInterval(timer);
  }, [inGame, game.scene]);
  useEffect(() => () => disposeAudio(), []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 4000); return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (!inGame || panel || story) clearInput();
    const onLock = () => { setLocked(!!document.pointerLockElement); if (!document.pointerLockElement) clearInput(); };
    const down = (e: KeyboardEvent) => {
      if (!inGame || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const onButton = e.target instanceof HTMLElement && !!e.target.closest('button');
      if (e.defaultPrevented || panel || inspecting) return;
      if (game.phase === 'explore' && ['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (story) { if ((e.code === 'Space' || e.code === 'Enter') && !onButton) { e.preventDefault(); setStoryPage(p => { if (p >= opening.length - 1) { useGame.getState().finishIntro(); return 0; } return p + 1; }); } return; }
      if (e.code === 'KeyP' || e.code === 'Escape') { open('pause'); return; }
      if (game.phase !== 'explore') return;
      const panels: Record<string, Panel> = { KeyM: 'map', Tab: 'quests', KeyK: 'codex', KeyB: 'shop' };
      if (panels[e.code]) { open(panels[e.code]); return; }
      if (e.code === 'KeyV') input.firstPerson = !input.firstPerson;
      if (e.code === 'KeyQ') input.focusTarget = true;
      if (e.code === 'KeyE' && !paused) act();
      if (e.code === 'Space' && !paused) input.jump = true;
      if (e.code === 'KeyF' && Date.now() > cooldown) {
        setHighlight(true); setCooldown(Date.now() + 10000); setNotice('Hatıra Gözü — görev nesnesi altın ışıkla vurgulandı.');
        window.setTimeout(() => setHighlight(false), 3000);
      }
      input.keys.add(e.code);
    };
    const up = (e: KeyboardEvent) => { input.keys.delete(e.code); };
    const move = (e: MouseEvent) => {
      if (!document.pointerLockElement || paused) return;
      input.yaw -= e.movementX * 0.0024 * game.settings.sensitivity;
      input.pitch += e.movementY * 0.0024 * game.settings.sensitivity * (game.settings.invertY ? -1 : 1);
    };
    const context = (e: Event) => { e.preventDefault(); };
    document.addEventListener('pointerlockchange', onLock); window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('mousemove', move); window.addEventListener('blur', clearInput); document.addEventListener('contextmenu', context);
    return () => { document.removeEventListener('pointerlockchange', onLock); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('mousemove', move); window.removeEventListener('blur', clearInput); document.removeEventListener('contextmenu', context); };
  }, [inGame, panel, inspecting, story, paused, act, open, game.phase, game.settings.sensitivity, game.settings.invertY, cooldown]);
  useEffect(() => {
    let frame = 0; let previous: boolean[] = [];
    const poll = () => {
      const pad = navigator.getGamepads?.()[0];
      if (pad && inGame) {
        const pressed = (i: number) => pad.buttons[i]?.pressed && !previous[i];
        if (pressed(9)) open('pause');
        if (paused && !story) {
          const buttons = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"] :is(button, input, select, [tabindex]):not(:disabled):not([tabindex="-1"])'));
          const index = buttons.indexOf(document.activeElement as HTMLElement);
          if (pressed(12)) buttons[(index - 1 + buttons.length) % buttons.length]?.focus();
          if (pressed(13)) buttons[(index + 1) % buttons.length]?.focus();
          if (pressed(0)) (document.activeElement as HTMLElement)?.click?.();
        }
        if (!paused) {
          if (pressed(0)) input.jump = true;
          if (pressed(2)) act();
          if (pressed(3)) input.firstPerson = !input.firstPerson;
          if (pressed(8)) open('map');
          if (pressed(12)) open('quests');
          if (pressed(13)) open('codex');
        }
        previous = pad.buttons.map(b => b.pressed);
      }
      frame = requestAnimationFrame(poll);
    };
    frame = requestAnimationFrame(poll); return () => cancelAnimationFrame(frame);
  }, [inGame, paused, open, act, story]);
  const startPointer = async () => {
    const area = gameArea.current;
    if (touch) return;
    if (!area?.requestPointerLock) { setPointerFallback(true); return; }
    try { await area.requestPointerLock(); } catch { setPointerFallback(true); }
  };
  const goMenu = () => { close(); game.setScreen('menu'); };
  const storyNext = () => { if (storyPage < opening.length - 1) setStoryPage(p => p + 1); else { game.finishIntro(); setStoryPage(0); } };
  return <div data-reduced-motion={game.settings.reducedMotion} onPointerDownCapture={() => { unlockAudio(); }} onKeyDownCapture={() => { unlockAudio(); }} className={`relative h-dvh min-h-[360px] w-full overflow-x-hidden overflow-y-hidden bg-gece font-serif ${game.settings.textSize === 'L' ? 'text-lg [&_p.text-sm]:text-base' : 'text-base'} ${game.settings.reducedMotion ? '[&_*]:animate-none [&_*]:transition-none' : ''} ${game.settings.contrast ? '[&_p]:contrast-125' : ''}`} style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)', overscrollBehavior: 'none', userSelect: 'none', touchAction: 'none' }}>
    {(game.screen === 'menu' || game.screen === 'characterSelect') && <MenuBackdrop />}
    <div ref={gameArea} className="absolute inset-0">{inGame && !story && !portrait && <GraphicsBoundary allowOverlay={game.phase === 'bonus' || sazScene}>
      <Suspense fallback={<div role="status" className="grid h-full place-content-center bg-[#202b24] p-6 text-[#f4e9d3]">3B dünya hazırlanıyor…</div>}>
        <World active={inGame} paused={paused} idle={inGame && !!panel} highlight={highlight} ashStep={ashScene ? ashStep : null} sazScene={sazScene} sazHit={sazHit} recitalPlaying={recitalPlaying} />
      </Suspense>
    </GraphicsBoundary>}</div>
    {game.screen === 'menu' && <MainMenu open={open} music={music} toggleMusic={() => setMusicState(v => !v)} />}
    {game.screen === 'pretest' && <Assessment mode="pre" onClose={() => game.setScreen('characterSelect')} />}
    {game.screen === 'characterSelect' && <CharacterSelect back={() => game.setScreen('menu')} />}
    {inGame && !story && !panel && !portrait && <PickupMemories />}
    {inGame && !story && !ashScene && !sazScene && <HUD open={open} touch={touch} act={act} notice={notice} soundActive={!paused && game.settings.effects > 0 && game.settings.masterVolume > 0} />}
    {inGame && !paused && touch && <TouchControls action={act} />}
    {inGame && !story && !panel && !inspecting && game.phase === 'explore' && !locked && !touch && <div className="absolute inset-0 z-20 grid place-content-center gap-2 bg-[#111b1433] p-4 text-[#fff0d2]">
      <button onClick={startPointer} className={`min-h-11 rounded-sm border border-[#d9bc76] bg-[#19231aeb] px-8 py-5 text-xl ${focus}`}><span className="mb-2 block text-center text-xs tracking-[0.2em] text-[#e4c582]">{getScene(game)?.title || 'İSFAHAN · SARAY BAHÇESİ'}</span>Oynamak için tıkla<span className="mt-3 block text-sm text-[#ebe1cb]">WASD ile yürü · Fareyle etrafa bak · ESC ile serbest bırak</span></button>
      <button className={`min-h-11 rounded-sm border border-[#d9bc76] bg-[#19231aeb] px-4 text-sm ${focus}`} onClick={() => setPointerFallback(true)}>Fare kilidi olmadan oyna</button>
    </div>}
    {inGame && !story && !panel && !portrait && <RouteFlow onPause={() => open('pause')} ashStep={ashStep} onAshStep={setAshStep} sazScene={sazScene} startSaz={(recital = false) => { setSazRecital(recital); setSazPlaying(true); }} closeSaz={() => setSazPlaying(false)} onPluck={pluckSaz} sazRecital={sazRecital} onRecitalPlaying={setRecitalPlaying} />}
    {inspecting && inspectedTarget && !panel && !portrait && <Dialog title={inspectedTarget.name} eyebrow="GÖREV NESNESİ" subtitles onClose={closeInspection}>
      <ObjectMemory id={inspectedTarget.id} />
      <p className="mb-4 text-base leading-7">{inspectionNotes[inspectedTarget.id]}</p>
      <button className={goldButton} onClick={() => { closeInspection(); performAction(); }}>Göreve Devam Et<ArrowRight className="h-4 w-4" /></button>
    </Dialog>}
    {game.screen === 'results' && <Results />}
    {story && <Dialog title={storyPage === 0 ? 'Kaderin İki Yüzü' : 'Bir elmanın iki yarısı'} eyebrow={`ORTAK AÇILIŞ · ${storyPage + 1} / ${opening.length}`} onClose={() => { game.finishIntro(); setStoryPage(0); }} wide>
      <OpeningMemory page={storyPage} text={opening[storyPage].text} speaker={opening[storyPage].speaker} reducedMotion={game.settings.reducedMotion} />
      <div className="sticky -bottom-5 mt-5 flex items-center justify-between gap-3 bg-[#f4e9d3] pb-1 pt-3 md:-bottom-6"><button className={quietButton} onClick={() => { game.finishIntro(); setStoryPage(0); }}>Açılışı geç</button><button className={goldButton} onClick={storyNext}>{storyPage < opening.length - 1 ? 'Devam Et' : 'Bahçeye Gir'}<ArrowRight className="h-4 w-4" /></button></div>
    </Dialog>}
    {shownPanel && <Dialog leaving={panelLeaving} title={{ settings: 'Ayarlar', codex: 'Âşıklar Sandığı', shop: 'Âşığın Heybesi', help: 'Yolculuk Rehberi', about: 'Bir kültürel miras yolculuğu', pause: 'Bir nefeslik mola', map: 'Kültür Coğrafyası', quests: 'Görev Günlüğü', notebook: 'Âşığın Defteri' }[shownPanel]} eyebrow={{ settings: 'KENDİ RİTMİNİ BUL', codex: 'SÖZ UÇAR, HİKMET KALIR', shop: 'YOL HAZIRLIĞI', help: 'KONTROLLER', about: 'KEREM İLE ASLI', pause: 'YOLCULUĞUN BURADA BEKLİYOR', map: 'DÜNYA HARİTASI', quests: 'KADERİN İKİ YÜZÜ', notebook: 'DÖRT DİZE, BİR HATIRA' }[shownPanel]} onClose={close} wide={['map', 'quests', 'codex', 'shop', 'notebook'].includes(shownPanel)}>
      {shownPanel === 'settings' && <Settings />}
      {shownPanel === 'map' && <WorldMap />}
      {shownPanel === 'codex' && <Codex />}
      {shownPanel === 'shop' && <Shop />}
      {shownPanel === 'notebook' && <Notebook />}
      {shownPanel === 'quests' && <div className="space-y-5"><h3 className="text-xl">{getScene(game)?.title || 'Ortak açılış — Kaderin İki Yüzü'}</h3>{getObjectives(game).map((o, i) => <div key={o.id} className={`flex items-start gap-3 border p-4 ${i === game.step ? 'border-[#aa8232] bg-[#c8a24a11]' : 'border-[#cbbd9f]'}`}><span className="mt-1">{i < game.step ? <Check className="h-5 w-5 text-[#3e7c4f]" /> : <span className="text-sm">{i + 1}.</span>}</span><div><h3 className="text-base">{o.title}</h3><p className="mt-1 text-sm text-[#6a5a40]">{i < game.step ? 'Tamamlandı' : i === game.step ? 'İzleniyor · ' + o.detail : 'Önceki hedefi tamamla'}</p></div></div>)}<h3 className="border-t border-[#bcaa86] pt-5 text-xl">Rotanın devamı</h3>{routes[game.character].map((scene, index) => <div key={scene.id} className="flex items-start justify-between gap-3 text-sm leading-7"><span>{index + 1}. {scene.title}</span><span className="shrink-0 text-[#66583e]">{index < game.scene ? '✓ Tamamlandı' : index === game.scene ? 'Aktif sahne' : 'Sıradaki'}</span></div>)}</div>}
      {shownPanel === 'pause' && <div className="flex flex-col gap-3 [@media(max-height:550px)]:grid [@media(max-height:550px)]:grid-cols-2 [@media(max-height:550px)]:gap-2"><button className={`${goldButton} [@media(max-height:550px)]:col-span-2`} onClick={close}><Play className="h-4 w-4" />Yolculuğa Devam Et</button><button className={quietButton} onClick={() => setPanel('settings')}>Ayarlar</button><button className={quietButton} onClick={() => setPanel('map')}>Haritayı Aç</button><button className={quietButton} onClick={() => setPanel('help')}>Kontroller</button><button className={quietButton} onClick={() => setPanel('notebook')}>Âşığın Defteri</button><button className={quietButton} onClick={() => { game.recover(); setNotice('Bu sahnenin güvenli noktasına dönüldü.'); close(); }}>Takıldım · Güvenli Noktaya Dön</button><button className={quietButton} onClick={goMenu}>Ana Menü</button></div>}
      {shownPanel === 'help' && <div className="space-y-3">{[['WASD / Yön tuşları', 'Yürü'], ['Shift / Space', 'Koş / Zıpla'], ['Fare / Sağ dokunma alanı', 'Etrafa bak'], ['E / X (gamepad)', 'Yakındaki görevle etkileş'], ['M / Tab / K', 'Harita / Görevler / Sandık'], ['V / Q / F', 'Kamera / Hedefe bak / Hatıra Gözü'], ['P / ESC', 'Duraklat / Fareyi serbest bırak']].map(([keys, action]) => <div key={keys} className="flex justify-between gap-5 border-b border-[#ccbea2] py-2 text-sm"><span className="font-bold">{keys}</span><span className="text-right text-[#66563d]">{action}</span></div>)}<p className="pt-3 text-sm leading-6 text-[#67583f]">Dokunmatikte sol çubukla yürü, sağ alanda sürükleyerek bak. Gamepad: sol çubuk hareket, sağ çubuk bakış, A zıpla, X etkileş, Start duraklat.</p></div>}
      {shownPanel === 'about' && <div className="space-y-4 text-base leading-7"><Ornament /><p>Anonim Türk halk hikâyesi “Kerem ile Aslı”dan esinlenen, halk edebiyatını ve kültürel mirası keşfetmeye yönelik şiddetsiz bir 3D oyun.</p><p className="text-sm text-[#66563d]">İçerik temeli: MEB 10. sınıf Türk Dili ve Edebiyatı, s. 192–194 ve gönderilen “Kül ve Deyiş — Tam Oyun Senaryosu”. TÜBİTAK proje amacı doğrultusunda hazırlanmış bağımsız çalışma; resmî onay iddiası taşımaz.</p><p className="border-t border-[#c7b693] pt-4 text-sm text-[#66563d]">Ortak açılışın ardından iki ayrı altı sahnelik rota, bulmacalar, seçimler, geleneksel/alternatif son ve ortak kapanış oynanabilir. Dünya ve sinematikler prosedürel, sembolik uyarlamalardır. Kayıtlar yalnızca bu tarayıcıda saklanır.</p></div>}
    </Dialog>}
    {portrait && inGame && <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#19231d] p-8 text-center text-[#f4e9d3]"><RotateCcw strokeWidth={1} className="mb-6 h-16 w-16 text-[#d8b76b]" /><h2 className="mb-3 text-3xl">Cihazı yatay çevirin</h2><p className="text-base leading-7 text-[#e1d7c1]">Bahçeyi keşfetmek için biraz daha geniş bir ufuk.<br />Oyunun duraklatıldı.</p></div>}
    {new URLSearchParams(location.search).has('debug') && <div className="pointer-events-none absolute bottom-16 right-4 z-40 rounded bg-black/90 p-3 font-mono text-xs text-white">Sahne {game.scene + 1}/6 · Hedef {game.step} · {game.character}<br />Durum: {game.phase} · Ödüller: {game.claimedRewards.length}<br />Kayıt: localStorage · Fizik: 60 Hz</div>}
  </div>;
}
