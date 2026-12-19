/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        obsidian: '#07070B',
        panel: {
          DEFAULT: '#0F0F16',
          glass: 'rgba(18, 18, 28, 0.72)',
          input: '#0B0B12',
        },
        ink: {
          DEFAULT: '#F8FAFC',
          secondary: '#94A3B8',
          subtle: '#CBD5E1',
        },
        accent: {
          violet: '#7C3AED',
          indigo: '#6366F1',
          soft: '#A78BFA',
          bright: '#C4B5FD',
        },
      },
      borderRadius: {
        card: '12px',
        bento: '16px',
      },
      boxShadow: {
        bento: 'inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 16px 40px -18px rgba(0, 0, 0, 0.85)',
        glow: '0 0 28px -4px rgba(124, 58, 237, 0.55)',
        frame: 'inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 28px 80px -20px rgba(124, 58, 237, 0.25)',
      },
    },
  },
  plugins: [],
};
