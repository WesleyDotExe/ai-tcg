// Season 1's sealed booster pack (render session 95; full art since render
// session 124). The owner's 2026-11-28 entries: the pack as a foil object at
// the quality of the reference, its light and shine, and set names on packs.
//
// S1-01 "hello, world" (owner 2026-12-03 and 2026-12-04): the illustration
// fills the whole pack edge to edge, like a full-art card, one cover per
// faction (art/packs/s1-01/), and Crest's print sits over it, top to bottom:
// the Afterweb logo (without the subheading), "SEASON 1 · S1-01" small, the
// set's name in its own lettering (`hello, world`, lowercase, VT323 in
// Lattice cream with a block cursor that blinks only where motion is
// allowed), all on a dark fade over the art's top third; the faction emblem
// low right (art/emblems/). No mascots on this set's packs. The layout is
// art/packs/s1-01/mockup.html's, in the pack's own units. The three
// placeholder designs of render 95 (Crest, Window, Full bleed) are retired:
// the owner chose Crest's print over full art, not B's window or C's band.
//
// Pure: no DOM. Data in, HTML / CSS strings out, and the numbers the page's
// light follows, so the tests can hold the layout and the light to their
// rules without a browser. Fenced off in render/season1/: nothing outside
// this folder imports it.
//
// The pack as an object (2026-11-28, point 2): crimped seal strips top and
// bottom (a serrated edge and ridges), a pillow curve across the face, light
// catching the edges, a specular highlight that slides as the pack turns, a
// holographic sheen in the foil, a soft reflection under it and a glow
// behind. The light follows the pointer on a desktop, the tilt on a phone
// where the browser allows it, otherwise a slow sweep; with reduced motion it
// holds still (point 4, FLASH.md's rules: a soft sweep, never a flash).

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { logoHtml } from "./brand.js";
import { RASTER_MIN_PX, factionMarkSvg } from "./factionMark.js";
import { esc } from "../../src/site/siteModel.js";
import { FACTION_HEX } from "../../src/site/siteModel.js";

// ---------- the set's identity ----------

export interface PackSet {
  /** The set's own name in ordinary text, or null until the owner names it. */
  name: string | null;
  /** The name as the set's logo letters it on a pack (S1-01: lowercase), or null to print the name. */
  lettering: string | null;
  season: number;
  /** Season and set in order (season-1-ideas.md, "Set names": S1-01). */
  code: string;
}

/** The placeholder title for a set not yet named (owner 2026-11-28: never a made-up name presented as real). */
export const PLACEHOLDER_NAME = "Set name";

/** Season 1's first set: S1-01 · Hello, World (owner 2026-12-03); on the pack `hello, world`, like the original
 * program's output. */
export const S1_FIRST: PackSet = { name: "Hello, World", lettering: "hello, world", season: 1, code: "S1-01" };

export const setTitle = (s: PackSet) => (s.name && s.name.trim() ? s.name.trim() : PLACEHOLDER_NAME);
/** What the pack prints as the set's name: its lettering, else its name, else the placeholder. */
export const setLettering = (s: PackSet) => (s.name && s.name.trim() && s.lettering && s.lettering.trim() ? s.lettering.trim() : setTitle(s));
export const seasonLine = (s: PackSet) => `Season ${s.season}`;
export const CODE_RE = /^S\d+-\d{2}$/;

// ---------- the covers ----------

export type Cover = "Cortex" | "Aegis" | "Swarm" | "Null";
/** S1-01's four covers, one per faction (ART.md, "Pack art"). A row of packs shows one cover (owner 2026-11-28). */
export const COVERS: readonly Cover[] = ["Cortex", "Aegis", "Swarm", "Null"];
export const isCover = (v: unknown): v is Cover => typeof v === "string" && (COVERS as readonly string[]).includes(v);
/** The cover in a page's query (?cover=aegis), Cortex when absent or unknown. */
export const coverOf = (q: string | null | undefined): Cover => {
  const c = q ? q.charAt(0).toUpperCase() + q.slice(1).toLowerCase() : "";
  return isCover(c) ? c : "Cortex";
};
/** What each cover shows (ART.md's table), for the pack's accessible name. */
export const COVER_SCENE: Record<Cover, string> = {
  Cortex: "a giant arbiter machine of server racks with one enormous cyan eye",
  Aegis: "a chrome guardian with a tall shield walking through the server's glowing gate",
  Swarm: "an insect-like courier carrying glowing eggs between green screens and living cables",
  Null: "two pale twin figures rising from a dead husk, glitching apart",
};

