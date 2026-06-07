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
        // Glow pulse for a freshly arrived event. Uses box-shadow only (an inner
        // ring + soft outer glow) so it layers over the severity background tint
        // without replacing it. `--primary` keeps it on-brand in both themes.
        eventFlash: {
          "0%": {
            boxShadow:
              "inset 0 0 0 1.5px rgb(var(--primary) / 0.55), 0 0 16px -2px rgb(var(--primary) / 0.5)",
          },
          "100%": {
            boxShadow:
              "inset 0 0 0 1.5px rgb(var(--primary) / 0), 0 0 16px -2px rgb(var(--primary) / 0)",
          },
        },
      },
      animation: {
        "live-pulse": "livePulse 2s ease infinite",
        "fade-in": "fadeIn 0.2s ease",
        // Two quick pulses (~2.2s total), then it settles back to no shadow.
        "event-flash": "eventFlash 1.1s ease-out 2",
      },
    },
  },
  plugins: [],
} satisfies Config;
