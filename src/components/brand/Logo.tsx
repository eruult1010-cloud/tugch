import { cn } from '@/lib/format';

/**
 * TUGCH mark — a refined typographic interpretation of the store's gold "Т" monogram
 * (the circle, the letter, the heel). Replace with the official vector logo when supplied;
 * every usage goes through this component.
 */
export function Monogram({ className, tone = 'gold' }: { className?: string; tone?: 'gold' | 'ink' | 'ivory' }) {
  const c = tone === 'gold' ? '#B89957' : tone === 'ink' ? '#171717' : '#F7F5F0';
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden fill="none">
      <circle cx="20" cy="20" r="18.6" stroke={c} strokeWidth="1.1" />
      <path d="M10.6 11.4h18.8" stroke={c} strokeWidth="1.8" strokeLinecap="square" />
      <path d="M10.6 11.4v1.9M29.4 11.4v1.9" stroke={c} strokeWidth="1.1" />
      <path d="M20 11.6v12.2c0 2.9 1.7 4.5 5.2 4.9 1.9.2 3.4.9 4.2 2.1" stroke={c} strokeWidth="1.8" />
      <path d="M24.8 28.7l-.9 4.4" stroke={c} strokeWidth="1.3" strokeLinecap="round" />
      <path d="M16.6 32.2h7" stroke={c} strokeWidth="1" />
    </svg>
  );
}

export function Logo({ className, tone = 'ink', compact }: { className?: string; tone?: 'ink' | 'ivory'; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Monogram className="h-9 w-9 shrink-0" tone="gold" />
      <span className="flex flex-col leading-none">
        <span className={cn('font-display text-[1.45rem] font-medium tracking-[0.16em]', tone === 'ink' ? 'text-ink' : 'text-ivory')} style={{ fontVariationSettings: "'wdth' 100" }}>
          ТУГЧ
        </span>
        {!compact && (
          <span className={cn('mt-1 text-[0.5rem] font-semibold tracking-[0.34em]', tone === 'ink' ? 'text-ink-mute' : 'text-ivory/60')}>
            ГУТЛЫН ИХ ДЭЛГҮҮР
          </span>
        )}
      </span>
    </span>
  );
}
