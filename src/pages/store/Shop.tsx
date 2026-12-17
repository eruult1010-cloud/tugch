import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { SlidersHorizontal, X, SearchX } from 'lucide-react';
import { useDB, usePublished } from '@/data/store';
import { useUI } from '@/data/ui';
import { activeFilterCount, applyFilters, COLLECTION_INTRO, COLLECTION_LABEL, FAMILY_LABEL, FAMILY_SWATCH, inCollection, PRICE_BANDS, SORT_LABEL, TYPE_LABEL, type CatalogFilters, type SortKey } from '@/data/domain/catalog';
import type { ColorFamily, ShoeType } from '@/data/types';
import { ProductCard } from '@/components/store/ProductCard';
import { Button } from '@/components/ui/Button';
import { Checkbox, Select, Toggle } from '@/components/ui/Form';
import { Drawer } from '@/components/ui/Overlay';
import { MaskedLines } from '@/components/store/Editorial';
import { href, type CollectionKey } from '@/lib/router';
import { cn } from '@/lib/format';
import { EASE } from '@/lib/motion';

const TABS: CollectionKey[] = ['all', 'new', 'women', 'men', 'kids', 'sport', 'seasonal'];

export default function Shop({ collection }: { collection: CollectionKey }) {
  const db = useDB();
  const all = usePublished();
  const { filters, setFilters, resetFilters, enterCollection } = useUI();
  const [panel, setPanel] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => { enterCollection(); }, [collection, enterCollection]);

  const base = useMemo(() => all.filter((p) => inCollection(p, collection)), [all, collection]);
  const results = useMemo(() => applyFilters(db, base, filters), [db, base, filters]);
  const facets = useMemo(() => {
    const types = new Set<ShoeType>(); const sizes = new Set<number>(); const fams = new Set<ColorFamily>();
    for (const p of base) { types.add(p.type); p.sizes.forEach((s) => sizes.add(s)); p.colors.forEach((c) => fams.add(c.family)); }
    return { types: [...types], sizes: [...sizes].sort((a, b) => a - b), families: [...fams] };
  }, [base]);
  const n = activeFilterCount(filters);

  return (
    <div className="pb-24">
      <header className="shell pt-10 lg:pt-14">
        <nav aria-label="Ангилал" className="hscroll -mx-5 gap-6 border-b border-line px-5 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
          {TABS.map((t) => (
            <a key={t} href={href({ name: 'shop', collection: t })} className={cn('relative shrink-0 py-3 text-sm font-medium transition-colors', t === collection ? 'text-ink' : 'text-ink-mute hover:text-ink')}>
              {t === 'seasonal' ? 'Өвөл' : COLLECTION_LABEL[t]}
              {t === collection && <motion.span layoutId="shop-tab" className="absolute inset-x-0 -bottom-px h-px bg-ink" transition={{ duration: 0.5, ease: EASE }} />}
            </a>
          ))}
        </nav>
        <div className="flex flex-col gap-4 pt-10 md:flex-row md:items-end md:justify-between">
          <div>
            <MaskedLines key={collection} as="h1" inView={false} lines={[COLLECTION_LABEL[collection]]} className="display text-[2.8rem] sm:text-[3.8rem] lg:text-[4.4rem]" />
            <p className="mt-3 max-w-xl text-md text-ink-mute">{COLLECTION_INTRO[collection]}</p>
          </div>
          <p className="text-xs text-ink-faint md:text-right">Жишээ бараа, түр зураг — бодит каталог биш</p>
        </div>
      </header>

      <div className="sticky z-30 mt-8 border-y border-line bg-ivory/95 backdrop-blur-md transition-[top] duration-[450ms] ease-premium" style={{ top: 'var(--hdr, 0px)' }}>
        <div className="shell flex h-14 items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button onClick={() => (window.matchMedia('(min-width: 1024px)').matches ? setPanel((v) => !v) : setMobileOpen(true))}
              className="inline-flex h-11 items-center gap-2 text-sm font-semibold" aria-expanded={panel}>
              <SlidersHorizontal className="h-4 w-4" strokeWidth={1.6} />
              <span className="lg:hidden">Шүүлтүүр</span>
              <span className="hidden lg:inline">{panel ? 'Шүүлтүүр нуух' : 'Шүүлтүүр'}</span>
              {n > 0 && <span className="num flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1.5 text-[10px] text-ivory">{n}</span>}
            </button>
            <span className="hidden h-4 w-px bg-line-strong sm:block" />
            <motion.span key={results.length} initial={{ opacity: 0.3 }} animate={{ opacity: 1 }} className="num hidden text-sm text-ink-mute sm:inline">{results.length} бараа</motion.span>
          </div>
          <div className="w-[180px] sm:w-[210px]">
            <Select small aria-label="Эрэмбэлэх" value={filters.sort} onChange={(e) => setFilters({ sort: e.target.value as SortKey })}>
              {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => <option key={k} value={k}>{SORT_LABEL[k]}</option>)}
            </Select>
          </div>
        </div>
      </div>

      <div className="shell mt-6 flex gap-10">
        <AnimatePresence initial={false} mode="popLayout">
          {panel && (
            <motion.aside key="panel" className="hidden w-[248px] shrink-0 lg:block" initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24, transition: { duration: 0.2 } }} transition={{ duration: 0.5, ease: EASE }} aria-label="Шүүлтүүр">
              <div className="scrollbar-thin max-h-[calc(100vh-160px)] overflow-y-auto pb-10 pr-1 lg:sticky lg:transition-[top] lg:duration-[450ms]" style={{ top: 'calc(var(--hdr, 0px) + 72px)' }}>
                <FilterBody filters={filters} setFilters={setFilters} facets={facets} />
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        <div className="min-w-0 flex-1">
          <ActiveChips filters={filters} setFilters={setFilters} clear={() => resetFilters(true)} />
          <p className="num mb-4 text-sm text-ink-mute sm:hidden">{results.length} бараа</p>
          {results.length ? (
            <LayoutGroup>
              <motion.ul layout className={cn('grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 md:grid-cols-3', !panel && 'xl:grid-cols-4')}>
                <AnimatePresence mode="popLayout" initial={false}>
                  {results.map((p, i) => (
                    <motion.li key={p.id} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.6, delay: Math.min(i, 8) * 0.045, ease: EASE } }} exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}>
                      <ProductCard product={p} priority={i < 4} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </motion.ul>
            </LayoutGroup>
          ) : (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center border border-dashed border-line-strong px-6 py-20 text-center">
              <SearchX className="h-9 w-9 text-ink-faint" strokeWidth={1.2} />
              <p className="mt-5 font-display text-2xl">Тохирох бараа олдсонгүй</p>
              <p className="mt-2 max-w-sm text-sm text-ink-mute">Шүүлтүүрээ багасгах эсвэл өөр хэмжээ, өнгө сонгоод үзээрэй. Хайсан загвараа олохгүй бол Messenger-ээр асуугаарай — шинэ бараа өдөр бүр ирдэг.</p>
              <div className="mt-7 flex flex-wrap justify-center gap-2">
                <Button onClick={() => resetFilters(true)}>Шүүлтүүр цэвэрлэх</Button>
                {collection !== 'all' && <Button variant="ghost" onClick={() => { location.hash = 'shop'; }}>Бүх гутал</Button>}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} label="Шүүлтүүр" title={<span>Шүүлтүүр {n > 0 && <span className="num font-normal text-ink-mute">({n})</span>}</span>}
        footer={<div className="grid grid-cols-[1fr_1.5fr] gap-2"><Button variant="secondary" onClick={() => resetFilters(true)} disabled={!n}>Цэвэрлэх</Button><Button onClick={() => setMobileOpen(false)}><span className="num">{results.length}</span>&nbsp;бараа харах</Button></div>}>
        <div className="px-5 py-2 sm:px-6"><FilterBody filters={filters} setFilters={setFilters} facets={facets} /></div>
      </Drawer>
    </div>
  );
}

