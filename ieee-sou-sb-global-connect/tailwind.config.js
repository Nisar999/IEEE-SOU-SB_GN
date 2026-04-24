/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ieee: {
          blue: '#00629B',
          darkBg: '#0A192F',
        },
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0,0,0,0.25)',
      },
      backdropBlur: {
        glass: '14px',
      },
    },
  },
  plugins: [],
}

