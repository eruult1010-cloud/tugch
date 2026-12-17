import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, MapPin, MessageCircle, Phone, RefreshCcw, ShieldCheck, Truck } from 'lucide-react';
import { usePublished, useStore } from '@/data/store';
import { Img, hasPhoto } from '@/components/ui/Media';
import { ArrowLink, Button } from '@/components/ui/Button';
import { ProductCard } from '@/components/store/ProductCard';
import { MaskedLines, Reveal, SectionHead, Unveil } from '@/components/store/Editorial';
import { DeliveryNow, ORDER_STEPS } from '@/components/store/Trust';
import { href, navigate, type Route } from '@/lib/router';
import { cn, phoneFmt, tug } from '@/lib/format';
import { EASE } from '@/lib/motion';
import type { Product } from '@/data/types';


const HERO_TILES: { ref: string; label: string; to: Route }[] = [
  { ref: 'p02-burgundy-1', label: 'Гялалзсан туузтай өсгийт туфль', to: { name: 'product', slug: 'bow-heels' } },
  { ref: 'p03-black-1', label: 'Дулаан өвлийн ботинк', to: { name: 'product', slug: 'puffer-winter-boot' } },
  { ref: 'p04-red-1', label: 'Сагсан бөмбөгийн пүүз', to: { name: 'product', slug: 'court-sneaker' } },
  { ref: 'p06-brown-1', label: 'Хүрэн өндөр түрийтэй пүүз', to: { name: 'product', slug: 'brown-high-top' } },
];

const CAT_TILES: { ref: string; label: string; to: Route }[] = [
  { ref: 'ed-cat-women', label: 'Эмэгтэй', to: { name: 'shop', collection: 'women' } },
  { ref: 'ed-cat-sport', label: 'Спорт', to: { name: 'shop', collection: 'sport' } },
  { ref: 'ed-cat-winter', label: 'Өвөл', to: { name: 'shop', collection: 'seasonal' } },
  { ref: 'ed-cat-new', label: 'Шинээр ирсэн', to: { name: 'shop', collection: 'new' } },
];

