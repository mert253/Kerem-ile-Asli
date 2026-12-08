import { useEffect, useState } from 'react';

const beats = [
  ['Aslı', 'Kerem… Bunca yolun sonunda yanımdasın.', 'Kavuşma'],
  ['Kerem', 'Yine kapandı. Açtığım her düğme yerine dönüyor.', 'Çözülmeyen düğmeler'],
  ['Kerem', 'Ah, Aslı… Bunca yol geldim de şu son düğümü çözemedim.', 'Kerem’in ahı'],
  ['Aslı', 'Kerem? Sesimi duyuyor musun?', 'Kerem küle dönüşür'],
  ['Aslı', 'Bir daha ayrılmayalım, Kerem.', 'Aslı küle dönüşür'],
  ['Anlatıcı', 'Önce Kerem, ardından Aslı küle dönüştü. İkisinden geriye yan yana iki kül izi kaldı.', 'Küller'],
] as const;

export function AshEnding({ step, onStep, onDone, button, reduced }: {
  step: number; onStep: (step: number) => void; onDone: () => void; button: string; reduced: boolean;
}) {
  const [readyStep, setReadyStep] = useState(-1);
  const transforming = !reduced && (step === 3 || step === 4);
  useEffect(() => {
    if (!transforming) return;
    const timer = window.setTimeout(() => setReadyStep(step), 2400);
    return () => window.clearTimeout(timer);
  }, [step, transforming]);
  const [speaker, line, caption] = beats[step];
  const last = step === beats.length - 1;
  return <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
    <div aria-live="polite" aria-atomic="true" className="min-w-0 flex-1 basis-64">
      <p className="text-sm text-[#e8cb96]">{step + 1}/{beats.length} · {caption} · Oyun için sahne uyarlaması</p>
      <p className="mt-1 text-base leading-6"><strong>{speaker}:</strong> {line}</p>
    </div>
    <button className={button} aria-disabled={transforming && readyStep !== step} onClick={() => {
      if (!transforming || readyStep === step) { if (last) onDone(); else onStep(step + 1); }
    }}>{last ? 'Sazın Sahibine Dön' : 'Sahneye Devam Et'}</button>
  </div>;
}
