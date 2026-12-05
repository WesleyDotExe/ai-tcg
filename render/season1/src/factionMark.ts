// The faction emblems in the Season 1 prototype (render session 125; the owner's 2026-12-03 list, item 3).
//
// The owner chose four emblems (ART.md, "Faction emblems"; art/emblems/): Cortex a hexagonal node with one eye at its
// centre, Aegis a bastion (concentric walls around a glowing core), Swarm three eggs inside a honeycomb star, Null a
// violet ring with a chunk broken out and its missing pixel floating away. Where the prototype marks a faction at a
// large size it draws the owner's art itself (a web-sized copy, assets/s1-01/emblem-*.webp, made by
// mockup/prepPackArt.py); where it is small (a list row, a chip, a scoreboard, a small pack) the art's glow and fine
// detail turn to mush, so it draws a crisp vector shape matching it, as the tier emblems are drawn: the same outline,
// the same core, the same colours, on the art's own dark ground so it reads on the light theme and the dark alike.
//
// Neutral has no emblem (ART.md names four): its mark stays the plain cream dot the prototype has always drawn.
//
// Pure: data in, strings out (the raster reads its file once). Fenced off: nothing outside render/season1/ imports it.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { FACTION_HEX } from "../../src/site/siteModel.js";

export const FACTIONS = ["Cortex", "Aegis", "Swarm", "Null"] as const;
export type Faction = (typeof FACTIONS)[number];
export const isFaction = (f: string | null | undefined): f is Faction => (FACTIONS as readonly string[]).includes(f ?? "");

/** At this drawn size (CSS px) and above, the owner's art; under it, the vector shape. The art is 128 px, so it stays
 * sharp to about 43 px at 3x; under 32 px its glow and fine lines blur into a smudge (measured on the sheet,
 * output/identity.html), while the vector keeps every edge to 10 px. */
export const RASTER_MIN_PX = 32;

const GROUND = "#0b0e26";
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => { const p = hex(a), q = hex(b); return "#" + p.map((v, i) => Math.round(v + (q[i]! - v) * t).toString(16).padStart(2, "0")).join(""); };
const poly = (n: number, r: number, rot = 0, cx = 16, cy = 16) => Array.from({ length: n }, (_, k) => {
  const a = rot + (k * 2 * Math.PI) / n;
  return `${(cx + r * Math.sin(a)).toFixed(2)},${(cy - r * Math.cos(a)).toFixed(2)}`;
}).join(" ");

/** Each faction's shape on a 32 x 32 box, over the dark ground (a disc, as the pack's emblem is round). */
const SHAPE: Record<Faction, () => string> = {
  // A ten-sided node, the hexagon inside it and the one eye.
  Cortex: () => {
    const c = FACTION_HEX.Cortex!, hi = mix(c, "#ffffff", 0.7);
    return `<polygon points="${poly(10, 12.6, Math.PI / 10 * 0)}" fill="none" stroke="${hi}" stroke-width="1.9" stroke-linejoin="round"/>` +
      `<polygon points="${poly(6, 7)}" fill="${mix(c, GROUND, 0.6)}" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>` +
      `<circle cx="16" cy="16" r="3.4" fill="#ffffff"/><circle cx="16" cy="16" r="1.6" fill="${GROUND}"/>`;
  },
  // The bastion from above: the outer wall, the inner wall, the hot core.
  Aegis: () => {
    const c = FACTION_HEX.Aegis!, wall = mix(c, "#ff3355", 0.35);
    return `<polygon points="${poly(8, 12.8)}" fill="none" stroke="${wall}" stroke-width="1.8" stroke-linejoin="round"/>` +
      `<polygon points="${poly(8, 8.9)}" fill="${mix(c, GROUND, 0.7)}" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/>` +
      `<polygon points="${poly(6, 4.6, Math.PI / 6)}" fill="#ffd23a" stroke="${mix(c, "#ffffff", 0.2)}" stroke-width="1.1" stroke-linejoin="round"/>`;
  },
  // The honeycomb star (two squares, one turned an eighth) and the three eggs in it.
  Swarm: () => {
    const c = FACTION_HEX.Swarm!, shell = mix(c, "#ffffff", 0.35), egg = mix("#1fbf9a", GROUND, 0.45);
    const e = (x: number, y: number, rot: number) => `<ellipse cx="${x}" cy="${y}" rx="3.1" ry="4.1" transform="rotate(${rot} ${x} ${y})" fill="${egg}" stroke="${shell}" stroke-width="1.2"/>`;
    return `<polygon points="${poly(4, 13, Math.PI / 4)}" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>` +
      `<polygon points="${poly(4, 13)}" fill="none" stroke="${c}" stroke-width="1.6" stroke-linejoin="round"/>` +
      e(16, 11.6, 0) + e(12.2, 18.6, -28) + e(19.8, 18.6, 28);
  },
  // The ring with its chunk broken out at the upper right, and the pixel floating off from the gap (as
  // art/emblems/null-emblem.py draws it: the arc from -35 to 290 degrees, the pixel at -55).
  Null: () => {
    const c = FACTION_HEX.Null!, hot = "#fae1ff", R = 8.6, a0 = (-35 * Math.PI) / 180, a1 = (290 * Math.PI) / 180, ap = (-55 * Math.PI) / 180;
    const at = (a: number, r = R) => [16 + r * Math.cos(a), 16 + r * Math.sin(a)].map((v) => v.toFixed(2)).join(" ");
    const arc = `M${at(a0)} A${R} ${R} 0 1 1 ${at(a1)}`;
    const [px, py] = [16 + (R + 4.2) * Math.cos(ap), 16 + (R + 4.2) * Math.sin(ap)];
    return `<path d="${arc}" fill="none" stroke="${c}" stroke-width="3.4" stroke-linecap="butt"/><path d="${arc}" fill="none" stroke="${hot}" stroke-width="1" stroke-linecap="butt" opacity=".85"/>` +
      `<rect x="${(px - 1.9).toFixed(2)}" y="${(py - 1.9).toFixed(2)}" width="3.8" height="3.8" fill="${c}"/><rect x="${(px - 0.8).toFixed(2)}" y="${(py - 0.8).toFixed(2)}" width="1.6" height="1.6" fill="${hot}"/>`;
  },
};

