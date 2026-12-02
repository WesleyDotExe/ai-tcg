// Builds the Season 1 music tool's listening page (render session 118).
//   npx tsx season1/mockup/buildMusicListen.ts    (in render/)
// Writes render/season1/output/music-listen.html (self-contained: sound made in code, no outside request).
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LISTEN_ITEMS, musicListenPage } from "../src/musicListen.js";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "output", "music-listen.html");
const html = musicListenPage();
writeFileSync(out, html);
console.log(`[music listen] wrote ${out} (${(html.length / 1024).toFixed(0)} KB, ${LISTEN_ITEMS.length} sounds)`);
