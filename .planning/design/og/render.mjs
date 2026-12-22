// Renders the link-preview images in public/og. Run from the repo root with
// PW_DIR=/path/to/a/folder/with/node_modules/playwright-core/ and Chrome on the machine:
//   node .planning/design/og/render.mjs
// The product name is left off the pictures on purpose: the page title carries it.
import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.PW_DIR ?? import.meta.url)("playwright-core");
import { readFileSync } from "node:fs";

const art = (f) => `data:image/webp;base64,${readFileSync(`public/art/${f}.webp`).toString("base64")}`;
const icon = `data:image/svg+xml;base64,${readFileSync("src/app/icon.svg").toString("base64")}`;
const cards = [
  ["invite", "cast", "A murder mystery for tonight", "center 30%"],
  ["manor", "manor", "A murder mystery at the country manor", "center 40%"],
  ["castle", "castle", "A murder mystery at the highland castle", "center 40%"],
  ["hollywood", "hollywood", "A murder mystery at the Hollywood mansion", "center 40%"],
  ["night-train", "night-train", "A murder mystery on the night train", "center 40%"],
  ["ocean-liner", "ocean-liner", "A murder mystery on the ocean liner", "center 40%"],
  ["ski-lodge", "ski-lodge", "A murder mystery at the ski lodge", "center 40%"],
];

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [out, file, line, pos] of cards) {
  await page.setContent(`<!doctype html><html><head>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700&family=IBM+Plex+Sans:wght@500&display=block" rel="stylesheet">
<style>
  body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:"IBM Plex Sans";background:#191513}
  .art{position:absolute;inset:0;background:url(${art(file)}) ${pos}/cover}
  .shade{position:absolute;inset:0;background:linear-gradient(transparent 38%,#130e0bd9 78%,#130e0b)}
  .text{position:absolute;left:64px;right:64px;bottom:52px;color:#fbf0d9}
  .mark{width:64px;height:64px;background:url(${icon}) center/contain no-repeat;margin-bottom:14px}
  h1{margin:0;font:700 96px/1 Fraunces;letter-spacing:-.01em;text-shadow:0 2px 18px #000a}
  p{margin:14px 0 0;font-size:34px;color:#f6dcb0;text-shadow:0 1px 10px #000}
</style></head><body><div class="art"></div><div class="shade"></div>
<div class="text"><div class="mark"></div><h1>You’re invited</h1><p>${line}</p></div></body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `public/og/${out}.jpg`, type: "jpeg", quality: 82 });
}
await browser.close();
