import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '1.5rem', screens: { '2xl': '1240px' } },
    extend: {
      colors: {
        brand: { DEFAULT: '#FF1493', hover: '#E60083', light: '#FFE4F1', soft: '#FFF0F7', ink: '#B0005B' },
        surface: '#F8F8F8',
        cream: '#FBF8F3',
        sand: '#F4EEE2',
        ink: '#171717',
        muted: '#737373',
        body: '#525252',
        line: '#EEEEEE',
        footer: '#141414',
        success: '#16A34A',
        warning: '#F59E0B',
        error: '#DC2626',
      },
      fontFamily: {
        sans: ['var(--font-nunito)', 'system-ui', 'sans-serif'],
      },
      borderRadius: { '4xl': '2rem' },
      boxShadow: {
        card: '0 16px 40px rgba(23,23,23,.08)',
        float: '0 20px 50px rgba(23,23,23,.10)',
      },
    },
  },
  plugins: [],
};

export default config;
