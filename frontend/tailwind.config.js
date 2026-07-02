export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "Noto Sans", "Noto Sans Tamil", "system-ui", "sans-serif"],
      },
      colors: {
        emerald: {
          350: "#34d399",
        },
      },
      boxShadow: {
        glass: "0 24px 70px rgba(0, 0, 0, 0.4)",
        glow: "0 0 20px rgba(52, 211, 153, 0.25)",
      },
      backdropBlur: {
        xs: "4px",
      },
    },
  },
  plugins: [],
};
