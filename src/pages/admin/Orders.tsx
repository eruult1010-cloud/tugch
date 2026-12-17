import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Ban, CheckCircle2, ClipboardList, CreditCard, ExternalLink, MapPin, PackageCheck, Search, Store, Truck } from 'lucide-react';
import { useCan, useDB, useStore } from '@/data/store';
import { METHOD_LABEL, PAYMENT_PREF_LABEL, STATUS_LABEL } from '@/data/domain/orders';
import { vkey } from '@/data/domain/inventory';
import type { Order } from '@/data/types';
import { Empty, Guard, PageHeader, Panel, PayBadge, Seg, StatusBadge } from '@/components/admin/ui';
import { ProposalPending, StockCheck } from '@/components/admin/StockCheck';
import { Button } from '@/components/ui/Button';
import { Img } from '@/components/ui/Media';
import { Modal } from '@/components/ui/Overlay';
import { Select, Textarea } from '@/components/ui/Form';
import { href, navigate } from '@/lib/router';
import { cn, phoneFmt, relativeTime, tug, ubDateTime } from '@/lib/format';
import { EASE } from '@/lib/motion';

type Tab = 'all' | Order['status'];
const TABS: Tab[] = ['all', 'new', 'proposed', 'confirmed', 'shipped', 'ready', 'completed', 'cancelled'];

