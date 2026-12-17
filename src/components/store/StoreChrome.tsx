import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Heart, Menu, MessageCircle, Phone, Search, ShoppingBag, X, ArrowUpRight, PackageSearch, MapPin, Presentation } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { IconButton } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Overlay';
import { useCart, useStore } from '@/data/store';
import { useUI } from '@/data/ui';
import { href, useRoute, type Route } from '@/lib/router';
import { cn, phoneFmt } from '@/lib/format';
import { EASE } from '@/lib/motion';

export const NAV: { label: string; to: Route; match: (r: Route) => boolean }[] = [
  { label: 'Шинэ', to: { name: 'shop', collection: 'new' }, match: (r) => r.name === 'shop' && r.collection === 'new' },
  { label: 'Эмэгтэй', to: { name: 'shop', collection: 'women' }, match: (r) => r.name === 'shop' && r.collection === 'women' },
  { label: 'Эрэгтэй', to: { name: 'shop', collection: 'men' }, match: (r) => r.name === 'shop' && r.collection === 'men' },
  { label: 'Хүүхэд', to: { name: 'shop', collection: 'kids' }, match: (r) => r.name === 'shop' && r.collection === 'kids' },
  { label: 'Спорт', to: { name: 'shop', collection: 'sport' }, match: (r) => r.name === 'shop' && r.collection === 'sport' },
  { label: 'Өвөл', to: { name: 'shop', collection: 'seasonal' }, match: (r) => r.name === 'shop' && r.collection === 'seasonal' },
];

