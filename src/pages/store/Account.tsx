import { useState } from 'react';
import { Heart, PackageSearch, ArrowRight } from 'lucide-react';
import { useDB, useStore } from '@/data/store';
import { useUI } from '@/data/ui';
import { STATUS_LABEL } from '@/data/domain/orders';
import { ProductCard } from '@/components/store/ProductCard';
import { MaskedLines, Reveal } from '@/components/store/Editorial';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Form';
import { href, navigate } from '@/lib/router';
import { tug, ubDateTime } from '@/lib/format';

export function Wishlist() {
  const db = useDB();
  const ids = useStore((s) => s.client.wishlist);
  const items = ids.map((id) => db.products.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
  const visible = items.filter((p) => p.status === 'published');
  const hidden = items.length - visible.length;
  return (
    <div className="shell pb-28 pt-10 lg:pt-14">
      <div className="flex items-end justify-between gap-4 border-b border-line pb-6">
        <MaskedLines as="h1" inView={false} lines={['Хүслийн жагсаалт']} className="display text-[2.6rem] sm:text-[3.6rem]" />
        {visible.length > 0 && <p className="num pb-2 text-sm text-ink-mute">{visible.length} бараа</p>}
      </div>
      {visible.length ? (
        <>
          <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
            {visible.map((p, i) => <Reveal key={p.id} delay={(i % 4) * 0.06}><li className="list-none"><ProductCard product={p} /></li></Reveal>)}
          </ul>
          {hidden > 0 && <p className="mt-8 text-sm text-ink-mute">{hidden} бараа одоогоор худалдаанд байхгүй тул харагдахгүй байна.</p>}
          <p className="mt-10 text-xs text-ink-faint">Хүслийн жагсаалт энэ төхөөрөмж дээр хадгалагдана. Бүртгэлтэй хэрэглэгчийн жагсаалтыг дараагийн шатанд нэмнэ.</p>
        </>
      ) : (
        <div className="flex flex-col items-center py-24 text-center">
          <Heart className="h-10 w-10 text-ink-faint" strokeWidth={1} />
          <p className="mt-5 font-display text-3xl">Хадгалсан бараа алга</p>
          <p className="mt-2 max-w-sm text-ink-mute">Барааны зураг дээрх зүрхэн тэмдгийг дарж таалагдсан гутлаа энд хадгална уу.</p>
          <Button className="mt-8" onClick={() => navigate({ name: 'shop', collection: 'all' })}>Гутал үзэх</Button>
        </div>
      )}
    </div>
  );
}

export function Track() {
  const db = useDB();
  const mine = useStore((s) => s.client.myOrders);
  const verify = useUI((s) => s.verify);
  const [num, setNum] = useState('');
  const [last4, setLast4] = useState('');
  const [err, setErr] = useState('');
  const myOrders = mine.map((n) => db.orders.find((o) => o.number === n)).filter((o): o is NonNullable<typeof o> => !!o);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = num.trim().toUpperCase().replace(/\s+/g, '');
    const o = db.orders.find((x) => x.number === n);
    if (!o || last4.length !== 4 || !o.customer.phone.endsWith(last4)) { setErr('Захиалгын дугаар эсвэл утасны дугаар таарахгүй байна.'); return; }
    verify(o.number);
    navigate({ name: 'order', number: o.number });
  };

  return (
    <div className="shell grid gap-16 pb-28 pt-10 lg:grid-cols-12 lg:pt-14">
      <div className="lg:col-span-6">
        <PackageSearch className="h-7 w-7 text-gold-deep" strokeWidth={1.3} />
        <MaskedLines as="h1" inView={false} lines={['Захиалга шалгах']} className="display mt-5 text-[2.6rem] sm:text-[3.4rem]" />
        <p className="mt-3 max-w-md text-ink-mute">Захиалгын дугаар болон бүртгүүлсэн утасны сүүлийн 4 оронгоор захиалгынхаа явцыг харна уу.</p>
        <form onSubmit={submit} className="mt-8 grid max-w-md gap-4">
          <Input label="Захиалгын дугаар" value={num} onChange={(e) => { setNum(e.target.value); setErr(''); }} placeholder="TG-261211-047" autoCapitalize="characters" />
          <Input label="Утасны сүүлийн 4 орон" inputMode="numeric" maxLength={4} value={last4} onChange={(e) => { setLast4(e.target.value.replace(/\D/g, '')); setErr(''); }} error={err} />
          <Button type="submit" size="lg">Шалгах</Button>
        </form>
      </div>
      <div className="lg:col-span-6">
        <h2 className="text-lg font-semibold">Энэ төхөөрөмжөөс өгсөн захиалга</h2>
        {myOrders.length ? (
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {myOrders.map((o) => (
              <li key={o.id}>
                <a href={href({ name: 'order', number: o.number })} className="group flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="num font-semibold">{o.number}</p>
                    <p className="text-xs text-ink-mute">{ubDateTime(o.createdAt)} · {o.items.length} бараа · <span className="num">{tug(o.total)}</span></p>
                  </div>
                  <span className="flex items-center gap-3 text-sm">{STATUS_LABEL[o.status]}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-ink-mute">Одоогоор алга. Демо захиалга өгсний дараа энд харагдана.</p>
        )}
      </div>
    </div>
  );
}
