import { useEffect, useRef, useState } from 'react';
import { useGame } from '../core/store';
import { getTarget } from '../data/routes';
import { objectMemories } from '../data/objectMemories';
import { NarrationControl, SymbolArt } from './NarrativeMemory';

export function ObjectMemory({ id, compact = false }: { id: string; compact?: boolean }) {
  const memory = objectMemories[id];
  if (!memory) return null;
  return <section aria-label={memory.title} className="mb-3 rounded-lg border border-[#b39a69] bg-[#233e32] p-3 text-[#f4e9d3]">
    <div className="flex items-center gap-3"><svg role="img" aria-label={memory.title} viewBox="-42 -38 84 76" className={compact ? 'h-14 w-16 shrink-0' : 'h-20 w-24 shrink-0'}><SymbolArt kind={memory.symbol} /></svg><div><h3 className="text-base">{memory.title}</h3><p className="mt-1 text-sm leading-6">{memory.text}</p></div></div>
    {!compact && <NarrationControl text={memory.text} />}
  </section>;
}

/** An object interaction opens a short, non-blocking illustrated recollection. */
export function PickupMemories() {
  const game = useGame();
  const previous = useRef<{ run: number; character: string; scene: number; step: number; phase: string; target?: string } | null>(null);
  const [memory, setMemory] = useState<string | null>(null);
  const currentTarget = getTarget(game)?.id;
  useEffect(() => {
    const before = previous.current;
    const sameRun = before?.run === game.runId && before.character === game.character;
    if (sameRun && before?.target && objectMemories[before.target] && before.phase === 'explore' &&
      (before.step !== game.step || before.scene !== game.scene || game.phase !== 'explore')) setMemory(before.target);
    previous.current = { run: game.runId, character: game.character, scene: game.scene, step: game.step, phase: game.phase, target: currentTarget };
  }, [game.runId, game.character, game.scene, game.step, game.phase, currentTarget]);
  useEffect(() => { if (!memory || game.phase !== 'explore') return; const timer = setTimeout(() => setMemory(null), 18000); return () => clearTimeout(timer); }, [memory, game.phase]);
  if (!memory || game.phase !== 'explore') return null;
  return <aside aria-label="Nesnenin hatırası" className="pointer-events-auto absolute bottom-20 left-4 z-20 w-[calc(100%_-_2rem)] max-w-[26rem]">
    <button aria-label="Hatırayı kapat" className="absolute right-1 top-1 min-h-10 min-w-10 text-[#f4e9d3]" onClick={() => setMemory(null)}>×</button>
    <ObjectMemory id={memory} />
  </aside>;
}
