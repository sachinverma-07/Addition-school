/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#142B4A',
          50: '#EEF2F7',
          100: '#D5DFEC',
          700: '#1C3B63',
          800: '#142B4A',
          900: '#0E1F36',
        },
        royal: {
          DEFAULT: '#2563A6',
          50: '#EFF6FF',
          100: '#DBEAFE',
          600: '#2563A6',
          700: '#1D4F87',
        },
        teal: {
          DEFAULT: '#16A6A0',
          50: '#E8F8F7',
          100: '#C5EEEC',
          600: '#16A6A0',
          700: '#118580',
        },
        canvas: '#F3F6FA',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(20, 43, 74, 0.06), 0 1px 2px rgba(20, 43, 74, 0.04)',
        elevated: '0 10px 25px -5px rgba(20, 43, 74, 0.08), 0 8px 10px -6px rgba(20, 43, 74, 0.04)',
      },
    },
  },
  plugins: [],
};
