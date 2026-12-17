import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { Check, Heart, MessageCircle, RefreshCcw, Ruler, ShieldCheck, Store, ArrowRight } from 'lucide-react';
import { useDB, usePublished, useStore } from '@/data/store';
import { availableBySize, availableFor, avail, cell, vkey, productAvailability } from '@/data/domain/inventory';
import { COLLECTION_LABEL, TYPE_LABEL } from '@/data/domain/catalog';
import { Gallery, viewsFor } from '@/components/store/Gallery';
import { hasPhoto } from '@/components/ui/Media';
import { SizeGuide } from '@/components/store/SizeGuide';
import { ProductCard } from '@/components/store/ProductCard';
import { DeliveryNow } from '@/components/store/Trust';
import { RequestForm, useMediaQuery } from '@/components/store/RequestForm';
import { Drawer } from '@/components/ui/Overlay';
import { Rail, Reveal } from '@/components/store/Editorial';
import { Button } from '@/components/ui/Button';
import { Accordion, QtyStepper } from '@/components/ui/Form';
import { href, navigate } from '@/lib/router';
import { cn, tug } from '@/lib/format';
import { EASE } from '@/lib/motion';

export default function ProductPage({ slug }: { slug: string }) {
  const db = useDB();
  const product = db.products.find((p) => p.slug === slug);
  const published = usePublished();

  if (!product || product.status !== 'published') {
    return (
      <div className="shell flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
        <p className="text-sm text-gold-deep">{product ? 'Түр нуусан бараа' : 'Олдсонгүй'}</p>
        <h1 className="display mt-3 text-[2.6rem]">Энэ бараа одоогоор худалдаанд байхгүй</h1>
        <p className="mt-3 max-w-md text-ink-mute">Загвар шинэчлэгдэж эсвэл түр нуугдсан байж магадгүй. Ижил төстэй загваруудыг үзнэ үү, эсвэл Messenger-ээр асуугаарай.</p>
        <Button className="mt-8" onClick={() => navigate({ name: 'shop', collection: 'all' })}>Бүх гутал үзэх</Button>
      </div>
    );
  }
  return <ProductView key={product.id} productId={product.id} related={published.filter((p) => p.id !== product.id && p.collections.some((c) => product.collections.includes(c))).slice(0, 8)} />;
}

