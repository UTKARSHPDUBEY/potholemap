/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        canvas: '#F8FAFC',
        navy: '#0F172A',
        surface: {
          DEFAULT: '#F1F5F9',
          card: '#FFFFFF',
          muted: '#E9EFF8',
        },
        action: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          soft: '#EFF6FF',
        },
        cta: {
          DEFAULT: '#C2410C',
          hover: '#9A3412',
          soft: '#FFF7ED',
        },
        ink: {
          DEFAULT: '#0F172A',
          muted: '#475569',
          subtle: '#64748B',
        },
        border: {
          subtle: '#E2E8F0',
          strong: '#94A3B8',
        },
        status: {
          openBg: '#FEF2F2',
          openText: '#991B1B',
          openBorder: '#FECACA',
          openAccent: '#DC2626',
          progressBg: '#FFFBEB',
          progressText: '#92400E',
          progressBorder: '#FDE68A',
          progressAccent: '#D97706',
          resolvedBg: '#ECFDF5',
          resolvedText: '#065F46',
          resolvedBorder: '#A7F3D0',
          resolvedAccent: '#059669',
        },
      },
      borderRadius: {
        card: '14px',
        panel: '18px',
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 8px 24px -6px rgba(15, 23, 42, 0.07)',
        glass: '0 10px 30px -10px rgba(15, 23, 42, 0.16)',
      },
    },
  },
  plugins: [],
};
