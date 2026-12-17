import { useState } from 'react';
import { resolveImage } from '@/data/images';
import { useStore } from '@/data/store';
import type { ShoeType } from '@/data/types';
import { Silhouette, SHAPE_FOR, type Shape } from './Silhouette';
import { cn } from '@/lib/format';

interface Props {
  refKey?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
  ratio?: string;
  sizes?: string;
  eager?: boolean;
  /** Label for the placeholder when no photo exists yet. */
  code?: string;
  focal?: string;
  hint?: { type?: ShoeType; hex?: string };
}

/** Image keys look like `${productId}-${colorId}-${n}`; recover type + colour for the placeholder. */
function useHint(refKey?: string | null, hint?: Props['hint']) {
  const products = useStore((s) => s.db.products);
  if (hint?.type) return hint;
  if (!refKey || refKey.startsWith('data:')) return hint ?? {};
  const pid = refKey.split('-')[0];
  const p = products.find((x) => x.id === pid);
  if (!p) return hint ?? {};
  const c = p.colors.find((col) => col.images.includes(refKey)) ?? p.colors[0];
  return { type: p.type, hex: c?.hex };
}

/**
 * Consistent-ratio product/editorial image. Never renders a broken image:
 * missing or failed photos fall back to a designed, clearly labelled placeholder.
 */
export function Img({ refKey, alt, className, imgClassName, ratio = 'aspect-square', eager, code, focal, hint, sizes }: Props) {
  const asset = resolveImage(refKey);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const h = useHint(refKey, hint);
  const show = asset && !failed;
  return (
    <div className={cn('relative overflow-hidden bg-ivory-deep', ratio, className)}>
      {show ? (
        <>
          {!loaded && <div className="skeleton absolute inset-0" aria-hidden />}
          <img
            src={asset.src} srcSet={asset.srcSet} sizes={asset.srcSet ? sizes ?? '(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw' : undefined}
            alt={alt || asset.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false}
            onLoad={() => setLoaded(true)} onError={() => setFailed(true)}
            style={{ objectPosition: focal ?? asset.focal ?? '50% 50%' }}
            className={cn('absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-700 ease-premium', loaded ? 'opacity-100' : 'opacity-0', imgClassName)}
          />
        </>
      ) : refKey?.startsWith('ed-') ? (
        <EditorialArt k={refKey} label={alt} />
      ) : (
        <Placeholder code={code} label={alt} shape={h.type ? SHAPE_FOR[h.type] : 'low'} hex={h.hex} className={imgClassName} />
      )}
    </div>
  );
}

export function Placeholder({ code, label, shape = 'low', hex, className }: { code?: string; label?: string; shape?: Shape; hex?: string; className?: string }) {
  return (
    <div className="ph absolute inset-0 bg-[linear-gradient(165deg,#F3EFE8_0%,#E9E3D7_100%)]" role="img" aria-label={label ? `${label} — эх зураг дутуу, түр дүрслэл` : 'Эх зураг дутуу, түр дүрслэл'}>
      <div className={cn('absolute inset-0 flex items-center justify-center transition-transform duration-700 ease-premium', className)}>
        <Silhouette shape={shape} fill={hex} className="w-[72%] text-ink/45" />
      </div>
      <div className="absolute inset-x-0 bottom-[18%] mx-auto h-px w-[62%] bg-ink/10" aria-hidden />
      <div className="ph-t absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-[10px] leading-none text-ink/45">
        {code && <span className="num font-semibold tracking-[0.12em]">{code}</span>}
        <span className="border border-ink/20 bg-ivory/70 px-1.5 py-1 font-semibold text-ink/60">Эх зураг дутуу</span>
      </div>
    </div>
  );
}

const ED: Record<string, { shapes: Shape[]; dark?: boolean; caption: string }> = {
  'ed-hero': { shapes: ['tall', 'heel', 'sneaker'], dark: true, caption: 'Кампанит зураг' },
  'ed-women': { shapes: ['heel', 'ankle', 'tall'], dark: true, caption: 'Эмэгтэй цуглуулгын зураг' },
  'ed-men': { shapes: ['low', 'ankle'], caption: 'Эрэгтэй цуглуулгын зураг' },
  'ed-cat-women': { shapes: ['heel'], caption: 'Эмэгтэй' },
  'ed-cat-men': { shapes: ['low'], caption: 'Эрэгтэй' },
  'ed-cat-winter': { shapes: ['tall'], dark: true, caption: 'Өвөл' },
  'ed-cat-sport': { shapes: ['sneaker'], caption: 'Спорт' },
  'ed-cat-kids': { shapes: ['sneaker'], caption: 'Хүүхэд' },
};

/** Editorial slot awaiting the owner's campaign photography. */
function EditorialArt({ k, label }: { k: string; label: string }) {
  const e = ED[k] ?? { shapes: ['low'] as Shape[], caption: label };
  const many = e.shapes.length > 1;
  return (
    <div className={cn('ph absolute inset-0', e.dark ? 'bg-[radial-gradient(120%_90%_at_70%_20%,#2E2C28_0%,#171717_70%)] text-gold' : 'bg-[linear-gradient(165deg,#F3EFE8_0%,#E6DFD1_100%)] text-ink/45')} role="img" aria-label={`${label} — эх зураг дутуу, түр дүрслэл`}>
      <div className={cn('absolute inset-0 flex items-center justify-center', many ? 'gap-[2%] px-[6%]' : '')}>
        {e.shapes.map((s, i) => (
          <Silhouette key={i} shape={s} className={cn(many ? 'w-[30%]' : 'w-[70%]', many && i === 1 && '-translate-y-[6%] scale-110')} fill={e.dark ? '#B89957' : undefined} stroke="currentColor" />
        ))}
      </div>
      <div className={cn('absolute inset-x-[8%] bottom-[22%] h-px', e.dark ? 'bg-gold/25' : 'bg-ink/10')} aria-hidden />
      <p className={cn('ph-t absolute bottom-4 left-4 text-[10px] tracking-[0.08em]', e.dark ? 'text-ivory/45' : 'text-ink/40')}>{e.caption} · эх зураг дутуу</p>
    </div>
  );
}

export function hasPhoto(refKey?: string | null) {
  return !!resolveImage(refKey);
}
