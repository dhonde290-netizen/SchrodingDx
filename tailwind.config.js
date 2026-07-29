/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border, 217.2 32.6% 17.5%))",
        input: "hsl(var(--input, 217.2 32.6% 17.5%))",
        ring: "hsl(var(--ring, 224.3 76.3% 48%))",
        background: "var(--bg-color)",
        foreground: "var(--text-main)",
        primary: {
          DEFAULT: "#00E5FF",
          foreground: "#090C15",
        },
        secondary: {
          DEFAULT: "rgba(255, 255, 255, 0.08)",
          foreground: "var(--text-main)",
        },
        destructive: {
          DEFAULT: "#FF3366",
          foreground: "#ffffff",
        },
        muted: {
          DEFAULT: "rgba(255, 255, 255, 0.05)",
          foreground: "var(--text-muted)",
        },
        accent: {
          DEFAULT: "rgba(0, 229, 255, 0.15)",
          foreground: "#00E5FF",
        },
        popover: {
          DEFAULT: "#090C15",
          foreground: "var(--text-main)",
        },
        card: {
          DEFAULT: "var(--panel-bg)",
          foreground: "var(--text-main)",
        },
      },
    },
  },
  plugins: [],
}
