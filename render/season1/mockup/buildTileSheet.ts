// Builds the Season 1 Home's design-only tile sheet (render session 101).
//   node render/season1/ci/arena-stills.mjs     (once: the real arena's stills, mockup/data/arena-stills/)
//   npx tsx season1/mockup/buildTileSheet.ts    (in render/)
// Writes render/season1/output/tile-sheet.html (it loads output/card-face.js, the site's face bundle, beside it).
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tileSheetPage } from "../src/tileSheet.js";
import type { HomeData } from "../src/homeFacts.js";

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, "data", "home-data.json"), "utf8")) as HomeData;
const stills: Record<string, string> = {};
// The stills sit beside the page (output/tile-sheet/), referenced, not inlined: each is drawn many times.
mkdirSync(join(here, "..", "output", "tile-sheet"), { recursive: true });
for (const k of ["L", "M", "W"]) {
  copyFileSync(join(here, "data", "arena-stills", `arena-${k}.jpg`), join(here, "..", "output", "tile-sheet", `arena-${k}.jpg`));
  stills[k] = `tile-sheet/arena-${k}.jpg`;
}
const out = join(here, "..", "output", "tile-sheet.html");
const html = tileSheetPage(data, stills);
writeFileSync(out, html);
console.log(`[tile sheet] wrote ${out} (${(html.length / 1024).toFixed(0)} KB)`);
