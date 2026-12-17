import { useMemo } from 'react';
import { ArrowRight, AlertTriangle, PackageCheck, Phone, Plus, Receipt, Truck } from 'lucide-react';
import { useActiveStaff, useDB } from '@/data/store';
import { dailySeries, lowStock, periodKpis, thinCoverage } from '@/data/domain/reports';
import { METHOD_LABEL } from '@/data/domain/orders';
import { parseKey } from '@/data/domain/inventory';
import { DemoTag, Panel, Stat, StatusBadge, Coverage } from '@/components/admin/ui';
import { StackedBars } from '@/components/admin/Charts';
import { Button } from '@/components/ui/Button';
import { href, navigate } from '@/lib/router';
import { cn, phoneFmt, relativeTime, sameUBDay, tug, ubDayLabel, ubParts, ubTime } from '@/lib/format';

const MOVE_LABEL: Record<string, string> = { receive: 'Хүлээн авсан', adjust: 'Тооллого', 'transfer-out': 'Шилжүүлсэн', 'transfer-in': 'Шилжиж ирсэн', sale: 'Дэлгүүрт зарсан', reserve: 'Нөөцөлсөн', release: 'Нөөц чөлөөлсөн', dispatch: 'Захиалгаар гарсан' };

export default function Overview() {
  const db = useDB();
  const me = useActiveStaff();
  const now = new Date();
  const hour = ubParts(now).hour;
  const greet = hour < 12 ? 'Өглөөний мэнд' : hour < 18 ? 'Өдрийн мэнд' : 'Оройн мэнд';
  const series = useMemo(() => dailySeries(db, 14), [db]);
  const k7 = useMemo(() => periodKpis(db, 7), [db]);
  const low = useMemo(() => lowStock(db, 6), [db]);
  const thin = useMemo(() => thinCoverage(db), [db]);
  const fresh = db.orders.filter((o) => o.status === 'new');
  const awaitingPay = db.orders.filter((o) => ['confirmed', 'shipped', 'ready'].includes(o.status) && o.paymentStatus === 'unpaid');
  const toShip = db.orders.filter((o) => o.status === 'confirmed');
  const todayOrders = db.orders.filter((o) => sameUBDay(o.createdAt, now));
  const todaySales = db.sales.filter((s) => sameUBDay(s.at, now));

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
        <div>
          <p className="text-sm text-ink-mute">{ubDayLabel(now)} · Улаанбаатар {ubTime(now)}</p>
          <h1 className="mt-1 font-display text-[2rem] leading-tight tracking-tight sm:text-[2.5rem]">{greet}, {me.name}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="quiet" icon={<Receipt className="h-4 w-4" />} onClick={() => navigate({ name: 'admin', page: 'sales' })}>Борлуулалт бүртгэх</Button>
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => navigate({ name: 'admin', page: 'product-new' })}>Шинэ бараа</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label="Баталгаажуулах захиалга" value={fresh.length} tone={fresh.length ? 'gold' : undefined} hint={fresh.length ? 'Үлдэгдэл шалгаад залгах' : 'Бүгд шийдэгдсэн'} onClick={() => navigate({ name: 'admin', page: 'orders' })} />
        <Stat label="Төлбөр хүлээгдэж буй" value={awaitingPay.length} hint={tug(awaitingPay.reduce((a, o) => a + o.total, 0))} />
        <Stat label="Өнөөдрийн борлуулалт" value={<span className="text-[1.5rem] sm:text-[1.9rem]">{tug(todayOrders.filter((o) => o.status !== 'cancelled').reduce((a, o) => a + o.subtotal, 0) + todaySales.reduce((a, s) => a + s.total, 0))}</span>} hint={`${todayOrders.length} вэб · ${todaySales.length} дэлгүүр`} />
        <Stat label="Цөөн үлдсэн хэмжээ" value={low.total} tone={low.total ? 'warn' : 'ok'} hint={`${db.settings.lowStockThreshold} ба түүнээс бага`} onClick={() => navigate({ name: 'admin', page: 'inventory' })} />
      </div>

      <div className="mt-4 grid gap-4 lg:mt-6 lg:grid-cols-12 lg:gap-6">
        <Panel className="lg:col-span-7" title="Анхаарах захиалга" note="Шинэ захиалгыг аль болох хурдан баталгаажуулна" action={<a href={href({ name: 'admin', page: 'orders' })} className="text-xs font-semibold link-u-on">Бүгд</a>} pad={false}>
          {fresh.length + toShip.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-mute">Одоогоор хүлээгдэж буй захиалга алга.</p>
          ) : (
            <ul className="divide-y divide-line">
              {[...fresh, ...toShip].slice(0, 6).map((o) => (
                <li key={o.id}>
                  <a href={href({ name: 'admin', page: 'order', id: o.number })} className="group grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-ivory/60 sm:grid-cols-[1fr_auto_auto] sm:px-5">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-semibold"><span className="num">{o.number}</span><StatusBadge status={o.status} /></p>
                      <p className="mt-1 truncate text-xs text-ink-mute">{o.customer.name} · <span className="num">{phoneFmt(o.customer.phone)}</span> · {METHOD_LABEL[o.fulfillment.method]} · {relativeTime(o.createdAt)}</p>
                    </div>
                    <p className="num hidden text-sm font-semibold sm:block">{tug(o.total)}</p>
                    <span className="flex items-center gap-1 text-xs font-semibold text-gold-deep">{o.status === 'new' ? <><Phone className="h-3.5 w-3.5" />Шалгах</> : <><Truck className="h-3.5 w-3.5" />Илгээх</>}<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="lg:col-span-5" title={<span className="flex items-center gap-2">14 хоногийн борлуулалт <DemoTag /></span>} note={`7 хоногт ${tug(k7.total)} · ${k7.tickets} гүйлгээ`}>
          <StackedBars data={series} caption="Сүүлийн 14 хоногийн өдөр тутмын борлуулалт: вэб болон дэлгүүр" />
        </Panel>

        <Panel className="lg:col-span-4" title="Цөөн үлдсэн" action={<a href={href({ name: 'admin', page: 'inventory' })} className="text-xs font-semibold link-u-on">Үлдэгдэл</a>} pad={false}>
          {low.rows.length ? (
            <ul className="divide-y divide-line">
              {low.rows.map((r) => (
                <li key={`${r.productId}-${r.color}-${r.size}`}>
                  <a href={href({ name: 'admin', page: 'product', id: r.productId })} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-ivory/60 sm:px-5">
                    <span className="min-w-0"><span className="block truncate font-medium">{r.name}</span><span className="text-xs text-ink-mute">{r.color} · Хэмжээ {r.size}</span></span>
                    <span className={cn('num shrink-0 text-sm font-semibold', r.left === 1 ? 'text-err' : 'text-warn')}>{r.left} ш</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : <p className="px-5 py-8 text-sm text-ink-mute">Цөөн үлдсэн хэмжээ алга.</p>}
        </Panel>

        <Panel className="lg:col-span-4" title="Хэмжээ дутуу бараа" note={`Нийтэлсэн бараанаас хэмжээний бүрдэл ${Math.round(db.settings.minSizeCoverage * 100)}%-аас доош`} pad={false}>
          {thin.length ? (
            <ul className="divide-y divide-line">
              {thin.slice(0, 5).map(({ p, a }) => (
                <li key={p.id}><a href={href({ name: 'admin', page: 'product', id: p.id })} className="flex items-center justify-between gap-3 px-4 py-3 text-sm hover:bg-ivory/60 sm:px-5"><span className="truncate font-medium">{p.name}</span><Coverage value={a.coverage} min={db.settings.minSizeCoverage} /></a></li>
              ))}
            </ul>
          ) : <p className="px-5 py-8 text-sm text-ink-mute">Бүх нийтэлсэн бараа хэмжээгээр сайн бүрдсэн.</p>}
          <p className="border-t border-line px-4 py-3 text-xs text-ink-mute sm:px-5"><AlertTriangle className="mr-1 inline h-3.5 w-3.5 text-warn" />Хэмжээ сайн бүрдсэн загварыг нийтлэх нь худалдан авагчийн сэтгэл ханамжийг өсгөнө.</p>
        </Panel>

        <Panel className="lg:col-span-4" title="Дижитал дэвтэр" note="Үлдэгдлийн сүүлийн хөдөлгөөн" action={<a href={href({ name: 'admin', page: 'inventory' })} className="text-xs font-semibold link-u-on">Бүгд</a>} pad={false}>
          <ul className="divide-y divide-line">
            {db.movements.slice(0, 6).map((m) => {
              const { productId, size } = parseKey(m.key);
              const p = db.products.find((x) => x.id === productId);
              return (
                <li key={m.id} className="flex items-start gap-3 px-4 py-2.5 text-xs sm:px-5">
                  <PackageCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-faint" />
                  <span className="min-w-0 flex-1"><span className="font-semibold text-ink">{MOVE_LABEL[m.type]}</span> · <span className="text-ink-mute">{p?.name} · {size} · {db.branches.find((b) => b.id === m.branchId)?.name}</span></span>
                  <span className={cn('num shrink-0 font-semibold', m.qty > 0 ? 'text-ok' : 'text-ink')}>{m.qty > 0 ? '+' : ''}{m.qty}</span>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
