// The identity sheet (render session 125; the owner's 2026-12-03 list, item 3): the default card back, the faction
// emblems and the rank emblems, each at every size the prototype draws it, on the light theme and the dark. It is
// what ci/identity-check.mjs measures (the placement count inside its shield in six fonts, Mythic's prism, the
// emblems' art against their vectors, the back's art) and what the owner can open to see the three things at once.
//
// Pure: strings out. Fenced off: nothing outside render/season1/ imports it.

import { esc } from "../../src/site/siteModel.js";
import { BRAND_CSS, cardBackCss, faviconLink, pageTitle } from "./brand.js";
import { FACTIONS, FMARK_CSS, RASTER_MIN_PX, factionEmblem, factionMarkSvg } from "./factionMark.js";
import { packCss, packHtml } from "./packWrapper.js";
import { EMBLEM_CSS, MYTHIC_PRISM, emblemBadge, emblemSvg, type Tier, tierStepOf } from "./tierEmblem.js";

/** Every size the prototype draws each thing at (CSS px), so the sheet and its check cover them all. */
export const SIZES = {
  // The opening's stack (74% of a 270 px pack: 200), a dealt card at a phone's and a desktop's width, the arena's
  // held hand (74 px).
  back: [200, 150, 110, 74],
  // The emblem art: the pick row's pack emblem (43 px at 270), and the sheet's larger views of it.
  art: [128, 64, 43, RASTER_MIN_PX],
  // The vector: the covers sheet's 128 and 96 px packs (20, 15), Watch's scoreboard (18), a list row (16), a chip
  // (15), the Store tile's 62 px pack (10), and 24 and 12 for the sheet.
  vector: [24, 20, 18, 16, 15, 12, 10],
  // The rank emblems: Results' standings (22), the ladder's levels (20, 24), and the badges' emblem inside its ring.
  rank: [20, 22, 24, 48, 96],
  // The badge's box: Results on a phone (112), the Ladder tile's L at its three units (about 95-116; 150-175 where
  // the column is taller), Results on a desktop (176).
  badge: [95, 112, 150, 176],
  pack: [270, 128, 96, 62],
} as const;

const TIERS = ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Mythic"];
const LADDER: Tier[] = [{ tier: "Bronze", from: null }, { tier: "Silver", from: 1350 }, { tier: "Gold", from: 1500 }, { tier: "Platinum", from: 1650 }, { tier: "Diamond", from: 1800 }, { tier: "Mythic", from: 1950 }];
const placed = { placed: true, done: 5, of: 5 };

function themePanel(theme: "light" | "dark"): string {
  const backs = SIZES.back.map((w) => `<figure><div class="cback" data-w="${w}" style="width:${w}px"></div><figcaption>${w} px</figcaption></figure>`).join("");
  const facRows = FACTIONS.map((f) =>
    `<tr data-faction="${f}"><th scope="row">${f}</th>` +
    `<td class="art">${SIZES.art.map((px) => `<span class="cell" data-kind="art" data-px="${px}">${factionEmblem(f, px)}</span>`).join("")}</td>` +
    `<td class="vec">${SIZES.vector.map((px) => `<span class="cell" data-kind="vector" data-px="${px}">${factionMarkSvg(f, { px })}</span>`).join("")}</td>` +
    `<td class="inline"><span class="chip">${factionMarkSvg(f, { px: 15 })}${f}</span> <span class="row">${factionMarkSvg(f, { px: 16 })}vs Lumen</span></td></tr>`).join("");
  const packs = SIZES.pack.map((px) => `<figure>${packHtml({ cover: "Swarm", px })}<figcaption>${px} px</figcaption></figure>`).join("");
  const ranks = TIERS.map((t) => `<tr data-tier="${t}"><th scope="row">${t}</th><td>${SIZES.rank.map((px) => `<span class="cell" data-px="${px}">${emblemSvg(t, { px })}</span>`).join("")}</td></tr>`).join("");
  const badge = (label: string, html: string, px: number, kind: string) => `<figure class="bdg" data-kind="${kind}" data-px="${px}"><div style="--bpx:${px}px">${html}</div><figcaption>${esc(label)}, ${px} px</figcaption></figure>`;
  const badges = SIZES.badge.map((px) => badge("Placing, 3 of 5", emblemBadge(tierStepOf(LADDER, 0, { placed: false, done: 3, of: 5 })), px, "placing")).join("") +
    badge("Placing, 0 of 5", emblemBadge(tierStepOf(LADDER, 0, { placed: false, done: 0, of: 5 })), 112, "placing") +
    SIZES.badge.map((px) => badge("Mythic, the top rank", emblemBadge(tierStepOf(LADDER, 2012, placed)), px, "mythic")).join("") +
    badge("Platinum 3", emblemBadge(tierStepOf(LADDER, 1774, placed)), 150, "step");
  return `<section class="th ${theme}" data-theme-panel="${theme}"><h2>${theme === "light" ? "Light" : "Dark"} theme</h2>
<h3>The default card back, the Horizon</h3><div class="flow">${backs}</div>
<h3>The faction emblems: the owner's art (${RASTER_MIN_PX} px and up), the vector under it</h3>
<table class="fac"><thead><tr><th></th><th>Art</th><th>Vector</th><th>Beside a name</th></tr></thead><tbody>${facRows}</tbody></table>
<h3>The S1-01 pack's emblem: art on a large pack, the vector on a small one</h3><div class="flow packs">${packs}</div>
<h3>The rank emblems</h3><table class="rank"><tbody>${ranks}</tbody></table>
<h3>The badge: placement and the top rank</h3><div class="flow">${badges}</div></section>`;
}

