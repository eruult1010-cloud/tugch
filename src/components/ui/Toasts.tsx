import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, Info, X } from 'lucide-react';
import { useStore } from '@/data/store';
import { EASE } from '@/lib/motion';
import { cn } from '@/lib/format';

export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[90] flex flex-col items-center gap-2 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-end sm:px-6 sm:pb-6" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id} layout
            initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE } }} exit={{ opacity: 0, y: 10, transition: { duration: 0.2 } }}
            className="pointer-events-auto flex w-full max-w-[400px] items-start gap-3 rounded-sm bg-ink px-4 py-3.5 text-ivory shadow-float"
            role={t.kind === 'error' ? 'alert' : 'status'}
          >
            <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full', t.kind === 'success' && 'bg-gold text-ink', t.kind === 'error' && 'bg-err text-white', t.kind === 'info' && 'bg-ivory/15')}>
              {t.kind === 'success' ? <Check className="h-3 w-3" strokeWidth={3} /> : t.kind === 'error' ? <AlertCircle className="h-3 w-3" strokeWidth={3} /> : <Info className="h-3 w-3" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{t.title}</p>
              {t.body && <p className="mt-0.5 text-sm leading-snug text-ivory/70">{t.body}</p>}
              {t.link && <a href={`#${t.link.hash}`} onClick={() => dismiss(t.id)} className="mt-1.5 inline-block text-sm font-semibold text-gold link-u-on">{t.link.label}</a>}
            </div>
            <button onClick={() => dismiss(t.id)} aria-label="Хаах" className="-m-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ivory/60 hover:text-ivory">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
