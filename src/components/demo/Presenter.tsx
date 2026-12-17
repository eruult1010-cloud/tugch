import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Presentation, RotateCcw, X, Monitor, Smartphone } from 'lucide-react';
import { useStore } from '@/data/store';
import { useUI } from '@/data/ui';
import { ROLE_LABEL } from '@/data/permissions';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Overlay';
import { useRoute, href } from '@/lib/router';
import { cn } from '@/lib/format';
import { EASE } from '@/lib/motion';

/** Presenter mode: a guided script for the client meeting, plus role switch and reset. */
const current0 = () => (typeof location !== 'undefined' ? location.hash.replace('#', '') || 'home' : 'home');

export function Presenter() {
  const { presenterOpen: open, setPresenter } = useUI();
  const route = useRoute();
  const db = useStore((s) => s.db);
  const client = useStore((s) => s.client);
  const setStaff = useStore((s) => s.setActiveStaff);
  const reset = useStore((s) => s.resetDemo);
  const [confirm, setConfirm] = useState(false);

  const mine = db.orders.filter((o) => client.myOrders.includes(o.number));
  const latest = mine[0];
  const latestHash = latest ? `admin-order-${latest.number}` : 'admin-orders';
  // Stage A.2 — the 2-minute owner demo.
  const steps = [
    { t: 'Нүүр хуудас', d: 'Хар-цагаан-алтлаг брэнд, итгэлийн мэдээлэл', h: 'home', done: false },
    { t: 'Гутал, хэмжээ сонгох', d: 'Бордо: 39 дууссан (идэвхгүй) · 37 зөвхөн Салбар 2, 3-т', h: 'p-bow-heels', done: mine.length > 0 },
    { t: 'Үнэгүй хүсэлт илгээх', d: '“Хүсэлт хүлээн авлаа…” гэж харагдана', h: 'p-bow-heels', done: mine.length > 0 },
    { t: 'Самбар: 3 салбарын үлдэгдэл', d: 'Хэмжээ × салбарын жишээ үлдэгдэл', h: latestHash, done: !!latest && latest.status !== 'new' },
    { t: 'Батлах эсвэл өөр санал болгох', d: 'Нэг нүд дарж батлах / өөр хэмжээ, салбар', h: latestHash, done: !!latest && latest.status !== 'new' },
    { t: 'Хэрэглэгчийн хуудас шинэчлэгдэнэ', d: 'Батлагдсан эсвэл санал — зөвшөөрөх', h: latest ? `order-${latest.number}` : 'track', done: !!latest && ['confirmed', 'cancelled', 'shipped', 'ready', 'completed'].includes(latest.status) },
    { t: 'Анхны төлөвт оруулах', d: 'Доорх товчоор 1 секундэд', h: current0(), done: false },
  ];
  const current = location.hash.replace('#', '') || 'home';
  const inAdmin = route.name === 'admin';

  return (
    <>
      <motion.button
        onClick={() => setPresenter(!open)}
        className={cn('fixed right-0 top-[64%] z-[60] hidden flex-col items-center lg:flex gap-1.5 rounded-l-sm py-2.5 pl-1.5 pr-1 text-[10px] font-semibold shadow-float transition-colors [writing-mode:vertical-rl]', inAdmin ? 'bg-gold text-ink hover:bg-[#c7a964]' : 'bg-ink text-ivory hover:bg-ink-soft')}
        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.2, duration: 0.6, ease: EASE }}
        aria-expanded={open} aria-label="Үзүүлэх горим"
      >
        <Presentation className="h-3.5 w-3.5 rotate-90" /> Демо
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }} transition={{ duration: 0.35, ease: EASE }}
            className="fixed bottom-4 left-4 right-4 top-auto z-[61] flex max-h-[min(86dvh,720px)] flex-col overflow-hidden rounded-sm bg-white text-ink shadow-float sm:left-auto sm:right-10 sm:w-[380px]"
            aria-label="Үзүүлэх горим"
          >
            <div className="flex items-start justify-between border-b border-line px-5 py-4">
              <div>
                <p className="text-md font-semibold">Үзүүлэх горим</p>
                <p className="text-xs text-ink-mute">Stage A.2 · 2 минутын дараалал</p>
              </div>
              <button onClick={() => setPresenter(false)} className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full hover:bg-ink/5" aria-label="Хаах"><X className="h-4 w-4" /></button>
            </div>
            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
              <ol className="px-2 py-2">
                {steps.map((s, i) => (
                  <li key={i}>
                    <a href={`#${s.h}`} onClick={() => { if (window.innerWidth < 640) setPresenter(false); }} className={cn('grid grid-cols-[1.75rem_1fr] gap-2 rounded-xs px-3 py-2.5 transition-colors hover:bg-ivory', current === s.h && 'bg-ivory')}>
                      <span className={cn('num mt-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold', s.done ? 'bg-ok text-white' : 'border border-line-strong text-ink-mute')}>{s.done ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}</span>
                      <span><span className="block text-sm font-semibold leading-snug">{s.t}</span><span className="block text-xs text-ink-mute">{s.d}</span></span>
                    </a>
                  </li>
                ))}
              </ol>
              <div className="border-t border-line px-5 py-4">
                <p className="mb-2 text-xs font-semibold text-ink-mute">Демо ажилтан (жинхэнэ нэвтрэлт биш)</p>
                <div className="grid grid-cols-1 gap-1">
                  {db.staff.map((s) => (
                    <button key={s.id} onClick={() => setStaff(s.id)} className={cn('flex items-center justify-between rounded-xs px-3 py-2 text-left text-sm transition-colors', client.activeStaffId === s.id ? 'bg-ink text-ivory' : 'hover:bg-ivory')}>
                      <span>{s.name}</span><span className={cn('text-xs', client.activeStaffId === s.id ? 'text-gold' : 'text-ink-mute')}>{ROLE_LABEL[s.role]}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2 border-t border-line px-5 py-4 text-xs text-ink-mute">
                <p className="flex gap-2"><Monitor className="h-3.5 w-3.5 shrink-0" />Дэлгүүр, самбарыг хоёр табаар зэрэг нээвэл өөрчлөлт шууд тусна.</p>
                <p className="flex gap-2"><Smartphone className="h-3.5 w-3.5 shrink-0" />Өгөгдөл зөвхөн энэ хөтөч дээр хадгалагдана — өөр төхөөрөмжтэй синк хийгдэхгүй.</p>
              </div>
            </div>
            <div className="flex gap-2 border-t border-line p-4">
              <a href={inAdmin ? href({ name: 'home' }) : href({ name: 'admin', page: 'overview' })} className="flex h-10 flex-1 items-center justify-center border border-ink text-xs font-semibold hover:bg-ink hover:text-ivory">{inAdmin ? 'Дэлгүүр рүү' : 'Ажилтны самбар'}</a>
              <Button size="sm" variant="danger" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => setConfirm(true)}>Анхны төлөв</Button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <Modal open={confirm} onClose={() => setConfirm(false)} size="sm" title="Демог анхны төлөвт оруулах уу?"
        footer={<><Button variant="ghost" onClick={() => setConfirm(false)}>Болих</Button><Button onClick={() => { reset(); setConfirm(false); }}>Тийм, шинэчлэх</Button></>}>
        <p className="text-sm leading-relaxed text-ink-mute">Таны үүсгэсэн туршилтын захиалга, бараа, үлдэгдлийн өөрчлөлт, сагс устаж, жишээ өгөгдөл шинээр үүснэ. Уулзалтын өмнө ашиглана уу.</p>
      </Modal>
    </>
  );
}
