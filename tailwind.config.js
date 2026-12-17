/** TUGCH design tokens. Gold is an accent, never a surface. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: { xs: '420px', sm: '640px', md: '768px', lg: '1024px', xl: '1280px', '2xl': '1536px' },
    extend: {
      colors: {
        gold: { DEFAULT: '#B89957', deep: '#8A6E34', soft: '#E8DEC6', wash: '#F3EEE2' },
        ivory: { DEFAULT: '#F7F5F0', deep: '#EFEBE2', dark: '#E6E0D3' },
        ink: { DEFAULT: '#171717', soft: '#2B2A27', mute: '#5E5A52', faint: '#8C877C' },
        line: { DEFAULT: '#E2DDD2', strong: '#CFC8B9', dark: '#33312D' },
        ok: { DEFAULT: '#3E6A4C', wash: '#E7EFE8' },
        warn: { DEFAULT: '#9A6412', wash: '#F6EDDC' },
        err: { DEFAULT: '#9B3A2E', wash: '#F6E6E2' },
        info: { DEFAULT: '#3D5868', wash: '#E5ECEF' },
      },
      fontFamily: {
        display: ['"Noto Serif Display Variable"', '"Noto Serif Display"', 'Georgia', 'serif'],
        sans: ['"Manrope Variable"', 'Manrope', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.02em' }],
        xs: ['0.75rem', { lineHeight: '1.1rem' }],
        sm: ['0.8125rem', { lineHeight: '1.25rem' }],
        base: ['0.9375rem', { lineHeight: '1.6rem' }],
        md: ['1rem', { lineHeight: '1.65rem' }],
        lg: ['1.125rem', { lineHeight: '1.7rem' }],
        xl: ['1.375rem', { lineHeight: '1.9rem' }],
      },
      letterSpacing: { label: '0.14em', tightest: '-0.035em' },
      borderRadius: { none: '0', xs: '2px', sm: '3px', DEFAULT: '4px', md: '6px' },
      maxWidth: { shell: '1440px', prose: '38rem' },
      transitionTimingFunction: { premium: 'cubic-bezier(0.22, 1, 0.36, 1)', soft: 'cubic-bezier(0.4, 0, 0.2, 1)' },
      boxShadow: {
        drawer: '0 0 0 1px rgba(23,23,23,0.04), -24px 0 60px -20px rgba(23,23,23,0.25)',
        float: '0 18px 50px -18px rgba(23,23,23,0.28), 0 0 0 1px rgba(23,23,23,0.05)',
        hair: '0 0 0 1px rgba(23,23,23,0.06)',
      },
      keyframes: {
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
        marquee: { '0%': { transform: 'translateX(0)' }, '100%': { transform: 'translateX(-50%)' } },
      },
      animation: { shimmer: 'shimmer 1.4s linear infinite', marquee: 'marquee 38s linear infinite' },
    },
  },
  plugins: [],
};
