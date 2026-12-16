/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#080808',
          secondary: '#111111',
          card: '#171717',
          elevated: '#1E1E1E',
        },
        accent: {
          DEFAULT: '#FFD600',
          secondary: '#F5C400',
          muted: 'rgba(255, 214, 0, 0.14)',
        },
        border: {
          DEFAULT: '#292929',
          subtle: '#1F1F1F',
          strong: '#3A3A3A',
        },
        text: {
          primary: '#F5F5F5',
          secondary: '#A1A1AA',
          muted: '#71717A',
        },
        status: {
          success: '#22C55E',
          warning: '#F59E0B',
          error: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'glow-yellow': '0 0 32px -6px rgba(255, 214, 0, 0.28)',
        'card-depth': '0 12px 32px -12px rgba(0, 0, 0, 0.8), inset 0 1px 0 0 rgba(255, 255, 255, 0.04)',
      },
    },
  },
  plugins: [],
};
