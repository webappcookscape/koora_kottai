/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#1F3D2B',
          light: '#2D543D',
          dark: '#152A1D',
          muted: '#3A5A46',
        },
        earth: {
          DEFAULT: '#5C4033',
          light: '#7A5848',
          dark: '#3D2920',
        },
        cream: {
          DEFAULT: '#FAF7F0',
          dark: '#F0E9DA',
        },
        beige: {
          DEFAULT: '#E8DFCC',
          dark: '#D6C9AF',
        },
        gold: {
          DEFAULT: '#C9A45C',
          light: '#DEC184',
          dark: '#A4823E',
        },
        ink: '#24201B',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 12px 40px -12px rgba(31, 61, 43, 0.14)',
        card: '0 4px 20px -6px rgba(36, 32, 27, 0.08)',
      },
    },
  },
  plugins: [],
};