function ProductView({ productId, related }: { productId: string; related: ReturnType<typeof usePublished> }) {
  const db = useDB();
  const product = db.products.find((p) => p.id === productId)!;
  const contact = useStore((s) => s.db.settings.contact);
  const wished = useStore((s) => s.client.wishlist.includes(product.id));
  const toggleWish = useStore((s) => s.toggleWishlist);
  const addToCart = useStore((s) => s.addToCart);
  const openCart = useStore((s) => s.setCartOpen);

  const availability = useMemo(() => productAvailability(db, product), [db, product]);
  const firstInStock = product.colors.find((c) => availability.byColor[c.id] > 0) ?? product.colors[0];
  const [colorId, setColorId] = useState(firstInStock.id);
  const color = product.colors.find((c) => c.id === colorId) ?? product.colors[0];
  const bySize = useMemo(() => availableBySize(db, product, color.id), [db, product, color.id]);
  const [size, setSize] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [guide, setGuide] = useState(false);
  const [added, setAdded] = useState(false);
  const [nudge, setNudge] = useState(0);
  const ctaRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef<HTMLFieldSetElement>(null);
  const ctaVisible = useInView(ctaRef, { margin: '0px 0px -40px 0px' });

  // Keep selection valid as stock changes (e.g. admin edits in another tab).
  const left = size ? bySize[size] ?? 0 : 0;
  useEffect(() => { if (size && left === 0) setSize(null); if (qty > Math.max(1, left)) setQty(Math.max(1, left)); }, [size, left, qty]);

  const views = useMemo(() => viewsFor(color.images, product.name), [color.images, product.name]);
  const key = size ? vkey(product.id, color.id, size) : null;
  const branchStock = key ? db.branches.map((b) => ({ b, n: avail(cell(db, key, b.id)) })) : [];

  const requireSize = () => {
    if (size) return true;
    sizeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setNudge((n) => n + 1);
    return false;
  };
  const onAdd = () => {
    if (!requireSize()) return;
    if (addToCart({ productId: product.id, colorId: color.id, size: size!, qty })) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
      setTimeout(() => openCart(true), 350);
    }
  };
  // Stage A.2: the primary path is a free request, checked by staff before anything is reserved.
  const [requestOpen, setRequestOpen] = useState(false);
  const wide = useMediaQuery('(min-width: 640px)');
  const onRequest = () => {
    if (!requireSize()) return;
    if (availableFor(db, key!) < qty) return;
    setRequestOpen(true);
  };

  const primaryCollection = product.collections[0];

  return (
    <div className="pb-24 lg:pb-0">
      <div className="shell pt-5 lg:pt-8">
        <nav aria-label="Байршил" className="flex flex-wrap items-center gap-2 text-xs text-ink-mute">
          <a href={href({ name: 'home' })} className="hover:text-ink">Нүүр</a><span>/</span>
          <a href={href({ name: 'shop', collection: primaryCollection })} className="hover:text-ink">{COLLECTION_LABEL[primaryCollection]}</a><span>/</span>
          <span className="truncate text-ink">{product.name}</span>
        </nav>
      </div>

      <div className="shell mt-5 grid gap-8 lg:mt-8 lg:grid-cols-12 lg:gap-12 xl:gap-16">
        <div className="lg:col-span-7">
          <div className="lg:sticky lg:transition-[top] lg:duration-[450ms]" style={{ top: 'calc(var(--hdr, 0px) + 24px)' }}>
            <Gallery views={views} code={product.code} resetKey={color.id} />
            <p className="mt-3 text-xs text-ink-faint">{hasPhoto(color.images[0]) ? 'Зураг: ТУГЧ (тайрсан, бага нягтралтай). Нэр нь зургийн тайлбар; код, үнэ, хэмжээ, үлдэгдэл — демо жишээ.' : 'Эх зураг дутуу — түр дүрслэл. Нэр, код, үнэ, хэмжээ, үлдэгдэл — демо жишээ.'}</p>
          </div>
        </div>

        <div className="lg:col-span-5">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
            <div className="flex items-center justify-between gap-4 text-sm text-ink-mute">
              <span>{TYPE_LABEL[product.type]}{product.isNew && <span className="text-gold-deep"> · Шинэ</span>}</span>
              <span className="num text-xs">{product.code}</span>
            </div>
            <h1 className="display mt-3 text-[2.2rem] sm:text-[2.8rem]">{product.name}</h1>
            <motion.p key={product.price} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="num mt-4 text-2xl font-semibold">{tug(product.price)}</motion.p>
            <p className="mt-1 text-xs text-ink-mute">Жишээ үнэ · онлайн болон дэлгүүрийн үнэ ижил байдаг</p>
          </motion.div>

          {/* Colour */}
          <fieldset className="mt-8">
            <legend className="mb-3 flex w-full justify-between text-sm"><span className="font-semibold">Өнгө</span><span className="text-ink-mute">{color.name}</span></legend>
            <div className="flex flex-wrap gap-3">
              {product.colors.map((c) => {
                const out = (availability.byColor[c.id] ?? 0) === 0;
                const on = c.id === color.id;
                return (
                  <button key={c.id} type="button" disabled={out} onClick={() => { setColorId(c.id); if (size && (availableBySize(db, product, c.id)[size] ?? 0) === 0) setSize(null); }}
                    aria-pressed={on} aria-label={`${c.name}${out ? ' — дууссан' : ''}`} title={out ? `${c.name} — дууссан` : c.name}
                    className={cn('group relative flex items-center gap-2.5 border py-2 pl-2 pr-3.5 text-sm transition-colors duration-300', on ? 'border-ink bg-white' : 'border-line-strong hover:border-ink-faint', out && 'cursor-not-allowed opacity-45')}>
                    <span className="relative h-7 w-7 rounded-full border border-black/10" style={{ background: c.hex }}>
                      {out && <span className="absolute left-1/2 top-1/2 h-px w-9 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-ink/70" />}
                    </span>
                    <span className={on ? 'font-semibold' : ''}>{c.name}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Size */}
          <fieldset ref={sizeRef} className="mt-8 scroll-mt-32">
            <legend className="mb-3 flex w-full items-center justify-between text-sm">
              <span className="font-semibold">Хэмжээ <span className="font-normal text-ink-mute">(EU · жишээ)</span></span>
              <button type="button" onClick={() => setGuide(true)} className="-my-3 inline-flex min-h-[44px] items-center gap-1.5 text-ink-mute underline-offset-4 hover:text-ink hover:underline"><Ruler className="h-4 w-4" strokeWidth={1.5} />Хэмжээний хүснэгт</button>
            </legend>
            <motion.div key={nudge} animate={nudge ? { x: [0, -8, 8, -5, 5, 0] } : {}} transition={{ duration: 0.45 }} className="grid grid-cols-4 gap-2 xs:grid-cols-5">
              {product.sizes.map((s) => {
                const n = bySize[s] ?? 0;
                const on = size === s;
                return (
                  <button key={s} type="button" disabled={n === 0} onClick={() => { setSize(s); setQty(1); }} aria-pressed={on} aria-label={`Хэмжээ ${s}${n === 0 ? ' — дууссан' : n <= 2 ? ` — ${n} үлдсэн` : ''}`}
                    className={cn('num relative flex h-12 flex-col items-center justify-center border text-[0.9375rem] font-medium transition-[background-color,border-color,color] duration-200',
                      on ? 'border-ink bg-ink text-ivory' : n === 0 ? 'cursor-not-allowed border-line bg-transparent text-ink-faint' : 'border-line-strong bg-white hover:border-ink')}>
                    <span className={n === 0 ? 'line-through decoration-ink-faint' : ''}>{s}</span>
                    {n > 0 && n <= 2 && <span className={cn('absolute bottom-1 text-[9px] font-semibold leading-none', on ? 'text-gold' : 'text-warn')}>{n} үлдсэн</span>}
                  </button>
                );
              })}
            </motion.div>
            <AnimatePresence>
              {nudge > 0 && !size && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-2 text-sm text-err">Хэмжээгээ сонгоно уу.</motion.p>}
            </AnimatePresence>
          </fieldset>

          {/* Variant availability per branch */}
          <AnimatePresence initial={false}>
            {size && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE }} className="overflow-hidden">
                <div className="mt-6 border-l-2 border-gold bg-white/70 px-4 py-3.5">
                  <p className="flex items-center gap-2 text-sm font-semibold"><Store className="h-4 w-4 text-gold-deep" strokeWidth={1.6} />{color.name} · {size} — нийт <span className="num">{left}</span> ширхэг бэлэн <span className="font-normal text-ink-mute">(жишээ үлдэгдэл)</span></p>
                  <ul className="mt-2 grid gap-1 text-xs text-ink-mute sm:grid-cols-3">
                    {branchStock.map(({ b, n }) => (
                      <li key={b.id} className="flex items-center gap-1.5">
                        <span className={cn('h-1.5 w-1.5 rounded-full', n > 2 ? 'bg-ok' : n > 0 ? 'bg-warn' : 'bg-line-strong')} />
                        {b.name}: {n > 0 ? <span className="num text-ink">{n}</span> : 'байхгүй'}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Purchase */}
          <div ref={ctaRef} className="mt-8 space-y-3">
            <div className="flex gap-3">
              <QtyStepper value={qty} max={Math.max(1, left)} onChange={setQty} />
              <Button size="lg" className="flex-1 px-4" onClick={onRequest} disabled={availability.total === 0}>{availability.total === 0 ? 'Түр дууссан' : 'Үнэгүй хүсэлт илгээх'}</Button>
              <button onClick={() => toggleWish(product.id)} aria-pressed={wished} aria-label={wished ? 'Хүслийн жагсаалтаас хасах' : 'Хүслийн жагсаалтад нэмэх'}
                className={cn('hidden h-14 w-14 shrink-0 items-center justify-center border transition-colors xs:flex', wished ? 'border-ink bg-white' : 'border-line-strong hover:border-ink')}>
                <motion.span animate={wished ? { scale: [1, 1.35, 1] } : {}} transition={{ duration: 0.4 }}><Heart className={cn('h-5 w-5', wished && 'fill-ink')} strokeWidth={1.5} /></motion.span>
              </button>
            </div>
            <Button size="lg" variant="secondary" block onClick={onAdd} disabled={availability.total === 0}>
              <AnimatePresence mode="wait" initial={false}>
                {added ? (
                  <motion.span key="ok" className="inline-flex items-center gap-2" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}><Check className="h-4 w-4" strokeWidth={3} />Сагсанд нэмэгдлээ</motion.span>
                ) : (
                  <motion.span key="add" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}>Сагсанд нэмэх</motion.span>
                )}
              </AnimatePresence>
            </Button>
            <p className="text-center text-xs text-ink-mute">Төлбөр төлөхгүй — ажилтан үлдэгдлийг шалгаад баталгаажуулна.</p>
          </div>

          <div className="mt-8 space-y-4 border-y border-line py-6">
            <DeliveryNow />
            <p className="flex items-start gap-3 text-sm"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" /><span><b className="font-semibold">Эхлээд баталгаажуулна, дараа нь төлнө.</b> <span className="text-ink-mute">Захиалга илгээхэд төлбөр шаардахгүй — ажилтан үлдэгдлийг шалгаад тантай холбогдоно.</span></span></p>
            <p className="flex items-start gap-3 text-sm"><RefreshCcw className="mt-0.5 h-4 w-4 shrink-0 text-gold-deep" /><span><b className="font-semibold">Хэмжээ солих боломжтой.</b> <span className="text-ink-mute">Нөхцөлийг ажилтнаас лавлана уу.</span></span></p>
            <a href={contact.messengerUrl} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 bg-ink px-4 py-3.5 text-sm text-ivory transition-colors hover:bg-ink-soft">
              <span className="flex items-center gap-3"><MessageCircle className="h-4 w-4 text-gold" />Хэмжээ, загварын талаар Messenger-ээр асуух</span>
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <div className="mt-4">
            <Accordion defaultOpen="desc" items={[
              { id: 'desc', title: 'Тайлбар', body: <><p>{product.description}</p><ul className="mt-3 space-y-1.5">{product.features.map((f) => <li key={f} className="flex gap-2"><span className="mt-2.5 h-px w-3 shrink-0 bg-gold" />{f}</li>)}</ul><p className="mt-4 text-xs text-ink-faint">Жишээ барааны тайлбар. Бодит материалын мэдээллийг эзэмшигч баталгаажуулна.</p></> },
              { id: 'delivery', title: 'Хүргэлт', body: <p>Улаанбаатар хотод гэрээт хүргэлтийн компаниар {tug(db.settings.delivery.ubFee)}. {db.settings.delivery.cutoffHour}:00 цагаас өмнө баталгаажсан захиалгыг өдөрт нь хүргэх боломжтой, хойш нь ихэвчлэн дараагийн өдөр. Орон нутагт хүргэнэ — төлбөрийг ажилтан тодруулна. Салбараас өөрөө очиж авч болно.</p> },
              { id: 'exchange', title: 'Хэмжээ солих', body: <p>Хэмжээ таарахгүй бол солиулах боломжтой. Солих нөхцөл, хугацааг ажилтнаас лавлана уу. <a href={href({ name: 'help', section: 'exchange' })} className="font-semibold text-ink link-u-on">Дэлгэрэнгүй</a></p> },
              { id: 'pay', title: 'Төлбөр', body: <p>Дансаар шилжүүлэх эсвэл бэлнээр. Төлбөрийн мэдээллийг ажилтан захиалгыг баталгаажуулсны дараа өгнө.</p> },
            ]} />
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="shell mt-24 lg:mt-32" aria-labelledby="rel-h">
          <Reveal><h2 id="rel-h" className="display text-[2.2rem] sm:text-[2.8rem]">Танд таалагдаж магадгүй</h2></Reveal>
          <Rail label="Төстэй бараа" className="mt-6 lg:-mt-6">{related.map((p) => <ProductCard key={p.id} product={p} />)}</Rail>
        </section>
      )}
      <div className="h-24 lg:h-32" />

      <SizeGuide open={guide} onClose={() => setGuide(false)} sizes={product.sizes} highlight={size} />

      <Drawer open={requestOpen} onClose={() => setRequestOpen(false)} side={wide ? 'right' : 'bottom'} label="Үнэгүй хүсэлт" title="Үнэгүй хүсэлт" width="sm:w-[480px]">
        {size && <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-6"><RequestForm lines={[{ productId: product.id, colorId: color.id, size, qty }]} onSent={() => setRequestOpen(false)} /></div>}
      </Drawer>

      {/* Sticky mobile purchase controls */}
      <AnimatePresence>
        {!ctaVisible && (
          <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.4, ease: EASE }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ivory/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-ink-mute">{color.name} · {size ? `Хэмжээ ${size}` : 'Хэмжээ сонгоогүй'}</p>
                <p className="num text-md font-semibold">{tug(product.price * qty)}</p>
              </div>
              <Button onClick={onRequest} disabled={availability.total === 0} className="min-w-[150px]">{size ? 'Хүсэлт илгээх' : 'Хэмжээ сонгох'}</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
