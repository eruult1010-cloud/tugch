import type { Transition, Variants } from 'framer-motion';

/** One easing curve across the product: quick start, long soft settle. */
export const EASE = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

export const t = (duration = 0.6, delay = 0): Transition => ({ duration, delay, ease: EASE });

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: (i: number = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.7, delay: i * 0.06, ease: EASE } }),
};

export const stagger = (gap = 0.07, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});

export const item: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } },
};

/** Lines of a headline rise out of a mask. */
export const lineReveal: Variants = {
  hidden: { y: '105%' },
  show: (i: number = 0) => ({ y: '0%', transition: { duration: 0.95, delay: 0.15 + i * 0.09, ease: EASE } }),
};

export const drawerRight: Variants = {
  hidden: { x: '100%' },
  show: { x: 0, transition: { duration: 0.5, ease: EASE } },
  exit: { x: '100%', transition: { duration: 0.35, ease: EASE_IN_OUT } },
};

export const viewportOnce = { once: true, amount: 0.2, margin: '0px 0px -60px 0px' } as const;
