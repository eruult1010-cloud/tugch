import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { EASE, viewportOnce } from '@/lib/motion';
import { cn } from '@/lib/format';

export function Reveal({ children, className, delay = 0, y = 26 }: { children: ReactNode; className?: string; delay?: number; y?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={viewportOnce} transition={{ duration: 0.85, delay, ease: EASE }}>
      {children}
    </motion.div>
  );
}

/**
 * Image that unveils upward when it scrolls into view. Visibility is observed on an
 * unclipped wrapper: a fully clipped element can read as "not intersecting".
 */
export function Unveil({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, viewportOnce);
  const reduce = useReducedMotion();
  // Reduced motion: no clip/zoom reveal at all — the image is simply there.
  if (reduce) return <div className={cn('overflow-hidden', className)}>{children}</div>;
  return (
    <div ref={ref} className={cn('overflow-hidden', className)}>
      <motion.div initial={{ clipPath: 'inset(100% 0% 0% 0%)' }} animate={inView ? { clipPath: 'inset(0% 0% 0% 0%)' } : undefined} transition={{ duration: 1.1, delay, ease: EASE }}>
        <motion.div initial={{ scale: 1.12 }} animate={inView ? { scale: 1 } : undefined} transition={{ duration: 1.5, delay, ease: EASE }}>
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
}

/** Headline split into masked lines that rise in sequence. */
export function MaskedLines({ lines, className, as: Tag = 'h2', delay = 0, inView = true }: { lines: ReactNode[]; className?: string; as?: 'h1' | 'h2' | 'h3'; delay?: number; inView?: boolean }) {
  const M = motion[Tag];
  const anim = inView ? { whileInView: 'show', viewport: viewportOnce } : { animate: 'show' };
  return (
    <M className={className} initial="hidden" {...anim}>
      {lines.map((l, i) => (
        <span key={i} className="-mb-[0.26em] -mt-[0.26em] block overflow-hidden pb-[0.26em] pr-[0.08em] pt-[0.26em]">
          <motion.span className="block" variants={{ hidden: { y: '105%' }, show: { y: '0%', transition: { duration: 1, delay: delay + i * 0.1, ease: EASE } } }}>{l}</motion.span>
        </span>
      ))}
    </M>
  );
}

export function SectionHead({ eyebrow, title, intro, action, className, dark }: { eyebrow?: ReactNode; title: ReactNode; intro?: ReactNode; action?: ReactNode; className?: string; dark?: boolean }) {
  return (
    <div className={cn('flex flex-col gap-5 md:flex-row md:items-end md:justify-between', className)}>
      <div className="max-w-2xl">
        {eyebrow && <Reveal><p className={cn('mb-3 text-sm', dark ? 'text-gold' : 'text-gold-deep')}>{eyebrow}</p></Reveal>}
        <MaskedLines lines={[title]} className={cn('display text-[2.4rem] sm:text-[3rem] lg:text-[3.5rem]', dark && 'text-ivory')} />
        {intro && <Reveal delay={0.1}><p className={cn('mt-4 max-w-prose text-md', dark ? 'text-ivory/65' : 'text-ink-mute')}>{intro}</p></Reveal>}
      </div>
      {action && <Reveal delay={0.15} className="shrink-0">{action}</Reveal>}
    </div>
  );
}

/** Native scroll-snap rail with prev/next controls and keyboard arrows. */
export function Rail({ children, label, className, itemClass = 'w-[68vw] xs:w-[54vw] sm:w-[38vw] md:w-[30vw] lg:w-[23vw] xl:w-[21vw] 2xl:w-[300px]', dark }: { children: ReactNode[]; label: string; className?: string; itemClass?: string; dark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const update = useCallback(() => {
    const el = ref.current; if (!el) return;
    setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
  }, []);
  useEffect(() => { update(); const el = ref.current; el?.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update); return () => { el?.removeEventListener('scroll', update); window.removeEventListener('resize', update); }; }, [update]);
  const by = (dir: 1 | -1) => { const el = ref.current; if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' }); };
  const btn = cn('flex h-11 w-11 items-center justify-center rounded-full border transition-[opacity,background-color,color] duration-300 disabled:opacity-25', dark ? 'border-ivory/30 text-ivory hover:bg-ivory hover:text-ink' : 'border-line-strong hover:border-ink hover:bg-ink hover:text-ivory');
  return (
    <div className={className}>
      <div className="mb-5 hidden justify-end gap-2 md:flex">
        <button className={btn} onClick={() => by(-1)} disabled={edge.start} aria-label="Өмнөх"><ChevronLeft className="h-4 w-4" /></button>
        <button className={btn} onClick={() => by(1)} disabled={edge.end} aria-label="Дараах"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div ref={ref} role="region" aria-label={label} tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') by(1); if (e.key === 'ArrowLeft') by(-1); }}
        className="snap-row -mx-5 gap-4 scroll-px-5 px-5 pb-2 focus-visible:outline-none sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:-mx-12 lg:gap-5 lg:scroll-px-12 lg:px-12">
        {children.map((c, i) => (
          <motion.div key={i} className={cn('shrink-0', itemClass)} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.7, delay: Math.min(i, 5) * 0.07, ease: EASE }}>
            {c}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
