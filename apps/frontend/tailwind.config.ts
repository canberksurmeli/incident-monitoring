import type { Config } from "tailwindcss";

/**
 * Tokens are CSS variables (space-separated RGB) so opacity modifiers work and
 * both themes share one component layer. Dark is the default (`:root`); `.light`
 * on <html> swaps the palette. See src/index.css.
 */
const token = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: token("bg"),
        surface: token("surface"),
        elevated: token("elevated"),
        raised: token("raised"),
        border: token("border"),
        text: token("text"),
        muted: token("muted"),
        faint: token("faint"),
        primary: token("primary"),
        critical: token("critical"),
        major: token("major"),
        warning: token("warning"),
        info: token("info"),
        healthy: token("healthy"),
        degraded: token("degraded"),
        down: token("down"),
        open: token("open"),
        ack: token("ack"),
        resolved: token("resolved"),
      },
      fontFamily: {
        mono: ["Space Mono", "ui-monospace", "monospace"],
        body: ["DM Sans", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "10px",
        lg: "14px",
      },
      keyframes: {
        livePulse: {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: "0.6" },
        },
        fadeIn: {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "live-pulse": "livePulse 2s ease infinite",
        "fade-in": "fadeIn 0.2s ease",
      },
    },
  },
  plugins: [],
} satisfies Config;
