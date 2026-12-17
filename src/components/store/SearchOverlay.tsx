import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { useDB, usePublished } from '@/data/store';
import { useUI } from '@/data/ui';
import { applyFilters, EMPTY_FILTERS, TYPE_LABEL } from '@/data/domain/catalog';
import { Img } from '@/components/ui/Media';
import { href, navigate } from '@/lib/router';
import { tug } from '@/lib/format';
import { EASE } from '@/lib/motion';

const SUGGEST = ['Өвлийн гутал', 'Пүүз', 'Туфль', 'Дупль', 'Челси', 'Хүүхдийн'];

export function SearchOverlay() {
  const { searchOpen, setSearch, applySearch } = useUI();
  const db = useDB();
  const products = usePublished();
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    const id = setTimeout(() => input.current?.focus(), 60);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setSearch(false);
    window.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { clearTimeout(id); window.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [searchOpen, setSearch]);

  const results = useMemo(() => (q.trim() ? applyFilters(db, products, { ...EMPTY_FILTERS, q }).slice(0, 6) : []), [q, db, products]);

  const go = (term: string) => {
    applySearch(term);
    setSearch(false);
    navigate({ name: 'shop', collection: 'all' });
  };

  return createPortal(
    <AnimatePresence>
      {searchOpen && (
        <div className="fixed inset-0 z-[75]">
          <motion.div className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSearch(false)} />
          <motion.div
            role="dialog" aria-modal="true" aria-label="Бараа хайх"
            initial={{ y: '-100%' }} animate={{ y: 0, transition: { duration: 0.55, ease: EASE } }} exit={{ y: '-100%', transition: { duration: 0.35, ease: EASE } }}
            className="absolute inset-x-0 top-0 max-h-[100dvh] overflow-y-auto bg-ivory shadow-float"
          >
            <div className="shell py-5 sm:py-8">
              <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) go(q.trim()); }} className="flex items-center gap-3 border-b border-ink pb-3">
                <Search className="h-5 w-5 shrink-0 text-ink-mute" strokeWidth={1.5} />
                <input
                  ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Гутал, төрөл, өнгө, код…"
                  className="min-w-0 flex-1 bg-transparent font-display text-[1.6rem] leading-tight tracking-tight placeholder:text-ink-faint focus:outline-none sm:text-[2.25rem]"
                  aria-label="Хайх үг" enterKeyHint="search"
                />
                {q && <button type="button" onClick={() => setQ('')} className="text-sm text-ink-mute hover:text-ink">Цэвэрлэх</button>}
                <button type="button" onClick={() => setSearch(false)} aria-label="Хайлт хаах" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-ink/5"><X className="h-5 w-5" strokeWidth={1.5} /></button>
              </form>

              {!q.trim() ? (
                <div className="py-6">
                  <p className="text-sm text-ink-mute">Түгээмэл хайлт</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {SUGGEST.map((s) => (
                      <button key={s} onClick={() => go(s)} className="h-10 border border-line-strong px-4 text-sm transition-colors hover:border-ink hover:bg-white">{s}</button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-6">
                  <div className="mb-4 flex items-baseline justify-between">
                    <p className="text-sm text-ink-mute">{results.length ? 'Илэрц' : `"${q}" — илэрц олдсонгүй`}</p>
                    {!!results.length && <button onClick={() => go(q.trim())} className="inline-flex items-center gap-1.5 text-sm font-semibold link-u">Бүгдийг харах <ArrowRight className="h-3.5 w-3.5" /></button>}
                  </div>
                  <motion.ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-6" initial="h" animate="s" variants={{ h: {}, s: { transition: { staggerChildren: 0.04 } } }}>
                    {results.map((p) => (
                      <motion.li key={p.id} variants={{ h: { opacity: 0, y: 10 }, s: { opacity: 1, y: 0 } }}>
                        <a href={href({ name: 'product', slug: p.slug })} onClick={() => setSearch(false)} className="group block">
                          <Img refKey={p.colors[0]?.images[0]} alt={p.name} code={p.code} imgClassName="group-hover:scale-[1.03]" />
                          <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug">{p.name}</p>
                          <p className="text-xs text-ink-mute">{TYPE_LABEL[p.type]} · <span className="num">{tug(p.price)}</span></p>
                        </a>
                      </motion.li>
                    ))}
                  </motion.ul>
                  {!results.length && (
                    <div className="flex flex-wrap gap-2">
                      {SUGGEST.map((s) => <button key={s} onClick={() => setQ(s)} className="h-10 border border-line-strong px-4 text-sm hover:border-ink">{s}</button>)}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
