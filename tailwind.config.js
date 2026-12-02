/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: '#ffffff',
          soft: '#f6f7f9',
          dark: '#0b0f17',
          'dark-soft': '#111827',
        },
        ink: {
          DEFAULT: '#0f172a',
          muted: '#64748b',
          dark: '#e5e9f0',
        },
        accent: {
          DEFAULT: '#2563eb',
          soft: '#eff4ff',
          dark: '#3b82f6',
        },
      },
      borderColor: {
        DEFAULT: '#e5e7eb',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
