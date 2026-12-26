/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        agri: {
          50: '#f2f8f5',
          100: '#e1f0ea',
          200: '#c5e2d6',
          300: '#9bcebb',
          400: '#6bb49c',
          500: '#479880',
          600: '#347a66',
          700: '#2b6253',
          800: '#254f44',
          900: '#1b4332', // Primary Brand Forest Green
          950: '#0e261d',
        },
        soil: {
          50: '#faf6f0',
          100: '#f3ece0',
          200: '#e6d7c0',
          300: '#d4bd9b',
          400: '#bf9e74',
          500: '#a98254',
          600: '#934b00', // Terracotta soil accent
          700: '#7a3c02',
          800: '#633207',
          900: '#522b0a',
        },
        cream: {
          50: '#ffffff',
          100: '#fbfbfa', // Background
          200: '#f4f3ee',
          300: '#eceae2',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        devanagari: ['"Noto Sans Devanagari"', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
