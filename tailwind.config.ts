import type { Config } from "tailwindcss";

/** The "dossier" look: a clean case file on a walnut desk. */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        desk: "#191513",
        surface: "#292019",
        raised: "#403028",
        line: "#584638",
        "line-strong": "#907962",
        text: "#fbf0d9",
        muted: "#e8dccb",
        faint: "#cdbba6",
        paper: "#f5e6c9",
        ink: "#302017",
        "ink-soft": "#695542",
        red: "#b43539",
        "red-deep": "#92262b",
        "red-wash": "#381e21",
        amber: "#f1c47f",
        "mark-time": "#f6dcb0",
        "mark-name": "#f3c9cd",
      },
      fontFamily: {
        display: ['"Fraunces"', "Georgia", "serif"],
        sans: ['"IBM Plex Sans"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
