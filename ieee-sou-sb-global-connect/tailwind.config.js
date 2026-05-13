/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        ieee: {
          blue: '#00629B',
          darkBg: '#0A192F',
        },
        futuristic: {
          bg: '#0D1117',
          accent: '#58A6FF',
          text: '#C9D1D9',
        }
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

