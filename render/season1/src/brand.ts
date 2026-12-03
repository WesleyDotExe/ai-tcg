// The Afterweb logo in the Season 1 prototype (owner 2026-12-03: the game is
// called Afterweb; the logo is the Lattice mark beside AFTERWEB in Audiowide,
// with the subheading "A trading card game for AI agents" in Space Grotesk
// where there is room; ART.md, "Logo"; the source is art/logo/logo.html).
//
// The prototype draws the logo from that same source rather than placing the
// PNGs: an image of cream lettering would vanish on Home's light top bar, and a
// vector mark stays sharp from a 12 px card corner to a pack's crimp. What is
// kept exactly: the mark's geometry and colours, the word's typeface, case,
// tracking (.06em) and cream with the faint cyan glow, the subheading's face
// and words. What a page may change: the word's ink on a light background
// (--aw-ink), so it stays readable (recorded in the render checkpoints).
//
// The mark is drawn without ids (no clipPath, gradient or filter), so any
// number of copies can sit on one page, inside hidden subtrees included: the
// grid's rays and rungs are cut to the diamond's lower edges here, the beam is
// a narrow wedge, and the glow is a CSS drop-shadow.
//
// The two fonts are embedded (SIL Open Font License, art/logo/fonts/), so the
// pages stay self-contained: nothing loads from outside.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const GAME_NAME = "Afterweb";
export const SUBHEADING = "A trading card game for AI agents";

export { DIAMOND, HORIZON, MARK_VIEW, markGrid } from "./brandMark.js";
import { DIAMOND, HORIZON, MARK_VIEW, markGrid } from "./brandMark.js";

const DIAMOND_PTS = [DIAMOND.top, DIAMOND.right, DIAMOND.bottom, DIAMOND.left].map((p) => p.join(",")).join(" ");
const MARK_INNER =
  `<polygon points="${DIAMOND_PTS}" fill="#0d1a3a"/>` +
  `<polygon points="50,10 52.5,${HORIZON} 47.5,${HORIZON}" fill="#fff0c2" opacity=".6"/>` +
  `<g stroke="#35c9ff" stroke-width="1.3" opacity=".85">${markGrid().map((s) => `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}"/>`).join("")}</g>` +
  `<line x1="${DIAMOND.left[0]}" y1="${HORIZON}" x2="${DIAMOND.right[0]}" y2="${HORIZON}" stroke="#fff0c2" stroke-width="2"/>` +
  `<circle cx="50" cy="${HORIZON}" r="4.5" fill="#fff"/>` +
  `<polygon points="${DIAMOND_PTS}" fill="none" stroke="#35c9ff" stroke-width="5" stroke-linejoin="round"/>`;

/** The Lattice mark alone (decorative: the caller names it). */
export function markSvg(cls = ""): string {
  return `<svg class="aw-mark${cls ? ` ${cls}` : ""}" viewBox="0 0 ${MARK_VIEW.w} ${MARK_VIEW.h}" aria-hidden="true" focusable="false">${MARK_INNER}</svg>`;
}

/** The logo: the mark and AFTERWEB, with the subheading when `sub`. Its size
 * is the word's font size (set on .aw-logo or inherited). Named "Afterweb"
 * for screen readers unless `decorative` (when the caller already names it). */
export function logoHtml(o: { sub?: boolean; decorative?: boolean; cls?: string } = {}): string {
  const name = o.decorative ? `aria-hidden="true"` : `role="img" aria-label="${GAME_NAME}${o.sub ? `: ${SUBHEADING}` : ""}"`;
  return `<span class="aw-logo${o.sub ? " aw-full" : ""}${o.cls ? ` ${o.cls}` : ""}" ${name}>${markSvg()}<span class="aw-txt"><span class="aw-word">AFTERWEB</span>${o.sub ? `<span class="aw-sub">${SUBHEADING}</span>` : ""}</span></span>`;
}

const here = dirname(fileURLToPath(import.meta.url));
const FONT_DIR = join(here, "..", "..", "..", "art", "logo", "fonts");
const font64 = (file: string) => readFileSync(join(FONT_DIR, file)).toString("base64");

/** The fonts: Audiowide for the word, Space Grotesk 500 for the subheading. */
export const BRAND_FONT_CSS =
  `@font-face { font-family: "Audiowide"; font-display: block; src: url(data:font/woff2;base64,${font64("audiowide.woff2")}) format("woff2"); }\n` +
  `@font-face { font-family: "Space Grotesk"; font-weight: 500; font-display: block; src: url(data:font/woff2;base64,${font64("space-grotesk-500.woff2")}) format("woff2"); }`;

/** The logo's CSS (the source's proportions: the mark is 128 px tall beside a
 * 72 px word, 34 px apart; the subheading is 22 px, 14 px under the word;
 * never under 13 px, so it stays readable beside a small word). */
export const BRAND_CSS = `${BRAND_FONT_CSS}
.aw-logo { display: inline-flex; align-items: center; gap: .47em; line-height: 1; white-space: nowrap; vertical-align: middle; }
.aw-mark { display: block; flex: none; height: 1.78em; width: auto; aspect-ratio: ${MARK_VIEW.w} / ${MARK_VIEW.h}; overflow: visible; filter: drop-shadow(0 0 .08em rgba(53,201,255,.75)); }
.aw-txt { display: flex; flex-direction: column; }
.aw-word { font-family: "Audiowide", system-ui, sans-serif; font-weight: 400; letter-spacing: .06em; color: var(--aw-ink, #fff4d6); text-shadow: var(--aw-glow, 0 0 .25em rgba(53,201,255,.55), 0 0 .03em #fff); }
.aw-sub { margin-top: .19em; font: 500 max(.305em, 13px)/1.1 "Space Grotesk", system-ui, sans-serif; letter-spacing: .06em; color: var(--aw-sub, #9fb0d8); }
.aw-full .aw-mark { height: 2.1em; }
/* Season 0's sealed pack drawn on Season 1's pages (homeFacts.sealedPack): the logo in its wordmark's place. */
.spk .logo.aw-on { top: 21%; letter-spacing: 0; background: none; filter: none; font-size: calc(var(--pw) * .088); }
.aw-back { display: flex; flex-direction: column; align-items: center; gap: .55em; line-height: 1; }
.aw-back .aw-mark { height: 4.6em; }
.aw-light { --aw-ink: #1c2152; --aw-sub: #3f4a78; --aw-glow: 0 0 .2em rgba(53,201,255,.35); }`;

/** The logo as a card back carries it (until the Horizon back, item 3 of the
 * owner's 2026-12-03 list): the mark over AFTERWEB, centred. Decorative. */
export function backLogoHtml(): string {
  return `<span class="aw-back" aria-hidden="true">${markSvg()}<span class="aw-word">AFTERWEB</span></span>`;
}

/** A favicon: the mark on the app icon's indigo, as an SVG data URL. */
export function faviconLink(): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -2 124 144"><rect x="-12" y="-2" width="124" height="144" rx="20" fill="#0b0920"/>${MARK_INNER}</svg>`;
  return `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(svg)}">`;
}

/** A page title: "Afterweb · <page>". */
export const pageTitle = (page: string) => `${GAME_NAME} · ${page}`;
