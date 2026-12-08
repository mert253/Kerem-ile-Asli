import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { Puzzle } from '../data/puzzles';
import { playDing, playSazString } from '../core/audio';
import { useGame, hintKey } from '../core/store';
import { branchEcho, eliminateWrongAnswers, retryExplanation } from '../data/narrative';
import { PaidHints } from '../ui/LearningSystems';

const button = 'min-h-12 rounded-lg border border-[#b19a70] px-4 py-3 text-left text-sm leading-6 transition-colors hover:bg-[#c8a24a22] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a1f2b] disabled:cursor-not-allowed';
const primary = `${button} flex items-center justify-center gap-2 bg-[#7a1f2b] text-[#fff1d7] hover:bg-[#4a0f19]`;
export const correctOrder = (selected: string[], expected: string[]) => selected.length === expected.length && selected.every((item, index) => item === expected[index]);

const notes = [{ beat: .16, string: 0 }, { beat: .36, string: 1 }, { beat: .56, string: 2 }, { beat: .76, string: 1 }];
const strings = ['Üst tel', 'Orta tel', 'Alt tel'];

export function Rhythm({ onDone, onPluck, compact = false }: { onDone: () => void; onPluck?: (string: number) => void; compact?: boolean }) {
  const game = useGame();
  const assisted = game.hintPurchases.includes(hintKey(game, 'companion', 0));
  const tolerance = assisted ? 0.11 : 0.055;
  const [progress, setProgress] = useState(0);
  const [count, setCount] = useState(0);
  const [message, setMessage] = useState('İlk vuruş: üst tel.');
  const [plucked, setPlucked] = useState({ string: -1, sequence: 0 });
  const position = useRef(0);
  const next = useRef(0);
  const complete = count === notes.length;
  useEffect(() => {
    if (complete) return;
    const start = performance.now(); let frame = 0;
    const loop = () => {
      position.current = ((performance.now() - start) % 5000) / 5000;
      setProgress(position.current); frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop); return () => cancelAnimationFrame(frame);
  }, [complete]);
  const tap = (string: number) => {
    const note = notes[next.current];
    if (!note) return;
    setPlucked(previous => ({ string, sequence: previous.sequence + 1 }));
    onPluck?.(string);
    if (compact) playSazString(string);
    if (note.string !== string) {
      setMessage(`Bu vuruş için ${strings[note.string].toLocaleLowerCase('tr')}e dokun.`);
    } else if (Math.abs(position.current - note.beat) < tolerance) {
      if (!compact) playDing();
      next.current += 1;
      setCount(next.current);
      const upcoming = notes[next.current];
      if (upcoming) setMessage(`Tam zamanında! Sıradaki: ${strings[upcoming.string].toLocaleLowerCase('tr')}.`);
    } else setMessage('Biraz erken veya geç. Nota yeniden geldiğinde tekrar dene; ceza yok.');
  };
  useEffect(() => {
    if (complete) return;
    const handler = (event: KeyboardEvent) => {
      const string = ['1', '2', '3'].indexOf(event.key);
      if (string < 0 || event.repeat || event.ctrlKey || event.altKey || event.metaKey || (event.target instanceof HTMLElement && (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)))) return;
      event.preventDefault();
      tap(string);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [complete, onPluck, compact, tolerance]);
  if (compact) {
    const note = notes[count];
    const ready = !!note && Math.abs(progress - note.beat) < tolerance;
    return <div className="space-y-2">
      <p className="text-sm leading-5">Nota çizgiye geldiğinde tele dokun veya 1–2–3 tuşlarını kullan.</p>
      {!complete && <div aria-hidden="true" className="relative h-3 rounded border border-[#8c693e] bg-[#ead1a5]">
        <span className="absolute inset-y-0 w-1 bg-[#523717]" style={{ left: `${note.beat * 100}%` }} />
        <span className={`absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#fff0d0] ${ready ? 'bg-[#395330]' : 'bg-[#802638]'}`} style={{ left: `${progress * 100}%` }} />
      </div>}
      {!complete && <div className="grid grid-cols-3 gap-2">{strings.map((label, string) => <button key={label} type="button" onClick={() => tap(string)}
        className={`min-h-11 rounded border px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#702536] ${note.string === string ? (ready ? 'border-[#344c2d] bg-[#344c2d] text-white' : 'border-[#784528] bg-[#e5bb77] text-[#302115]') : 'border-[#9e805e] bg-[#f8e9cd] text-[#38291f]'}`}>
        {string + 1} · {label}
      </button>)}</div>}
      <p role="status" className="text-sm leading-5"><strong>{count}/4 · </strong>{complete ? 'Ritmi tamamladın.' : message}</p>
      {!complete && <PaidHints questionIndex={0} definition="Altın işaret, doğru vuruş anını gösterir. Önce doğru teli seç, sonra notanın işarete gelişini bekle." companion="Sofu’nun ritim desteği: doğru vuruş için zaman aralığı genişletildi. Kaçan nota yeniden gelir." />}
      {complete && <button autoFocus className={primary} onClick={onDone}><Check className="h-5 w-5" />Etkinliği Tamamla</button>}
    </div>;
  }
  return <div className="space-y-5">
    <p className="text-sm leading-6">Nota altın halkaya geldiğinde bulunduğu tele dokun. Klavyede üst, orta ve alt tel için <strong>1, 2, 3</strong> tuşlarını kullan. Kaçan nota bir sonraki ölçüde geri gelir.</p>
    <div className="relative isolate overflow-hidden rounded-xl border border-[#996637] bg-[#ecd1a0] p-3 sm:p-5">
      <svg aria-hidden="true" viewBox="0 0 700 220" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 -z-10 h-full w-full">
        <path fill="#bd8752" stroke="#734524" strokeWidth="4" d="M0 111C0-33 232-25 300 52h400v116H300C232 245 0 253 0 111Z" />
        <path fill="#e0ad68" stroke="#a46b39" strokeWidth="3" d="M12 111C12-17 225-12 291 58h409v104H291C225 232 12 239 12 111Z" />
        {[345, 413, 475, 529, 576, 616, 654].map(x => <path key={x} d={`M${x} 59v102`} stroke="#6e482f" strokeWidth="3" />)}
      </svg>
      {strings.map((label, string) => {
        const note = notes[count];
        const active = note?.string === string;
        const marker = active ? 28 + (note.beat - progress) * 102 : -100;
        const ready = active && Math.abs(progress - note.beat) < tolerance;
        return <button key={label} type="button" disabled={complete} onClick={() => tap(string)} aria-label={`${label} · ${string + 1}`} className="group relative block min-h-12 w-full touch-manipulation overflow-hidden rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#602332]">
          <span aria-hidden="true" className={`absolute inset-x-0 top-1/2 h-0.5 ${active ? 'bg-[#55321d]' : 'bg-[#85613e]'} group-hover:bg-[#602332]`} />
          <span className="relative z-10 rounded bg-[#fff0d1] px-2 py-1 text-sm font-semibold text-[#442616]">{label}</span>
          <span aria-hidden="true" className={`absolute left-[28%] top-1/2 size-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] ${ready ? 'border-[#ffed9f] bg-[#744619] ring-2 ring-[#624021]' : 'border-[#704822] bg-[#edcc87]'}`} />
          {active && marker >= 19 && marker <= 100 && <span aria-hidden="true" className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#fff0ba] bg-[#703042]" style={{ left: `${marker}%` }} />}
          {plucked.string === string && <span aria-hidden="true" key={plucked.sequence} className="absolute left-[28%] top-1/2 size-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#fff4ca] opacity-0 motion-safe:animate-ping" style={{ animationIterationCount: 1, animationDuration: '320ms' }} />}
        </button>;
      })}
    </div>
    <p role="status" className="min-h-12 text-sm leading-6"><strong>{count}/4 vuruş · </strong>{complete ? 'Ritmi tamamladın.' : message}</p>
    {!complete && <PaidHints questionIndex={0} definition="Altın halka doğru vuruş anını gösterir. Kaçan notalar sonraki ölçüde geri gelir." companion="Sofu’nun ritim desteği: doğru vuruş için zaman aralığı genişletildi. Üst, orta ve alt tel için 1, 2, 3 tuşlarını kullan." />}
    {complete && <button className={`${primary} w-full`} onClick={onDone}><Check className="h-5 w-5" />Etkinliği Tamamla</button>}
  </div>;
}

export function PuzzleView({ puzzle, onDone }: { puzzle: Puzzle; onDone: () => void }) {
  const game = useGame();
  const [selection, setSelection] = useState<string[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [solved, setSolved] = useState(false);
  const echo = branchEcho(game);
  if (puzzle.kind === 'rhythm') return <Rhythm onDone={onDone} />;
  const complete = <div className="space-y-4 border-t border-[#b5a17b] pt-5"><p role="status" className="flex items-center gap-2 text-base text-[#2e633b]"><Check className="h-5 w-5" />Doğru! Görev tamamlandı.</p><button onClick={onDone} className={`${primary} w-full`}>Devam Et</button></div>;
  return <div className="space-y-5">
    {echo?.kind === 'clue' && <aside className="rounded-lg border border-[#7f956c] bg-[#4963420c] p-4 text-sm leading-7"><strong>{echo.title}</strong><p>{echo.text}</p></aside>}
    {puzzle.kind === 'match' && <>
      <p className="text-sm leading-6">Önce soldan bir kavramı, sonra sağdan karşılığını seç. Yanlış eşleşmede puan kaybetmezsin.</p>
      <p className="text-sm text-[#775c28]">{matched.length}/{puzzle.pairs.length} eşleşme · {puzzle.pairs.length === 6 ? 'Her doğru cevap bir sembolik düğümü aydınlatır.' : 'Dokunarak veya klavyeyle seç.'}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-2">{puzzle.pairs.map(([term], index) => <button key={term} disabled={matched.includes(index)} aria-pressed={left === index} className={`${button} ${left === index ? 'border-[#7a1f2b] bg-[#7a1f2b15]' : ''} ${matched.includes(index) ? 'border-[#58865a] bg-[#3e7c4f15]' : ''}`} onClick={() => { setLeft(index); setFeedback(''); }}>{matched.includes(index) ? '✓ ' : ''}{term}</button>)}</div>
        <div className="flex min-w-0 flex-col gap-2">{puzzle.pairs.map((_, index) => puzzle.pairs.length - 1 - index).map(index => <button key={index} disabled={matched.includes(index)} className={`${button} ${matched.includes(index) ? 'border-[#58865a] bg-[#3e7c4f15]' : ''}`} onClick={() => {
          if (left === null) { setFeedback('Önce soldan bir kavram seç.'); return; }
          if (left === index) { setMatched([...matched, index]); setLeft(null); setFeedback('Doğru eşleşme.'); playDing(); }
          else setFeedback(retryExplanation('match', `“${puzzle.pairs[left][0]}” kavramını yeniden düşün: ${puzzle.pairs[left][1]}.`));
        }}>{matched.includes(index) ? '✓ ' : ''}{puzzle.pairs[index][1]}</button>)}</div>
      </div>
      {matched.length === puzzle.pairs.length && complete}
      {matched.length < puzzle.pairs.length && <PaidHints questionIndex={0} definition={puzzle.pairs.map(([term, definition]) => `${term}: ${definition}`).join(' · ')} companion="Önce bildiğin kavramları eşleştir. Tamamlanan çiftleri çıkarıp kalanları hikâyedeki olaylarla ilişkilendir." />}
    </>}
    {puzzle.kind === 'order' && <>
      <p className="text-sm leading-6">Kartlara doğru sırayla dokun. Seçtiğin bir kartı geri almak için numaralı satırına dokun.</p>
      <ol className="space-y-2">{selection.map((item, index) => <li key={item}><button className={`${button} flex w-full items-center gap-3 bg-[#c8a24a15]`} onClick={() => { setSelection(selection.filter(value => value !== item)); setSolved(false); }}>{index + 1}. <span>{item}</span></button></li>)}</ol>
      <div className="grid gap-2 sm:grid-cols-2">{[...puzzle.items].reverse().filter(item => !selection.includes(item)).map(item => <button key={item} className={button} onClick={() => { setSelection([...selection, item]); setFeedback(''); }}>{item}</button>)}</div>
      {!solved && <button disabled={selection.length !== puzzle.items.length} className={`${primary} w-full disabled:bg-[#85765e]`} onClick={() => {
        if (correctOrder(selection, puzzle.items)) { setSolved(true); setFeedback(puzzle.explanation); playDing(); }
        else setFeedback(retryExplanation('order', puzzle.explanation));
      }}>Sıralamayı Kontrol Et</button>}
      {solved && complete}
      {!solved && <PaidHints questionIndex={0} definition={puzzle.explanation} companion={`İlk olay “${puzzle.items[0]}”. Son olay “${puzzle.items[puzzle.items.length - 1]}”. Aradakileri neden-sonuç ilişkisiyle sırala.`} />}
      {!solved && selection.length > 0 && <button className={`${button} flex items-center gap-2`} onClick={() => { setSelection([]); setFeedback(''); }}><RotateCcw className="h-4 w-4" />Yeniden Sırala</button>}
    </>}
    {puzzle.kind === 'quiz' && (() => {
      const question = puzzle.questions[questionIndex];
      const purchased = game.hintPurchases.includes(hintKey(game, 'eliminate', questionIndex));
      const advice = game.unlockedDialogues.includes('Ozanın Öğüdü') && puzzle.title.includes('Laleli') && questionIndex === 0;
      const removed = eliminateWrongAnswers(question.options, question.answer, purchased ? 2 : advice ? 1 : 0);
      return <>
        <p className="text-xs tracking-wider text-[#735923]">SORU {questionIndex + 1} / {puzzle.questions.length}</p>
        <p className="whitespace-pre-line text-lg leading-8">{question.prompt}</p>
        {advice && <p className="rounded-lg border border-[#b99a5e] p-3 text-sm">Ozanın Öğüdü’nü hatırladığın için bir yanlış şık elendi.</p>}
        <div className="grid gap-3 sm:grid-cols-2">{question.options.filter(option => !removed.includes(option)).map(option => <button key={option} disabled={solved} aria-pressed={answer === option} className={`${button} ${answer === option ? (solved ? 'border-[#58865a] bg-[#3e7c4f15]' : 'border-[#7a1f2b] bg-[#7a1f2b11]') : ''}`} onClick={() => {
          setAnswer(option);
          if (option === question.answer) { setSolved(true); setFeedback(question.explanation); playDing(); }
          else setFeedback(retryExplanation('quiz', question.explanation));
        }}>{option}</button>)}</div>
        {!solved && <PaidHints questionIndex={questionIndex} definition={question.explanation} companion="Sorudaki kavramı az önceki olayla ilişkilendir. İstersen açıklamayı tekrar oku; ücretsiz yeniden denemede puan kaybetmezsin." onEliminate={() => {}} />}
        {solved && <button className={`${primary} w-full`} onClick={() => {
          if (questionIndex + 1 === puzzle.questions.length) onDone();
          else { setQuestionIndex(questionIndex + 1); setAnswer(''); setSolved(false); setFeedback(''); }
        }}>{questionIndex + 1 === puzzle.questions.length ? 'Görevi Tamamla' : 'Sonraki Soru'}</button>}
      </>;
    })()}
    {feedback && <p role="status" key={feedback} className="ui-rise-in rounded-lg border border-[#b8a17a] bg-[#fff8e7] p-4 text-sm leading-7">{feedback}</p>}
  </div>;
}
