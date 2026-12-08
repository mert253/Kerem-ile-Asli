import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Camera, Compass, Map, RotateCcw, X } from 'lucide-react';
import { MathUtils, Vector3 } from 'three';
import { GraphicsBoundary } from '../ui/GraphicsBoundary';
import { SceneContents, scenes } from './Scenes';
import { compactGraphics } from '../player/modelProfile';
import { useGame } from '../core/store';

const angles = ['Geniş', 'Ters', 'Alçak', 'Detay'];
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#d9c2a754] bg-[#1d241f] px-3 text-sm font-semibold text-[#fff1dd] hover:bg-[#344038] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#80dfd4]';
const compassDirections = [
  { label: 'İleri', x: 0, y: 1, Icon: ArrowUp, place: 'col-start-2' },
  { label: 'Sol', x: -1, y: 0, Icon: ArrowLeft, place: 'col-start-1 row-start-2' },
  { label: 'Geri', x: 0, y: -1, Icon: ArrowDown, place: 'col-start-2 row-start-2' },
  { label: 'Sağ', x: 1, y: 0, Icon: ArrowRight, place: 'col-start-3 row-start-2' },
];
type Nav = { yaw: number; pitch: number; radius: number; x: number; z: number; moveX: number; moveY: number; keys: Set<string> };
const view = (index: number, angle: number) => ({
  yaw: [index === 0 ? .52 : .24, Math.PI + .35, -.42, .52][angle],
  pitch: [.59, .57, .23, .38][angle], radius: [index === 0 ? 29 : 24, 25, 16, 9.5][angle],
  x: 0, z: index === 5 ? -4 : index === 0 ? 1 : -1,
});

function ViewCamera({ nav, reduced }: { nav: Nav; reduced: boolean }) {
  const destination = useRef(new Vector3());
  const focus = useRef(new Vector3());
  useFrame(({ camera }, raw) => {
    const dt = Math.min(.05, raw);
    const x = nav.moveX + Number(nav.keys.has('KeyD') || nav.keys.has('ArrowRight')) - Number(nav.keys.has('KeyA') || nav.keys.has('ArrowLeft'));
    const y = nav.moveY + Number(nav.keys.has('KeyW') || nav.keys.has('ArrowUp')) - Number(nav.keys.has('KeyS') || nav.keys.has('ArrowDown'));
    nav.x = MathUtils.clamp(nav.x + (x * Math.cos(nav.yaw) - y * Math.sin(nav.yaw)) * dt * 6, -24, 24);
    nav.z = MathUtils.clamp(nav.z - (x * Math.sin(nav.yaw) + y * Math.cos(nav.yaw)) * dt * 6, -29, 24);
    const planar = Math.cos(nav.pitch) * nav.radius;
    destination.current.set(nav.x + Math.sin(nav.yaw) * planar, 1.15 + Math.sin(nav.pitch) * nav.radius, nav.z + Math.cos(nav.yaw) * planar);
    camera.position.lerp(destination.current, reduced ? 1 : 1 - Math.exp(-dt * 14));
    focus.current.set(nav.x, 1.15, nav.z);
    camera.lookAt(focus.current);
  });
  return null;
}

const webglNotice = <p role="alert" className="grid h-full place-items-center bg-[#26342b] p-6 text-center text-[#fff1dd]">3B görünüm açılamadı. WebGL destekleyen bir tarayıcıyla tekrar deneyin.</p>;

