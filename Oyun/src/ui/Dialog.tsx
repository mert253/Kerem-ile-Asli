import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

/** Keeps a value mounted for `ms` after it becomes null so an exit animation can play. */
export function usePresence<T>(value: T | null, ms = 180): { shown: T | null; leaving: boolean } {
  const [shown, setShown] = useState<T | null>(value);
  useEffect(() => {
    if (value !== null) { setShown(value); return; }
    const timer = setTimeout(() => setShown(null), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  if (value !== null) return { shown: value, leaving: false };
  return { shown, leaving: shown !== null };
}

const dialogStack: object[] = [];

export function Dialog({ title, eyebrow, children, onClose, wide = false, dismissible = true, tone = 'light', cinematic = false, subtitles = false, leaving = false }: {
  title: string; eyebrow?: string; children: ReactNode; onClose: () => void; wide?: boolean; dismissible?: boolean; tone?: 'light' | 'dark'; cinematic?: boolean; subtitles?: boolean; leaving?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  const dismissRef = useRef(dismissible && !leaving); dismissRef.current = dismissible && !leaving;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const element = ref.current;
    const token = {};
    dialogStack.push(token);
    const focusable = () => Array.from(element?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), audio[controls], [tabindex="0"]') || [])
      .filter(item => !item.closest('[hidden]'));
    (focusable().find(item => !item.hasAttribute('data-modal-close')) || focusable()[0])?.focus({ preventScroll: true });
    const handle = (e: KeyboardEvent) => {
      if (dialogStack[dialogStack.length - 1] !== token) return;
      if (e.key === 'Escape') { if (dismissRef.current) { e.preventDefault(); closeRef.current(); } }
      if (e.key === 'Tab') {
        const items = focusable(); const first = items[0]; const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', handle);
    return () => {
      document.removeEventListener('keydown', handle);
      const index = dialogStack.indexOf(token); if (index >= 0) dialogStack.splice(index, 1);
      previous?.focus();
    };
  }, []);
  const scenic = subtitles || (cinematic && tone !== 'dark');
  return <div data-leaving={leaving || undefined} className={`ui-dialog-backdrop fixed inset-0 z-50 flex justify-center p-3 md:p-6 ${scenic ? 'items-end bg-gradient-to-t from-[#100f0c99] via-transparent to-[#100f0c22]' : `items-center ${tone === 'dark' ? 'bg-black' : 'bg-[#100f0cd9] md:backdrop-blur-md'}`}`} onClick={dismissible && !leaving ? onClose : undefined}>
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="dialog-title" aria-hidden={leaving || undefined} className={`ui-dialog-panel ${tone === 'dark' ? 'dlg-dark' : 'dlg-light'} relative w-full touch-pan-y overflow-y-auto rounded-xl border border-[#c8a24a66] shadow-2xl ${subtitles ? 'p-3 sm:p-4' : 'p-5 md:p-6'} ${scenic ? 'max-h-[58dvh]' : 'max-h-[90dvh]'} ${tone === 'dark' ? 'bg-[#14101a] text-[#f4e9d3]' : 'bg-[#f4e9d3] text-[#30291e]'} ${wide ? 'max-w-4xl' : 'max-w-lg'}`} onClick={e => e.stopPropagation()}>
      <button data-modal-close aria-label={dismissible ? 'Pencereyi kapat' : 'Oyunu duraklat'} onClick={onClose} className="absolute right-3 top-3 flex min-h-11 min-w-11 items-center justify-center rounded-full transition-colors hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-[#c8a24a]"><X className="h-5 w-5" /></button>
      {eyebrow && <p className={`mb-2 pr-10 text-xs tracking-[0.2em] ${tone === 'dark' ? 'text-[#e0c488]' : 'text-[#755c2d]'}`}>{eyebrow}</p>}
      <h2 id="dialog-title" className={subtitles ? 'mb-2 pr-9 text-xl' : 'mb-6 pr-9 text-3xl [@media(max-height:550px)]:mb-3 [@media(max-height:550px)]:text-2xl'}>{title}</h2>
      {children}
    </div>
  </div>;
}