export function OrdersList() {
  const db = useDB();
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [method, setMethod] = useState<'all' | Order['fulfillment']['method']>('all');
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t, t === 'all' ? db.orders.length : db.orders.filter((o) => o.status === t).length])), [db.orders]);
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase().replace(/\s/g, '');
    return db.orders.filter((o) => (tab === 'all' || o.status === tab) && (method === 'all' || o.fulfillment.method === method) &&
      (!term || o.number.toLowerCase().includes(term) || o.customer.phone.includes(term) || o.customer.name.toLowerCase().replace(/\s/g, '').includes(term)));
  }, [db.orders, tab, q, method]);

  return (
    <div>
      <PageHeader title="Захиалга" sub="Вэбсайтаас ирсэн захиалга. Шинэ захиалгыг үлдэгдэл шалгаж, утсаар баталгаажуулна." />
      <Panel pad={false}>
        <Seg value={tab} onChange={setTab} className="px-2" options={TABS.map((t) => ({ v: t, label: t === 'all' ? 'Бүгд' : STATUS_LABEL[t], count: counts[t] }))} />
        <div className="grid gap-2 border-b border-line p-3 sm:grid-cols-[1fr_220px] sm:p-4">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Дугаар, нэр, утас" className="field field-sm pl-9" aria-label="Захиалга хайх" />
          </label>
          <Select small value={method} onChange={(e) => setMethod(e.target.value as typeof method)} aria-label="Хүлээн авах хэлбэр">
            <option value="all">Бүх хэлбэр</option>
            <option value="delivery">Улаанбаатар хүргэлт</option>
            <option value="pickup">Очиж авах</option>
            <option value="province">Орон нутаг</option>
          </Select>
        </div>
        {rows.length ? (
          <>
            {/* Desktop table */}
            <table className="hidden w-full text-sm md:table">
              <thead className="text-left text-xs text-ink-mute">
                <tr className="border-b border-line"><th className="px-5 py-3 font-semibold">Дугаар</th><th className="px-3 py-3 font-semibold">Захиалагч</th><th className="px-3 py-3 font-semibold">Хүлээн авах</th><th className="px-3 py-3 text-right font-semibold">Дүн</th><th className="px-3 py-3 font-semibold">Төлөв</th><th className="px-5 py-3 font-semibold">Төлбөр</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                <AnimatePresence initial={false}>
                  {rows.map((o) => (
                    <motion.tr key={o.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={cn('cursor-pointer transition-colors hover:bg-ivory/60', o.status === 'new' && 'bg-gold-wash/40')} onClick={() => navigate({ name: 'admin', page: 'order', id: o.number })}>
                      <td className="px-5 py-3.5"><a href={href({ name: 'admin', page: 'order', id: o.number })} className="num font-semibold" onClick={(e) => e.stopPropagation()}>{o.number}</a><p className="text-xs text-ink-mute">{relativeTime(o.createdAt)}</p></td>
                      <td className="px-3 py-3.5"><p className="font-medium">{o.customer.name}</p><p className="num text-xs text-ink-mute">{phoneFmt(o.customer.phone)}</p></td>
                      <td className="px-3 py-3.5 text-xs text-ink-mute">{METHOD_LABEL[o.fulfillment.method]}<p>{o.items.reduce((a, i) => a + i.qty, 0)} бараа</p></td>
                      <td className="num px-3 py-3.5 text-right font-semibold">{tug(o.total)}</td>
                      <td className="px-3 py-3.5"><StatusBadge status={o.status} /></td>
                      <td className="px-5 py-3.5"><PayBadge order={o} /></td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
            {/* Mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {rows.map((o) => (
                <li key={o.id}>
                  <a href={href({ name: 'admin', page: 'order', id: o.number })} className={cn('block px-4 py-3.5', o.status === 'new' && 'bg-gold-wash/40')}>
                    <div className="flex items-center justify-between gap-3"><span className="num text-sm font-semibold">{o.number}</span><span className="num text-sm font-semibold">{tug(o.total)}</span></div>
                    <p className="mt-0.5 text-xs text-ink-mute">{o.customer.name} · <span className="num">{phoneFmt(o.customer.phone)}</span> · {relativeTime(o.createdAt)}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5"><StatusBadge status={o.status} /><PayBadge order={o} /><span className="inline-flex h-6 items-center text-[11px] text-ink-mute">{METHOD_LABEL[o.fulfillment.method]}</span></div>
                  </a>
                </li>
              ))}
            </ul>
          </>
        ) : <Empty icon={<ClipboardList className="h-8 w-8" />} title="Захиалга олдсонгүй" body="Шүүлтүүр эсвэл хайлтаа өөрчилнө үү." />}
      </Panel>
    </div>
  );
}

export function OrderDetail({ number }: { number: string }) {
  const db = useDB();
  const order = db.orders.find((o) => o.number === number || o.id === number);
  if (!order) return <Empty title="Захиалга олдсонгүй" body="Демог анхны төлөвт оруулсан бол устсан байж болно." action={<Button onClick={() => navigate({ name: 'admin', page: 'orders' })}>Захиалгын жагсаалт</Button>} />;
  return <OrderView key={order.id} order={order} />;
}

function OrderView({ order }: { order: Order }) {
  const db = useDB();
  const { pay, ship, ready, complete, cancel } = useStore();
  const canPay = useCan('payments.verify');
  const canFulfil = useCan('orders.fulfil');
  const canCancel = useCan(order.status === 'new' || order.status === 'proposed' ? 'orders.confirm' : 'orders.cancel');
  const [payOpen, setPayOpen] = useState(false);
  const [payHow, setPayHow] = useState('Дансны шилжүүлэг шалгасан');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('Хэрэглэгч захиалгаа цуцлах хүсэлт гаргасан');
  const branchName = (id?: string) => db.branches.find((b) => b.id === id)?.name ?? '—';

  const pickup = order.fulfillment.method === 'pickup';
  const where = pickup ? db.branches.find((b) => b.id === order.fulfillment.branchId)?.address : [order.fulfillment.province, order.fulfillment.district, order.fulfillment.address].filter(Boolean).join(', ');

  return (
    <div>
      <a href={href({ name: 'admin', page: 'orders' })} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-mute hover:text-ink"><ArrowLeft className="h-4 w-4" />Захиалга</a>
      <PageHeader
        title={<span className="num">{order.number}</span>}
        sub={<span className="flex flex-wrap items-center gap-2">{ubDateTime(order.createdAt)} · Вэбсайт · <StatusBadge status={order.status} /><PayBadge order={order} /></span>}
        actions={<a href={href({ name: 'order', number: order.number })} className="inline-flex h-10 items-center gap-2 border border-line bg-white px-3 text-xs font-semibold hover:border-ink-faint"><ExternalLink className="h-3.5 w-3.5" />Хэрэглэгчид харагдах байдал</a>}
      />

      <div className="grid gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="space-y-4 lg:col-span-8 lg:space-y-6">
          {/* NEXT ACTION */}
          <AnimatePresence mode="wait">
            <motion.div key={order.status + order.paymentStatus} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
              {order.status === 'new' && <StockCheck order={order} onCancel={() => setCancelOpen(true)} />}
              {order.status === 'proposed' && order.proposal && <ProposalPending order={order} />}

              {['confirmed', 'shipped', 'ready'].includes(order.status) && (
                <Panel title="Дараагийн алхам" note={order.paymentStatus === 'unpaid' ? 'Төлбөрийн мэдээллийг хэрэглэгчид утсаар өгсөн бол төлбөр орж ирэхийг шалгана' : 'Төлбөр баталгаажсан'}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className={cn('border p-4', order.paymentStatus === 'verified' ? 'border-ok/30 bg-ok-wash' : 'border-line')}>
                      <p className="flex items-center gap-2 text-sm font-semibold"><CreditCard className="h-4 w-4" />Төлбөр</p>
                      <p className="mt-1 text-xs text-ink-mute">Хэрэглэгчийн сонголт: {PAYMENT_PREF_LABEL[order.paymentPreference]}</p>
                      {order.paymentStatus === 'verified' ? <p className="mt-3 text-sm font-semibold text-ok">Баталгаажсан</p> : canPay ? <Button size="sm" className="mt-3" onClick={() => setPayOpen(true)}>Төлбөр баталгаажуулах</Button> : <div className="mt-2"><Guard p="payments.verify"><span /></Guard></div>}
                    </div>
                    <div className="border border-line p-4">
                      <p className="flex items-center gap-2 text-sm font-semibold">{pickup ? <Store className="h-4 w-4" /> : <Truck className="h-4 w-4" />}{pickup ? 'Хүлээлгэн өгөх' : 'Хүргэлт'}</p>
                      <p className="mt-1 text-xs text-ink-mute">{order.status === 'confirmed' ? (pickup ? 'Барааг бэлтгээд хэрэглэгчид мэдэгдэнэ' : 'Гэрээт хүргэлтэд хүлээлгэн өгнө — үлдэгдлээс хасагдана') : order.status === 'shipped' ? 'Хүргэлтэд гарсан' : 'Хэрэглэгч ирэхийг хүлээж байна'}</p>
                      {canFulfil ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {order.status === 'confirmed' && !pickup && <Button size="sm" icon={<Truck className="h-4 w-4" />} onClick={() => ship(order.id)}>Хүргэлтэд гаргах</Button>}
                          {order.status === 'confirmed' && pickup && <Button size="sm" icon={<PackageCheck className="h-4 w-4" />} onClick={() => ready(order.id)}>Бэлэн болсон</Button>}
                          {['shipped', 'ready'].includes(order.status) && <Button size="sm" disabled={order.paymentStatus !== 'verified'} onClick={() => complete(order.id)} icon={<CheckCircle2 className="h-4 w-4" />}>{pickup ? 'Хүлээлгэн өгсөн' : 'Хүргэгдсэн'}</Button>}
                        </div>
                      ) : <Guard p="orders.fulfil"><span /></Guard>}
                      {['shipped', 'ready'].includes(order.status) && order.paymentStatus !== 'verified' && <p className="mt-2 text-xs text-warn">Дуусгахын өмнө төлбөр баталгаажуулна.</p>}
                    </div>
                  </div>
                  {['confirmed', 'ready'].includes(order.status) && canCancel && <button onClick={() => setCancelOpen(true)} className="mt-4 text-xs font-semibold text-err hover:underline">Захиалга цуцлах (нөөц чөлөөлөгдөнө)</button>}
                </Panel>
              )}

              {order.status === 'completed' && <Panel><p className="flex items-center gap-2.5 text-sm"><CheckCircle2 className="h-5 w-5 text-ok" /><span><b>Захиалга амжилттай дууссан.</b> Бараа үлдэгдлээс нэг удаа хасагдсан.</span></p></Panel>}
              {order.status === 'cancelled' && <Panel><p className="flex items-center gap-2.5 text-sm"><Ban className="h-5 w-5 text-err" /><span><b>Цуцлагдсан.</b> {order.history.find((h) => h.label === 'Захиалга цуцлагдсан')?.note}</span></p></Panel>}
            </motion.div>
          </AnimatePresence>

          <Panel title="Бараа" pad={false}>
            <ul className="divide-y divide-line">
              {order.items.map((it) => {
                const k = vkey(it.productId, it.colorId, it.size);
                const al = order.allocations.filter((a) => a.key === k);
                return (
                  <li key={k} className="flex gap-3 px-4 py-3.5 sm:px-5">
                    <div className="w-14 shrink-0"><Img refKey={it.image} alt={it.name} code={it.code} /></div>
                    <div className="min-w-0 flex-1 text-sm">
                      <a href={href({ name: 'admin', page: 'product', id: it.productId })} className="font-semibold hover:underline">{it.name}</a>
                      <p className="text-xs text-ink-mute">{it.colorName} · Хэмжээ {it.size} · {it.qty} × <span className="num">{tug(it.unitPrice)}</span></p>
                      {al.length > 0 && <p className="mt-1 text-xs text-info">{order.stockCommitted ? 'Гарсан' : 'Нөөцлөгдсөн'}: {al.map((a) => `${branchName(a.branchId)} (${a.qty})`).join(', ')}</p>}
                    </div>
                    <p className="num text-sm font-semibold">{tug(it.unitPrice * it.qty)}</p>
                  </li>
                );
              })}
            </ul>
            <dl className="space-y-1.5 border-t border-line px-4 py-4 text-sm sm:px-5">
              <div className="flex justify-between"><dt className="text-ink-mute">Барааны дүн</dt><dd className="num">{tug(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-mute">Хүргэлт</dt><dd className="num">{order.deliveryFee === null ? 'Тодруулна' : tug(order.deliveryFee)}</dd></div>
              <div className="flex justify-between pt-1 font-semibold"><dt>Нийт</dt><dd className="num">{tug(order.total)}</dd></div>
            </dl>
          </Panel>
        </div>

        <div className="space-y-4 lg:col-span-4 lg:space-y-6">
          <Panel title="Захиалагч">
            <p className="font-semibold">{order.customer.name}</p>
            <p className="num text-sm text-ink-mute">{phoneFmt(order.customer.phone)}</p>
            {order.customer.note && <p className="mt-3 border-l-2 border-gold pl-3 text-sm">“{order.customer.note}”</p>}
            <div className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
              <p className="flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4 text-ink-faint" />{METHOD_LABEL[order.fulfillment.method]}</p>
              <p className="text-ink-mute">{where || '—'}</p>
              <p className="text-xs text-ink-mute">Амласан: {order.fulfillment.promise}</p>
            </div>
          </Panel>
          <Panel title="Түүх">
            <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-line">
              {[...order.history].reverse().map((h, i) => (
                <li key={i} className="relative pl-6 text-sm">
                  <span className={cn('absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 border-white', i === 0 ? 'bg-gold' : 'bg-line-strong')} />
                  <p className="font-semibold">{h.label}</p>
                  <p className="text-xs text-ink-mute">{ubDateTime(h.at)} · {h.by}</p>
                  {h.note && <p className="mt-0.5 text-xs text-ink-mute">{h.note}</p>}
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} size="sm" title="Төлбөр баталгаажуулах" description={`${order.number} · ${tug(order.total)}`}
        footer={<><Button variant="ghost" onClick={() => setPayOpen(false)}>Болих</Button><Button onClick={() => { if (pay(order.id, payHow)) setPayOpen(false); }}>Баталгаажуулах</Button></>}>
        <Select label="Хэрхэн шалгасан" value={payHow} onChange={(e) => setPayHow(e.target.value)}>
          <option>Дансны шилжүүлэг шалгасан</option>
          <option>Бэлнээр хүлээн авсан</option>
          <option>Хүргэлтийн ажилтан бэлнээр авсан</option>
        </Select>
        <p className="mt-4 text-xs text-ink-mute">Демо: бодит банкны гүйлгээ шалгахгүй. Production-д банкны хуулга эсвэл QPay-тай холбоно.</p>
      </Modal>
      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} size="sm" title="Захиалга цуцлах уу?" description="Нөөцөлсөн бараа салбарын чөлөөт үлдэгдэлд буцна."
        footer={<><Button variant="ghost" onClick={() => setCancelOpen(false)}>Болих</Button><Button variant="danger" onClick={() => { if (cancel(order.id, reason)) setCancelOpen(false); }}>Цуцлах</Button></>}>
        <Textarea label="Шалтгаан" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
      </Modal>
    </div>
  );
}