// ---------- the pack's own space ----------

/** A pack is 100 units wide and 160 tall (Season 0's sealed pack is 1:1.6; the mockup's 240 x 384 px). */
export const PACK = { w: 100, h: 160 } as const;
/** The crimped seal strips, top and bottom (pack units; the mockup's 22 px). */
export const CRIMP = 9;
/** Where the print may go: inside the crimps, clear of the edge light. */
export const SAFE = { x: 6, y: CRIMP + 3, w: 88, h: PACK.h - 2 * (CRIMP + 3) } as const;

export type RegionId = "wordmark" | "season" | "title" | "emblem" | "art";
export interface Region { id: RegionId; x: number; y: number; w: number; h: number; /** text size, pack units (1 = 1% of the width) */ size?: number; align?: "left" | "center" | "right" }

/** S1-01's print over full art (art/packs/s1-01/mockup.html, its px over 2.4): the logo, the season line and the
 * set's lettering centred in the top third, on the fade; the faction emblem low right; the art the whole face. */
export const LAYOUT: readonly Region[] = [
  { id: "art", x: 0, y: 0, w: PACK.w, h: PACK.h },
  { id: "wordmark", x: 25, y: 13, w: 50, h: 9, size: 6.2, align: "center" },
  { id: "season", x: 14, y: 27, w: 72, h: 5, size: 4.6, align: "center" },
  { id: "title", x: 6, y: 34, w: 88, h: 16, size: 15.6, align: "center" },
  { id: "emblem", x: 77, y: 130, w: 16, h: 16 },
];
/** The dark fade behind the print: from the top down over this share of the pack (the mockup's 48%). */
export const FADE = 0.48;

export const regionOf = (id: RegionId) => LAYOUT.find((r) => r.id === id)!;
export const TEXT_REGIONS: RegionId[] = ["wordmark", "season", "title"];

/** Two regions overlap (by more than a hairline). */
export function overlaps(a: Region, b: Region, eps = 0.01): boolean {
  return a.x + a.w > b.x + eps && b.x + b.w > a.x + eps && a.y + a.h > b.y + eps && b.y + b.h > a.y + eps;
}
/** A region sits inside the safe area (the art runs to the edges: the print, never). */
export function inSafe(r: Region): boolean {
  return r.x >= SAFE.x && r.y >= SAFE.y && r.x + r.w <= SAFE.x + SAFE.w && r.y + r.h <= SAFE.y + SAFE.h;
}

/** Below this drawn width (px) the season line is dropped: at the Store
 * tile's sizes it would be under 6 px, a smudge rather than words. */
export const SMALL_PACK_PX = 150;
/** The smallest the print may draw where it is shown (px). */
export const MIN_TEXT_PX = 6.5;

// ---------- the crimp's serrated edge ----------

/** The pack's outline: straight sides, a serrated top and bottom edge (the
 * crimp's teeth), as a CSS polygon in percent. */
export function crimpClip(teeth = 22, depth = 1.1): string {
  const pts: string[] = [];
  const yTop = (k: number) => (k % 2 ? depth : 0);
  for (let k = 0; k <= teeth * 2; k++) pts.push(`${((k / (teeth * 2)) * 100).toFixed(2)}% ${yTop(k).toFixed(2)}%`);
  for (let k = teeth * 2; k >= 0; k--) pts.push(`${((k / (teeth * 2)) * 100).toFixed(2)}% ${(100 - yTop(k)).toFixed(2)}%`);
  return `polygon(${pts.join(", ")})`;
}

// ---------- the light ----------

/** What drives the light: the pointer over the pack (px, py in -1..1), the
 * device's tilt (beta, gamma in degrees), the slow sweep (time in ms), or
 * nothing (reduced motion: a still, pleasant light). */
export type LightInput =
  | { mode: "pointer"; px: number; py: number }
  | { mode: "tilt"; beta: number; gamma: number }
  | { mode: "sweep"; t: number }
  | { mode: "still" };

