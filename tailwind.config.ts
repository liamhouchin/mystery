import type { Config } from "tailwindcss";

/** The "dossier" look: a clean case file on a midnight green desk. */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        desk: "#091719",
        surface: "#102427",
        raised: "#1b3436",
        line: "#355052",
        "line-strong": "#607475",
        text: "#fbf0d9",
        muted: "#c0c6b9",
        faint: "#96a9a5",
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