function Categories() {
  return (
    <section className="shell pt-16 lg:pt-24" aria-labelledby="cats-h">
      <h2 id="cats-h" className="sr-only">Ангилал</h2>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
        {CAT_TILES.map((c, i) => (
          <li key={c.ref}>
            <Reveal delay={i * 0.06}>
              <a href={href(c.to)} className="group block">
                <Img refKey={c.ref} alt={`${c.label} — ТУГЧ-ийн зураг`} imgClassName="group-hover:scale-[1.05] duration-[1200ms]" />
                <span className="mt-3 flex items-center justify-between border-b border-line pb-2.5 transition-colors duration-500 group-hover:border-ink">
                  <span className="font-display text-[1.35rem] leading-none tracking-tight sm:text-[1.6rem]">{c.label}</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-500 ease-premium group-hover:translate-x-1" />
                </span>
              </a>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Home() {
  const products = usePublished();
  const featured = products.filter((p) => p.featured);
  const spot = products.find((p) => p.id === 'p02') ?? featured[0];
  const ordered = useMemo(() => [...products].sort((a, b) => Number(b.id === 'p02') - Number(a.id === 'p02') || Number(hasPhoto(b.colors[0]?.images[0])) - Number(hasPhoto(a.colors[0]?.images[0])) || Number(b.featured) - Number(a.featured)), [products]);

  // Stage A.2: a short page for a 2-minute owner demo — hero, trust, the 8-model
  // catalogue, the key model, how a request works, branches, service, contact.
  return (
    <>
      <Hero />
      <TrustStrip />
      {hasPhoto('ed-cat-women') && <Categories />}
      <section className="shell py-20 lg:py-28" aria-labelledby="cat-h">
        <SectionHead eyebrow="8 загвар · 6 нь ТУГЧ-ийн зурагтай" title={<span id="cat-h">Демо каталог</span>}
          intro="Зураг нь ТУГЧ-ийнх. Нэр нь зурган дээр харагдах байдлаар өгсөн тайлбар; код, үнэ, хэмжээ, үлдэгдэл — демо жишээ. Хоёр загвар эх зураггүй тул түр дүрслэлтэй."
          action={<ArrowLink href={href({ name: 'shop', collection: 'all' })}>Шүүлтүүртэй каталог</ArrowLink>} />
        <ul className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-5">
          {ordered.map((p, i) => <li key={p.id}><Reveal delay={(i % 4) * 0.06}><ProductCard product={p} priority={i < 4} /></Reveal></li>)}
        </ul>
      </section>
      {spot && <Spotlight product={spot} others={featured.filter((p) => p.id !== spot.id).slice(0, 2)} />}
      <HowToOrder />
      <Branches count={products.length} />
      <ServiceInfo />
      <ConsultBand />
    </>
  );
}

function Hero() {
  const reduce = useReducedMotion();
  return (
    <section className="relative overflow-hidden">
      <div className="shell grid gap-8 pb-14 pt-8 lg:grid-cols-12 lg:gap-0 lg:pb-20 lg:pt-12">
        <div className="relative z-10 flex flex-col justify-center lg:col-span-5 lg:pr-10 xl:pr-16">
          <motion.p className="mb-6 flex items-center gap-3 text-sm text-ink-mute" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8, delay: 0.1, ease: EASE }}>
            <span className="h-px w-8 bg-gold" /> Өвөл 2026 · Шинэ цуглуулга
          </motion.p>
          <MaskedLines as="h1" inView={false} delay={0.15}
            lines={['Алхам бүрд', <span key="b">өөрийн <em className="font-display italic text-gold-deep">өнгө</em> төрх.</span>]}
            className="display text-[3.1rem] leading-[0.98] xs:text-[3.6rem] sm:text-[4.6rem] lg:text-[4.4rem] xl:text-[5.4rem]" />
          <motion.p className="mt-6 max-w-md text-md text-ink-mute sm:text-lg" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.55, ease: EASE }}>
            Өөрт тохирох гутлаа нэг дороос. Эмэгтэй, эрэгтэй, хүүхэд, спорт, улирлын 100 гаруй загвар — гурван салбарын үлдэгдлээс.
          </motion.p>
          <motion.div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.7, ease: EASE }}>
            <Button size="lg" onClick={() => navigate({ name: 'product', slug: 'bow-heels' })} iconRight={<ArrowRight className="h-4 w-4" />}>Гутал сонгож үзэх</Button>
            <ArrowLink href={href({ name: 'help', section: 'order' })}>Хүсэлт хэрхэн ажилладаг вэ</ArrowLink>
          </motion.div>
        </div>
        <div className="relative lg:col-span-7">
          {hasPhoto('p02-burgundy-1') ? (
            /* TUGCH's own photos (small crops): a 2×2 mosaic keeps each one near its native size. */
            <div className="-mx-5 sm:mx-0 lg:ml-auto lg:max-w-[640px]">
              <div className="grid grid-cols-2 gap-[3px] bg-ink">
                {HERO_TILES.map((t, i) => (
                  <motion.a key={t.ref} href={href(t.to)} className="group relative block overflow-hidden" aria-label={t.label}
                    initial={reduce ? false : { opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, delay: 0.15 + i * 0.12, ease: EASE }}>
                    <Img refKey={t.ref} alt={t.label} eager imgClassName="group-hover:scale-[1.04] duration-[1200ms]" />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent px-3 pb-2.5 pt-8 text-xs font-medium text-ivory opacity-100 transition-opacity duration-500 lg:opacity-0 lg:group-hover:opacity-100">{t.label}</span>
                  </motion.a>
                ))}
              </div>
              <p className="mt-2 px-5 text-xs text-ink-faint sm:px-0">Зураг: ТУГЧ · нэр, үнэ, үлдэгдэл — демо жишээ</p>
            </div>
          ) : (
            <motion.div className="relative -mx-5 overflow-hidden sm:mx-0" initial={reduce ? false : { clipPath: 'inset(0% 0% 100% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} transition={{ duration: 1.3, delay: 0.1, ease: EASE }}>
              <Img refKey="ed-hero" alt="Гутлын цуглуулга" ratio="aspect-[4/5] sm:aspect-[5/4] lg:aspect-[6/7] xl:aspect-[1/1]" eager />
            </motion.div>
          )}
          <motion.p className="absolute -right-2 top-8 hidden origin-bottom-right -rotate-90 text-2xs uppercase tracking-[0.3em] text-ink-faint xl:block" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 1 }}>
            Улаанбаатар · 3, 4-р хороолол
          </motion.p>
        </div>
      </div>
    </section>
  );
}

