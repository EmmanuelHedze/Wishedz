/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html"
  ],
  theme: {
    extend: {
      fontFamily: {
        'heading': ['Space Grotesk', 'sans-serif'],
        'body': ['Outfit', 'sans-serif'],
        'mono': ['JetBrains Mono', 'monospace'],
      },
      colors: {
        background: '#05050A',
        surface: '#12121A',
        'surface-highlight': '#1E1E2E',
        primary: {
          DEFAULT: '#7000FF',
          glow: 'rgba(112, 0, 255, 0.5)',
        },
        secondary: {
          DEFAULT: '#00E0FF',
          glow: 'rgba(0, 224, 255, 0.5)',
        },
        accent: {
          DEFAULT: '#FF0099',
          glow: 'rgba(255, 0, 153, 0.5)',
        },
        success: '#00FF94',
        foreground: '#FFFFFF',
        muted: {
          DEFAULT: '#1E1E2E',
          foreground: '#A1A1AA',
        },
        border: 'rgba(255, 255, 255, 0.1)',
        card: {
          DEFAULT: '#12121A',
          foreground: '#FFFFFF',
        },
        popover: {
          DEFAULT: '#12121A',
          foreground: '#FFFFFF',
        },
        destructive: {
          DEFAULT: '#FF4444',
          foreground: '#FFFFFF',
        },
        ring: '#7000FF',
        input: 'rgba(255, 255, 255, 0.1)',
      },
      borderRadius: {
        lg: '0.75rem',
        md: '0.5rem',
        sm: '0.25rem',
      },
      boxShadow: {
        'glow-sm': '0 0 15px rgba(112, 0, 255, 0.3)',
        'glow-md': '0 0 30px rgba(112, 0, 255, 0.5)',
        'glow-lg': '0 0 50px rgba(112, 0, 255, 0.6)',
        'glow-cyan': '0 0 30px rgba(0, 224, 255, 0.5)',
        'glow-pink': '0 0 30px rgba(255, 0, 153, 0.5)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 30px rgba(112, 0, 255, 0.4)' },
          '50%': { boxShadow: '0 0 60px rgba(112, 0, 255, 0.8)' },
        },
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'float': 'float 3s ease-in-out infinite',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
