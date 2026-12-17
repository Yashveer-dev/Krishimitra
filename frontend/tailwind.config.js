/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        khadi: {
          DEFAULT: "#F7F5EF",
          warm: "#EFECE3",
          line: "#E2DEC9",
        },
        canopy: {
          DEFAULT: "#122017",
          mid: "#1B3325",
          muted: "#4F5E53",
        },
        paddy: {
          50: "#ECFDF3",
          100: "#D1FAE5",
          500: "#198754",
          600: "#146C43",
          700: "#0F5132",
        },
        ochre: {
          50: "#FFFBEB",
          100: "#FEF3C7",
          600: "#B45309",
          700: "#92400E",
        },
        primary: {
          50: "#ECFDF3",
          100: "#D1FAE5",
          500: "#198754",
          600: "#146C43",
          700: "#0F5132",
        },
      },
      fontFamily: {
        sans: [
          "Plus Jakarta Sans",
          "Noto Sans Devanagari",
          "Noto Sans Oriya",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};
