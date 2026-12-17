import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Plus } from 'lucide-react';
import type { Product } from '@/data/types';
import { useDB, useStore } from '@/data/store';
import { availableBySize, productAvailability } from '@/data/domain/inventory';
import { Img, hasPhoto } from '@/components/ui/Media';
import { href } from '@/lib/router';
import { cn, sizeRange, tug } from '@/lib/format';
import { EASE } from '@/lib/motion';

export function ProductCard({ product, priority, tone = 'light', className, preview }: { product: Product; priority?: boolean; tone?: 'light' | 'dark'; className?: string; /** Admin preview: ignore live stock. */ preview?: boolean }) {
  const db = useDB();
  const wished = useStore((s) => s.client.wishlist.includes(product.id));
  const toggleWish = useStore((s) => s.toggleWishlist);
  const addToCart = useStore((s) => s.addToCart);
  const openCart = useStore((s) => s.setCartOpen);
  const [colorId, setColorId] = useState(product.colors[0]?.id);
  const [hover, setHover] = useState(false);
  const color = product.colors.find((c) => c.id === colorId) ?? product.colors[0];
  const avail = useMemo(() => productAvailability(db, product), [db, product]);
  const bySize = useMemo(() => (color ? availableBySize(db, product, color.id) : {}), [db, product, color]);
  const soldOut = !preview && avail.total === 0;
  const low = !preview && !soldOut && avail.total <= 3;
  const link = href({ name: 'product', slug: product.slug });
  const alt = color?.images[1];
  const dark = tone === 'dark';

  return (
    <article className={cn('group relative', className)} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className="relative">
        <a href={link} className="block" aria-label={product.name}>
          <Img refKey={color?.images[0]} alt={`${product.name} — ${color?.name}`} code={product.code} eager={priority}
            imgClassName={cn('group-hover:scale-[1.035]', soldOut && 'grayscale-[35%] opacity-80')} />
          {hasPhoto(alt) && (
            <div className="absolute inset-0 opacity-0 transition-opacity duration-700 ease-premium group-hover:opacity-100" aria-hidden>
              <Img refKey={alt} alt="" ratio="h-full w-full" className="h-full" />
            </div>
          )}
        </a>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <span className="text-2xs font-semibold uppercase tracking-label text-ink/80">
            {soldOut ? <span className="bg-ivory/90 px-1.5 py-0.5 text-ink-mute">Дууссан</span> : product.isNew ? 'Шинэ' : ''}
          </span>
        </div>
        <button
          onClick={() => toggleWish(product.id)}
          aria-label={wished ? 'Хүслийн жагсаалтаас хасах' : 'Хүслийн жагсаалтад нэмэх'} aria-pressed={wished}
          className={cn('absolute right-1.5 top-1.5 flex h-10 w-10 items-center justify-center rounded-full transition-[opacity,transform] duration-300 active:scale-90', wished ? 'opacity-100' : 'opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100')}
        >
          <motion.span animate={wished ? { scale: [1, 1.3, 1] } : { scale: 1 }} transition={{ duration: 0.4 }}>
            <Heart className={cn('h-[18px] w-[18px]', wished ? 'fill-ink text-ink' : 'text-ink')} strokeWidth={1.5} />
          </motion.span>
        </button>
        {/* Desktop quick-add: pick a size straight from the grid */}
        <AnimatePresence>
          {hover && !soldOut && color && (
            <motion.div
              initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1, transition: { duration: 0.35, ease: EASE } }} exit={{ y: 8, opacity: 0, transition: { duration: 0.2 } }}
              className="absolute inset-x-2 bottom-2 hidden bg-ivory/95 p-2.5 backdrop-blur-sm lg:block"
            >
              <p className="mb-1.5 flex items-center gap-1.5 text-2xs font-semibold text-ink-mute"><Plus className="h-3 w-3" /> Хэмжээ сонгоод сагслах</p>
              <div className="flex flex-wrap gap-1">
                {product.sizes.map((s) => {
                  const ok = (bySize[s] ?? 0) > 0;
                  return (
                    <button key={s} disabled={!ok}
                      onClick={() => { if (addToCart({ productId: product.id, colorId: color.id, size: s, qty: 1 })) openCart(true); }}
                      className={cn('num h-8 min-w-[2.25rem] border px-1.5 text-xs font-semibold transition-colors', ok ? 'border-line-strong bg-white hover:border-ink hover:bg-ink hover:text-ivory' : 'cursor-not-allowed border-transparent text-ink-faint line-through')}
                      aria-label={`Хэмжээ ${s}${ok ? '' : ' — дууссан'}`}>
                      {s}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <a href={link} className="min-w-0">
          <h3 className={cn('line-clamp-2 text-[0.875rem] font-semibold leading-snug', dark ? 'text-ivory' : 'text-ink')}>{product.name}</h3>
        </a>
        <p className={cn('num shrink-0 text-[0.875rem] font-semibold', dark ? 'text-ivory' : 'text-ink')}>{tug(product.price)}</p>
      </div>
      <div className={cn('mt-1.5 flex min-h-[20px] items-center gap-2 text-xs', dark ? 'text-ivory/55' : 'text-ink-mute')}>
        {product.colors.length > 1 && (
          <div className="-my-1.5 -ml-1.5 flex items-center" role="radiogroup" aria-label="Өнгө">
            {product.colors.map((c) => (
              <button key={c.id} role="radio" aria-checked={c.id === color?.id} aria-label={c.name} title={c.name} onClick={() => setColorId(c.id)} className="group/sw flex h-8 w-8 items-center justify-center">
                <span className={cn('relative h-3.5 w-3.5 rounded-full border border-black/10 transition-transform group-hover/sw:scale-110 after:absolute after:-inset-[3px] after:rounded-full after:border after:transition-colors', c.id === color?.id ? (dark ? 'after:border-ivory/60' : 'after:border-ink/60') : 'after:border-transparent')}
                  style={{ background: c.hex }} />
              </button>
            ))}
          </div>
        )}
        <span className="num min-w-0 truncate">
          {soldOut ? 'Түр дууссан' : low ? <span className="text-warn">Цөөн үлдсэн · {sizeRange(avail.sizesInStock)}</span> : `Хэмжээ ${sizeRange(preview ? product.sizes : avail.sizesInStock)}`}
        </span>
        <span className="ml-auto shrink-0 text-[10px] opacity-70">жишээ үнэ</span>
      </div>
    </article>
  );
}
