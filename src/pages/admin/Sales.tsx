import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, Receipt, Search, Trash2 } from 'lucide-react';
import { useActiveStaff, useCan, useDB, useStore } from '@/data/store';
import { avail, cell, parseKey, vkey } from '@/data/domain/inventory';
import type { StoreSale } from '@/data/types';
import { Empty, Guard, PageHeader, Panel } from '@/components/admin/ui';
import { Button } from '@/components/ui/Button';
import { RadioCard, Select } from '@/components/ui/Form';
import { Img } from '@/components/ui/Media';
import { cn, relativeTime, tug } from '@/lib/format';
import { EASE } from '@/lib/motion';

const METHOD: Record<StoreSale['method'], string> = { cash: 'Бэлэн', transfer: 'Шилжүүлэг', card: 'Карт' };

export default function Sales() {
  const db = useDB();
  const me = useActiveStaff();
  const record = useStore((s) => s.recordSale);
  const can = useCan('sales.record');
  const [branch, setBranch] = useState(me.branchId);
  const [q, setQ] = useState('');
  const [pid, setPid] = useState<string | null>(null);
  const [cid, setCid] = useState<string | null>(null);
  const [lines, setLines] = useState<{ key: string; qty: number }[]>([]);
  const [method, setMethod] = useState<StoreSale['method']>('cash');
  const [filter, setFilter] = useState('all');

  const results = useMemo(() => db.products.filter((p) => q.trim() && `${p.name} ${p.code}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6), [db.products, q]);
  const product = db.products.find((p) => p.id === pid);
  const color = product?.colors.find((c) => c.id === cid) ?? product?.colors[0];
  const inTicket = (k: string) => lines.find((l) => l.key === k)?.qty ?? 0;
  const total = lines.reduce((a, l) => a + (db.products.find((p) => p.id === parseKey(l.key).productId)?.price ?? 0) * l.qty, 0);
  const add = (k: string) => setLines((ls) => (ls.some((l) => l.key === k) ? ls.map((l) => (l.key === k ? { ...l, qty: l.qty + 1 } : l)) : [...ls, { key: k, qty: 1 }]));
  const sales = db.sales.filter((s) => filter === 'all' || s.branchId === filter).slice(0, 15);
  const branchName = (id: string) => db.branches.find((b) => b.id === id)?.name ?? id;

  return (
    <div>
      <PageHeader title="Дэлгүүрийн борлуулалт" sub="Салбарт зарагдсан барааг бүртгэхэд тухайн салбарын үлдэгдлээс шууд хасагдана — онлайнд давхар зарагдахгүй." />
      {!can ? <Panel><Guard p="sales.record"><span /></Guard></Panel> : (
        <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
          <Panel className="lg:col-span-7" title="1. Бараа сонгох" action={<Select small value={branch} onChange={(e) => { setBranch(e.target.value); setLines([]); }} aria-label="Салбар" className="w-40">{db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select>}>
            <label className="relative block"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Барааны нэр эсвэл код (жишээ: TG-W101)" className="field pl-9" aria-label="Бараа хайх" /></label>
            <AnimatePresence>
              {results.length > 0 && (
                <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-2 divide-y divide-line overflow-hidden border border-line">
                  {results.map((p) => (
                    <li key={p.id}><button onClick={() => { setPid(p.id); setCid(p.colors[0].id); setQ(''); }} className="grid w-full grid-cols-[36px_1fr_auto] items-center gap-3 px-3 py-2 text-left hover:bg-ivory">
                      <Img refKey={p.colors[0].images[0]} alt="" code={p.code} /><span className="truncate text-sm font-medium">{p.name}</span><span className="num text-sm">{tug(p.price)}</span>
                    </button></li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
            {product && color ? (
              <motion.div key={product.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className="mt-5">
                <div className="flex gap-4">
                  <div className="w-20 shrink-0"><Img refKey={color.images[0]} alt={product.name} code={product.code} /></div>
                  <div><p className="font-semibold">{product.name}</p><p className="num text-sm text-ink-mute">{product.code} · {tug(product.price)}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">{product.colors.map((c) => <button key={c.id} onClick={() => setCid(c.id)} className={cn('flex h-8 items-center gap-1.5 border px-2.5 text-xs', c.id === color.id ? 'border-ink bg-ivory font-semibold' : 'border-line')}><span className="h-3 w-3 rounded-full border border-black/10" style={{ background: c.hex }} />{c.name}</button>)}</div>
                  </div>
                </div>
                <p className="mb-2 mt-5 text-xs font-semibold text-ink-mute">Хэмжээ — {branchName(branch)}-ийн чөлөөт үлдэгдэл</p>
                <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                  {product.sizes.map((s) => {
                    const k = vkey(product.id, color.id, s);
                    const free = avail(cell(db, k, branch)) - inTicket(k);
                    return (
                      <button key={s} disabled={free <= 0} onClick={() => add(k)} className={cn('flex h-14 flex-col items-center justify-center border transition-colors', free > 0 ? 'border-line-strong bg-white hover:border-ink hover:bg-ink hover:text-ivory' : 'cursor-not-allowed border-line text-ink-faint')}>
                        <span className="num text-sm font-semibold">{s}</span><span className="num text-[10px]">{Math.max(0, free)} ш</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            ) : <p className="mt-6 text-sm text-ink-mute">Бараагаа хайж сонгоно уу. Код нь шошгон дээр байдаг.</p>}
          </Panel>

          <Panel className="lg:col-span-5" title="2. Баримт" note={branchName(branch)}>
            {lines.length ? (
              <ul className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {lines.map((l) => {
                    const { productId, colorId, size } = parseKey(l.key);
                    const p = db.products.find((x) => x.id === productId)!;
                    const max = avail(cell(db, l.key, branch));
                    return (
                      <motion.li key={l.key} layout initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="flex items-center gap-3 py-3">
                        <div className="min-w-0 flex-1 text-sm"><p className="truncate font-medium">{p.name}</p><p className="text-xs text-ink-mute">{p.colors.find((c) => c.id === colorId)?.name} · {size}</p></div>
                        <div className="flex items-center border border-line">
                          <button onClick={() => setLines((ls) => ls.map((x) => (x.key === l.key ? { ...x, qty: Math.max(1, x.qty - 1) } : x)))} className="flex h-8 w-8 items-center justify-center" aria-label="Хасах"><Minus className="h-3 w-3" /></button>
                          <span className="num w-6 text-center text-sm">{l.qty}</span>
                          <button disabled={l.qty >= max} onClick={() => setLines((ls) => ls.map((x) => (x.key === l.key ? { ...x, qty: x.qty + 1 } : x)))} className="flex h-8 w-8 items-center justify-center disabled:opacity-30" aria-label="Нэмэх"><Plus className="h-3 w-3" /></button>
                        </div>
                        <span className="num w-20 text-right text-sm font-semibold">{tug(p.price * l.qty)}</span>
                        <button onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="flex h-8 w-8 items-center justify-center text-ink-faint hover:text-err" aria-label="Мөр устгах"><Trash2 className="h-4 w-4" /></button>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>
            ) : <p className="py-6 text-center text-sm text-ink-mute">Баримт хоосон байна.</p>}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(['cash', 'transfer', 'card'] as const).map((m) => <RadioCard key={m} name="pm" checked={method === m} onSelect={() => setMethod(m)} title={<span className="text-sm">{METHOD[m]}</span>} />)}
            </div>
            <div className="mt-5 flex items-baseline justify-between border-t border-line pt-4"><span className="text-sm text-ink-mute">Нийт</span><span className="num font-display text-3xl">{tug(total)}</span></div>
            <Button block size="lg" className="mt-4" disabled={!lines.length} icon={<Receipt className="h-4 w-4" />} onClick={() => { if (record(branch, lines, method)) { setLines([]); } }}>Борлуулалт бүртгэх</Button>
            <p className="mt-2 text-center text-xs text-ink-faint">Демо: бодит кассын төхөөрөмж, НӨАТ-ын баримттай холбогдоогүй.</p>
          </Panel>
        </div>
      )}

      <Panel className="mt-4 lg:mt-6" title="Сүүлийн борлуулалт" action={<select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 border border-line bg-white px-2 text-xs" aria-label="Салбараар шүүх"><option value="all">Бүх салбар</option>{db.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>} pad={false}>
        {sales.length ? (
          <ul className="divide-y divide-line">
            {sales.map((s) => (
              <li key={s.id} className="grid grid-cols-[1fr_auto] gap-2 px-4 py-3 text-sm sm:grid-cols-[110px_1fr_110px_90px_110px] sm:items-center sm:px-5">
                <span className="num font-semibold">{s.number}</span>
                <span className="col-span-2 truncate text-ink-mute sm:col-span-1">{s.lines.map((l) => `${l.name} (${l.size})${l.qty > 1 ? ` ×${l.qty}` : ''}`).join(', ')}</span>
                <span className="text-xs text-ink-mute">{branchName(s.branchId)}</span>
                <span className="text-xs text-ink-mute">{METHOD[s.method]} · {relativeTime(s.at)}</span>
                <span className="num text-right font-semibold">{tug(s.total)}</span>
              </li>
            ))}
          </ul>
        ) : <Empty title="Борлуулалт алга" />}
      </Panel>
    </div>
  );
}
