import { AnimatePresence } from 'framer-motion';
import { ArrowRight, ShieldCheck, ShoppingBag } from 'lucide-react';
import { useCart, useStore } from '@/data/store';
import { CartLineRow } from '@/components/store/CartDrawer';
import { DeliveryNow } from '@/components/store/Trust';
import { MaskedLines } from '@/components/store/Editorial';
import { Button, ArrowLink } from '@/components/ui/Button';
import { href, navigate } from '@/lib/router';
import { tug } from '@/lib/format';

export default function CartPage() {
  const { rows, subtotal, count, issues } = useCart();
  const fee = useStore((s) => s.db.settings.delivery.ubFee);
  const clear = useStore((s) => s.clearCart);
  return (
    <div className="shell pb-28 pt-10 lg:pt-14">
      <div className="flex items-end justify-between gap-4 border-b border-line pb-6">
        <MaskedLines as="h1" inView={false} lines={['Сагс']} className="display text-[3rem] sm:text-[4rem]" />
        {count > 0 && <p className="num pb-2 text-sm text-ink-mute">{count} бараа</p>}
      </div>
      {rows.length ? (
        <div className="mt-6 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7 xl:col-span-8">
            <ul className="divide-y divide-line">
              <AnimatePresence initial={false}>{rows.map((r) => <CartLineRow key={r.line.id} row={r} />)}</AnimatePresence>
            </ul>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
              <ArrowLink href={href({ name: 'shop', collection: 'all' })}>Үргэлжлүүлэн үзэх</ArrowLink>
              <button onClick={clear} className="text-sm text-ink-mute hover:text-err">Сагс хоослох</button>
            </div>
          </div>
          <aside className="lg:col-span-5 xl:col-span-4">
            <div className="bg-white p-6 shadow-hair lg:sticky lg:top-28 sm:p-8">
              <h2 className="text-lg font-semibold">Захиалгын дүн</h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between"><dt className="text-ink-mute">Барааны дүн</dt><dd className="num font-semibold">{tug(subtotal)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-ink-mute">Хүргэлт</dt><dd className="num text-right">{tug(fee)}<span className="block text-xs text-ink-faint">Очиж авбал 0₮ · Орон нутаг: тодруулна</span></dd></div>
                <div className="flex justify-between border-t border-line pt-4 text-md"><dt className="font-semibold">Нийт (хотын хүргэлттэй)</dt><dd className="num font-semibold">{tug(subtotal + fee)}</dd></div>
              </dl>
              {issues.length > 0 && <p className="mt-4 bg-err-wash px-3 py-2.5 text-sm text-err">Зарим барааны үлдэгдэл хүрэлцэхгүй байна. Тоо ширхэгийг засна уу.</p>}
              <Button size="lg" block className="mt-6" disabled={issues.length > 0} onClick={() => navigate({ name: 'checkout' })} iconRight={<ArrowRight className="h-4 w-4" />}>Үнэгүй хүсэлт илгээх</Button>
              <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-ink-mute"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" />Хүсэлт илгээхэд төлбөр шаардахгүй. Ажилтан үлдэгдлийг шалгаж баталгаажуулсны дараа төлбөрийн мэдээлэл өгнө.</p>
              <div className="mt-6 border-t border-line pt-5"><DeliveryNow compact /></div>
            </div>
          </aside>
        </div>
      ) : (
        <div className="flex flex-col items-center py-24 text-center">
          <ShoppingBag className="h-10 w-10 text-ink-faint" strokeWidth={1} />
          <p className="mt-5 font-display text-3xl">Сагс хоосон байна</p>
          <p className="mt-2 max-w-sm text-ink-mute">Таалагдсан гутлаа хэмжээтэй нь сонгоод сагсална уу. Сагс энэ төхөөрөмж дээр хадгалагдана.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button onClick={() => navigate({ name: 'shop', collection: 'new' })}>Шинээр ирсэн</Button>
            <Button variant="secondary" onClick={() => navigate({ name: 'wishlist' })}>Хүслийн жагсаалт</Button>
          </div>
        </div>
      )}
    </div>
  );
}
