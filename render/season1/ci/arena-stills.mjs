// Stills of the Season 1 3D arena in its Home-tile mode, at each box the tile
// sheet draws Watch live in (render session 101). The sheet is a design page:
// it shows the real arena (a real replay, three.js in headless Chromium)
// rather than a drawing of one. Writes JPEGs to season1/mockup/data/arena-stills/.
//   node render/season1/ci/arena-stills.mjs
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, "playwright-core", "playwright", "/opt/node-tools/node_modules/playwright/index.mjs", "/opt/node-tools/node_modules/playwright-core/index.mjs", "/opt/node22/lib/node_modules/playwright/index.js"].filter(Boolean);
  for (const t of tries) {
    try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return c; } catch { /* next */ }
  }
  throw new Error("playwright not found (set PW_CORE to its index.mjs)");
}
const chromium = await loadPlaywright();

const here = dirname(fileURLToPath(import.meta.url));
const page_ = join(here, "..", "output", "arena-cortex-vs-aegis-sig-seed2.html");
const out = join(here, "..", "mockup", "data", "arena-stills");
mkdirSync(out, { recursive: true });
// The arena's box in each design, at the 1440 px unit (218 px, gap 16).
const BOXES = {
  L: { w: 420, h: 746 },   // Watch L, two units wide, the arena 9:16 across the tile
  M: { w: 186, h: 330 },   // Watch M, one unit wide by two tall
  W: { w: 420, h: 360 },   // Watch L at 2x2, the arena across the tile's whole width (landscape)
};
const browser = await chromium.launch();
for (const [id, b] of Object.entries(BOXES)) {
  const p = await browser.newPage({ viewport: { width: b.w, height: b.h }, deviceScaleFactor: 2 });
  const errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.goto("file://" + page_ + "?mode=tile");
  await p.waitForTimeout(9000);
  await p.screenshot({ path: join(out, `arena-${id}.jpg`), type: "jpeg", quality: 82 });
  console.log(`arena-${id}.jpg ${b.w}x${b.h}${errors.length ? " ERRORS " + errors.join("; ") : " (no page errors)"}`);
  await p.close();
}
await browser.close();
