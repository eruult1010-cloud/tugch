import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'framer-motion';
import { Check, Copy, Landmark, LayoutDashboard, Lock, MessageCircle, Phone, RefreshCcw, X } from 'lucide-react';
import { useDB, useStore } from '@/data/store';
import { useUI } from '@/data/ui';
import { METHOD_LABEL } from '@/data/domain/orders';
import type { Order } from '@/data/types';
import { Img } from '@/components/ui/Media';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Form';
import { href, navigate } from '@/lib/router';
import { cn, phoneFmt, tug, ubDateTime } from '@/lib/format';
import { EASE } from '@/lib/motion';

/** Exact wording agreed for the pending state (Stage A.2 brief). */
export const PENDING_MESSAGE = 'Хүсэлт хүлээн авлаа, үлдэгдлийг шалгаад баталгаажуулна';

const DRAW_RING = { h: { pathLength: 0 }, s: { pathLength: 1, transition: { duration: 0.9, ease: EASE } } } as unknown as Variants;
const DRAW_TICK = { h: { pathLength: 0 }, s: { pathLength: 1, transition: { duration: 0.5, delay: 0.7, ease: EASE } } } as unknown as Variants;

/** Customer-facing progress, derived from the same record the staff dashboard edits. */
export function customerSteps(o: Order) {
  const at = (label: string) => o.history.find((h) => h.label === label)?.at;
  const pickup = o.fulfillment.method === 'pickup';
  const rank: Record<Order['status'], number> = { new: 0, proposed: 0, confirmed: 1, shipped: 3, ready: 3, completed: 4, cancelled: -1 };
  const r = rank[o.status];
  return [
    { label: 'Хүсэлт хүлээн авсан', done: true, at: o.createdAt },
    { label: o.status === 'proposed' ? 'Таны хариуг хүлээж байна' : 'Үлдэгдэл шалгаж баталгаажсан', done: r >= 1, at: at('Үлдэгдэл шалгаж баталгаажуулсан') },
    { label: 'Төлбөр баталгаажсан', done: o.paymentStatus === 'verified', at: at('Төлбөр баталгаажсан') },
    { label: pickup ? 'Очиж авахад бэлэн' : 'Хүргэлтэд гарсан', done: r >= 3, at: at(pickup ? 'Очиж авахад бэлэн' : o.fulfillment.method === 'province' ? 'Орон нутаг руу илгээсэн' : 'Хүргэлтэд гарсан') },
    { label: pickup ? 'Хүлээн авсан' : 'Хүргэгдсэн', done: r >= 4, at: at(pickup ? 'Хэрэглэгч хүлээн авсан' : 'Хүргэгдсэн') },
  ];
}

export default function OrderStatus({ number }: { number: string }) {
  const db = useDB();
  const mine = useStore((s) => s.client.myOrders.includes(number));
  const { justPlaced, verified, verify } = useUI();
  const order = db.orders.find((o) => o.number === number);
  const [last4, setLast4] = useState('');
  const [err, setErr] = useState('');

  if (!order) {
    return (
      <div className="shell flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
        <h1 className="display text-[2.4rem]">Хүсэлт олдсонгүй</h1>
        <p className="mt-2 max-w-md text-ink-mute">“{number}” дугаартай хүсэлт энэ демо өгөгдөлд алга. Демог анхны төлөвт оруулсан бол өмнөх хүсэлтүүд устсан байна.</p>
        <Button className="mt-8" onClick={() => navigate({ name: 'track' })}>Хүсэлт шалгах</Button>
      </div>
    );
  }
  if (!mine && !verified.includes(number)) {
    return (
      <div className="shell flex min-h-[60vh] max-w-md flex-col justify-center py-24">
        <Lock className="h-6 w-6 text-gold-deep" strokeWidth={1.5} />
        <h1 className="display mt-4 text-[2.2rem]">{order.number}</h1>
        <p className="mt-2 text-ink-mute">Мэдээллийг хамгаалах үүднээс бүртгүүлсэн утасны сүүлийн 4 оронг оруулна уу.</p>
        <form className="mt-6 grid gap-4" onSubmit={(e) => { e.preventDefault(); if (last4.length === 4 && order.customer.phone.endsWith(last4)) verify(number); else setErr('Дугаар таарахгүй байна.'); }}>
          <Input label="Утасны сүүлийн 4 орон" inputMode="numeric" maxLength={4} value={last4} onChange={(e) => { setLast4(e.target.value.replace(/\D/g, '')); setErr(''); }} error={err} hint="Демо хүсэлтийн утас: 9900 0000" />
          <Button type="submit">Харах</Button>
        </form>
      </div>
    );
  }
  return <OrderView order={order} celebrate={justPlaced === number} />;
}