export function DemoRibbon() {
  const dismissed = useStore((s) => s.client.demoBannerDismissed);
  const dismiss = useStore((s) => s.dismissDemoBanner);
  if (dismissed) return null;
  return (
    <div className="relative bg-gold-wash text-ink">
      <div className="shell flex min-h-[32px] items-center justify-center gap-2 py-1.5 pr-10 text-center text-xs leading-snug">
        <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
        <span><b className="font-semibold">Үзүүлэн хувилбар.</b><span className="sm:hidden"> Жишээ бараа · бодит төлбөргүй</span><span className="hidden sm:inline"> Жишээ бараа, түр зураг, туршилтын захиалга — бодит төлбөр авахгүй, мэдээлэл хадгалахгүй.</span></span>
      </div>
      <button onClick={dismiss} aria-label="Демо мэдэгдлийг хаах" className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-ink-mute hover:text-ink">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function AnnouncementBar() {
  const { enabled, messages } = useStore((s) => s.db.settings.announcement);
  const list = messages.filter(Boolean);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  // Reduced motion: no auto-rotating ticker; the first message stays put.
  const reduce = useReducedMotion();
  useEffect(() => {
    if (paused || reduce || list.length < 2) return;
    const id = setInterval(() => setI((x) => (x + 1) % list.length), 4800);
    return () => clearInterval(id);
  }, [paused, reduce, list.length]);
  if (!enabled || !list.length) return null;
  const msg = list[i % list.length];
  return (
    <div className="bg-ink text-ivory" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="shell relative flex h-9 items-center justify-center overflow-hidden text-[0.6875rem] tracking-[0.02em] sm:text-[0.75rem]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={msg} initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1, transition: { duration: 0.5, ease: EASE } }} exit={{ y: -14, opacity: 0, transition: { duration: 0.3 } }} className="truncate text-center">
            {msg}
          </motion.p>
        </AnimatePresence>
        {list.length > 1 && (
          <div className="absolute right-5 hidden items-center gap-1.5 sm:flex lg:right-12" aria-hidden>
            {list.map((_, k) => <span key={k} className={cn('h-[3px] rounded-full transition-all duration-500', k === i % list.length ? 'w-4 bg-gold' : 'w-1.5 bg-ivory/30')} />)}
          </div>
        )}
      </div>
    </div>
  );
}

export function Header() {
  const route = useRoute();
  const { count } = useCart();
  const wish = useStore((s) => s.client.wishlist.length);
  const openCart = useStore((s) => s.setCartOpen);
  const { setSearch, setMenu } = useUI();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const last = useRef(0);
  const el = useRef<HTMLElement>(null);
  // Publish the visible header height so sticky toolbars can sit just below it.
  useEffect(() => {
    document.documentElement.style.setProperty('--hdr', hidden ? '0px' : `${el.current?.offsetHeight ?? 64}px`);
  }, [hidden]);
  useEffect(() => {
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      setHidden(y > 160 && y > last.current + 4);
      if (y < last.current - 4 || y < 160) setHidden(false);
      last.current = y;
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <motion.header
      ref={el}
      animate={{ y: hidden ? '-100%' : '0%' }}
      transition={{ duration: 0.45, ease: EASE }}
      className={cn('sticky top-0 z-50 border-b transition-[background-color,border-color] duration-500', scrolled ? 'border-line bg-ivory/90 backdrop-blur-md' : 'border-transparent bg-ivory')}
    >
      <div className="shell grid h-16 grid-cols-[1fr_auto_1fr] items-center lg:h-[76px] lg:grid-cols-[auto_1fr_auto] lg:gap-10">
        <div className="flex items-center lg:hidden">
          <IconButton label="Цэс нээх" onClick={() => setMenu(true)} className="-ml-2.5"><Menu className="h-5 w-5" strokeWidth={1.5} /></IconButton>
          <IconButton label="Хайх" onClick={() => setSearch(true)} className="sm:hidden"><Search className="h-5 w-5" strokeWidth={1.5} /></IconButton>
        </div>
        <a href={href({ name: 'home' })} aria-label="ТУГЧ — Нүүр хуудас" className="justify-self-center lg:justify-self-start">
          <Logo />
        </a>
        <nav className="hidden items-center justify-center gap-1 lg:flex" aria-label="Үндсэн цэс">
          {NAV.map((n) => {
            const active = n.match(route);
            return (
              <a key={n.label} href={href(n.to)} className={cn('relative px-3.5 py-2 text-[0.875rem] font-medium transition-colors duration-300', active ? 'text-ink' : 'text-ink-mute hover:text-ink')}>
                {n.label}
                {active && <motion.span layoutId="nav-underline" className="absolute inset-x-3.5 -bottom-0.5 h-px bg-ink" transition={{ duration: 0.5, ease: EASE }} />}
              </a>
            );
          })}
          <span className="mx-2 h-4 w-px bg-line-strong" aria-hidden />
          <a href={href({ name: 'stores' })} className={cn('px-3.5 py-2 text-[0.875rem] font-medium transition-colors', route.name === 'stores' ? 'text-ink' : 'text-ink-mute hover:text-ink')}>Салбарууд</a>
        </nav>
        <div className="flex items-center justify-end">
          <IconButton label="Хайх" onClick={() => setSearch(true)} className="hidden sm:inline-flex"><Search className="h-5 w-5" strokeWidth={1.5} /></IconButton>
          <a href={href({ name: 'wishlist' })} aria-label="Хүслийн жагсаалт" className="relative hidden h-11 w-11 items-center justify-center rounded-full hover:bg-ink/5 sm:inline-flex">
            <Heart className="h-5 w-5" strokeWidth={1.5} />
            {wish > 0 && <span className="num absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">{wish}</span>}
          </a>
          <IconButton label="Сагс" onClick={() => openCart(true)} badge={count} className="-mr-2.5"><ShoppingBag className="h-5 w-5" strokeWidth={1.5} /></IconButton>
        </div>
      </div>
    </motion.header>
  );
}

export function MobileMenu() {
  const { menuOpen, setMenu, setPresenter } = useUI();
  const phone = useStore((s) => s.db.settings.contact);
  const wish = useStore((s) => s.client.wishlist.length);
  const close = () => setMenu(false);
  useEffect(() => { const h = () => setMenu(false); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h); }, [setMenu]);
  return (
    <Drawer open={menuOpen} onClose={close} side="left" label="Үндсэн цэс" width="sm:w-[420px]">
      <div className="flex min-h-full flex-col">
        <div className="flex h-16 items-center justify-between px-5">
          <Logo compact />
          <button onClick={close} aria-label="Цэс хаах" className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-ink/5"><X className="h-5 w-5" strokeWidth={1.5} /></button>
        </div>
        <motion.nav className="px-5 pt-4" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.15 } } }} aria-label="Ангилал">
          {[...NAV, { label: 'Бүх гутал', to: { name: 'shop', collection: 'all' } as Route, match: () => false }].map((n) => (
            <motion.a key={n.label} href={href(n.to)} variants={{ hidden: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease: EASE } } }}
              className="flex items-center justify-between border-b border-line py-3.5 font-display text-[1.75rem] leading-none tracking-tight">
              {n.label}
              <ArrowUpRight className="h-4 w-4 text-ink-faint" strokeWidth={1.5} />
            </motion.a>
          ))}
        </motion.nav>
        <div className="mt-6 grid grid-cols-2 gap-px bg-line px-0 text-sm">
          <a href={href({ name: 'wishlist' })} className="flex items-center gap-2.5 bg-ivory px-5 py-4"><Heart className="h-4 w-4" strokeWidth={1.5} />Хүслийн жагсаалт {wish > 0 && <span className="num text-ink-mute">({wish})</span>}</a>
          <a href={href({ name: 'track' })} className="flex items-center gap-2.5 bg-ivory px-5 py-4"><PackageSearch className="h-4 w-4" strokeWidth={1.5} />Захиалга шалгах</a>
          <a href={href({ name: 'stores' })} className="flex items-center gap-2.5 bg-ivory px-5 py-4"><MapPin className="h-4 w-4" strokeWidth={1.5} />Салбарууд</a>
          <a href={href({ name: 'help' })} className="flex items-center gap-2.5 bg-ivory px-5 py-4"><span className="flex h-4 w-4 items-center justify-center rounded-full border border-current text-[9px] font-bold">?</span>Тусламж</a>
        </div>
        {/* On phones the presenter lives here instead of a floating tab that would cover buttons. */}
        <button onClick={() => { setMenu(false); setTimeout(() => setPresenter(true), 250); }} className="mx-5 mt-4 flex min-h-[48px] items-center justify-center gap-2 border border-dashed border-gold-deep/60 text-sm font-semibold text-gold-deep lg:hidden">
          <Presentation className="h-4 w-4" />Демо удирдлага · анхны төлөв
        </button>
        <div className="mt-auto space-y-3 bg-ink px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-ivory">
          <p className="text-xs text-ivory/60">Асуух зүйл байвал</p>
          <a href={`tel:+976${phone.phone}`} className="flex items-center gap-3 text-lg font-semibold"><Phone className="h-4 w-4 text-gold" />{phoneFmt(phone.phone)}</a>
          <a href={phone.messengerUrl} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-sm text-ivory/85"><MessageCircle className="h-4 w-4 text-gold" />Messenger-ээр бичих</a>
        </div>
      </div>
    </Drawer>
  );
}
