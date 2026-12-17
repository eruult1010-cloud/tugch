import { useEffect } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { useCart } from '@/data/store';
import { useUI } from '@/data/ui';
import { Button } from '@/components/ui/Button';
import { Logo } from '@/components/brand/Logo';
import { RequestForm } from '@/components/store/RequestForm';
import { MaskedLines } from '@/components/store/Editorial';
import { href, navigate } from '@/lib/router';

/** Stage A.2: checkout is a single free request — no payment step, no personal data. */
export default function Checkout() {
  const cart = useCart();
  const buyNow = useUI((s) => s.buyNow);
  const setBuyNow = useUI((s) => s.setBuyNow);
  useEffect(() => () => setBuyNow(null), [setBuyNow]);
  const lines = buyNow ? [buyNow] : cart.rows.map((r) => ({ productId: r.product.id, colorId: r.color.id, size: r.line.size, qty: r.line.qty }));

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-line">
        <div className="shell flex h-16 items-center justify-between">
          <a href={href({ name: 'cart' })} className="inline-flex min-h-[44px] items-center gap-2 text-sm text-ink-mute hover:text-ink"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Сагс руу буцах</span></a>
          <a href={href({ name: 'home' })} aria-label="Нүүр"><Logo compact /></a>
          <span className="flex items-center gap-1.5 text-xs text-ink-mute"><ShieldCheck className="h-4 w-4 text-gold-deep" /><span className="hidden sm:inline">Төлбөргүй хүсэлт</span></span>
        </div>
      </header>
      <div className="shell max-w-2xl py-8 lg:py-14">
        {lines.length ? (
          <>
            <MaskedLines as="h1" inView={false} lines={['Хүсэлт илгээх']} className="display text-[2.3rem] sm:text-[2.8rem]" />
            <p className="mb-8 mt-2 text-sm text-ink-mute">Төлбөр төлөхгүй. Ажилтан үлдэгдлийг шалгаад баталгаажуулна.</p>
            <RequestForm lines={lines} fromCart={!buyNow} />
          </>
        ) : (
          <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
            <p className="display text-[2.2rem]">Хүсэлт илгээх бараа алга</p>
            <p className="mt-2 text-ink-mute">Гутал, хэмжээгээ сонгоод дахин оролдоно уу.</p>
            <Button className="mt-8" onClick={() => navigate({ name: 'shop', collection: 'all' })}>Гутал үзэх</Button>
          </div>
        )}
      </div>
    </div>
  );
}
