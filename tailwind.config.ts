import type { Config } from "tailwindcss";

/** The "dossier" look: a clean case file on a dark slate desk. */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        desk: "#15171c",
        surface: "#1d2027",
        raised: "#222630",
        line: "#343944",
        "line-strong": "#434956",
        text: "#e9eaec",
        muted: "#9aa0ab",
        faint: "#6c7280",
        paper: "#f3f1ec",
        ink: "#1b1c20",
        "ink-soft": "#5d606a",
        red: "#c8283a",
        "red-deep": "#a01c1c",
        "red-wash": "#2a1d21",
        amber: "#e0a64a",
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
