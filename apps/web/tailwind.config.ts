import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '1.5rem', screens: { '2xl': '1240px' } },
    extend: {
      colors: {
        brand: { DEFAULT: '#FF1493', hover: '#E60083', light: '#FFE4F1', soft: '#FFF0F7', ink: '#B0005B' },
        surface: '#F8F8F8',
        // Warm neutrals from the reference design: page background, section bands, card wells
        cream: '#FFFCF8',
        sand: '#F6F0E7',
        dune: '#EDE4D6',
        ink: '#171717',
        muted: '#737373',
        body: '#525252',
        line: '#EEEEEE',
        footer: '#231815',
        success: '#16A34A',
        warning: '#F59E0B',
        error: '#DC2626',
      },
      fontFamily: {
        sans: ['var(--font-outfit)', 'system-ui', 'sans-serif'],
      },
      // The reference uses medium-weight geometric headings, so the heaviest utilities render lighter.
      fontWeight: { bold: '600', extrabold: '600', black: '700' },
      // Tight corners, as in the reference: cards ~8px, buttons and inputs ~6px.
      borderRadius: { lg: '0.375rem', xl: '0.4rem', '2xl': '0.5rem', '3xl': '0.75rem', '4xl': '1rem' },
      boxShadow: {
        card: '0 10px 30px rgba(35,24,21,.07)',
        soft: '0 2px 10px rgba(35,24,21,.05)',
        float: '0 20px 50px rgba(35,24,21,.10)',
      },
    },
  },
  plugins: [],
};

export default config;
