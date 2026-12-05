// Builds the identity sheet (render session 125): the card back, the faction emblems and the rank emblems at every
// size the prototype draws them, light and dark.
//   npx tsx season1/mockup/buildIdentity.ts      (in render/)
// Writes render/season1/output/identity.html (self-contained: no outside requests).
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { identitySheetPage } from "../src/identitySheet.js";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "output", "identity.html");
const html = identitySheetPage();
writeFileSync(out, html);
console.log(`[identity] wrote ${out} (${(html.length / 1024).toFixed(0)} KB)`);
