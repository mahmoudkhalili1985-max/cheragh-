/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        vazir: ["Vazirmatn", "Tahoma", "sans-serif"],
      },
      colors: {
        night: "#04060f",
        navy: "#070d1f",
        gold: "#f5c56b",
        goldsoft: "#ffe3a8",
        electric: "#3b82f6",
        cyanic: "#38e8d8",
        violetdeep: "#6d3bd4",
      },
      boxShadow: {
        glow: "0 0 40px rgba(245,197,107,0.25)",
      },
    },
  },
  plugins: [],
};
