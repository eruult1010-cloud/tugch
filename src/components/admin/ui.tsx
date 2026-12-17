import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import type { Order } from '@/data/types';
import { STATUS_LABEL } from '@/data/domain/orders';
import { useCan } from '@/data/store';
import type { Permission } from '@/data/permissions';
import { cn } from '@/lib/format';
import { EASE } from '@/lib/motion';

export function PageHeader({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
      <div className="min-w-0">
        <h1 className="font-display text-[1.9rem] leading-tight tracking-tight sm:text-[2.3rem]">{title}</h1>
        {sub && <p className="mt-1 text-sm text-ink-mute">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, action, children, className, pad = true, note }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean; note?: ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className={cn('border border-line bg-white', className)}>
      {(title || action) && (
        <div className="flex min-h-[52px] items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5">
          <div className="min-w-0"><h2 className="text-sm font-semibold">{title}</h2>{note && <p className="text-xs text-ink-mute">{note}</p>}</div>
          {action}
        </div>
      )}
      <div className={pad ? 'p-4 sm:p-5' : ''}>{children}</div>
    </motion.section>
  );
}

export const DemoTag = ({ className }: { className?: string }) => (
  <span className={cn('inline-flex h-5 items-center border border-dashed border-gold-deep/60 px-1.5 text-[10px] font-semibold text-gold-deep', className)}>Демо өгөгдөл</span>
);

const STATUS_TONE: Record<Order['status'], string> = {
  new: 'bg-gold-wash text-gold-deep border-gold/40',
  proposed: 'bg-warn-wash text-warn border-warn/30',
  confirmed: 'bg-info-wash text-info border-info/20',
  shipped: 'bg-ivory-deep text-ink border-line-strong',
  ready: 'bg-ivory-deep text-ink border-line-strong',
  completed: 'bg-ok-wash text-ok border-ok/20',
  cancelled: 'bg-err-wash text-err border-err/20',
};

export function StatusBadge({ status }: { status: Order['status'] }) {
  return <span className={cn('inline-flex h-6 items-center whitespace-nowrap rounded-xs border px-2 text-[11px] font-semibold', STATUS_TONE[status])}>{status === 'new' && <span className="mr-1.5 h-1.5 w-1.5 animate-pulse rounded-full bg-gold" />}{STATUS_LABEL[status]}</span>;
}

export function PayBadge({ order }: { order: Order }) {
  if (order.status === 'cancelled') return <span className="text-xs text-ink-faint">—</span>;
  return order.paymentStatus === 'verified'
    ? <span className="inline-flex h-6 items-center whitespace-nowrap rounded-xs border border-ok/20 bg-ok-wash px-2 text-[11px] font-semibold text-ok">Төлөгдсөн</span>
    : <span className="inline-flex h-6 items-center whitespace-nowrap rounded-xs border border-line-strong px-2 text-[11px] font-semibold text-ink-mute">Төлөгдөөгүй</span>;
}

export function Stat({ label, value, hint, tone, onClick }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'gold' | 'warn' | 'ok'; onClick?: () => void }) {
  const C = onClick ? 'button' : 'div';
  return (
    <C onClick={onClick} className={cn('group flex flex-col border border-line bg-white p-4 text-left transition-colors sm:p-5', onClick && 'hover:border-ink-faint')}>
      <span className="text-xs text-ink-mute">{label}</span>
      <span className={cn('num mt-2 font-display text-[1.9rem] leading-none tracking-tight sm:text-[2.2rem]', tone === 'gold' && 'text-gold-deep', tone === 'warn' && 'text-warn', tone === 'ok' && 'text-ok')}>{value}</span>
      {hint && <span className="mt-2 text-xs text-ink-mute">{hint}</span>}
    </C>
  );
}

export function Empty({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      {icon && <div className="text-ink-faint">{icon}</div>}
      <p className="mt-3 font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-ink-mute">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Renders children when allowed; otherwise a quiet lock with the reason. */
export function Guard({ p, children, inline }: { p: Permission; children: ReactNode; inline?: boolean }) {
  const ok = useCan(p);
  if (ok) return <>{children}</>;
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs text-ink-faint', !inline && 'h-10')} title="Зөвхөн админ эрхтэй ажилтан">
      <Lock className="h-3.5 w-3.5" /> Админ эрх шаардлагатай
    </span>
  );
}

export function Seg<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { v: T; label: ReactNode; count?: number }[]; className?: string }) {
  return (
    <div className={cn('hscroll gap-1 border-b border-line', className)} role="tablist">
      {options.map((o) => (
        <button key={o.v} role="tab" aria-selected={value === o.v} onClick={() => onChange(o.v)}
          className={cn('relative flex h-11 shrink-0 items-center gap-2 px-3 text-sm transition-colors', value === o.v ? 'font-semibold text-ink' : 'text-ink-mute hover:text-ink')}>
          {o.label}
          {o.count !== undefined && <span className={cn('num rounded-full px-1.5 text-[10px] font-bold leading-4', value === o.v ? 'bg-ink text-ivory' : 'bg-ivory-deep text-ink-mute')}>{o.count}</span>}
          {value === o.v && <motion.span layoutId="seg-line" className="absolute inset-x-2 -bottom-px h-0.5 bg-ink" transition={{ duration: 0.4, ease: EASE }} />}
        </button>
      ))}
    </div>
  );
}

/** Coverage bar for "share of sizes in stock" — the client's publishing rule of thumb. */
export function Coverage({ value, min }: { value: number; min: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="flex items-center gap-2" title={`Хэмжээний бүрдэл ${pct}%`}>
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-ivory-deep">
        <motion.div className={cn('h-full rounded-full', value >= min ? 'bg-ok' : value > 0 ? 'bg-warn' : 'bg-err')} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: EASE }} />
      </div>
      <span className={cn('num text-xs', value < min && 'text-warn')}>{pct}%</span>
    </div>
  );
}
