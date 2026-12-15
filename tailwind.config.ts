import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1180px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        sand: "#f0eee6",
        line: "#e8e5dc",
        ink: "#141413",
        teal: {
          DEFAULT: "#2f6f68",
          dark: "#244f4a",
          soft: "#9eb8ae",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "ui-serif", "Georgia", "serif"],
      },
      // Named, because an arbitrary ease-[...] or duration-[...] is generated as nothing:
      // tailwindcss-animate also owns `ease-*` and `duration-*`, so Tailwind calls it
      // ambiguous and drops it without an error.
      transitionTimingFunction: {
        // the CSS keyword, cubic-bezier(0,0,.58,1); Tailwind's own ease-out is sharper
        "css-out": "ease-out",
        "out-expo": "cubic-bezier(0.19, 1, 0.22, 1)",
        "in-out-cubic": "cubic-bezier(0.65, 0, 0.35, 1)",
      },
      transitionDuration: {
        350: "350ms",
        600: "600ms",
        900: "900ms",
        1400: "1400ms",
      },
    },
  },
  plugins: [animate],
};

export default config;
