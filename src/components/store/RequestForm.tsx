import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FlaskConical, Lock, ShieldCheck } from 'lucide-react';
import { useDB, useStore } from '@/data/store';
import { useUI } from '@/data/ui';
import { deliveryQuote } from '@/data/domain/orders';
import { availableFor, vkey } from '@/data/domain/inventory';
import type { FulfillmentMethod } from '@/data/types';
import { Button } from '@/components/ui/Button';
import { RadioCard, Select } from '@/components/ui/Form';
import { Img } from '@/components/ui/Media';
import { useNow } from './Trust';
import { navigate } from '@/lib/router';
import { cn, phoneFmt, tug } from '@/lib/format';
import { EASE } from '@/lib/motion';

/**
 * Stage A.2 demo rule: no real personal data. The request is always sent as this
 * fictional customer; the production form asks for name and phone here.
 */
export const DEMO_CUSTOMER = { name: 'Демо хэрэглэгч', phone: '99000000' };

export const UB_DISTRICTS = ['Баянгол', 'Баянзүрх', 'Сонгинохайрхан', 'Сүхбаатар', 'Хан-Уул', 'Чингэлтэй', 'Налайх', 'Багануур', 'Багахангай'];
export const AIMAGS = ['Архангай', 'Баян-Өлгий', 'Баянхонгор', 'Булган', 'Говь-Алтай', 'Говьсүмбэр', 'Дархан-Уул', 'Дорноговь', 'Дорнод', 'Дундговь', 'Завхан', 'Орхон', 'Өвөрхангай', 'Өмнөговь', 'Сүхбаатар', 'Сэлэнгэ', 'Төв', 'Увс', 'Ховд', 'Хөвсгөл', 'Хэнтий'];

export interface RequestLine { productId: string; colorId: string; size: number; qty: number }

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => { const mq = window.matchMedia(q); const h = () => setM(mq.matches); mq.addEventListener('change', h); return () => mq.removeEventListener('change', h); }, [q]);
  return m;
}

