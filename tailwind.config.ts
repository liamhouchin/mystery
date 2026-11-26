import type { Config } from "tailwindcss";

/** The "case file" look: evidence pinned to a blackboard. Spec section 7. */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        board: "#1e2324",
        chalk: "#ece8df",
        "chalk-dim": "#cfcbc2",
        paper: "#efe3c4",
        "paper-light": "#f7f2e6",
        ink: "#2a2118",
        "ink-soft": "#5a4a36",
        blood: "#9c2b22",
        "blood-wet": "#a01c1c",
        here: "#f1d9cf",
      },
      fontFamily: {
        type: ['"Special Elite"', '"Courier New"', "monospace"],
      },
      boxShadow: {
        card: "0 6px 0 rgba(0,0,0,0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