export function identitySheetPage(): string {
  const css = `${BRAND_CSS}${cardBackCss()}${packCss()}${FMARK_CSS}${EMBLEM_CSS}
:root { --sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", system-ui, sans-serif; }
* { box-sizing: border-box; }
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
body { margin: 0; font: 16px/1.5 var(--sans); background: #dfe4f3; color: #141a33; }
main { max-width: 1440px; margin: 0 auto; padding: 24px 16px 48px; }
main > p { max-width: 75ch; }
.th { padding: 20px 24px 28px; border-radius: 18px; margin: 20px 0; background: var(--panel); color: var(--ink); }
.th.light { --ink: #141a33; --muted: #4f5a78; --panel: #eef1fb; }
.th.dark { --ink: #eef1ff; --muted: #a3acd0; --panel: #141838; }
h1 { font-size: 28px; line-height: 1.2; } h2 { margin: 0 0 8px; font-size: 22px; } h3 { margin: 22px 0 10px; font-size: 16px; }
.flow { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 18px; }
figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; }
figcaption { font-size: 13px; color: var(--muted); }
.cback { aspect-ratio: 5 / 7; border-radius: 6% / 4.3%; background: #0b0920 var(--cardback) center / 100% 100% no-repeat; box-shadow: inset 0 0 0 1px rgba(200,215,255,.3), 0 6px 18px rgba(0,0,0,.35); }
table { border-collapse: collapse; } th, td { padding: 8px 14px 8px 0; text-align: left; vertical-align: middle; font-size: 14px; }
thead th { color: var(--muted); font-weight: 700; }
.cell { display: inline-flex; align-items: center; justify-content: center; margin-right: 12px; vertical-align: middle; }
.inline .chip { display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 700; padding: 1px 8px 1px 6px; border-radius: 999px; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ink) 25%, transparent); }
.inline .row .fmark { margin-right: 6px; }
.packs { gap: 26px; }
.bdg > div { width: var(--bpx); height: var(--bpx); } .bdg .temb { --px: var(--bpx); }
`;
  const prism = MYTHIC_PRISM.map((c) => `<code>${c}</code>`).join(", ");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(pageTitle("Card back and emblems"))}</title>${faviconLink()}<style>${css}</style></head><body><main>
<h1>The card back, the faction emblems and the rank emblems</h1>
<p>Item 3 of the owner's list before the trip (render session 125). Every card back the Season 1 prototype draws is the Horizon (<code>art/card-backs/default.png</code>). A faction is marked by its emblem: the owner's art where it is drawn ${RASTER_MIN_PX} px or larger, a crisp vector shape matching it where smaller. Mythic's colour is a prism of the four faction colours (${prism}). The placement badge's count and caption sit up in the shield's wide part, so they fit at every size.</p>
${themePanel("light")}${themePanel("dark")}
</main></body></html>`;
}
