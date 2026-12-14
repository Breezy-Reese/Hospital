/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Manrope", "system-ui", "sans-serif"] },
      colors: {
        ink: { 950: "#070d26", 900: "#0b1437", 800: "#101b4a", 700: "#172563" },
      },
    },
  },
  plugins: [],
};