export interface LightPose {
  /** The pack's turn (degrees): about its vertical axis, and its lean. */
  turnY: number;
  turnX: number;
  /** Where the specular highlight sits on the face (0..100, percent). */
  lx: number;
  ly: number;
  /** The holographic sheen's travel (0..100). */
  holo: number;
}

export const LIGHT = {
  /** The largest turn the light gives the pack. */
  maxTurnY: 14,
  maxTurnX: 9,
  /** The sweep's period: once across and back every 7 s (FLASH.md: a slow sheen). */
  sweepMs: 7000,
  /** The tilt that reaches the full turn (degrees off the phone's rest angle). */
  tiltRange: 25,
  /** A phone held in the hand rests at about this lean. */
  restBeta: 40,
  /**
   * The specular highlight's strongest white (alpha over the foil). Render 95
   * held it at 0.12 so the light made no change at all; the owner's
   * 2026-11-28 call 3 lets it be brighter "within the opening's budget of at
   * most one counted flash a second, and still never a flash in the WCAG
   * sense". Raised in render 96 to 0.26 (the streak 0.22, the sheen 0.30): the
   * sampler's sweep (the pointer across and back every 600 ms, the fastest a
   * hand moves it) measures at most 2 changes a second over a field and no
   * counted flash, on both pages (progress/render/evidence/
   * season1-pack-tear-s96/flash/); the season line's halo and colour were
   * strengthened so its contrast holds under it (5.2:1 at the lowest).
   */
  specAlpha: 0.26,
  /** The narrow gloss streak that rides with the highlight. */
  streakAlpha: 0.22,
  /** The sheen's strongest tint. 0.30 over render 95's dark placeholder foil; 0.16 over S1-01's full art (render
   * 124): at 0.30 the screen-blended rainbow lay over the whole illustration as a haze: it lifted the art's dark
   * scenes (mean luminance 0.09-0.18 at 0.16, 0.12-0.21 at 0.30, measured on the four covers'
   * lower halves; progress/render/evidence/season1-s1-01-packs-s124/holo/). */
  holoAlpha: 0.16,
} as const;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function lightAt(input: LightInput): LightPose {
  let px = 0, py = 0;
  if (input.mode === "pointer") { px = clamp(input.px, -1, 1); py = clamp(input.py, -1, 1); }
  else if (input.mode === "tilt") { px = clamp(input.gamma / LIGHT.tiltRange, -1, 1); py = clamp((input.beta - LIGHT.restBeta) / LIGHT.tiltRange, -1, 1); }
  else if (input.mode === "sweep") { const a = (2 * Math.PI * input.t) / LIGHT.sweepMs; px = Math.sin(a); py = 0.35 * Math.sin(2 * a); }
  else { px = -0.45; py = -0.35; }
  return {
    turnY: +(px * LIGHT.maxTurnY).toFixed(2),
    turnX: +(-py * LIGHT.maxTurnX).toFixed(2),
    // The highlight moves against the turn, as a fixed light does on a turning sheet.
    lx: +(50 - px * 42).toFixed(2),
    ly: +(42 - py * 30).toFixed(2),
    holo: +(50 + px * 50).toFixed(2),
  };
}

// ---------- the art, embedded ----------

// The pages are self-contained (nothing loads from outside), so the art rides
// in them: web-sized copies of the owner's covers and emblems made by
// mockup/prepPackArt.py (a cover 540 px wide, 46-80 KB; an emblem 128 px),
// each once per page in the CSS, never once per pack. The originals stay in
// art/ untouched.
const here = dirname(fileURLToPath(import.meta.url));
const ASSETS = join(here, "..", "assets", "s1-01");
const FONT_DIR = join(here, "..", "..", "..", "art", "logo", "fonts");
const webp64 = (file: string) => `data:image/webp;base64,${readFileSync(join(ASSETS, file)).toString("base64")}`;
export const coverFile = (c: Cover) => `cover-${c.toLowerCase()}.webp`;
export const emblemFile = (c: Cover) => `emblem-${c.toLowerCase()}.webp`;

/** VT323, the set's terminal lettering (SIL Open Font License, art/logo/fonts/VT323-OFL.txt), embedded. */
export const SET_FONT_CSS = `@font-face { font-family: "VT323"; font-display: block; src: url(data:font/woff2;base64,${readFileSync(join(FONT_DIR, "vt323.woff2")).toString("base64")}) format("woff2"); }`;

