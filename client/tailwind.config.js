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
        navy: '#123047',
        surface: '#F7F8F5',
        action: {
          DEFAULT: '#1769AA',
          hover: '#125488',
        },
        ink: {
          DEFAULT: '#123047',
          muted: '#475569',
        },
        border: {
          subtle: '#CBD5E1',
          strong: '#64748B',
        },
        status: {
          openBg: '#FEE2E2',
          openText: '#991B1B',
          openBorder: '#B91C1C',
          progressBg: '#FEF3C7',
          progressText: '#123047',
          progressBorder: '#D97706',
          resolvedBg: '#DCFCE7',
          resolvedText: '#166534',
          resolvedBorder: '#15803D',
        },
      },
      borderRadius: {
        card: '8px',
      },
    },
  },
  plugins: [],
};
