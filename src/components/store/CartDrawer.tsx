import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShieldCheck, Trash2, ShoppingBag, AlertTriangle } from 'lucide-react';
import { Drawer } from '@/components/ui/Overlay';
import { Button } from '@/components/ui/Button';
import { QtyStepper } from '@/components/ui/Form';
import { Img } from '@/components/ui/Media';
import { useCart, useStore, type CartRow } from '@/data/store';
import { href, navigate } from '@/lib/router';
import { cn, tug } from '@/lib/format';
import { EASE } from '@/lib/motion';

export function CartLineRow({ row, compact, highlight }: { row: CartRow; compact?: boolean; highlight?: boolean }) {
  const setQty = useStore((s) => s.setLineQty);
  const remove = useStore((s) => s.removeLine);
  const close = useStore((s) => s.setCartOpen);
  const short = row.available < row.line.qty;
  return (
    <motion.li layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 40, transition: { duration: 0.25 } }} transition={{ duration: 0.45, ease: EASE }}
      className={cn('relative flex gap-4 py-5', highlight && 'before:absolute before:-inset-x-5 before:inset-y-0 before:-z-10 before:animate-[pulse_1.2s_ease-out_1] before:bg-gold-wash sm:before:-inset-x-6')}>
      <a href={href({ name: 'product', slug: row.product.slug })} onClick={() => close(false)} className={cn('shrink-0', compact ? 'w-[84px]' : 'w-[104px] sm:w-[124px]')}>
        <Img refKey={row.color.images[0]} alt={row.product.name} code={row.product.code} />
      </a>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <a href={href({ name: 'product', slug: row.product.slug })} onClick={() => close(false)} className="line-clamp-2 text-sm font-semibold leading-snug hover:underline">{row.product.name}</a>
            <p className="mt-1 text-xs text-ink-mute">{row.color.name} · Хэмжээ <span className="num">{row.line.size}</span></p>
            <p className="mt-0.5 text-2xs text-ink-faint">{row.product.code}</p>
          </div>
          <p className="num shrink-0 text-sm font-semibold">{tug(row.lineTotal)}</p>
        </div>
        {short && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-err"><AlertTriangle className="h-3.5 w-3.5" />{row.available === 0 ? 'Энэ хэмжээ дууссан' : `${row.available} ширхэг л үлдсэн`}</p>
        )}
        <div className="mt-auto flex items-center justify-between pt-3">
          <QtyStepper small value={row.line.qty} max={Math.max(1, row.available)} onChange={(v) => setQty(row.line.id, v)} />
          <button onClick={() => remove(row.line.id)} className="inline-flex h-9 items-center gap-1.5 px-2 text-xs text-ink-mute transition-colors hover:text-err" aria-label={`${row.product.name}-г хасах`}>
            <Trash2 className="h-3.5 w-3.5" /> Хасах
          </button>
        </div>
      </div>
    </motion.li>
  );
}

export function CartDrawer() {
  const open = useStore((s) => s.cartOpen);
  const setOpen = useStore((s) => s.setCartOpen);
  const last = useStore((s) => s.lastAdded);
  const fee = useStore((s) => s.db.settings.delivery.ubFee);
  const { rows, subtotal, count, issues } = useCart();
  useEffect(() => { const h = () => setOpen(false); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, [setOpen]);
  const fresh = last && Date.now() - last.at < 2500;

  return (
    <Drawer
      open={open} onClose={() => setOpen(false)} label="Сагс"
      title={<span>Сагс {count > 0 && <span className="num font-normal text-ink-mute">({count})</span>}</span>}
      footer={rows.length ? (
        <div className="space-y-4">
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between"><span className="text-ink-mute">Барааны дүн</span><span className="num font-semibold">{tug(subtotal)}</span></div>
            <div className="flex justify-between"><span className="text-ink-mute">Хүргэлт (Улаанбаатар)</span><span className="num">{tug(fee)}</span></div>
            <p className="text-xs text-ink-faint">Салбараас очиж авбал хүргэлтийн төлбөргүй. Орон нутгийн төлбөрийг ажилтан тодруулна.</p>
          </div>
          <div className="grid grid-cols-[1fr_1.4fr] gap-2">
            <Button variant="secondary" onClick={() => navigate({ name: 'cart' })}>Сагс үзэх</Button>
            <Button onClick={() => navigate({ name: 'checkout' })} disabled={issues.length > 0}>Хүсэлт илгээх</Button>
          </div>
          <p className="flex items-start gap-2 text-xs leading-snug text-ink-mute"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" />Төлбөрийг ажилтан үлдэгдлийг шалгаж, захиалгыг баталгаажуулсны дараа төлнө.</p>
        </div>
      ) : undefined}
    >
      {rows.length ? (
        <ul className="px-5 sm:px-6">
          <AnimatePresence initial={false}>
            {rows.map((r) => (
              <CartLineRow key={r.line.id} row={r} compact highlight={!!fresh && last!.productId === r.product.id && last!.colorId === r.color.id && last!.size === r.line.size} />
            ))}
          </AnimatePresence>
        </ul>
      ) : (
        <div className="flex h-full flex-col items-center justify-center px-8 py-16 text-center">
          <ShoppingBag className="h-10 w-10 text-ink-faint" strokeWidth={1} />
          <p className="mt-5 font-display text-2xl">Сагс хоосон байна</p>
          <p className="mt-2 max-w-[260px] text-sm text-ink-mute">Таалагдсан гутлаа сонгоод хэмжээгээ тэмдэглэн сагсална уу.</p>
          <div className="mt-8 grid w-full max-w-[280px] gap-2">
            <Button onClick={() => navigate({ name: 'shop', collection: 'new' })}>Шинэ ирсэн бараа</Button>
            <Button variant="ghost" onClick={() => navigate({ name: 'shop', collection: 'all' })}>Бүх гутал</Button>
          </div>
        </div>
      )}
    </Drawer>
  );
}