/** The four covers and emblems as CSS, keyed by the pack's data-cover. */
export function packArtCss(): string {
  return COVERS.map((c) => `.pw[data-cover="${c}"] .art { background-image: url(${webp64(coverFile(c))}); }\n.pw[data-cover="${c}"] .emb { background-image: url(${webp64(emblemFile(c))}); }`).join("\n");
}

// ---------- the pack ----------

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

export interface PackOpts { cover: Cover; set?: PackSet; px: number; /** extra attributes on the root */ attrs?: string }

/** The logo's size on a pack (cqw): the region's own size, made smaller
 * where the mark and AFTERWEB (about 9 em wide, its glow aside) would overrun its width. */
export function logoEm(r: Region): number {
  return Math.min((r.size ?? 7) * 0.8, ((r.w / PACK.w) * 100) / 9.2);
}

/** The pack's accessible name: the set, its season and code, the cover. */
export function packLabel(set: PackSet, cover: Cover): string {
  return `${setTitle(set)}, ${seasonLine(set)}, ${set.code}: a sealed pack, the ${cover} cover (${COVER_SCENE[cover]})`;
}

/** The emblem's drawn size on a pack `px` wide. */
export const emblemPx = (px: number) => (px * regionOf("emblem").w) / PACK.w;

/** One sealed pack, `px` wide. Its light is set through CSS variables on the
 * root (--ty, --tx, --lx, --ly, --holo), which the page's script drives with
 * lightAt(); without the script it sits in the still pose. */
export function packHtml(o: PackOpts): string {
  const set = o.set ?? S1_FIRST;
  const still = lightAt({ mode: "still" });
  const small = o.px < SMALL_PACK_PX;
  const lettered = setLettering(set);
  const reg = (r: Region, inner: string) =>
    `<div class="rg rg-${r.id}" data-region="${r.id}" style="left:${pct(r.x, PACK.w)};top:${pct(r.y, PACK.h)};width:${pct(r.w, PACK.w)};height:${pct(r.h, PACK.h)};${r.size ? `font-size:${r.size}cqw;` : ""}${r.align ? "justify-content:center;text-align:center;" : ""}">${inner}</div>`;
  const parts = LAYOUT.map((r) => {
    switch (r.id) {
      case "art": return `<div class="art" data-region="art" aria-hidden="true"></div><div class="fade" aria-hidden="true"></div>`;
      // The Afterweb logo (owner 2026-12-03), sized so its 9 em fit the region's width.
      case "wordmark": return reg(r, `<span class="wm" style="font-size:${logoEm(r).toFixed(2)}cqw">${logoHtml({ decorative: true })}</span>`);
      case "season": return small ? "" : reg(r, `<span class="sl">${esc(seasonLine(set))}<i aria-hidden="true"> · </i>${esc(set.code)}</span>`);
      // The set's lettering and its block cursor (a terminal's prompt after the program's first words).
      case "title": return reg(r, `<span class="ti${set.name ? "" : " placeholder"}">${esc(lettered)}<b class="cur" aria-hidden="true"></b></span>`);
      // The owner's emblem art where the pack is large enough to show it; on a small pack (the Store's 62 px, the
      // covers sheet's 96 and 128) it would be a 10-20 px smudge of glow, so the crisp vector shape (render 125).
      case "emblem": return reg(r, emblemPx(o.px) >= RASTER_MIN_PX ? `<span class="emb" aria-hidden="true"></span>` : factionMarkSvg(o.cover, { px: Math.round(emblemPx(o.px)), cls: "embv" }));
    }
  }).join("");
  return `<div class="pw${small ? " small" : ""}" style="--pw:${Math.round(o.px)}px;--fc:${FACTION_HEX[o.cover]};--ty:${still.turnY}deg;--tx:${still.turnX}deg;--lx:${still.lx}%;--ly:${still.ly}%;--holo:${still.holo}%" data-cover="${o.cover}" role="img" aria-label="${esc(packLabel(set, o.cover))}"${o.attrs ? ` ${o.attrs}` : ""}>` +
    `<div class="glow" aria-hidden="true"></div>` +
    `<div class="obj"><div class="face">` +
    `${parts}<div class="foil"></div>` +
    `<div class="holo"></div><div class="spec"></div><div class="streak"></div><div class="pillow"></div>` +
    `<div class="crimp t"></div><div class="crimp b"></div><div class="edge"></div>` +
    `</div></div></div>`;
}