export default function SilkRoad() {
  const shadows = useGame(state => state.settings.quality !== 'Düşük') && !compactGraphics();
  const [index, setIndex] = useState(0);
  const [angle, setAngle] = useState(0);
  const [photo, setPhoto] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const nav = useRef<Nav>({ ...view(0, 0), moveX: 0, moveY: 0, keys: new Set() }).current;
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const scene = scenes[index];
  const action = index === 0 ? 'Kervan hareketi' : index === 4 ? 'Fenerleri ve suyu aç / kapat' : [1, 2, 5, 8, 9].includes(index) ? 'Çeşmeyi aç / kapat' : null;
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setReduced(media.matches);
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Escape') setPhoto(false);
      if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        if (e.code.startsWith('Arrow') && e.target instanceof HTMLElement && e.target.closest('button, a')) return;
        e.preventDefault(); nav.keys.add(e.code);
      }
    };
    const up = (e: KeyboardEvent) => nav.keys.delete(e.code);
    const clear = () => { nav.keys.clear(); nav.moveX = 0; nav.moveY = 0; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    media.addEventListener('change', motion);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      media.removeEventListener('change', motion);
    };
  }, [nav]);
  const choose = (next: number) => {
    setIndex(next); setAngle(0); setEnabled(true);
    Object.assign(nav, view(next, 0));
  };
  const chooseAngle = (next: number) => { setAngle(next); Object.assign(nav, view(index, next)); };
  const toggle = () => { if (!drag.current?.moved) setEnabled(on => !on); };
  const endMove = () => { nav.moveX = 0; nav.moveY = 0; };
  const startLook = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || drag.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    e.target instanceof Element && e.target.setPointerCapture(e.pointerId);
  };
  return <main className="relative isolate flex h-dvh min-h-[360px] w-full flex-col overflow-hidden bg-[#17231e] font-sans text-[#fff1dd]">
    <div className="absolute inset-0 touch-none active:cursor-grabbing"
      onPointerDown={startLook}
      onPointerMove={e => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
        d.moved = true; d.x = e.clientX; d.y = e.clientY;
        nav.yaw -= dx * .008; nav.pitch = MathUtils.clamp(nav.pitch + dy * .006, .1, 1.27);
      }}
      onPointerUp={e => { if (drag.current?.id === e.pointerId) window.setTimeout(() => { if (drag.current?.id === e.pointerId) drag.current = null; }, 0); }}
      onPointerCancel={() => { drag.current = null; }}
      onWheel={e => { nav.radius = MathUtils.clamp(nav.radius + e.deltaY * .015, 5, 42); }}>
      <GraphicsBoundary>
        <Canvas shadows={shadows ? 'soft' : false} dpr={[1, 1.35]} gl={{ antialias: true }} camera={{ position: [13, 17, 22], fov: 53, near: .15, far: 160 }} fallback={webglNotice}>
          <ViewCamera nav={nav} reduced={reduced} />
          <SceneContents key={index} index={index} reduced={reduced} enabled={enabled} toggle={toggle} />
        </Canvas>
      </GraphicsBoundary>
    </div>
    {!photo && <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#14221ac9_0%,transparent_33%,transparent_57%,#101a15ed_100%)]" />}
    <header className="pointer-events-none relative z-10 flex items-start justify-between gap-2 px-3 pt-[max(10px,env(safe-area-inset-top))] sm:px-6 sm:pt-5">
      {!photo && <div className="pointer-events-auto flex min-w-0 items-center gap-3 rounded-xl border border-[#d4bb9a66] bg-[#202820] px-3 py-2.5 sm:px-4">
        <Compass className="hidden size-6 shrink-0 text-[#86dcd0] sm:block" />
        <div><p className="text-xs font-bold tracking-[.15em] text-[#a2e6db]">3B SAHNE GEZGİNİ</p><h1 className="text-base font-semibold sm:text-xl">İpek Yolu Sahneleri</h1></div>
      </div>}
      <div className="pointer-events-auto ml-auto flex shrink-0 gap-2">
        {!photo && <a className={button} href={import.meta.env.BASE_URL} aria-label="Kerem ile Aslı oyununa dön"><ArrowLeft className="size-4" /><span className="hidden sm:inline">Oyuna dön</span></a>}
        <button className={button} aria-pressed={photo} onClick={() => setPhoto(p => !p)}>{photo ? <X className="size-4" /> : <Camera className="size-4" />}{photo ? 'Fotoğraf modunu kapat' : 'Fotoğraf'}</button>
      </div>
    </header>
    {!photo && <>
      <aside aria-label="Kamera açıları" className="absolute right-3 top-[29%] z-10 grid gap-1.5 sm:right-6 sm:top-[32%] [@media(max-height:520px)]:top-[max(72px,calc(env(safe-area-inset-top)+62px))] [@media(max-height:520px)]:flex [@media(max-height:520px)]:flex-wrap [@media(max-height:520px)]:justify-end">
        {angles.map((name, i) => <button className={`${button} ${angle === i ? 'border-[#8be0d3] text-[#abf1e4]' : ''}`} key={name} aria-pressed={angle === i} onClick={() => chooseAngle(i)}>{name}</button>)}
        <button className={button} aria-label="Kamerayı sıfırla" onClick={() => chooseAngle(0)}><RotateCcw className="size-4" /></button>
      </aside>
      <div className="pointer-events-none relative z-10 mt-auto min-w-0">
        <div className="mx-3 mb-3 flex min-w-0 items-end justify-between gap-2 sm:mx-6">
          <section className="pointer-events-auto max-w-96 rounded-xl border border-[#d4bb9a66] bg-[#202820] p-3 sm:p-4">
            <p className="flex items-center gap-2 text-xs font-semibold tracking-[.14em] text-[#a4e2d5]"><Map className="size-4" />{scene.region} <span className="ml-auto whitespace-nowrap">{String(index + 1).padStart(2, '0')} / 10</span></p>
            <h2 className="mt-1 text-xl font-semibold leading-tight sm:text-3xl">{scene.name}</h2>
            <p className="mt-1 text-sm leading-5 text-[#ebd8bf] [@media(max-height:480px)]:hidden">{scene.description}</p>
            {action && <button className={`${button} mt-2`} aria-pressed={enabled} onClick={toggle}>{action}</button>}
          </section>
          <div aria-label="Dokunmatik hareket düğmeleri" className="pointer-events-auto grid shrink-0 grid-cols-3 gap-1 sm:gap-2">
            {compassDirections.map(({ label, x, y, Icon, place }) => <button key={label}
              className={`${button} ${place} size-11 touch-none px-0`} aria-label={label}
              onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); nav.moveX = x; nav.moveY = y; }}
              onPointerUp={endMove} onPointerCancel={endMove} onLostPointerCapture={endMove}
              onClick={e => { if (e.detail === 0) { nav.x = MathUtils.clamp(nav.x + x * Math.cos(nav.yaw) - y * Math.sin(nav.yaw), -24, 24); nav.z = MathUtils.clamp(nav.z - x * Math.sin(nav.yaw) - y * Math.cos(nav.yaw), -29, 24); } }}>
              <Icon className="size-4" />
            </button>)}
          </div>
        </div>
        <nav aria-label="İpek Yolu sahneleri" className="pointer-events-auto flex gap-2 overflow-x-auto border-t border-[#d4bb9a55] bg-[#18241e] px-3 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] sm:px-6">
          {scenes.map((item, i) => <button key={item.name} aria-current={index === i ? 'true' : undefined} onClick={() => choose(i)}
            className={`flex min-h-12 shrink-0 items-center gap-2 rounded-lg border px-3 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#a4e2d5] ${index === i ? 'border-[#8be0d3] text-[#d7fff5]' : 'border-[#f0dfca4d] text-[#fff1dd]'}`}
            style={{ backgroundColor: item.ink }}>
            <span aria-hidden="true" className="text-lg text-[#f8d89b]">{item.icon}</span>{item.name}
          </button>)}
        </nav>
      </div>
    </>}
  </main>;
}
