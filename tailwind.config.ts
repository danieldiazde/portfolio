import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      transitionTimingFunction: {
        // the CSS keyword, cubic-bezier(0,0,.58,1); Tailwind's own ease-out is sharper
        "css-out": "ease-out",
        "out-expo": "cubic-bezier(0.19, 1, 0.22, 1)",
        "in-out-cubic": "cubic-bezier(0.65, 0, 0.35, 1)",
      },
      transitionDuration: {
        350: "350ms",
        600: "600ms",
      },
    },
  },
};

export default config;
