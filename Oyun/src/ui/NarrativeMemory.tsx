import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '../core/store';
import { activeWord, memoryBeats, type MemorySymbol } from '../data/narrative';
import './narrative-memory.css';

let activeUtterance: SpeechSynthesisUtterance | null = null;

/** Optional, gesture-started reading. Text remains complete and usable without speech. */
export function NarrationControl({ text, onWord, onReadingChange, onFinish }: { text: string; onWord?: (index: number) => void; onReadingChange?: (reading: boolean) => void; onFinish?: () => void }) {
  const settings = useGame(state => state.settings);
  const [speaking, setSpeaking] = useState(false);
  const [available, setAvailable] = useState(false);
  const own = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(() => {
    setSpeaking(false);
    setAvailable('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);
    return () => {
      if (own.current && activeUtterance === own.current) { window.speechSynthesis.cancel(); activeUtterance = null; }
    };
  }, [text]);
  const stop = () => {
    if (own.current && activeUtterance === own.current) { window.speechSynthesis.cancel(); activeUtterance = null; }
    own.current = null; setSpeaking(false);
    onReadingChange?.(false);
  };
  return <div className="my-3 flex flex-wrap items-center gap-3">
    <button type="button" disabled={!available} aria-pressed={speaking}
      className="min-h-11 rounded-lg border border-current/40 px-4 py-2 text-sm disabled:opacity-50"
      onClick={() => {
        if (speaking) { stop(); return; }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();
        const turkish = voices.filter(voice => voice.lang.toLowerCase().startsWith('tr'));
        utterance.voice = turkish.find(voice => voice.localService) || turkish[0] || null;
        utterance.lang = 'tr-TR'; utterance.rate = 0.9;
        utterance.volume = settings.masterVolume / 100 * ((settings as { voiceVolume?: number }).voiceVolume ?? 70) / 100;
        utterance.onboundary = event => onWord?.(event.charIndex);
        const ended = () => { if (activeUtterance === utterance) activeUtterance = null; if (own.current === utterance) { setSpeaking(false); onReadingChange?.(false); } };
        utterance.onend = () => { ended(); onFinish?.(); };
        utterance.onerror = ended;
        own.current = activeUtterance = utterance; setSpeaking(true); onReadingChange?.(true); window.speechSynthesis.speak(utterance);
      }}>{speaking ? 'Anlatımı Durdur' : 'Anlatımı Dinle'}</button>
    <span className="text-xs opacity-80">{available ? 'Metni okuyarak da ilerleyebilirsin.' : 'Bu cihazda sesli anlatım kullanılamıyor.'}</span>
  </div>;
}

export function SymbolArt({ kind }: { kind: MemorySymbol }) {
  if (kind === 'apple' || kind === 'quince') return <g>
    <path d="M0-10C-17-24-29-7-24 10c4 18 18 21 24 14 7 7 22 3 25-14C30-8 16-24 0-10Z" fill={kind === 'apple' ? '#a43c39' : '#d9b348'} stroke="#ffe4a1" strokeWidth="1.5" />
    <path d="M0-10q-3-13 7-17M3-19q12-10 18-3-6 9-18 3" fill="#6b8c55" stroke="#d3c27f" strokeWidth="2" />
  </g>;
  if (kind === 'palace' || kind === 'city') return <g fill="#bca375" stroke="#f5dfb2" strokeWidth="2">
    <path d="M-24 23V-4h48v27M-11 23V7q11-16 22 0v16M-13-4q0-30 26 0Z" />
    <path d="M-29 23v-47m58 47v-47M-34-20h10m0 0-5-8-5 8m58 0h10m0 0-5-8-5 8" fill="none" />
  </g>;
  if (kind === 'garden') return <g stroke="#d9deb0" strokeWidth="2"><path d="M-27 23h54M0 23V0M-17 23V3m34 20V3" /><path d="M-17-27C-40 4-29 13-17 7-4 13 5 3-17-27M17-27C-5 4 5 13 17 7 30 13 40 3 17-27" fill="#648358" /><path d="M-6 23h12L3-5H-3Z" fill="#75aca0" /></g>;
  if (kind === 'dream') return <g stroke="#e4ddaf" strokeWidth="2"><path d="M12-25C-25-30-35 15-8 26 8 33 24 22 26 12 5 19-10-10 12-25Z" fill="#d0b45d" /><path d="m20-19 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z" fill="#fff1ba" /></g>;
  if (kind === 'mountain') return <g stroke="#dae4dc" strokeWidth="2"><path d="m-34 25 25-49L18 25M-5 25l18-37 25 37Z" fill="#8c9e9d" /><path d="m-17-7 8-17L1-6-8-10Z" fill="#eef2dc" /></g>;
  if (kind === 'journey') return <g fill="none" stroke="#e5cc98" strokeWidth="4"><path d="M-25 25Q10 5-3-4t13-22M-29 11q4-14 9-2m18 19q5-14 10-2M14-7l8-11 9 11" /><path d="M-26 8h8m-3 0 2 10m-4-10-2 10" /></g>;
  if (kind === 'book') return <g fill="#a58355" stroke="#f4ddb2" strokeWidth="2"><path d="M0 25V-20q-15-10-28-3v42q14-4 28 6Zm0 0q15-10 28-6v-42Q15-30 0-20Z" /><path d="M-22-12h15m-15 9h15m14-9h15M7-3h15" /></g>;
  if (kind === 'crown') return <g fill="#c6a45e" stroke="#f8e5ae" strokeWidth="2"><path d="m-27-15 12 10 15-22L15-5l12-10-5 35h-44Z" /><path d="M-23 11h46M-22 26h44" /></g>;
  if (kind === 'staff' || kind === 'elder') return <g stroke="#e4d1a5" strokeWidth="3"><circle cy="-18" r="9" fill="#e4d8ba" /><path d="M-12 27-9-7H9l12 34Z" fill="#d2c5a0" /><path d="M23 26V-12q0-10 7-8" fill="none" /></g>;
  if (kind === 'people' || kind === 'woman') return <g fill="#b2806d" stroke="#ead0a4" strokeWidth="2"><circle cx={kind === 'people' ? -13 : 0} cy="-18" r="10" /><path d={kind === 'people' ? 'M-30 27-23-4h20l7 31Z' : 'M-23 27-13-4h26l10 31Z'} fill="#8e3a4e" />{kind === 'people' && <><circle cx="16" cy="-18" r="10" /><path d="M0 27 7-4h19l8 31Z" fill="#5e7966" /></>}</g>;
  return <g transform="rotate(30)" stroke="#e5c393" strokeWidth="2"><ellipse cy="13" rx="18" ry="24" fill="#976635" /><path d="M-4 0v-42H4V0M0-42v77M-11 9l19 9" fill="#ba8a50" /></g>;
}

function SeatedNarrator({ reduced }: { reduced: boolean }) {
  return <g transform="translate(310 158)">
    <ellipse cy="103" rx="66" ry="9" fill="#121d1a" opacity=".55" />
    <path d="M-37 103-29 58H32l10 45M-50 67H48" fill="#594534" stroke="#b49362" strokeWidth="6" />
    <path d="M-31-1Q0-21 31-1l13 70-87 0Z" fill="#643b41" stroke="#cfaf78" strokeWidth="2" />
    <path d="M-28 64-34 98H-8L0 61m13 1 5 36h23L34 64" fill="#48584b" />
    <ellipse cy="-30" rx="18" ry="24" fill="#bf9872" /><path d="M-18-35q0-35 36 0" fill="#6b323c" stroke="#d4b87c" strokeWidth="3" />
    <path d="M-16-21Q0 7 16-21L6-6H-6Z" fill="#d7d0b6" />
    <g transform="translate(2 27) rotate(-48)"><ellipse cy="18" rx="21" ry="29" fill="#bb894d" stroke="#efd9a1" strokeWidth="2" /><path d="M-4 0V-76H4V0" fill="#8d653a" /><path d="M0-76V41M-4-67H4M-4-55H4M-4-43H4" stroke="#ead8b3" strokeWidth="1" /></g>
    <path d="M-29 3-28 29 1 41" fill="none" stroke="#bfa17c" strokeWidth="11" strokeLinecap="round" />
    <g transform="translate(29 2)">
      {!reduced && <animateTransform attributeName="transform" type="rotate" values="-7 0 0;7 0 0;-7 0 0" dur=".8s" additive="sum" repeatCount="indefinite" />}
      <path d="M0 0-13 28-31 31" fill="none" stroke="#cba882" strokeWidth="10" strokeLinecap="round" />
    </g>
  </g>;
}

const positions = [[67,51],[177,39],[305,35],[437,39],[553,51],[65,179],[555,179],[178,246],[443,246]];

function MemorySequence({ mode, page = 0, text, speaker, reducedMotion, onReveal }: {
  mode: 'opening' | 'closing'; page?: number; text: string; speaker: string; reducedMotion: boolean; onReveal?: () => void;
}) {
  const beats = useMemo(() => memoryBeats(text, mode, page), [text, mode, page]);
  const [step, setStep] = useState(0);
  const [spoken, setSpoken] = useState<number | null>(null);
  const [reading, setReading] = useState(false);
  const [systemReduced, setSystemReduced] = useState(false);
  const reduced = reducedMotion || systemReduced;
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemReduced(query.matches);
    const change = () => setSystemReduced(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  useEffect(() => { setStep(0); setSpoken(null); }, [mode, page, text]);
  useEffect(() => {
    if (reduced) { setStep(beats.length); return; }
    if (reading) return;
    const timer = window.setInterval(() => setStep(value => Math.min(beats.length, value + 1)), 1700);
    return () => window.clearInterval(timer);
  }, [beats.length, mode, page, reduced, reading]);
  const complete = step >= beats.length;
  const selected = spoken ?? Math.min(step, beats.length - 1);
  useEffect(() => { if (complete) onReveal?.(); }, [complete, onReveal]);
  const active = beats[selected];
  const before = active ? text.slice(0, active.index) : text;
  const word = active ? text.slice(active.index, active.index + active.word.length) : '';
  const matches = active && word.toLocaleLowerCase('tr') === active.word.toLocaleLowerCase('tr');
  const reveal = mode === 'closing' && complete;
  return <div className="narrative-memory" data-reduced-motion={reduced}>
    <div className="relative overflow-hidden rounded-xl border border-[#a98a55] bg-[#21382f]">
      <svg role="img" aria-label={mode === 'opening' ? 'Saz çalan Âşık ve anlattığı olayların hafıza baloncukları' : 'Yolculuğun hatıraları sazın sahibine dönüyor'} viewBox="0 0 620 290" className="block max-h-[35vh] w-full min-h-40">
        <defs><radialGradient id={`memory-glow-${mode}`}><stop stopColor="#ba9f66" stopOpacity=".26" /><stop offset="1" stopColor="#14271f" stopOpacity="0" /></radialGradient></defs>
        <rect width="620" height="290" fill={`url(#memory-glow-${mode})`} />
        <path d="M10 272H610M32 266V15H588V266" fill="none" stroke="#d3b677" opacity=".25" />
        <SeatedNarrator reduced={reduced} />
        {beats.map((beat, i) => {
          const [x,y] = positions[i % positions.length];
          const current = i === selected;
          return <g key={beat.label} transform={`translate(${x} ${y})`} className={current && !reduced ? 'narrative-bubble' : undefined} opacity={current || complete && reduced ? 1 : i < step ? .68 : .30}>
            <circle r="33" fill={current ? '#38564a' : '#233c32'} stroke={current ? '#f4d795' : '#a78d5c'} strokeWidth={current ? 2.5 : 1} />
            <g transform="scale(.72)"><SymbolArt kind={beat.symbol} /></g>
            <text y="48" textAnchor="middle" fill="#f0e2c4" fontSize="12" fontFamily="Georgia">{beat.label}</text>
          </g>;
        })}
      </svg>
      {mode === 'opening' && complete && page < 2 && !reduced && <div key={`apple-${page}`} aria-hidden="true" className="narrative-apple-transition absolute inset-0 grid place-items-center bg-[#3d3023]">
        <svg viewBox="-40 -40 80 80" className="h-36 w-36"><SymbolArt kind="apple" /></svg>
      </div>}
      <p className="relative bg-[#172a22] px-4 py-2 text-center text-sm tracking-wider text-[#f5dfae]">{reveal ? 'Ahmet Mirza — Kerem' : 'Âşık'}{mode === 'closing' && reveal && <span className="mt-1 block text-xs tracking-normal">Açılıştaki sazın sahibi, dinlediğin hikâyenin kahramanı.</span>}</p>
    </div>
    <div className="my-3 flex flex-wrap justify-center gap-1.5" aria-label="Anlatının hatıraları">
      {beats.map((beat,i) => <button type="button" key={beat.label} aria-pressed={selected === i} className={`min-h-9 rounded-full border px-3 py-1 text-xs ${selected === i ? 'border-[#9a7034] bg-[#c8a24a22]' : 'border-current/20'}`} onClick={() => { setSpoken(null); setStep(i); }}>{beat.label}</button>)}
      <button type="button" className="min-h-9 rounded-full border border-current/30 px-3 py-1 text-xs" onClick={() => { setSpoken(null); setStep(beats.length); }}>{mode === 'closing' ? 'Sazın sahibini gör' : 'Hatıraları bir arada gör'}</button>
    </div>
    <p className={`mb-2 text-sm font-bold ${mode === 'closing' ? 'text-[#e6cb8a]' : 'text-[#446b7c]'}`}>{mode === 'closing' ? reveal ? speaker : 'Âşık' : speaker}</p>
    <p className="text-base leading-8">{matches ? <>{before}<mark className="rounded bg-[#d7b76044] px-0.5 text-inherit">{word}</mark>{text.slice(active.index + active.word.length)}</> : text}</p>
    <NarrationControl text={text} onWord={index => setSpoken(activeWord(beats,index))} onReadingChange={setReading} onFinish={() => setStep(beats.length)} />
  </div>;
}

export function OpeningMemory(props: { page: number; text: string; speaker: string; reducedMotion: boolean }) {
  return <MemorySequence key={`opening-${props.page}`} mode="opening" {...props} />;
}
export function ClosingMemory(props: { text: string; speaker: string; reducedMotion: boolean; onReveal?: () => void }) {
  return <MemorySequence mode="closing" {...props} />;
}
