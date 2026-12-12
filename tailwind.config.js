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
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          50: '#f0fdf4',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          dark: '#052e16',
        },
        earth: {
          50: '#fdfbf7',
          100: '#f8f4ed',
          500: '#b45309',
          800: '#78350f',
          900: '#451a03',
        }
      },
      fontSize: {
        'touch': ['1.125rem', { lineHeight: '1.75rem' }]
      },
      minHeight: {
        'touch': '48px'
      },
      minWidth: {
        'touch': '48px'
      }
    },
  },
  plugins: [],
}
