/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(${name}) / <alpha-value>)`

module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
    './styles/**/*.css',
  ],
  theme: {
    extend: {
      fontFamily: {
        // UI and body text. Inter is loaded in app/layout.tsx via next/font.
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        // Headings only (page and room titles).
        serif: ['Georgia', 'Times New Roman', 'serif'],
        // Logo wordmark only.
        handwriting: ['var(--font-caveat)', 'cursive'],
      },
      // One type scale for the whole site. Small sizes stop at 12px (text-xs);
      // large sizes are fluid so a heading is never huge on a phone or tiny on desktop.
      // Roles: caption=xs, UI/body-small=sm, body=base, lead=lg/xl,
      // card/section title=2xl, page title=3xl/4xl, hero=5xl/6xl.
      fontSize: {
        xs: ['0.75rem', { lineHeight: '1rem' }],
        sm: ['0.875rem', { lineHeight: '1.25rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.75rem' }],
        xl: ['1.25rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.5rem', { lineHeight: '2rem', letterSpacing: '-0.01em' }],
        '3xl': ['clamp(1.5rem, 1.25rem + 1vw, 1.875rem)', { lineHeight: '1.2', letterSpacing: '-0.015em' }],
        '4xl': ['clamp(1.75rem, 1.4rem + 1.5vw, 2.25rem)', { lineHeight: '1.15', letterSpacing: '-0.02em' }],
        '5xl': ['clamp(2rem, 1.5rem + 2.2vw, 3rem)', { lineHeight: '1.1', letterSpacing: '-0.025em' }],
        '6xl': ['clamp(2.25rem, 1.6rem + 2.8vw, 3.5rem)', { lineHeight: '1.05', letterSpacing: '-0.03em' }],
        '7xl': ['clamp(2.5rem, 1.7rem + 3.4vw, 4rem)', { lineHeight: '1.05', letterSpacing: '-0.03em' }],
        '8xl': ['clamp(2.75rem, 1.8rem + 4vw, 4.5rem)', { lineHeight: '1', letterSpacing: '-0.035em' }],
      },
      // Backgrounds only, so text-black on white buttons and black image fades stay black
      backgroundColor: {
        black: v('--surface'),
        gray: { 900: v('--raised'), 950: v('--surface') },
      },
      textColor: {
        gray: { 400: v('--muted'), 500: v('--faint') },
      },
      colors: {
        // 3-colour system: (1) neutral ink surfaces, (2) white text, (3) one accent.
        ink: {
          DEFAULT: v('--surface'),
          raised: v('--raised'),
          field: v('--field'),
          line: v('--line'),
          'line-strong': v('--line-strong'),
        },
        accent: {
          DEFAULT: v('--accent'), // focus rings, active states, saving indicator
          soft: 'rgb(var(--accent) / 0.14)',
        },
        // Every existing blue-* class now resolves to the one accent family,
        // so links and primary actions share a single blue.
        blue: {
          50: '#eef2ff',
          100: '#dde5ff',
          200: '#c3d0ff',
          300: '#a5b8ff',
          400: v('--accent'),
          500: v('--accent'),
          600: '#4f73ee',
          700: '#3f5fd1',
          800: '#324aa3',
          900: '#27397d',
          950: '#182352',
        },
        dark: {
          bg: '#000000',
          surface: '#0a0a0a',
          border: '#1a1a1a',
          text: '#ffffff',
          'text-muted': '#a0a0a0',
        },
      },
    },
  },
  plugins: [],
}