function OrderView({ order, celebrate }: { order: Order; celebrate: boolean }) {
  const settings = useStore((s) => s.db.settings);
  const branches = useStore((s) => s.db.branches);
  const answer = useStore((s) => s.answerProposal);
  const [copied, setCopied] = useState(false);
  const reduce = useReducedMotion();
  const steps = customerSteps(order);
  const pending = order.status === 'new';
  const proposed = order.status === 'proposed' && order.proposal;
  const cancelled = order.status === 'cancelled';
  const dark = pending || !!proposed;
  const pay = settings.payment;
  const bName = (id?: string) => branches.find((b) => b.id === id)?.name ?? '';
  const copy = async () => { try { await navigator.clipboard.writeText(order.number); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ } };
  const reservedAt = [...new Set(order.allocations.map((a) => bName(a.branchId)))].join(', ');

  return (
    <div className="pb-28">
      <section className={cn('border-b border-line transition-colors duration-700', dark ? 'bg-ink text-ivory' : 'bg-ivory-deep')} aria-live="polite">
        <div className="shell grid gap-10 py-12 lg:grid-cols-12 lg:py-20">
          <div className="min-w-0 lg:col-span-7">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={order.status} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, ease: EASE }}>
                {pending && (
                  <>
                    {celebrate ? (
                      <motion.svg viewBox="0 0 52 52" className="h-12 w-12" initial={reduce ? 's' : 'h'} animate="s" aria-hidden>
                        <motion.circle cx="26" cy="26" r="24" fill="none" stroke="#B89957" strokeWidth="1.5" variants={DRAW_RING} />
                        <motion.path d="M15 27l7 7 15-16" fill="none" stroke="#B89957" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" variants={DRAW_TICK} />
                      </motion.svg>
                    ) : <span className="relative flex h-3 w-3"><span className="absolute h-full w-full animate-ping rounded-full bg-gold/50" /><span className="relative h-3 w-3 rounded-full bg-gold" /></span>}
                    <h1 className="display mt-6 text-[2.15rem] leading-[1.08] text-ivory xs:text-[2.4rem] sm:text-[3.2rem]">{PENDING_MESSAGE}</h1>
                    <p className="mt-5 max-w-xl text-md leading-relaxed text-ivory/75">Төлбөр төлөх шаардлагагүй. Ажилтан 3 салбарын үлдэгдлийг шалгаад баталгаажуулна, шаардлагатай бол өөр хэмжээ, салбар санал болгоно. Хариу энэ хуудсанд харагдана.</p>
                  </>
                )}
                {proposed && order.proposal && (() => {
                  const p = order.proposal; const it = order.items[p.itemIndex];
                  return (
                    <>
                      <p className="flex items-center gap-2 text-sm text-gold"><RefreshCcw className="h-4 w-4" />Ажилтны санал</p>
                      <h1 className="display mt-4 text-[2.15rem] leading-[1.08] text-ivory xs:text-[2.4rem] sm:text-[3.2rem]">Танд өөр хувилбар санал болгож байна</h1>
                      <div className="mt-6 grid max-w-xl grid-cols-2 gap-px bg-ivory/15 text-sm">
                        <div className="bg-ink p-4"><p className="text-xs text-ivory/55">Таны хүссэн</p><p className="num mt-1 text-lg">Хэмжээ {p.fromSize}</p><p className="text-xs text-ivory/55">{p.fromBranchId ? bName(p.fromBranchId) : METHOD_LABEL[order.fulfillment.method]}</p></div>
                        <div className="bg-ivory/5 p-4 outline outline-1 outline-gold/60"><p className="text-xs text-gold">Санал</p><p className="num mt-1 text-lg font-semibold">Хэмжээ {p.size}</p><p className="text-xs text-ivory/70">{bName(p.branchId)}</p></div>
                      </div>
                      <p className="mt-3 max-w-xl text-sm text-ivory/65">{it.name} · {it.colorName}. Шалтгаан: {p.reason}.</p>
                      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                        <Button variant="gold" size="lg" icon={<Check className="h-4 w-4" />} onClick={() => answer(order.id, true)}>Зөвшөөрөх</Button>
                        <Button variant="light" size="lg" icon={<X className="h-4 w-4" />} onClick={() => answer(order.id, false)}>Татгалзах</Button>
                      </div>
                      <p className="mt-3 text-xs text-ivory/50">Жинхэнэ үйлчилгээнд ажилтан утсаар асууна. Демод эндээс хариулна.</p>
                    </>
                  );
                })()}
                {!pending && !proposed && (
                  <>
                    <h1 className="display text-[2.15rem] leading-[1.08] xs:text-[2.4rem] sm:text-[3.2rem]">{cancelled ? 'Хүсэлт цуцлагдсан' : order.status === 'completed' ? 'Захиалга дууссан' : 'Захиалга баталгаажлаа'}</h1>
                    <p className="mt-4 max-w-xl text-md leading-relaxed text-ink-mute">
                      {cancelled ? order.history.find((h) => h.label === 'Захиалга цуцлагдсан')?.note ?? 'Асуух зүйл байвал холбогдоорой.'
                        : `Бараа ${reservedAt || 'салбарт'} танд зориулж нөөцлөгдсөн. Төлбөрийн мэдээллийг ажилтан өгнө.`}
                    </p>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="lg:col-span-5 lg:pt-4">
            <p className={cn('text-sm', dark ? 'text-ivory/60' : 'text-ink-mute')}>Хүсэлтийн дугаар</p>
            <div className="mt-2 flex items-center gap-3">
              <p className="num font-display text-[1.9rem] tracking-tight sm:text-[2.3rem]">{order.number}</p>
              <button onClick={copy} className={cn('flex h-11 w-11 items-center justify-center rounded-full border', dark ? 'border-ivory/30 hover:bg-ivory/10' : 'border-line-strong hover:bg-white')} aria-label="Дугаар хуулах">
                {copied ? <Check className="h-4 w-4 text-gold" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <p className={cn('mt-2 text-sm', dark ? 'text-ivory/60' : 'text-ink-mute')}>{ubDateTime(order.createdAt)} · Ажилтан холбогдохдоо энэ дугаарыг хэлнэ.</p>
            <a href={href({ name: 'admin', page: 'order', id: order.number })} className={cn('mt-6 inline-flex min-h-[44px] items-center gap-2 border border-dashed px-3 text-xs font-semibold', dark ? 'border-gold/60 text-gold hover:bg-ivory/5' : 'border-gold-deep text-gold-deep hover:bg-gold-wash')}>
              <LayoutDashboard className="h-3.5 w-3.5" /> Демо: ажилтны самбарт нээх
            </a>
          </div>
        </div>
      </section>

      <div className="shell mt-12 grid gap-14 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="text-lg font-semibold">Явц</h2>
          {cancelled ? <p className="mt-4 border-l-2 border-err pl-4 text-sm text-ink-mute">Энэ хүсэлт хаагдсан. Төлбөр төлөгдөөгүй тул зардал гарахгүй.</p> : (
            <ol className="mt-6">
              {steps.map((s, i) => {
                const current = !s.done && i === steps.findIndex((x) => !x.done);
                return (
                  <li key={i} className="relative grid grid-cols-[2rem_1fr] gap-4 pb-7 last:pb-0">
                    {i < steps.length - 1 && <span className={cn('absolute left-[0.6875rem] top-6 h-[calc(100%-1.25rem)] w-px', steps[i + 1].done ? 'bg-ink' : 'bg-line-strong')} />}
                    <span className={cn('relative z-10 mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border', s.done ? 'border-ink bg-ink text-ivory' : current ? 'border-gold bg-gold-wash' : 'border-line-strong bg-ivory')}>
                      {s.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : current ? <span className="h-2 w-2 rounded-full bg-gold" /> : null}
                    </span>
                    <div>
                      <p className={cn('text-md', s.done ? 'font-semibold' : current ? 'font-semibold text-gold-deep' : 'text-ink-mute')}>{s.label}</p>
                      {s.at && <p className="num text-xs text-ink-mute">{ubDateTime(s.at)}</p>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {['confirmed', 'shipped', 'ready'].includes(order.status) && order.paymentStatus === 'unpaid' && (
            <div className="mt-10 border border-line bg-white p-6">
              <p className="flex items-center gap-2 font-semibold"><Landmark className="h-4 w-4 text-gold-deep" />Төлбөрийн мэдээлэл</p>
              {pay.accountNumber ? (
                <p className="mt-3 text-sm">{pay.bankName} · {pay.accountName} · <b className="num">{pay.accountNumber}</b> · гүйлгээний утга <b className="num">{order.number}</b></p>
              ) : <p className="mt-3 text-sm text-ink-mute">Ажилтан дансны мэдээллийг утсаар өгнө. <span className="text-xs text-ink-faint">(Демо: дансны мэдээлэл оруулаагүй.)</span></p>}
            </div>
          )}
        </div>
        <aside className="lg:col-span-5">
          <div className="bg-white p-6 shadow-hair sm:p-8">
            <h2 className="text-lg font-semibold">Хүссэн бараа</h2>
            <ul className="mt-3 divide-y divide-line">
              {order.items.map((it, i) => (
                <li key={i} className="flex gap-3 py-3.5">
                  <div className="w-16 shrink-0"><Img refKey={it.image} alt={`${it.name} — ${it.colorName}`} code={it.code} /></div>
                  <div className="min-w-0 flex-1 text-sm"><p className="font-semibold leading-snug">{it.name}</p><p className="text-xs text-ink-mute">{it.colorName} · хэмжээ <span className="num">{it.size}</span> · {it.qty} ширхэг</p></div>
                  <p className="num text-sm font-semibold">{tug(it.unitPrice * it.qty)}</p>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-ink-mute">Хүлээн авах</dt><dd className="text-right">{METHOD_LABEL[order.fulfillment.method]}{order.fulfillment.method === 'pickup' ? ` · ${bName(order.fulfillment.branchId)}` : order.fulfillment.district ? ` · ${order.fulfillment.district}` : order.fulfillment.province ? ` · ${order.fulfillment.province}` : ''}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-mute">Хүргэлт</dt><dd className="num">{order.deliveryFee === null ? 'Тодруулна' : order.deliveryFee === 0 ? 'Үнэгүй' : tug(order.deliveryFee)}</dd></div>
              <div className="flex justify-between border-t border-line pt-3 font-semibold"><dt>Нийт <span className="text-xs font-normal text-ink-mute">(жишээ үнэ)</span></dt><dd className="num">{tug(order.total)}</dd></div>
            </dl>
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm">
            <a href={`tel:+976${settings.contact.phone}`} className="inline-flex min-h-[44px] items-center gap-2 font-semibold"><Phone className="h-4 w-4 text-gold-deep" /><span className="num">{phoneFmt(settings.contact.phone)}</span></a>
            <a href={settings.contact.messengerUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center gap-2 link-u"><MessageCircle className="h-4 w-4 text-gold-deep" />Messenger</a>
          </div>
        </aside>
      </div>
    </div>
  );
}
