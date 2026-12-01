// Builds the Season 1 music tool's design sheet (render session 110).
//   npx tsx season1/mockup/buildMusicSheet.ts    (in render/)
// Writes render/season1/output/music-sheet.html (self-contained: no sound, no outside request).
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { musicSheetPage } from "../src/musicSheet.js";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "output", "music-sheet.html");
const html = musicSheetPage();
writeFileSync(out, html);
console.log(`[music sheet] wrote ${out} (${(html.length / 1024).toFixed(0)} KB)`);
