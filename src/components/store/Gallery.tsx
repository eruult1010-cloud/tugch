import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Expand, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { Img, hasPhoto } from '@/components/ui/Media';
import { resolveImage } from '@/data/images';

/** Small sources (e.g. the supplied ~230px crops) are shown modestly and never zoomed. */
export const isLowRes = (ref?: string) => { const a = resolveImage(ref); return !!a && (a.width ?? 9999) < 600; };
import { cn } from '@/lib/format';
import { EASE } from '@/lib/motion';

export interface View { ref?: string; label: string; zoom?: number; focal?: string }

/** Build the view list for a colour: its photos plus a close-up crop of the hero shot. */
export function viewsFor(images: string[], name: string): View[] {
  const v: View[] = images.map((r, i) => ({ ref: r, label: `${name} — зураг ${i + 1}` }));
  if (hasPhoto(images[0]) && !isLowRes(images[0])) v.push({ ref: images[0], label: `${name} — ойроос`, zoom: 1.9, focal: '55% 60%' });
  return v.filter((x, i) => i === 0 || hasPhoto(x.ref));
}

function Zoomable({ view, eager }: { view: View; eager?: boolean }) {
  const [origin, setOrigin] = useState('50% 50%');
  const [on, setOn] = useState(false);
  const can = hasPhoto(view.ref) && !isLowRes(view.ref);
  return (
    <div
      className={cn('relative overflow-hidden', can && 'cursor-zoom-in')}
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}
      onMouseEnter={() => can && setOn(true)} onMouseLeave={() => setOn(false)}
    >
      <div style={{ transform: `scale(${(view.zoom ?? 1) * (on ? 2 : 1)})`, transformOrigin: on ? origin : view.focal ?? '50% 50%', transition: 'transform .6s cubic-bezier(.22,1,.36,1)' }}>
        <Img refKey={view.ref} alt={view.label} eager={eager} />
      </div>
    </div>
  );
}

export function Gallery({ views, code, resetKey }: { views: View[]; code: string; resetKey: string }) {
  const [i, setI] = useState(0);
  const [light, setLight] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => { setI(0); rail.current?.scrollTo({ left: 0 }); }, [resetKey]);
  const cur = views[Math.min(i, views.length - 1)];
  const onScroll = () => { const el = rail.current; if (el) setI(Math.round(el.scrollLeft / el.clientWidth)); };
  const go = (n: number) => { const k = (n + views.length) % views.length; setI(k); rail.current?.scrollTo({ left: k * (rail.current?.clientWidth ?? 0), behavior: 'smooth' }); };

  return (
    <div>
      {/* Mobile / tablet: native swipe */}
      <div className="relative -mx-5 sm:-mx-8 lg:hidden">
        <div ref={rail} onScroll={onScroll} className="snap-row" aria-roledescription="carousel" aria-label="Барааны зураг">
          {views.map((v, k) => (
            <button key={k} className="w-full shrink-0" onClick={() => setLight(true)} aria-label={`${v.label} — томруулах`}>
              <div style={{ transform: `scale(${v.zoom ?? 1})`, transformOrigin: v.focal }} className="overflow-hidden">
                <Img refKey={v.ref} alt={v.label} code={code} eager={k === 0} ratio="aspect-square" />
              </div>
            </button>
          ))}
        </div>
        {views.length > 1 && (
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5" aria-hidden>
            {views.map((_, k) => <span key={k} className={cn('h-[3px] rounded-full transition-all duration-500', k === i ? 'w-6 bg-ink' : 'w-2 bg-ink/25')} />)}
          </div>
        )}
      </div>

      {/* Desktop: thumbnails + hover zoom */}
      <div className="hidden gap-4 lg:grid lg:grid-cols-[76px_1fr]">
        <div className="flex flex-col gap-3" role="tablist" aria-label="Зургууд">
          {views.map((v, k) => (
            <button key={k} role="tab" aria-selected={k === i} onClick={() => setI(k)} className={cn('relative overflow-hidden transition-opacity duration-300', k === i ? 'opacity-100' : 'opacity-55 hover:opacity-100')} aria-label={v.label}>
              <div style={{ transform: `scale(${v.zoom ?? 1})`, transformOrigin: v.focal }}><Img refKey={v.ref} alt="" code={code} /></div>
              {k === i && <motion.span layoutId="thumb-active" className="absolute inset-x-0 bottom-0 h-0.5 bg-ink" />}
            </button>
          ))}
        </div>
        <div className={cn('relative', isLowRes(cur?.ref) && 'mx-auto w-full max-w-[520px]')}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={`${resetKey}-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
              <Zoomable view={cur} eager />
            </motion.div>
          </AnimatePresence>
          {hasPhoto(cur?.ref) && (
            <button onClick={() => setLight(true)} className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-ivory/90 shadow-hair backdrop-blur transition-transform hover:scale-105" aria-label="Бүтэн дэлгэцээр харах">
              <Expand className="h-4 w-4" strokeWidth={1.6} />
            </button>
          )}
          {views.length > 1 && (
            <div className="absolute bottom-4 left-4 flex gap-2">
              <button onClick={() => go(i - 1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-ivory/90 shadow-hair" aria-label="Өмнөх зураг"><ChevronLeft className="h-4 w-4" /></button>
              <button onClick={() => go(i + 1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-ivory/90 shadow-hair" aria-label="Дараах зураг"><ChevronRight className="h-4 w-4" /></button>
            </div>
          )}
        </div>
      </div>

      <Lightbox open={light} onClose={() => setLight(false)} views={views} start={i} />
    </div>
  );
}

function Lightbox({ open, onClose, views, start }: { open: boolean; onClose: () => void; views: View[]; start: number }) {
  const [k, setK] = useState(start);
  const [zoom, setZoom] = useState(false);
  useEffect(() => { if (open) { setK(start); setZoom(false); } }, [open, start]);
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') setK((x) => (x + 1) % views.length); if (e.key === 'ArrowLeft') setK((x) => (x - 1 + views.length) % views.length); };
    window.addEventListener('keydown', h); document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [open, onClose, views.length]);
  const v = views[k];
  const asset = resolveImage(v?.ref);
  return createPortal(
    <AnimatePresence>
      {open && v && (
        <motion.div className="fixed inset-0 z-[85] flex flex-col bg-ivory" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Зураг томруулах">
          <div className="flex h-16 shrink-0 items-center justify-between px-4">
            <span className="num text-sm text-ink-mute">{k + 1} / {views.length}</span>
            <button onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-ink/5" aria-label="Хаах"><X className="h-5 w-5" /></button>
          </div>
          <div className="relative min-h-0 flex-1 overflow-auto" onClick={() => setZoom((z) => !z)}>
            {asset && (
              <motion.img key={k} src={asset.src} alt={v.label} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className={cn('mx-auto h-full w-full object-contain transition-transform duration-500 ease-premium', zoom ? 'scale-[2] cursor-zoom-out' : 'cursor-zoom-in')}
                style={{ transformOrigin: v.focal ?? '50% 50%' }} />
            )}
          </div>
          <div className="flex shrink-0 items-center justify-center gap-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <button onClick={() => setK((x) => (x - 1 + views.length) % views.length)} className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong" aria-label="Өмнөх"><ChevronLeft className="h-4 w-4" /></button>
            <p className="text-xs text-ink-mute">Томруулах бол дарна уу</p>
            <button onClick={() => setK((x) => (x + 1) % views.length)} className="flex h-11 w-11 items-center justify-center rounded-full border border-line-strong" aria-label="Дараах"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