function toggle<T>(list: T[], v: T) { return list.includes(v) ? list.filter((x) => x !== v) : [...list, v]; }

function FilterBody({ filters, setFilters, facets }: { filters: CatalogFilters; setFilters: (p: Partial<CatalogFilters>) => void; facets: { types: ShoeType[]; sizes: number[]; families: ColorFamily[] } }) {
  const group = 'border-b border-line py-5';
  const title = 'mb-3 text-sm font-semibold';
  return (
    <div>
      <div className={cn(group, 'pt-0')}>
        <Toggle checked={filters.inStock} onChange={(v) => setFilters({ inStock: v })} label="Зөвхөн бэлэн байгаа" />
      </div>
      <fieldset className={group}>
        <legend className={title}>Хэмжээ (EU)</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {facets.sizes.map((s) => {
            const on = filters.sizes.includes(s);
            return (
              <button key={s} type="button" aria-pressed={on} onClick={() => setFilters({ sizes: toggle(filters.sizes, s) })}
                className={cn('num h-10 border text-sm font-medium transition-colors duration-200', on ? 'border-ink bg-ink text-ivory' : 'border-line-strong bg-white hover:border-ink')}>
                {s}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-ink-faint">Сонгосон хэмжээ үлдэгдэлтэй бараа л харагдана.</p>
      </fieldset>
      <fieldset className={group}>
        <legend className={title}>Төрөл</legend>
        {facets.types.map((t) => <Checkbox key={t} checked={filters.types.includes(t)} onChange={() => setFilters({ types: toggle(filters.types, t) })}>{TYPE_LABEL[t]}</Checkbox>)}
      </fieldset>
      <fieldset className={group}>
        <legend className={title}>Өнгө</legend>
        <div className="grid grid-cols-2 gap-x-2">
          {facets.families.map((f) => {
            const on = filters.families.includes(f);
            return (
              <button key={f} type="button" aria-pressed={on} onClick={() => setFilters({ families: toggle(filters.families, f) })} className="flex min-h-[40px] items-center gap-2.5 text-left text-sm">
                <span className={cn('relative h-5 w-5 shrink-0 rounded-full border border-black/15 after:absolute after:-inset-[3px] after:rounded-full after:border after:transition-colors', on ? 'after:border-ink' : 'after:border-transparent')} style={{ background: FAMILY_SWATCH[f] }} />
                <span className={on ? 'font-semibold' : ''}>{FAMILY_LABEL[f]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset className={cn(group, 'border-b-0')}>
        <legend className={title}>Үнэ</legend>
        {PRICE_BANDS.map((b) => <Checkbox key={b.id} checked={filters.prices.includes(b.id)} onChange={() => setFilters({ prices: toggle(filters.prices, b.id) })}>{b.label}</Checkbox>)}
      </fieldset>
    </div>
  );
}

function ActiveChips({ filters, setFilters, clear }: { filters: CatalogFilters; setFilters: (p: Partial<CatalogFilters>) => void; clear: () => void }) {
  const chips: { k: string; label: string; off: () => void }[] = [];
  if (filters.q) chips.push({ k: 'q', label: `“${filters.q}”`, off: () => setFilters({ q: '' }) });
  if (filters.inStock) chips.push({ k: 'stock', label: 'Бэлэн байгаа', off: () => setFilters({ inStock: false }) });
  filters.sizes.forEach((s) => chips.push({ k: `s${s}`, label: `Хэмжээ ${s}`, off: () => setFilters({ sizes: filters.sizes.filter((x) => x !== s) }) }));
  filters.types.forEach((t) => chips.push({ k: t, label: TYPE_LABEL[t], off: () => setFilters({ types: filters.types.filter((x) => x !== t) }) }));
  filters.families.forEach((f) => chips.push({ k: f, label: FAMILY_LABEL[f], off: () => setFilters({ families: filters.families.filter((x) => x !== f) }) }));
  filters.prices.forEach((p) => chips.push({ k: p, label: PRICE_BANDS.find((b) => b.id === p)!.label, off: () => setFilters({ prices: filters.prices.filter((x) => x !== p) }) }));
  return (
    <AnimatePresence initial={false}>
      {chips.length > 0 && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: EASE }} className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 pb-6">
            <AnimatePresence initial={false}>
              {chips.map((c) => (
                <motion.button layout key={c.k} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} onClick={c.off}
                  className="inline-flex h-9 items-center gap-2 border border-ink/80 bg-white pl-3 pr-2 text-xs font-semibold hover:bg-ink hover:text-ivory" aria-label={`${c.label} шүүлтүүр хасах`}>
                  {c.label} <X className="h-3.5 w-3.5" />
                </motion.button>
              ))}
            </AnimatePresence>
            <button onClick={clear} className="ml-1 h-9 text-xs font-semibold text-ink-mute underline-offset-4 hover:text-ink hover:underline">Бүгдийг цэвэрлэх</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
