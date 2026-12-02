/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        fondo: "#000000",
        superficie: "#0a0c12",
        borde: "#1a1f2b",
        marino: { 900: "#0b1530", 800: "#10204a", 700: "#1e3a8a", 600: "#2547a3", 500: "#3358c4" },
        mate: "#8b9099",
      },
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