export function RequestForm({ lines, fromCart, onSent }: { lines: RequestLine[]; fromCart?: boolean; onSent?: () => void }) {
  const db = useDB();
  const placeOrder = useStore((s) => s.placeOrder);
  const now = useNow();
  const s = db.settings;
  const pickupBranches = db.branches.filter((b) => b.verified);
  const [method, setMethod] = useState<FulfillmentMethod>(pickupBranches.length && s.delivery.pickupEnabled ? 'pickup' : 'delivery');
  const [branchId, setBranchId] = useState(pickupBranches[0]?.id ?? 'b1');
  const [district, setDistrict] = useState('');
  const [province, setProvince] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const rows = lines.map((l) => {
    const p = db.products.find((x) => x.id === l.productId);
    const c = p?.colors.find((x) => x.id === l.colorId);
    return p && c ? { ...l, p, c, left: availableFor(db, vkey(p.id, c.id, l.size)) } : null;
  }).filter(Boolean) as (RequestLine & { p: (typeof db.products)[number]; c: (typeof db.products)[number]['colors'][number]; left: number })[];
  const subtotal = rows.reduce((a, r) => a + r.p.price * r.qty, 0);
  const quote = deliveryQuote(s, method, now);
  const short = rows.some((r) => r.left < r.qty);

  const submit = async () => {
    if (method === 'delivery' && !district) { setErr('Дүүргээ сонгоно уу.'); return; }
    if (method === 'province' && !province) { setErr('Аймгаа сонгоно уу.'); return; }
    setSending(true);
    await new Promise((r) => setTimeout(r, 450));
    const order = placeOrder(
      { customer: { ...DEMO_CUSTOMER }, method, district: method === 'delivery' ? district : undefined, province: method === 'province' ? province : undefined, branchId: method === 'pickup' ? branchId : undefined, paymentPreference: 'transfer' },
      fromCart ? undefined : lines,
    );
    setSending(false);
    if (order) { useUI.setState({ justPlaced: order.number }); onSent?.(); navigate({ name: 'order', number: order.number }); }
  };

  return (
    <div className="space-y-7">
      <ul className="divide-y divide-line border-y border-line">
        {rows.map((r) => (
          <li key={`${r.productId}-${r.colorId}-${r.size}`} className="flex gap-3 py-3">
            <div className="w-16 shrink-0"><Img refKey={r.c.images[0]} alt={`${r.p.name} — ${r.c.name}`} code={r.p.code} /></div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-semibold leading-snug">{r.p.name}</p>
              <p className="text-xs text-ink-mute">{r.c.name} · хэмжээ <b className="num text-ink">{r.size}</b> · {r.qty} ширхэг</p>
              {r.left < r.qty && <p className="text-xs text-err">Үлдэгдэл хүрэлцэхгүй ({r.left})</p>}
            </div>
            <p className="num text-sm font-semibold">{tug(r.p.price * r.qty)}</p>
          </li>
        ))}
      </ul>

      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Хэрхэн авах вэ?</legend>
        <div className="grid gap-2.5" role="radiogroup">
          {s.delivery.pickupEnabled && pickupBranches.length > 0 && (
            <RadioCard name="rm" checked={method === 'pickup'} onSelect={() => { setMethod('pickup'); setErr(null); }} title="Салбараас очиж авах" meta="Үнэгүй">
              Бэлэн болмогц ажилтан мэдэгдэнэ.
            </RadioCard>
          )}
          <RadioCard name="rm" checked={method === 'delivery'} onSelect={() => { setMethod('delivery'); setErr(null); }} title="Улаанбаатарт хүргүүлэх" meta={tug(s.delivery.ubFee)}>
            {deliveryQuote(s, 'delivery', now).promise}. Цагийг ажилтан баталгаажуулна.
          </RadioCard>
          {s.delivery.provinceEnabled && (
            <RadioCard name="rm" checked={method === 'province'} onSelect={() => { setMethod('province'); setErr(null); }} title="Орон нутаг" meta="Тодруулна">{s.delivery.provinceNote}</RadioCard>
          )}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={method} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} className="mt-3">
            {method === 'pickup' && pickupBranches.length > 1 && (
              <Select small label="Салбар" value={branchId} onChange={(e) => setBranchId(e.target.value)}>{pickupBranches.map((b) => <option key={b.id} value={b.id}>{b.name} — {b.shortName}</option>)}</Select>
            )}
            {method === 'pickup' && pickupBranches.length === 1 && <p className="text-xs text-ink-mute">{pickupBranches[0].name}: {pickupBranches[0].address}</p>}
            {method === 'delivery' && (
              <Select small label="Дүүрэг" value={district} onChange={(e) => { setDistrict(e.target.value); setErr(null); }} error={err}>
                <option value="">Сонгох</option>{UB_DISTRICTS.map((d) => <option key={d}>{d}</option>)}
              </Select>
            )}
            {method === 'province' && (
              <Select small label="Аймаг" value={province} onChange={(e) => { setProvince(e.target.value); setErr(null); }} error={err}>
                <option value="">Сонгох</option>{AIMAGS.map((d) => <option key={d}>{d}</option>)}
              </Select>
            )}
          </motion.div>
        </AnimatePresence>
      </fieldset>

      <div>
        <p className="mb-2 flex items-center gap-2 text-sm font-semibold">Холбоо барих <span className="inline-flex items-center gap-1 text-xs font-normal text-ink-mute"><Lock className="h-3 w-3" />демо — түгжээтэй</span></p>
        <div className="grid grid-cols-2 gap-px bg-line text-sm">
          <div className="bg-white px-3.5 py-3"><p className="text-xs text-ink-mute">Нэр</p><p className="font-medium">{DEMO_CUSTOMER.name}</p></div>
          <div className="bg-white px-3.5 py-3"><p className="text-xs text-ink-mute">Утас</p><p className="num font-medium">{phoneFmt(DEMO_CUSTOMER.phone)}</p></div>
        </div>
        <p className="mt-2 text-xs text-ink-mute">Демод зохиомол мэдээлэл ашиглана — бодит нэр, утас оруулах, хадгалах боломжгүй. Жинхэнэ сайтад энд нэр, утсаа бичнэ.</p>
      </div>

      <div className="space-y-3">
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-ink-mute">Барааны дүн <span className="text-xs">(жишээ үнэ)</span></dt><dd className="num">{tug(subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-ink-mute">Хүргэлт</dt><dd className="num">{quote.fee === null ? 'Тодруулна' : quote.fee === 0 ? 'Үнэгүй' : tug(quote.fee)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Одоо төлөх</dt><dd className="num">0₮</dd></div>
        </dl>
        <p className="flex items-start gap-2 bg-white p-3 text-xs leading-relaxed text-ink-mute shadow-hair"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" />Хүсэлт илгээхэд төлбөр төлөхгүй. Ажилтан 3 салбарын үлдэгдлийг шалгаад баталгаажуулна, эсвэл өөр хэмжээ, салбар санал болгоно.</p>
        <p className="flex items-start gap-2 border border-dashed border-gold-deep/50 px-3 py-2.5 text-xs text-ink-mute"><FlaskConical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-deep" />Демо: хүсэлт зөвхөн энэ төхөөрөмжид хадгалагдана. Мэдэгдэл, SMS илгээхгүй.</p>
        {short && <p className="bg-err-wash px-3 py-2 text-sm text-err">Сонгосон хэмжээний үлдэгдэл хүрэлцэхгүй байна.</p>}
        <Button size="lg" block loading={sending} disabled={short || !rows.length} onClick={submit} className={cn(sending && 'pointer-events-none')}>Үнэгүй хүсэлт илгээх</Button>
      </div>
    </div>
  );
}
