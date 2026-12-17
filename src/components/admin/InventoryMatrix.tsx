import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useCan, useDB, useStore } from '@/data/store';
import { avail, cell, vkey } from '@/data/domain/inventory';
import type { Product } from '@/data/types';
import { cn } from '@/lib/format';

function Cell({ value, reserved, editable, onCommit, label }: { value: number; reserved: number; editable: boolean; onCommit: (v: number) => boolean; label: string }) {
  const [v, setV] = useState(String(value));
  const [flash, setFlash] = useState<'ok' | 'err' | null>(null);
  useEffect(() => setV(String(value)), [value]);
  const commit = () => {
    const n = Number(v);
    if (v === String(value)) return;
    if (!Number.isInteger(n) || n < 0) { setV(String(value)); setFlash('err'); return; }
    const ok = onCommit(n);
    if (!ok) setV(String(value));
    setFlash(ok ? 'ok' : 'err');
    setTimeout(() => setFlash(null), 900);
  };
  const free = Math.max(0, value - reserved);
  return (
    <td className="px-1 py-1">
      <div className={cn('relative flex h-11 items-center justify-center border transition-colors duration-500', flash === 'ok' ? 'border-ok bg-ok-wash' : flash === 'err' ? 'border-err bg-err-wash' : value === 0 ? 'border-line bg-ivory/50' : free <= 1 ? 'border-warn/40 bg-warn-wash/50' : 'border-line bg-white')}>
        {editable ? (
          <input aria-label={label} inputMode="numeric" value={v} onChange={(e) => setV(e.target.value.replace(/[^\d]/g, '').slice(0, 3))} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') { setV(String(value)); (e.target as HTMLInputElement).blur(); } }}
            className="num h-full w-full bg-transparent text-center text-sm font-semibold focus:outline-none" style={{ fontSize: 14 }} />
        ) : <span className={cn('num text-sm font-semibold', value === 0 && 'text-ink-faint')}>{value}</span>}
        {reserved > 0 && <span className="num pointer-events-none absolute right-1 top-0.5 text-[9px] font-bold text-info" title={`${reserved} нөөцлөгдсөн`}>●{reserved}</span>}
      </div>
    </td>
  );
}

/** Editable size × branch grid — the digital replacement for the paper notebook. */
export function InventoryMatrix({ product, colorId }: { product: Product; colorId: string }) {
  const db = useDB();
  const adjust = useStore((s) => s.adjust);
  const canEdit = useCan('inventory.adjust');
  const totals = db.branches.map((b) => product.sizes.reduce((a, s) => a + cell(db, vkey(product.id, colorId, s), b.id).onHand, 0));
  return (
    <div>
      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full min-w-[420px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-xs text-ink-mute">
              <th className="w-20 px-2 pb-2 text-left font-semibold">Хэмжээ</th>
              {db.branches.map((b) => <th key={b.id} className="px-1 pb-2 text-center font-semibold">{b.name}</th>)}
              <th className="w-24 px-2 pb-2 text-right font-semibold">Чөлөөт / нийт</th>
            </tr>
          </thead>
          <tbody>
            {product.sizes.map((s, i) => {
              const k = vkey(product.id, colorId, s);
              const onHand = db.branches.reduce((a, b) => a + cell(db, k, b.id).onHand, 0);
              const free = db.branches.reduce((a, b) => a + avail(cell(db, k, b.id)), 0);
              return (
                <motion.tr key={s} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.025 }}>
                  <th scope="row" className="num px-2 text-left font-semibold">{s}</th>
                  {db.branches.map((b) => {
                    const c = cell(db, k, b.id);
                    return <Cell key={b.id} value={c.onHand} reserved={c.reserved} editable={canEdit} label={`${s} хэмжээ, ${b.name}`} onCommit={(v) => adjust(k, b.id, v, 'Матрицаас тооллогоор засварласан')} />;
                  })}
                  <td className={cn('num px-2 text-right text-sm', free === 0 ? 'text-err' : free <= db.settings.lowStockThreshold ? 'text-warn' : 'text-ink')}><b>{free}</b><span className="text-ink-faint"> / {onHand}</span></td>
                </motion.tr>
              );
            })}
            <tr className="text-xs text-ink-mute">
              <th className="px-2 pt-3 text-left font-semibold">Нийт</th>
              {totals.map((t, i) => <td key={i} className="num px-1 pt-3 text-center font-semibold text-ink">{t}</td>)}
              <td />
            </tr>
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-ink-mute">
        <span><span className="font-bold text-info">●2</span> — захиалгад нөөцлөгдсөн</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 border border-warn/40 bg-warn-wash/50" />Чөлөөт 1 ба түүнээс бага</span>
        {canEdit ? <span>Нүдэнд тоо бичээд Enter дарна — тооллогын засвар бүртгэгдэнэ.</span> : <span>Тооллого засах эрх зөвхөн админд.</span>}
      </div>
    </div>
  );
}
