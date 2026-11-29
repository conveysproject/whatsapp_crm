import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: "#081B33",
          royal: "#0B3B78",
          cobalt: "#1D4ED8",
          sky: "#0EA5E9",
        },
      },
      fontFamily: {
        sans: ["var(--font-conveys)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(8, 27, 51, 0.04), 0 12px 32px -12px rgba(8, 27, 51, 0.1)",
        elevated: "0 24px 60px -15px rgba(8, 27, 51, 0.18)",
      },
    },
  },
  plugins: [],
};

export default config;
