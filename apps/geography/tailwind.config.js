/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F8FAFC',
        grid: '#E2E8F0',
        cardline: '#E2E8F0',
        ink: '#0F172A',
        sub: '#64748B',
        primary: '#059669',
        primaryhover: '#047857',
        accent: '#059669',
        correct: '#059669',
        wrong: '#E11D48',
      },
      fontFamily: {
        sans: ['"Inter"', '"Noto Sans JP"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        card: '16px',
      },
    },
  },
  plugins: [],
};
