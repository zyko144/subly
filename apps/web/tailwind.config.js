/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#04070f",
        card: "#0c1220",
        raised: "#121a2c",
        line: "#1c2740",
        muted: "#8a97b3",
        accent: { DEFAULT: "#2f7bff", soft: "#6ea4ff", deep: "#1450d6" },
        good: "#2bd17e",
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      boxShadow: {
        glow: "0 10px 40px -10px rgba(47, 123, 255, 0.55)",
      },
    },
  },
  plugins: [],
};
