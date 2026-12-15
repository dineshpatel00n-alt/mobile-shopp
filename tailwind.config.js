/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        sage: {
          50: '#F4F7F5',
          100: '#E9F0EB',
          200: '#DCE6DF',
          300: '#A3C9A8',
          400: '#5F8D76',
          500: '#4A7C59',
          600: '#3A6247',
          700: '#2A4736',
          800: '#1A2C22',
          900: '#0D1412',
          950: '#080F0D',
        },
        night: {
          bg: '#0D1412',
          surface: '#151F1C',
          elevated: '#1C2A25',
          border: 'rgba(124, 196, 160, 0.16)',
          primary: '#7CC4A0',
          text: '#EDF3F0',
          muted: '#8FA89C',
        },
        warn: {
          light: '#D99B4E',
          dark: '#E8B26E',
        },
        danger: {
          light: '#D96B6B',
          dark: '#E58A8A',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Sora"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      borderRadius: {
        xl: '1rem',
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(26, 38, 33, 0.12)',
        'glass-dark': '0 8px 32px rgba(0, 0, 0, 0.45)',
        glow: '0 0 40px rgba(124, 196, 160, 0.35)',
        'glow-soft': '0 0 24px rgba(74, 124, 89, 0.25)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-glow': {
          '0%, 100%': { filter: 'drop-shadow(0 0 8px rgba(124,196,160,0.4))' },
          '50%': { filter: 'drop-shadow(0 0 28px rgba(124,196,160,0.9))' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        shimmer: 'shimmer 2.2s linear infinite',
        'fade-up': 'fade-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        'pulse-glow': 'pulse-glow 2.4s ease-in-out infinite',
        'float-slow': 'float-slow 5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
