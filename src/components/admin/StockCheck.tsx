import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Ban, CheckCircle2, Copy, MessageSquareReply, Phone, Undo2 } from 'lucide-react';
import { useCan, useDB, useStore } from '@/data/store';
import { avail, cell, vkey } from '@/data/domain/inventory';
import type { Order } from '@/data/types';
import { Panel, Guard } from './ui';
import { Button } from '@/components/ui/Button';
import { Img } from '@/components/ui/Media';
import { Select } from '@/components/ui/Form';
import { href } from '@/lib/router';
import { cn, phoneFmt } from '@/lib/format';
import { EASE } from '@/lib/motion';

const REASONS = ['Сонгосон хэмжээ тавиур дээр олдсонгүй', 'Сонгосон салбарт дууссан', 'Өөр салбараас авах боломжтой'];

type Pick = { size: number; branchId: string };

/**
 * Stage A.2 — the heart of the demo. Staff see the sample stock of all three branches
 * around the requested size, then either approve (reserve) or send the customer an
 * alternative size/branch. Nothing is reserved until someone agrees.
 */
export function StockCheck({ order, onCancel }: { order: Order; onCancel: () => void }) {
  const db = useDB();
  const confirm = useStore((s) => s.confirm);
  const propose = useStore((s) => s.propose);
  const canConfirm = useCan('orders.confirm');
  const [copied, setCopied] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const pickup = order.fulfillment.method === 'pickup';

  const defaults = useMemo<Pick[]>(() => order.items.map((it) => {
    const k = vkey(it.productId, it.colorId, it.size);
    const pref = pickup && order.fulfillment.branchId ? [order.fulfillment.branchId] : [];
    const ranked = [...pref, ...[...db.branches].sort((a, b) => avail(cell(db, k, b.id)) - avail(cell(db, k, a.id))).map((b) => b.id)];
    const ok = ranked.find((b) => avail(cell(db, k, b)) >= it.qty);
    return { size: it.size, branchId: ok ?? ranked[0] };
  }), [order, db, pickup]);
  const [picks, setPicks] = useState<Pick[]>(defaults);

  const isAsked = (i: number) => picks[i].size === order.items[i].size && (!pickup || picks[i].branchId === order.fulfillment.branchId);
  const changed = picks.findIndex((_, i) => !isAsked(i));
  const allValid = picks.every((p, i) => avail(cell(db, vkey(order.items[i].productId, order.items[i].colorId, p.size), p.branchId)) >= order.items[i].qty);
  const copy = async () => { try { await navigator.clipboard.writeText(order.customer.phone); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* blocked */ } };

  const approve = () => confirm(order.id, order.items.map((it, i) => ({ key: vkey(it.productId, it.colorId, it.size), branchId: picks[i].branchId, qty: it.qty })));
  const sendProposal = () => propose(order.id, { itemIndex: changed, size: picks[changed].size, branchId: picks[changed].branchId, reason });

  return (
    <Panel title="Үлдэгдэл шалгах — 3 салбар" note="Жишээ үлдэгдэл. Тавиур дээр шалгаад батлах, эсвэл өөр хэмжээ/салбар санал болгоно." className="border-gold/50">
      <div className="mb-4 flex flex-col gap-3 bg-ivory p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between">
        <span className="flex items-center gap-2.5"><Phone className="h-4 w-4 text-gold-deep" /><span><b className="font-semibold">{order.customer.name}</b> · <span className="num">{phoneFmt(order.customer.phone)}</span> <span className="text-xs text-ink-faint">(зохиомол)</span></span></span>
        <button onClick={copy} className="inline-flex h-10 items-center gap-1.5 self-start border border-line-strong bg-white px-3 text-xs font-semibold sm:self-auto">{copied ? 'Хуулсан' : <><Copy className="h-3.5 w-3.5" />Дугаар хуулах</>}</button>
      </div>

      <ul className="space-y-5">
        {order.items.map((it, i) => {
          const product = db.products.find((p) => p.id === it.productId);
          const sizes = (product?.sizes ?? [it.size]).filter((s) => Math.abs(s - it.size) <= 2);
          return (
            <li key={i} className="border border-line p-3 sm:p-4">
              <div className="flex gap-3">
                <div className="w-14 shrink-0"><Img refKey={it.image} alt={`${it.name} — ${it.colorName}`} code={it.code} /></div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold leading-snug">{it.name}</p>
                  <p className="text-xs text-ink-mute">{it.colorName} · хүссэн хэмжээ <b className="num text-ink">{it.size}</b> · {it.qty} ширхэг{pickup && <> · авах: <b className="text-ink">{db.branches.find((b) => b.id === order.fulfillment.branchId)?.name}</b></>}</p>
                </div>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[300px] border-separate border-spacing-1 text-sm" aria-label={`${it.name} — хэмжээ, салбарын үлдэгдэл`}>
                  <thead><tr className="text-xs text-ink-mute"><th className="w-16 text-left font-semibold">Хэмжээ</th>{db.branches.map((b) => <th key={b.id} className="font-semibold">{b.name}</th>)}</tr></thead>
                  <tbody>
                    {sizes.map((s) => (
                      <tr key={s}>
                        <th scope="row" className={cn('num text-left font-semibold', s === it.size && 'text-gold-deep')}>{s}{s === it.size && <span className="block text-[10px] font-normal">хүссэн</span>}</th>
                        {db.branches.map((b) => {
                          const n = avail(cell(db, vkey(it.productId, it.colorId, s), b.id));
                          const on = picks[i].size === s && picks[i].branchId === b.id;
                          const ok = n >= it.qty;
                          return (
                            <td key={b.id}>
                              <button disabled={!ok || !canConfirm} onClick={() => setPicks((ps) => ps.map((p, k) => (k === i ? { size: s, branchId: b.id } : p)))}
                                aria-pressed={on} aria-label={`Хэмжээ ${s}, ${b.name}: ${n} ширхэг`}
                                className={cn('num flex h-11 w-full items-center justify-center border text-sm font-semibold transition-colors duration-200',
                                  on ? 'border-ink bg-ink text-ivory' : ok ? 'border-line-strong bg-white hover:border-ink' : 'cursor-not-allowed border-line bg-ivory/60 text-ink-faint',
                                  s === it.size && !on && ok && 'bg-gold-wash')}>
                                {n > 0 ? n : '—'}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </li>
          );
        })}
      </ul>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={changed >= 0 ? 'propose' : 'approve'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="mt-5">
          {changed >= 0 ? (
            <div className="border-l-2 border-gold bg-gold-wash/60 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold"><MessageSquareReply className="h-4 w-4 text-gold-deep" />Хэрэглэгчид өөр хувилбар санал болгох</p>
              <p className="mt-1 text-sm text-ink-mute">Санал: хэмжээ <b className="num text-ink">{picks[changed].size}</b>, <b className="text-ink">{db.branches.find((b) => b.id === picks[changed].branchId)?.name}</b>. Хэрэглэгч зөвшөөрсний дараа нөөцлөгдөнө.</p>
              <div className="mt-3 max-w-sm"><Select small label="Шалтгаан" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r}>{r}</option>)}</Select></div>
              <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                <Button variant="ghost" size="sm" icon={<Undo2 className="h-4 w-4" />} onClick={() => setPicks(defaults)}>Хүссэнээр нь буцаах</Button>
                {canConfirm ? <Button icon={<MessageSquareReply className="h-4 w-4" />} disabled={!allValid} onClick={sendProposal}>Санал илгээх</Button> : <Guard p="orders.confirm"><span /></Guard>}
              </div>
            </div>
          ) : (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
              {canConfirm ? <Button variant="danger" size="sm" icon={<Ban className="h-4 w-4" />} onClick={onCancel}>Цуцлах</Button> : <span />}
              {canConfirm ? <Button icon={<CheckCircle2 className="h-4 w-4" />} disabled={!allValid} onClick={approve}>Батлах — салбарт нөөцлөх</Button> : <Guard p="orders.confirm"><span /></Guard>}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      <p className="mt-3 text-xs text-ink-mute">Хүссэн хэмжээ/салбараас өөр нүд сонговол “Санал илгээх” болно. Батлахад бараа сонгосон салбарт нөөцлөгдөж, давхар зарагдахаас сэргийлнэ.</p>
    </Panel>
  );
}

/** Waiting for the customer's answer to a proposal. Staff can record a phone reply. */
export function ProposalPending({ order }: { order: Order }) {
  const db = useDB();
  const answer = useStore((s) => s.answerProposal);
  const canConfirm = useCan('orders.confirm');
  const p = order.proposal!;
  const it = order.items[p.itemIndex];
  return (
    <Panel title="Хэрэглэгчийн хариу хүлээж байна" note={p.reason} className="border-gold/50">
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="border border-line p-3"><p className="text-xs text-ink-mute">Хүссэн</p><p className="mt-1 font-semibold">{it.name}</p><p className="text-ink-mute">{it.colorName} · хэмжээ <span className="num">{p.fromSize}</span></p></div>
        <div className="border border-ink bg-ivory p-3"><p className="text-xs text-ink-mute">Санал болгосон</p><p className="mt-1 font-semibold">{it.name}</p><p className="text-ink-mute">{it.colorName} · хэмжээ <b className="num text-ink">{p.size}</b> · {db.branches.find((b) => b.id === p.branchId)?.name}</p></div>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        {canConfirm ? <>
          <Button size="sm" icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => answer(order.id, true, true)}>Утсаар зөвшөөрсөн</Button>
          <Button size="sm" variant="danger" onClick={() => answer(order.id, false, true)}>Татгалзсан</Button>
        </> : <Guard p="orders.confirm"><span /></Guard>}
        <a href={href({ name: 'order', number: order.number })} className="inline-flex h-10 items-center text-xs font-semibold underline-offset-4 hover:underline sm:ml-auto">Хэрэглэгчийн хуудсыг нээх</a>
      </div>
    </Panel>
  );
}
