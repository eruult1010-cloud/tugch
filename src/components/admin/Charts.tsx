import { useState } from 'react';
import { motion } from 'framer-motion';
import { cn, tug } from '@/lib/format';
import { EASE } from '@/lib/motion';

/** Validated pair (dataviz validator: CVD ΔE 33, contrast ≥ 3:1 on white). */
export const SERIES = { web: '#A1833F', store: '#2B2A27' };

export interface DayPoint { label: string; web: number; store: number; orders?: number }

/** Stacked daily bars: store (base) + web (top), 2px surface gap, rounded data end, hover tooltip, table fallback. */
export function StackedBars({ data, height = 176, caption }: { data: DayPoint[]; height?: number; caption: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.web + d.store));
  const h = hover !== null ? data[hover] : null;
  return (
    <figure>
      <div className="relative" style={{ height }} role="img" aria-label={caption} onMouseLeave={() => setHover(null)}>
        <div className="absolute inset-0 flex flex-col justify-between" aria-hidden>
          {[0, 1, 2, 3].map((i) => <div key={i} className="border-t border-dashed border-line/70" />)}
        </div>
        <div className="absolute inset-0 flex items-end gap-[3px] sm:gap-1.5">
          {data.map((d, i) => {
            const tot = d.web + d.store;
            return (
              <div key={i} className="relative flex h-full flex-1 cursor-default flex-col justify-end" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={`${d.label}: вэб ${tug(d.web)}, дэлгүүр ${tug(d.store)}`}>
                {hover === i && <div className="absolute inset-y-0 -inset-x-0.5 bg-ink/[0.04]" />}
                {d.web > 0 && <motion.div className="relative w-full rounded-t-[4px]" style={{ background: SERIES.web, marginBottom: d.store > 0 ? 2 : 0 }} initial={{ height: 0 }} animate={{ height: `${(d.web / max) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.025, ease: EASE }} />}
                {d.store > 0 && <motion.div className={cn('relative w-full', d.web === 0 && 'rounded-t-[4px]')} style={{ background: SERIES.store }} initial={{ height: 0 }} animate={{ height: `${(d.store / max) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.025, ease: EASE }} />}
                {tot === 0 && <div className="h-px w-full bg-line-strong" />}
              </div>
            );
          })}
        </div>
        {h && hover !== null && (
          <div className="pointer-events-none absolute -top-2 z-10 min-w-[150px] -translate-y-full bg-ink px-3 py-2 text-xs text-ivory shadow-float"
            style={{ left: `clamp(0px, calc(${((hover + 0.5) / data.length) * 100}% - 75px), calc(100% - 150px))` }}>
            <p className="font-semibold">{h.label}</p>
            <p className="mt-1 flex justify-between gap-3"><span className="flex items-center gap-1.5"><span className="h-2 w-2" style={{ background: SERIES.web }} />Вэб</span><span className="num">{tug(h.web)}</span></p>
            <p className="flex justify-between gap-3"><span className="flex items-center gap-1.5"><span className="h-2 w-2 border border-ivory/40" style={{ background: SERIES.store }} />Дэлгүүр</span><span className="num">{tug(h.store)}</span></p>
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-ink-mute"><span>{data[0]?.label}</span><span>{data[Math.floor(data.length / 2)]?.label}</span><span>Өнөөдөр</span></div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-ink-mute">
        <span className="flex gap-4"><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: SERIES.store }} />Дэлгүүр</span><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: SERIES.web }} />Вэб захиалга</span></span>
        <details className="group">
          <summary className="cursor-pointer list-none font-semibold text-ink underline-offset-4 hover:underline">Хүснэгтээр харах</summary>
          <div className="mt-2 max-h-56 overflow-auto border border-line bg-white">
            <table className="w-full text-xs"><thead className="sticky top-0 bg-ivory text-left"><tr><th className="px-2 py-1.5">Өдөр</th><th className="px-2 py-1.5 text-right">Вэб</th><th className="px-2 py-1.5 text-right">Дэлгүүр</th></tr></thead>
              <tbody>{data.map((d) => <tr key={d.label} className="border-t border-line"><td className="px-2 py-1">{d.label}</td><td className="num px-2 py-1 text-right">{tug(d.web)}</td><td className="num px-2 py-1 text-right">{tug(d.store)}</td></tr>)}</tbody></table>
          </div>
        </details>
      </figcaption>
    </figure>
  );
}

/** Horizontal magnitude rows (single series, one hue). */
export function BarRows({ rows, format = (v: number) => String(v) }: { rows: { label: string; value: number; sub?: string }[]; format?: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.label} className="text-sm">
          <div className="mb-1 flex items-baseline justify-between gap-3"><span className="min-w-0 truncate">{r.label}{r.sub && <span className="text-xs text-ink-mute"> · {r.sub}</span>}</span><span className="num shrink-0 font-semibold">{format(r.value)}</span></div>
          <div className="h-2 bg-ivory-deep"><motion.div className="h-full rounded-r-[4px]" style={{ background: SERIES.store }} initial={{ width: 0 }} animate={{ width: `${(r.value / max) * 100}%` }} transition={{ duration: 0.8, delay: i * 0.05, ease: EASE }} /></div>
        </li>
      ))}
    </ul>
  );
}
