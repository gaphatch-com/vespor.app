/** @type {import('postcss-load-config').Config} */
const config = {
  plugins: {
    // Tailwind v4 moved the PostCSS plugin into its own package, and dropped
    // the autoprefixer/postcss-import steps (both are built in now).
    "@tailwindcss/postcss": {},
  },
};

export default config;
