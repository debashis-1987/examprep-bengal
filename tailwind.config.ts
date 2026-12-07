import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef1ff",
          100: "#dfe4ff",
          200: "#c4ccff",
          300: "#a0aaff",
          400: "#7b7dfb",
          500: "#6355f1",
          600: "#5137e5",
          700: "#4529ca",
          800: "#3924a3",
          900: "#312381",
        },
        ink: {
          50: "#f6f7f9",
          100: "#eceef2",
          200: "#d5dae3",
          300: "#b1bacb",
          // 400/500 darkened to meet WCAG AA (4.5:1) on white and ink-50.
          400: "#626f88",
          500: "#636f8a",
          600: "#525f7a",
          700: "#434e64",
          800: "#3a4354",
          900: "#1c2233",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
        bn: ["var(--font-noto-bengali)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,0.04), 0 1px 3px rgba(16,24,40,0.06)",
        lift: "0 12px 32px -12px rgba(28,34,51,0.24)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