function TrustStrip() {
  const fee = useStore((s) => s.db.settings.delivery.ubFee);
  const cutoff = useStore((s) => s.db.settings.delivery.cutoffHour);
  const items = [
    { big: '3', small: 'салбар дэлгүүр Улаанбаатарт — ирж үзэж, сонгох боломжтой' },
    { big: '100+', small: 'загвар. Шинэ бараа өдөр бүр ирдэг' },
    { big: `${cutoff}:00`, small: 'хүртэл баталгаажсан захиалгыг өдөрт нь хүргэх боломжтой' },
    { big: tug(fee), small: 'хотын хүргэлт. Салбараас очиж авбал үнэгүй' },
  ];
  return (
    <section className="border-y border-line bg-white/50" aria-label="Үйлчилгээний товч мэдээлэл">
      <div className="shell grid grid-cols-2 lg:grid-cols-4">
        {items.map((it, i) => (
          <Reveal key={i} delay={i * 0.07} className={cn('py-7 pr-4 lg:py-9 lg:pr-8', i % 2 === 1 && 'border-l border-line pl-5 lg:pl-8', i >= 2 && 'border-t border-line lg:border-t-0', i === 2 && 'lg:border-l lg:pl-8')}>
            <p className="num font-display text-[2rem] leading-none tracking-tight lg:text-[2.5rem]">{it.big}</p>
            <p className="mt-2 max-w-[230px] text-xs leading-snug text-ink-mute sm:text-sm">{it.small}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Spotlight({ product, others }: { product: Product; others: Product[] }) {
  const [ci, setCi] = useState(0);
  const color = product.colors[ci] ?? product.colors[0];
  return (
    <section className="bg-ivory-deep py-20 lg:py-28" aria-labelledby="spot-h">
      <div className="shell grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <a href={href({ name: 'product', slug: product.slug })} className="group block">
            <Unveil>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={color.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
                  <div className="flex aspect-square items-center justify-center bg-ivory sm:aspect-[5/4]"><div className="w-[78%] max-w-[440px] shadow-float"><Img refKey={color.images[0]} alt={`${product.name} — ${color.name}`} code={product.code} imgClassName="group-hover:scale-[1.03] duration-[1200ms]" /></div></div>
                </motion.div>
              </AnimatePresence>
            </Unveil>
          </a>
        </div>
        <div className="flex flex-col lg:col-span-5">
          <Reveal><p className="text-sm text-gold-deep">Онцлох загвар</p></Reveal>
          <MaskedLines lines={[product.name]} className="display mt-3 text-[2.4rem] sm:text-[3rem]" />
          <Reveal delay={0.1}><p className="mt-5 max-w-md text-md leading-relaxed text-ink-mute">{product.description}</p></Reveal>
          <Reveal delay={0.15} className="mt-7 flex flex-wrap items-center gap-6">
            <span className="num font-display text-3xl">{tug(product.price)}</span>
            {product.colors.length > 1 && (
              <div className="flex items-center gap-2.5" role="radiogroup" aria-label="Өнгө">
                {product.colors.map((c, i) => (
                  <button key={c.id} role="radio" aria-checked={i === ci} onClick={() => setCi(i)} aria-label={c.name}
                    className={cn('relative h-6 w-6 rounded-full border border-black/10 after:absolute after:-inset-1 after:rounded-full after:border', i === ci ? 'after:border-ink' : 'after:border-transparent')} style={{ background: c.hex }} />
                ))}
                <span className="text-sm text-ink-mute">{color.name}</span>
              </div>
            )}
          </Reveal>
          <Reveal delay={0.2} className="mt-8"><Button onClick={() => navigate({ name: 'product', slug: product.slug })} iconRight={<ArrowRight className="h-4 w-4" />}>Хэмжээ сонгох</Button></Reveal>
          {others.length > 0 && (
            <div className="mt-auto grid grid-cols-2 gap-4 pt-12 lg:gap-5">
              {others.map((p) => <Reveal key={p.id}><ProductCard product={p} /></Reveal>)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function HowToOrder() {
  return (
    <section className="py-20 lg:py-28" aria-labelledby="how-h">
      <div className="shell">
        <SectionHead eyebrow="Итгэлтэй захиалга" title={<span id="how-h">Эхлээд баталгаажуулна, дараа нь төлнө</span>}
          intro="Онлайн худалдааны луйвраас болгоомжилдог хүмүүст зориулж бид захиалгыг ажилтны баталгаажуулалттай болгосон. Захиалга илгээхэд төлбөр шаардахгүй."
          action={<ArrowLink href={href({ name: 'help', section: 'order' })}>Дэлгэрэнгүй</ArrowLink>} />
        <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {ORDER_STEPS.map((s, i) => (
            <Reveal key={s.t} delay={i * 0.1} className={cn('relative lg:pr-8', i > 0 && 'lg:border-l lg:border-line lg:pl-8')}>
              <li className="list-none">
                <span className="num font-display text-[3.5rem] leading-none text-gold">{i + 1}</span>
                <p className="mt-4 text-md font-semibold">{s.t}</p>
                <p className="mt-2 text-sm leading-relaxed text-ink-mute">{s.d}</p>
              </li>
            </Reveal>
          ))}
        </ol>
        <Reveal className="mt-12 flex flex-col gap-4 border-t border-line pt-6 text-sm text-ink-mute sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2.5"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" />Захиалга бүр өвөрмөц дугаартай. Ажилтан тантай холбогдохдоо энэ дугаарыг хэлнэ.</p>
          <a href={href({ name: 'track' })} className="shrink-0 font-semibold text-ink link-u-on">Захиалгаа шалгах</a>
        </Reveal>
      </div>
    </section>
  );
}

function Branches({ count }: { count: number }) {
  const branches = useStore((s) => s.db.branches);
  return (
    <section className="bg-ivory-deep py-20 lg:py-28" aria-labelledby="br-h">
      <div className="shell grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <SectionHead eyebrow="ТУГЧ гутлын их дэлгүүр" title={<span id="br-h">Гурван салбар, нэг каталог</span>} />
          <Reveal delay={0.1}>
            <p className="mt-5 max-w-md text-md leading-relaxed text-ink-mute">
              Гурван салбарын үлдэгдэл нэг дор харагдана — та онлайнаар сонгоход ажилтан аль салбарт байгааг шалгаж барааг бэлтгэнэ. Онлайн болон дэлгүүрийн үнэ ижил. Одоогоор {count} жишээ загвар үзүүлж байна.
            </p>
          </Reveal>
          <Reveal delay={0.15} className="mt-8"><ArrowLink href={href({ name: 'stores' })}>Салбарууд, холбоо барих</ArrowLink></Reveal>
          {hasPhoto('ed-store') && (
            <Reveal delay={0.2} className="mt-10 max-w-[300px]">
              <figure>
                <Img refKey="ed-store" alt="ТУГЧ дэлгүүрийн гутлын тавиур" />
                <figcaption className="mt-2 text-xs text-ink-mute">Дэлгүүрийн тавиур · ТУГЧ-ийн зураг</figcaption>
              </figure>
            </Reveal>
          )}
        </div>
        <div className="lg:col-span-7">
          <ul className="border-t border-ink/15">
            {branches.map((b, i) => (
              <Reveal key={b.id} delay={i * 0.08}>
                <li className="grid gap-3 border-b border-ink/15 py-7 sm:grid-cols-[5rem_1fr_auto] sm:items-start sm:gap-6">
                  <span className="num font-display text-[2.6rem] leading-none text-ink/25">0{i + 1}</span>
                  <div>
                    <p className="text-lg font-semibold">{b.name}</p>
                    {b.verified ? (
                      <p className="mt-1.5 flex items-start gap-2 text-sm leading-relaxed text-ink-mute"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" />{b.address}</p>
                    ) : (
                      <p className="mt-1.5 text-sm text-ink-faint">Хаягийг удахгүй нэмнэ. Утсаар лавлана уу.</p>
                    )}
                  </div>
                  {b.verified ? (
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Гандангийн хойд автобусны буудал, Улаанбаатар')}`} target="_blank" rel="noreferrer" className="text-sm font-semibold link-u-on sm:pt-1.5">Газрын зураг</a>
                  ) : <span className="text-xs text-ink-faint sm:pt-2">Тодруулж байна</span>}
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function ServiceInfo() {
  const s = useStore((x) => x.db.settings);
  return (
    <section className="py-20 lg:py-28" aria-label="Хүргэлт, солилт, төлбөр">
      <div className="shell"><div className="grid gap-px bg-line lg:grid-cols-3">
        <Reveal className="bg-ivory pb-10 lg:pb-0 lg:pr-10">
          <Truck className="h-6 w-6 text-gold-deep" strokeWidth={1.3} />
          <h3 className="display mt-5 text-[1.9rem]">Хүргэлт</h3>
          <DeliveryNow className="mt-5" />
          <ul className="mt-5 space-y-2 text-sm text-ink-mute">
            <li className="flex justify-between gap-4 border-b border-line pb-2"><span>Улаанбаатар хот</span><span className="num font-semibold text-ink">{tug(s.delivery.ubFee)}</span></li>
            <li className="flex justify-between gap-4 border-b border-line pb-2"><span>Салбараас очиж авах</span><span className="font-semibold text-ink">Үнэгүй</span></li>
            <li className="flex justify-between gap-4"><span>Орон нутаг</span><span className="font-semibold text-ink">Тодруулна</span></li>
          </ul>
          <ArrowLink href={href({ name: 'help', section: 'delivery' })} className="mt-6">Хүргэлтийн нөхцөл</ArrowLink>
        </Reveal>
        <Reveal delay={0.08} className="bg-ivory py-10 lg:px-10 lg:py-0">
          <RefreshCcw className="h-6 w-6 text-gold-deep" strokeWidth={1.3} />
          <h3 className="display mt-5 text-[1.9rem]">Хэмжээ солих</h3>
          <p className="mt-5 text-md leading-relaxed text-ink-mute">Хэмжээ таарахгүй бол солиулах боломжтой. Солих нөхцөл, хугацааг ажилтнаас утсаар эсвэл Messenger-ээр лавлана уу.</p>
          <p className="mt-4 text-sm text-ink-mute">Эргэлзэж байвал захиалахаасаа өмнө <a href={href({ name: 'help', section: 'exchange' })} className="font-semibold text-ink link-u-on">хэмжээний хүснэгт</a>-ээ шалгаарай.</p>
        </Reveal>
        <Reveal delay={0.16} className="bg-ivory pt-10 lg:pl-10 lg:pt-0">
          <ShieldCheck className="h-6 w-6 text-gold-deep" strokeWidth={1.3} />
          <h3 className="display mt-5 text-[1.9rem]">Төлбөр</h3>
          <p className="mt-5 text-md leading-relaxed text-ink-mute">Дансаар шилжүүлэх эсвэл бэлнээр. Төлбөрийн мэдээллийг зөвхөн ажилтан захиалгыг баталгаажуулсны дараа өгнө.</p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
            <span className="border border-line-strong px-3 py-1.5">Дансаар шилжүүлэх</span>
            <span className="border border-line-strong px-3 py-1.5">Бэлэн мөнгө</span>
          </div>
        </Reveal>
      </div></div>
    </section>
  );
}

function ConsultBand() {
  const c = useStore((s) => s.db.settings.contact);
  return (
    <section className="bg-gold-wash" aria-labelledby="consult-h">
      <div className="shell grid gap-8 py-16 lg:grid-cols-12 lg:items-center lg:py-20">
        <div className="lg:col-span-7">
          <MaskedLines lines={[<span key="c" id="consult-h">Хэмжээгээ эргэлзэж байна уу?</span>]} className="display text-[2.2rem] sm:text-[3rem]" />
          <Reveal delay={0.1}><p className="mt-4 max-w-lg text-md text-ink-mute">Ажилтан хөлийн урт, өмсдөг хэмжээг тань асуугаад тохирох загварыг санал болгоно. Facebook хуудсаар эсвэл утсаар холбогдоорой.</p></Reveal>
        </div>
        <Reveal delay={0.15} className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
          <a href={c.messengerUrl} target="_blank" rel="noreferrer" className="inline-flex h-14 items-center justify-center gap-2.5 bg-ink px-7 text-sm font-semibold text-ivory transition-colors hover:bg-ink-soft"><MessageCircle className="h-4 w-4" /> Messenger-ээр бичих</a>
          <a href={`tel:+976${c.phone}`} className="inline-flex h-14 items-center justify-center gap-2.5 border border-ink px-7 text-sm font-semibold transition-colors hover:bg-ink hover:text-ivory"><Phone className="h-4 w-4" /> <span className="num">{phoneFmt(c.phone)}</span></a>
        </Reveal>
      </div>
    </section>
  );
}