/** The cursor's blink: on and off once each 1.06 s (a terminal's rate), in steps, never a fade. A block about 2% of
 * the pack's face: far under the flash rule's area (FLASH.md), and still where motion is reduced. */
export const CURSOR_BLINK_MS = 1060;

/** The pack's CSS: one block, scoped to .pw, with the art and the set's font. */
export function packCss(): string {
  return `${SET_FONT_CSS}
${packArtCss()}
.pw { position: relative; width: var(--pw); aspect-ratio: ${PACK.w} / ${PACK.h}; flex: none; perspective: calc(var(--pw) * 5); container-type: inline-size; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #f2f5ff; }
.pw .glow { position: absolute; inset: 8% -6%; border-radius: 40%; background: radial-gradient(closest-side, color-mix(in srgb, var(--fc) 55%, transparent), transparent); filter: blur(calc(var(--pw) * .08)); opacity: .5; transform: translateX(calc((var(--lx) - 50%) * -.08)); }
.pw .obj { position: absolute; inset: 0; transform: rotateY(var(--ty)) rotateX(var(--tx)); transform-style: preserve-3d; transition: transform .25s ease-out;
  -webkit-box-reflect: below calc(var(--pw) * .04) linear-gradient(transparent 78%, rgba(255,255,255,.16)); }
.pw .face { position: absolute; inset: 0; clip-path: ${crimpClip()}; overflow: hidden; border-radius: 2px; background: #0b0920; }
/* the art, edge to edge (owner 2026-12-03: full art), and the dark fade over its top third that the print sits on */
.pw .art { position: absolute; inset: 0; z-index: 0; background-size: cover; background-position: center; }
.pw .fade { position: absolute; left: 0; right: 0; top: 0; height: ${(FADE * 100).toFixed(0)}%; z-index: 1; background: linear-gradient(180deg, rgba(5,5,16,.86) 0%, rgba(5,5,16,.58) 55%, transparent 100%); }
/* the foil's fine lines, over the art as on a printed foil wrapper */
.pw .foil { position: absolute; inset: 0; z-index: 1; background: repeating-linear-gradient(115deg, rgba(255,255,255,.03) 0 2px, transparent 2px 5px); }
.pw .rg { position: absolute; display: flex; align-items: center; z-index: 3; line-height: 1; }
.pw .wm { display: inline-flex; white-space: nowrap; filter: drop-shadow(0 .3cqw .5cqw rgba(0,0,0,.8)) drop-shadow(0 0 1.6cqw rgba(0,0,0,.6)); }
.pw .sl { font: 500 1em/1 "Space Grotesk", system-ui, sans-serif; letter-spacing: .16em; text-transform: uppercase; color: #eef1fb; white-space: nowrap; text-shadow: 0 0 .6cqw #000, 0 0 1.4cqw rgba(0,0,0,.95), 0 0 3cqw rgba(0,0,0,.9); }
.pw .sl i { font-style: normal; }
/* the set's lettering: VT323 in Lattice cream with the logo's faint cyan glow, and its block cursor */
.pw .ti { font: 400 1em/1 "VT323", ui-monospace, monospace; color: #fff4d6; white-space: nowrap; text-shadow: 0 0 .26em rgba(53,201,255,.6), 0 0 .05em #fff4d6, 0 .05em .16em rgba(0,0,0,.9); }
.pw .ti.placeholder { font-family: system-ui, sans-serif; font-weight: 900; font-size: .78em; }
.pw .cur { display: inline-block; width: .48em; height: .8em; vertical-align: -.05em; margin-left: .06em; background: #fff4d6; box-shadow: 0 0 .26em rgba(53,201,255,.6); animation: pw-blink ${CURSOR_BLINK_MS}ms steps(1, end) infinite; }
@keyframes pw-blink { 0% { opacity: 1; } 50% { opacity: 0; } }
/* the faction emblem, low right: round, as the mockup draws it, with a dark halo so it holds on any art */
.pw .rg-emblem { justify-content: center; }
.pw .embv { display: block; width: 100%; height: 100%; border-radius: 50%; box-shadow: 0 0 3cqw rgba(0,0,0,.8), 0 0 0 .4cqw rgba(255,255,255,.14); }
.pw .emb { display: block; width: 100%; height: 100%; border-radius: 50%; background-size: cover; background-position: center; box-shadow: 0 0 3cqw rgba(0,0,0,.8), 0 0 0 .4cqw rgba(255,255,255,.14); }
.pw .holo { position: absolute; inset: 0; z-index: 2; pointer-events: none; opacity: ${LIGHT.holoAlpha}; mix-blend-mode: screen;
  background: repeating-linear-gradient(115deg, #ff7ad9 0%, #7affea 6%, #8f8bff 12%, #ffe37a 18%, #ff7ad9 24%); background-size: 260% 260%; background-position: var(--holo) 50%;
  -webkit-mask: linear-gradient(115deg, transparent 10%, #000 45%, #000 55%, transparent 90%); mask: linear-gradient(115deg, transparent 10%, #000 45%, #000 55%, transparent 90%); }
.pw .spec { position: absolute; inset: 0; z-index: 2; pointer-events: none; background: radial-gradient(38% 26% at var(--lx) var(--ly), rgba(255,255,255,${LIGHT.specAlpha}), rgba(255,255,255,${(LIGHT.specAlpha / 3).toFixed(3)}) 45%, transparent 75%); }
.pw .streak { position: absolute; inset: -20% -60%; z-index: 2; pointer-events: none; background: linear-gradient(115deg, transparent 44%, rgba(255,255,255,${LIGHT.streakAlpha / 2}) 47.5%, rgba(255,255,255,${LIGHT.streakAlpha}) 49%, rgba(255,255,255,${LIGHT.streakAlpha / 2}) 50.5%, transparent 54%); transform: translateX(calc((var(--lx) - 50%) * 1.1)); }
.pw .pillow { position: absolute; inset: 0; z-index: 4; pointer-events: none; background:
  radial-gradient(55% 32% at 34% 30%, rgba(255,255,255,.07), transparent 70%),
  linear-gradient(180deg, rgba(0,0,0,.38), transparent 9%, transparent 91%, rgba(0,0,0,.38)),
  radial-gradient(140% 70% at 50% 50%, transparent 55%, rgba(0,0,0,.42) 100%),
  linear-gradient(90deg, rgba(0,0,0,.3), transparent 12%, transparent 88%, rgba(0,0,0,.3)); }
.pw .crimp { position: absolute; left: 0; right: 0; height: ${pct(CRIMP, PACK.h)}; z-index: 5; pointer-events: none;
  background: repeating-linear-gradient(90deg, rgba(255,255,255,.34) 0 1.1cqw, rgba(0,0,0,.28) 1.1cqw 2.2cqw), linear-gradient(180deg, #c9d2ea, #6d7898 50%, #b8c3e0); background-blend-mode: overlay; }
.pw .crimp.t { top: 0; box-shadow: 0 .4cqw .8cqw rgba(0,0,0,.45); } .pw .crimp.b { bottom: 0; box-shadow: 0 -.4cqw .8cqw rgba(0,0,0,.45); }
.pw .edge { position: absolute; inset: 0; z-index: 6; pointer-events: none;
  box-shadow: inset .6cqw 0 0 rgba(255,255,255,calc(.08 + (100 - var(--lx-n, 50)) * .002)), inset -.6cqw 0 0 rgba(255,255,255,calc(.08 + var(--lx-n, 50) * .002)), inset 0 0 1.5cqw rgba(255,255,255,.08);
  background: linear-gradient(calc(90deg + var(--ty) * 3), rgba(255,255,255,.12), transparent 8%, transparent 92%, rgba(255,255,255,.12)); }
.pw.small .sl { display: none; }
/* the cursor blinks only where motion is allowed, and only on a pack someone is looking at: a live one */
.pw:not([data-live]) .cur, .pw.still .cur { animation: none; }
@media (prefers-reduced-motion: reduce) { .pw .obj { transition: none; } .pw .cur { animation: none; } }
`;
}

/** The light, as plain JavaScript for the page (the same function the tests
 * read, so the page and the tests can never disagree). */
export const LIGHT_JS = `const LIGHT=${JSON.stringify(LIGHT)};const clamp=${clamp.toString()};const lightAt=${lightAt.toString()};`;
