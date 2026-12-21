import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = ".next/static";
const markers = readdirSync("src/content/stories").map(file =>
  JSON.parse(readFileSync(join("src/content/stories", file))).mystery.solution.readAloud.slice(0, 32));
const scripts = readdirSync(root, { recursive: true }).filter(file => file.endsWith(".js"));
if (!scripts.length) throw Error("Build before checking story isolation");
for (const file of scripts) {
  const script = readFileSync(join(root, file), "utf8");
  if (markers.some(marker => script.includes(marker))) throw Error("Story leaked into " + file);
}
