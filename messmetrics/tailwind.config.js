/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        serif: ['DM Serif Display', 'serif'],
      },
      colors: {
        green: {
          50: '#f0fdf4', 100: '#dcfce7', 500: '#22c55e',
          600: '#2d6a4f', 700: '#245c43', 800: '#1a4731',
        },
        teal: {
          700: '#1b4965', 800: '#163d56',
        }
      },
    },
  },
  plugins: [],
}
