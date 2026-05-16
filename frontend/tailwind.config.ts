import type { Config } from 'tailwindcss'

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Light mode
        light: {
          sidebar: '#f9fafb',
          'sidebar-hover': '#f3f4f6',
          'sidebar-active': '#e5e7eb',
          surface: '#ffffff',
          'surface-elevated': '#f9fafb',
          'text-primary': '#111827',
          'text-secondary': '#6b7280',
          'text-muted': '#9ca3af',
          accent: '#10a37f',
        },
        // Dark mode
        dark: {
          sidebar: '#171717',
          'sidebar-hover': '#212121',
          'sidebar-active': '#2f2f2f',
          surface: '#1a1a1a',
          'surface-elevated': '#2a2a2a',
          'text-primary': '#ececec',
          'text-secondary': '#b4b4b4',
          'text-muted': '#8e8e8e',
          accent: '#10a37f',
        },
      },
    },
  },
  plugins: [],
} satisfies Config

