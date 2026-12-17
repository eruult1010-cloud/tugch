import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/format';

type Variant = 'primary' | 'secondary' | 'ghost' | 'gold' | 'light' | 'danger' | 'quiet';
type Size = 'sm' | 'md' | 'lg';

const V: Record<Variant, string> = {
  primary: 'bg-ink text-ivory hover:bg-ink-soft disabled:bg-ink/30',
  secondary: 'border border-ink text-ink bg-transparent hover:bg-ink hover:text-ivory disabled:border-line-strong disabled:text-ink-faint disabled:hover:bg-transparent',
  ghost: 'text-ink hover:bg-ink/5 disabled:text-ink-faint',
  gold: 'bg-gold text-ink hover:bg-[#c7a964] disabled:opacity-40',
  light: 'bg-ivory text-ink hover:bg-white disabled:opacity-50',
  danger: 'border border-err/40 text-err hover:bg-err hover:text-white disabled:opacity-40',
  quiet: 'bg-white text-ink border border-line hover:border-ink-faint disabled:text-ink-faint',
};
const S: Record<Size, string> = {
  sm: 'h-10 px-4 text-sm gap-2',
  md: 'h-12 px-6 text-sm gap-2.5',
  lg: 'h-14 px-8 text-[0.9375rem] gap-3',
};

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
  block?: boolean;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon, iconRight, block, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type={type}
      whileTap={disabled || loading ? undefined : { scale: 0.975 }}
      transition={{ duration: 0.15 }}
      disabled={disabled || loading}
      className={cn(
        'relative inline-flex select-none items-center justify-center whitespace-nowrap rounded-xs font-semibold tracking-[0.01em] transition-colors duration-300 ease-premium disabled:cursor-not-allowed',
        V[variant], S[size], block && 'w-full', className,
      )}
      {...rest}
    >
      <span className={cn('inline-flex items-center gap-[inherit]', loading && 'opacity-0')}>
        {icon}
        {children}
        {iconRight}
      </span>
      {loading && <Loader2 className="absolute h-4 w-4 animate-spin" aria-label="Түр хүлээнэ үү" />}
    </motion.button>
  );
});

export function IconButton({ label, className, children, badge, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; badge?: number }) {
  return (
    <button type="button" aria-label={label} title={label} className={cn('relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors duration-300 hover:bg-ink/5 active:scale-95', className)} {...rest}>
      {children}
      {!!badge && (
        <motion.span
          key={badge}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 22 }}
          className="num absolute right-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold leading-none text-ivory"
        >
          {badge > 99 ? '99+' : badge}
        </motion.span>
      )}
    </button>
  );
}

/** Text link with an animated underline; used for secondary actions in editorial sections. */
export function ArrowLink({ children, className, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a className={cn('group inline-flex items-center gap-2 text-sm font-semibold', className)} {...rest}>
      <span className="link-u-on pb-0.5">{children}</span>
      <svg width="18" height="10" viewBox="0 0 18 10" fill="none" className="transition-transform duration-500 ease-premium group-hover:translate-x-1" aria-hidden>
        <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    </a>
  );
}
