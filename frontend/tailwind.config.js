/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#f0f4fa',
          100: '#dce5f2',
          200: '#b9cae5',
          300: '#8da8d4',
          400: '#5b82bf',
          500: '#3561a3',
          600: '#254a83',
          700: '#1c3763',
          800: '#112240',
          900: '#0b162c',
          950: '#070f1f',
        },
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(11, 22, 44, 0.06), 0 8px 24px -12px rgba(11, 22, 44, 0.08)',
        'card-hover': '0 4px 12px rgba(11, 22, 44, 0.08), 0 16px 32px -12px rgba(37, 99, 235, 0.14)',
      },
    },
  },
  plugins: [],
};
