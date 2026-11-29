/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Space Grotesk", "ui-sans-serif", "system-ui", "sans-serif"], // body
        heading: ["Space Grotesk", "ui-sans-serif", "system-ui", "sans-serif"], // headings
      },
    },
  },
  plugins: [],
};
