/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef2ff',
          100: '#d9e2fc',
          200: '#b3c5f9',
          300: '#7a9cf5',
          400: '#4a73ef',
          500: '#1a3a8a',
          600: '#0f2b6e',
          700: '#0a1f52',
          800: '#071840',
          900: '#040e2a',
          950: '#020817',
        },
        brand: {
          blue: '#1e40af',
          navy: '#0a1628',
          accent: '#2563eb',
          light: '#3b82f6',
        },
        status: {
          live: '#ef4444',
          upcoming: '#22c55e',
          completed: '#6b7280',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      container: {
        center: true,
        padding: {
          DEFAULT: '1rem',
          sm: '2rem',
          lg: '4rem',
          xl: '5rem',
        },
      },
    },
  },
  plugins: [],
}
