/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef7f6',
          100: '#d5ece9',
          500: '#0f766e',
          600: '#0d635d',
          700: '#115e59',
        },
      },
    },
  },
  plugins: [],
};

export default config;
