import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/format';
import { EASE } from '@/lib/motion';

export function FieldShell({ label, hint, error, children, id, optional }: { label: ReactNode; hint?: ReactNode; error?: string | null; children: ReactNode; id: string; optional?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-baseline justify-between gap-3 text-sm font-semibold text-ink">
        <span>{label}</span>
        {optional && <span className="text-xs font-normal text-ink-faint">Заавал биш</span>}
      </label>
      {children}
      <AnimatePresence initial={false}>
        {error ? (
          <motion.p key="e" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-1.5 text-sm text-err" role="alert">{error}</motion.p>
        ) : hint ? (
          <p className="mt-1.5 text-xs text-ink-mute">{hint}</p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: ReactNode; error?: string | null; optional?: boolean; small?: boolean; suffix?: ReactNode };
export function Input({ label, hint, error, optional, small, suffix, className, id: idProp, ...rest }: InputProps) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} optional={optional}>
      <div className="relative">
        <input id={id} aria-invalid={!!error} className={cn('field', small && 'field-sm', error && 'field-err', suffix ? 'pr-12' : '', className)} {...rest} />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-sm text-ink-mute">{suffix}</span>}
      </div>
    </FieldShell>
  );
}

export function Textarea({ label, hint, error, optional, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: ReactNode; hint?: ReactNode; error?: string | null; optional?: boolean }) {
  const id = useId();
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} optional={optional}>
      <textarea id={id} className={cn('field h-auto min-h-[96px] py-3 leading-relaxed', className)} {...rest} />
    </FieldShell>
  );
}

export function Select({ label, hint, error, children, small, className, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label?: ReactNode; hint?: ReactNode; error?: string | null; small?: boolean }) {
  const id = useId();
  const control = (
    <div className="relative">
      <select id={id} className={cn('field appearance-none pr-10', small && 'field-sm', className)} {...rest}>{children}</select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" />
    </div>
  );
  return label ? <FieldShell label={label} hint={hint} error={error} id={id}>{control}</FieldShell> : control;
}

export function Checkbox({ checked, onChange, children, className, disabled }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; className?: string; disabled?: boolean }) {
  return (
    <label className={cn('group flex min-h-[40px] cursor-pointer items-center gap-3 text-sm', disabled && 'cursor-not-allowed opacity-50', className)}>
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-xs border transition-colors duration-200 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold-deep', checked ? 'border-ink bg-ink text-ivory' : 'border-line-strong bg-white group-hover:border-ink-faint')}>
        <motion.span initial={false} animate={{ scale: checked ? 1 : 0.4, opacity: checked ? 1 : 0 }} transition={{ duration: 0.2, ease: EASE }}>
          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
        </motion.span>
      </span>
      <span className="leading-snug">{children}</span>
    </label>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
      className={cn('flex min-h-[44px] w-full items-center justify-between gap-4 text-left text-sm', disabled && 'cursor-not-allowed opacity-50')}>
      <span>{label}</span>
      <span className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300', checked ? 'bg-ink' : 'bg-line-strong')}>
        <motion.span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow" animate={{ left: checked ? 22 : 2 }} transition={{ type: 'spring', stiffness: 520, damping: 34 }} />
      </span>
    </button>
  );
}

export function RadioCard({ checked, onSelect, title, meta, children, disabled, name }: { checked: boolean; onSelect: () => void; title: ReactNode; meta?: ReactNode; children?: ReactNode; disabled?: boolean; name: string }) {
  return (
    <label className={cn('relative flex cursor-pointer gap-4 border p-4 transition-colors duration-300 sm:p-5', checked ? 'border-ink bg-white' : 'border-line bg-white/60 hover:border-ink-faint', disabled && 'pointer-events-none opacity-45')}>
      <input type="radio" name={name} className="peer sr-only" checked={checked} onChange={onSelect} disabled={disabled} />
      <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold-deep', checked ? 'border-ink' : 'border-line-strong')}>
        <motion.span className="h-2.5 w-2.5 rounded-full bg-ink" initial={false} animate={{ scale: checked ? 1 : 0 }} transition={{ duration: 0.25, ease: EASE }} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <span className="text-md font-semibold">{title}</span>
          {meta && <span className="num text-sm font-semibold">{meta}</span>}
        </span>
        {children && <span className="mt-1 block text-sm text-ink-mute">{children}</span>}
      </span>
    </label>
  );
}

export function QtyStepper({ value, onChange, max = 99, min = 1, small }: { value: number; onChange: (v: number) => void; max?: number; min?: number; small?: boolean }) {
  const h = small ? 'h-9' : 'h-12';
  return (
    <div className={cn('inline-flex items-center border border-line-strong bg-white', h)} role="group" aria-label="Тоо ширхэг">
      <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="Хасах" className={cn('flex items-center justify-center transition-colors hover:bg-ink/5 disabled:opacity-30', small ? 'h-9 w-9' : 'h-12 w-11')}>
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="num w-8 text-center text-sm font-semibold" aria-live="polite">{value}</span>
      <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Нэмэх" className={cn('flex items-center justify-center transition-colors hover:bg-ink/5 disabled:opacity-30', small ? 'h-9 w-9' : 'h-12 w-11')}>
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function Accordion({ items, defaultOpen }: { items: { id: string; title: ReactNode; body: ReactNode }[]; defaultOpen?: string }) {
  const [open, setOpen] = useState<string | null>(defaultOpen ?? null);
  return (
    <div className="border-t border-line">
      {items.map((it) => {
        const isOpen = open === it.id;
        return (
          <div key={it.id} className="border-b border-line">
            <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : it.id)} className="flex min-h-[56px] w-full items-center justify-between gap-6 py-4 text-left text-md font-semibold">
              <span>{it.title}</span>
              <span className="relative h-3 w-3 shrink-0" aria-hidden>
                <span className="absolute left-0 top-1/2 h-px w-3 bg-ink" />
                <motion.span className="absolute left-0 top-1/2 h-px w-3 bg-ink" animate={{ rotate: isOpen ? 0 : 90 }} transition={{ duration: 0.35, ease: EASE }} />
              </span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.45, ease: EASE }} className="overflow-hidden">
                  <div className="pb-5 pr-8 text-base leading-relaxed text-ink-mute">{it.body}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
