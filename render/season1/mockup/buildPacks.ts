// Builds the Season 1 pack pages (render session 95): the three wrapper
// designs and the pick row; render 98 adds the reveal's two side files.
//   npx tsx season1/mockup/buildPacks.ts      (in render/)
// Writes render/season1/output/pack-wrappers.html and pack-pick.html, and
// beside them:
//   card-face.js     the website's card-face bundle (Season 0's packFaceHtml,
//                    src/site/siteFaces.ts FACE_SCRIPT), as the site loads it;
//   pack-standin.js  the stand-in server: it answers "the pack is torn: its
//                    cards" with one real opening from the economy's own store
//                    (the Season 0 showcase, src/packDemo.ts), picked by the
//                    page's ?best=, and refuses before the tear. The page loads
//                    it only once the pack is torn, so before then the page
//                    holds no card, seed or odds.
// No outside requests.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { packPickPage, packWrappersPage } from "../src/packWrapperPage.js";
import { FACE_SCRIPT } from "../../src/site/siteFaces.js";
import { openShowcase } from "../../src/packDemo.js";
import { answerOf, STANDIN_PACK } from "../src/packReveal.js";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "output");
mkdirSync(outDir, { recursive: true });
const write = (name: string, text: string) => { writeFileSync(join(outDir, name), text); console.log(`[packs] wrote ${join(outDir, name)} (${(text.length / 1024).toFixed(0)} KB)`); };

write("pack-wrappers.html", packWrappersPage());
write("pack-pick.html", packPickPage());
write("card-face.js", `// The website's card-face bundle (render/src/site/siteFaces.ts FACE_SCRIPT): Season 0's own face code.\n${FACE_SCRIPT}\n`);

const showcase = openShowcase();
const packs = Object.fromEntries(Object.entries(STANDIN_PACK).map(([best, label]) => {
  const s = showcase.find((x) => x.label === label);
  if (!s) throw new Error(`no showcase pack "${label}"`);
  return [best, answerOf(s.reveal)];
}));
write("pack-standin.js", `// The stand-in server for the pick page (render session 98; built by season1/mockup/buildPacks.ts).
// On the site the server holds one seed per slot, rolls only the picked slot's pack, and sends its cards once the
// pack is torn (render/season1/PACKS.md). Here: one real opening from the economy's store (Season 0's showcase) for
// each best finish the page's ?best= names, sent only for a torn pack, after a short wait like a network's.
(function () {
  var PACKS = ${JSON.stringify(packs)};
  window.AITCG_STANDIN = {
    open: function (req) {
      if (!req || req.torn !== true || typeof req.slot !== 'number') return Promise.reject(new Error('the pack is not torn'));
      var a = JSON.parse(JSON.stringify(PACKS[req.best] || PACKS.plain));
      // The owner's packs waiting, before this one: the page's ?waiting= (Home's links carry the owner's count; the
      // prototype's direct visit has three). The answer says how many are left, as the site's wallet does.
      var w = parseInt(new URLSearchParams(location.search).get('waiting'), 10);
      a.waitingAfter = Math.max(0, (w >= 1 ? w : 3) - 1);
      return new Promise(function (resolve) { setTimeout(function () { resolve(a); }, 120); });
    }
  };
})();
`);