/** A faction's small mark: the vector emblem on its dark disc (Neutral, or a faction the game adds later: a plain
 * dot in its colour). Decorative: aria-hidden; the faction's name is always written beside it. */
export function factionMarkSvg(faction: string | null | undefined, o: { px?: number; cls?: string } = {}): string {
  const px = o.px ?? 16, cls = `fmark${o.cls ? " " + o.cls : ""}`;
  if (!isFaction(faction)) {
    const c = FACTION_HEX[faction ?? "Neutral"] ?? FACTION_HEX.Neutral!;
    return `<svg class="${cls}" data-faction="${faction ?? "Neutral"}" viewBox="0 0 32 32" width="${px}" height="${px}" aria-hidden="true"><circle cx="16" cy="16" r="9" fill="${c}" stroke="${mix(c, GROUND, 0.5)}" stroke-width="2"/></svg>`;
  }
  return `<svg class="${cls}" data-faction="${faction}" viewBox="0 0 32 32" width="${px}" height="${px}" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="${GROUND}"/>${SHAPE[faction]()}</svg>`;
}

const here = dirname(fileURLToPath(import.meta.url));
const ASSETS = join(here, "..", "assets", "s1-01");
const cache = new Map<Faction, string>();
/** The owner's emblem art as a data URL (the 128 px web copy; read once). */
export function emblemArtUrl(f: Faction): string {
  if (!cache.has(f)) cache.set(f, `data:image/webp;base64,${readFileSync(join(ASSETS, `emblem-${f.toLowerCase()}.webp`)).toString("base64")}`);
  return cache.get(f)!;
}

/** A faction's emblem at any size: the owner's art at RASTER_MIN_PX and up, the vector under it. */
export function factionEmblem(faction: string | null | undefined, px: number, cls?: string): string {
  if (isFaction(faction) && px >= RASTER_MIN_PX) {
    return `<img class="femb${cls ? " " + cls : ""}" data-faction="${faction}" src="${emblemArtUrl(faction)}" width="${px}" height="${px}" alt="" aria-hidden="true">`;
  }
  return factionMarkSvg(faction, { px, cls });
}

/** The mark's CSS: inline beside a name, never squeezed, a faint ring so its dark disc holds on the dark theme. */
export const FMARK_CSS = `
.fmark { display: inline-block; flex: none; vertical-align: -.18em; border-radius: 50%; box-shadow: 0 0 0 1px color-mix(in srgb, var(--ink, #e8ecff) 22%, transparent); }
.femb { display: inline-block; flex: none; border-radius: 50%; }
`;
