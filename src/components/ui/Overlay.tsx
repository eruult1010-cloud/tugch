import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { EASE, EASE_IN_OUT } from '@/lib/motion';
import { cn } from '@/lib/format';

let locks = 0;
function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    locks++;
    const sw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (sw > 0) document.body.style.paddingRight = `${sw}px`;
    return () => {
      locks--;
      if (!locks) { document.body.style.overflow = ''; document.body.style.paddingRight = ''; }
    };
  }, [active]);
}

function useEscape(active: boolean, onClose: () => void) {
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [active, onClose]);
}

/** Moves focus into the panel on open and back to the trigger on close. */
function useFocusReturn(open: boolean, panel: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const id = requestAnimationFrame(() => {
      const el = panel.current?.querySelector<HTMLElement>('[data-autofocus], button, a[href], input, select, textarea');
      el?.focus({ preventScroll: true });
    });
    return () => { cancelAnimationFrame(id); prev?.focus?.({ preventScroll: true }); };
  }, [open, panel]);
}

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  side?: 'right' | 'left' | 'bottom';
  title?: ReactNode;
  label: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
  tone?: 'ivory' | 'white';
}

export function Drawer({ open, onClose, side = 'right', title, label, children, footer, width = 'sm:w-[440px]', tone = 'ivory' }: DrawerProps) {
  const panel = useRef<HTMLDivElement>(null);
  useScrollLock(open);
  useEscape(open, onClose);
  useFocusReturn(open, panel);
  const from = side === 'right' ? { x: '100%' } : side === 'left' ? { x: '-100%' } : { y: '100%' };
  const to = side === 'bottom' ? { y: 0 } : { x: 0 };
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]" role="presentation">
          <motion.div
            className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
            onClick={onClose}
          />
          <motion.div
            ref={panel}
            role="dialog" aria-modal="true" aria-label={label}
            initial={from} animate={{ ...to, transition: { duration: 0.55, ease: EASE } }} exit={{ ...from, transition: { duration: 0.35, ease: EASE_IN_OUT } }}
            className={cn(
              'absolute flex flex-col shadow-drawer',
              tone === 'ivory' ? 'bg-ivory' : 'bg-white',
              side === 'right' && cn('inset-y-0 right-0 w-full', width),
              side === 'left' && cn('inset-y-0 left-0 w-full', width),
              side === 'bottom' && 'inset-x-0 bottom-0 max-h-[92dvh] rounded-t-md',
            )}
          >
            {title !== undefined && (
              <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5 sm:px-6">
                <div className="text-md font-semibold">{title}</div>
                <button onClick={onClose} aria-label="Хаах" className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors hover:bg-ink/5">
                  <X className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </div>
            )}
            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
            {footer && <div className="shrink-0 border-t border-line bg-inherit px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  description?: ReactNode;
}

export function Modal({ open, onClose, title, children, footer, size = 'md', description }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null);
  useScrollLock(open);
  useEscape(open, onClose);
  useFocusReturn(open, panel);
  const w = size === 'sm' ? 'max-w-md' : size === 'lg' ? 'max-w-3xl' : 'max-w-xl';
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={panel} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}
            initial={{ opacity: 0, y: 28, scale: 0.985 }} animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.45, ease: EASE } }} exit={{ opacity: 0, y: 16, transition: { duration: 0.2 } }}
            className={cn('relative flex max-h-[92dvh] w-full flex-col rounded-t-md bg-white shadow-float sm:rounded-sm', w)}
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-semibold leading-snug">{title}</h2>
                {description && <p className="mt-1 text-sm text-ink-mute">{description}</p>}
              </div>
              <button onClick={onClose} aria-label="Хаах" className="-mr-2 -mt-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-ink/5">
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>
            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
            {footer && <div className="flex flex-col-reverse gap-2 border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:justify-end sm:px-6">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
