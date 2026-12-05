// The tier emblems and the tier steps (render session 109; the owner's two 2026-11-30 Ladder entries).
//
// Six emblems, one per tier (Bronze, Silver, Gold, Platinum, Diamond, Mythic), each a step up in the Home's
// neon-glass look: a dark core lit by its tier's colour, the silhouette growing richer with the tier (a plain shield,
// then fins, laurels, a hexagonal crest with wings, a faceted gem with spikes, and Mythic's crowned gem on a star of
// rays). Each tier has its own shape, so no tier is told apart by colour alone. Drawn in code (no outside service);
// the January art plan may replace them with commissioned artwork later (owner decision 2).
//
// The steps (owner decision 3): every tier below Mythic has three steps, numbered upwards (Silver 2, Silver 3, then
// Gold 1), splitting the tier's rating band into thirds; you move with your rating (no promotion matches). Mythic is
// the top rank: one emblem, no steps (decision 4). The steps are a Season 1 ladder rule drawn on the Season 1 Home;
// the server side waits for Season 1's server, and Season 0 is not changed (decision 5).
//
// Pure: data in, strings out. Fenced off: nothing outside render/season1/ imports it.

import { TIER_HEX } from "../../src/site/siteStanding.js";
import { FACTION_HEX } from "../../src/site/siteModel.js";

export const STEPS = 3;
export type Tier = { tier: string; from: number | null };

/** A tier's rating band: its floor to the next tier's floor. Bronze has no floor: it is measured over the next tier's
 * span below Silver (as `climbOf` does), so its three steps are as wide as Silver's. The top tier has no ceiling. */
export function tierBands(tiers: Tier[]): { tier: string; from: number; to: number | null }[] {
  const floors = tiers.map((t) => t.from);
  return tiers.map((t, i) => {
    const next = floors[i + 1] ?? null;
    if (t.from !== null) return { tier: t.tier, from: t.from, to: next };
    const after = floors[i + 2] ?? null;
    const span = next !== null && after !== null ? after - next : 150;
    return { tier: t.tier, from: (next ?? 0) - span, to: next };
  });
}

/** The ratings where each tier's steps meet (two a tier below the top): the ladder's tick lines. */
export function stepTicks(tiers: Tier[]): number[] {
  return tierBands(tiers).flatMap((b) => (b.to === null ? [] : [1, 2].map((k) => b.from + (k * (b.to! - b.from)) / STEPS)));
}

export type TierStep =
  | { kind: "placement"; done: number; of: number; pct: number }
  | { kind: "step"; tier: string; step: number; name: string; next: string; points: number; pct: number; stepFrom: number; stepTo: number }
  | { kind: "top"; tier: string; name: string; pct: 100 };

/** Where a rating sits: its tier, its step in the tier (1-3), the next step's name and the points to it, and how far
 * through the current step it is (the emblem's ring). In placement: the placement count instead. */
export function tierStepOf(tiers: Tier[], rating: number, placement: { placed: boolean; done: number; of: number }): TierStep {
  if (!placement.placed) return { kind: "placement", done: placement.done, of: placement.of, pct: (100 * placement.done) / placement.of };
  const bands = tierBands(tiers);
  let i = 0;
  bands.forEach((b, k) => { if (rating >= b.from) i = k; });
  const b = bands[i]!;
  if (b.to === null) return { kind: "top", tier: b.tier, name: b.tier, pct: 100 };
  const third = (b.to - b.from) / STEPS;
  const step = Math.min(STEPS, Math.max(1, Math.floor((rating - b.from) / third) + 1));
  const stepFrom = b.from + (step - 1) * third, stepTo = stepFrom + third;
  const up = bands[i + 1]!;
  const next = step < STEPS ? `${b.tier} ${step + 1}` : up.to === null ? up.tier : `${up.tier} 1`;
  return { kind: "step", tier: b.tier, step, name: `${b.tier} ${step}`, next, points: Math.ceil(stepTo - rating), pct: Math.max(0, Math.min(100, (100 * (rating - stepFrom)) / third)), stepFrom, stepTo };
}

/** The words under the emblem (and the ring's meaning): the points to the next step, or the placement left. */
export function stepWords(s: TierStep): string {
  return s.kind === "placement" ? `${s.of - s.done} more to place` : s.kind === "top" ? "Top tier" : `${s.points} to ${s.next}`;
}

/* --------------------------------------------------------------- drawing */

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Mix two #rrggbb colours: t = 0 is a, 1 is b. */
export function mix(a: string, b: string, t: number): string {
  const p = hex(a), q = hex(b);
  return "#" + p.map((v, i) => Math.round(v + (q[i]! - v) * t).toString(16).padStart(2, "0")).join("");
}
const CORE = "#0b0e26";
let uid = 0;

/* Mythic's colour (owner 2026-12-03, render 125): all four faction colours mixed, a prism of cyan, orange, green and
   violet, so the top rank belongs to no faction (Season 0's Mythic was plain violet, Null's colour). Where a fill or
   stroke can take a gradient (the emblem, the badge's ring, the ladder's Mythic level, the tier pill) it is the prism
   itself; where one colour is needed (a glow, a line on the chart) it is the four averaged. Season 0's TIER_HEX is not
   changed (render/src/site/siteStanding.ts): Season 1's pages read S1_TIER_HEX. */
export const MYTHIC_PRISM: readonly string[] = (["Cortex", "Aegis", "Swarm", "Null"] as const).map((f) => FACTION_HEX[f]!);
const avg = (cs: readonly string[]) => "#" + [0, 1, 2].map((i) => Math.round(cs.reduce((n, c) => n + hex(c)[i]!, 0) / cs.length).toString(16).padStart(2, "0")).join("");
export const MYTHIC_SOLO = avg(MYTHIC_PRISM);
export const S1_TIER_HEX: Record<string, string> = { ...TIER_HEX, Mythic: MYTHIC_SOLO };
/** The prism as SVG gradient stops (each stop's colour mixed toward `toward` by `t`: lighter or deeper versions). */
// Banded, not blended: each colour holds a quarter with a short crossing to the next. A smooth blend runs orange into
// green through olive and brown (render 125's first try muddied Mythic's wings), which is none of the four.
const PRISM_EDGE = 0.06;
const prismBands = (): [number, number][] => MYTHIC_PRISM.map((_, i, a) => [i === 0 ? 0 : i / a.length + PRISM_EDGE / 2, i === a.length - 1 ? 1 : (i + 1) / a.length - PRISM_EDGE / 2]);
const prismStops = (toward = "#ffffff", t = 0) => prismBands().map(([a, b], i) => { const c = mix(MYTHIC_PRISM[i]!, toward, t); return `<stop offset="${a.toFixed(3)}" stop-color="${c}"/><stop offset="${b.toFixed(3)}" stop-color="${c}"/>`; }).join("");
/** An SVG linearGradient of the prism (diagonal by default), for a fill or a stroke: `url(#id)`. */
export function prismGradient(id: string, o: { toward?: string; t?: number; x2?: number; y2?: number } = {}): string {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="${o.x2 ?? 1}" y2="${o.y2 ?? 1}">${prismStops(o.toward, o.t)}</linearGradient>`;
}
/** The prism as a CSS gradient (for a pill's or a bar's background); `a` the share of colour over transparent. */
export function prismCss(angle = "90deg", a = 100): string {
  return `linear-gradient(${angle}, ${prismBands().map(([x, y], i) => { const c = MYTHIC_PRISM[i]!, v = a >= 100 ? c : `color-mix(in srgb, ${c} ${a}%, transparent)`; return `${v} ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`; }).join(", ")})`;
}

/** The six silhouettes on a 100 x 100 box (the emblem's body sits in y 4-86; the pips go under it). Each returns
 * the body path(s) and the inner motif; `c` the tier colour, `g` the body's gradient id. */
const SHIELD = "M50 7 L81 18 V43 C81 63 67 76 50 85 C33 76 19 63 19 43 V18 Z";
const SHIELD_IN = "M50 15 L73 23.5 V43 C73 58 63 68 50 75 C37 68 27 58 27 43 V23.5 Z";
const HEX = "M50 6 L80 23 V63 L50 82 L20 63 V23 Z";
const HEX_IN = "M50 15 L72 27.5 V58.5 L50 72.5 L28 58.5 V27.5 Z";
const GEM = "M50 8 L76 30 L50 84 L24 30 Z";
const wing = (side: 1 | -1, y: number, len: number, c: string, o = 1) => {
  const x0 = 50 + side * 22, x1 = 50 + side * (22 + len);
  return `<path d="M${x0} ${y} L${x1} ${y - 9} L${x1 - side * 5} ${y + 1} L${x1} ${y + 2} L${x1 - side * 7} ${y + 11} L${x0} ${y + 12} Z" fill="${c}" opacity="${o}"/>`;
};
const leaf = (x: number, y: number, rot: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="8" transform="rotate(${rot} ${x} ${y})" fill="${c}"/>`;

function silhouette(tier: string, c: string, light: string, deep: string, g: string): string {
  const edge = `stroke="${light}" stroke-width="2.4" stroke-linejoin="round"`;
  const glow = (d: string) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="7" stroke-linejoin="round" opacity=".28"/>`;
  switch (tier) {
    case "Bronze":
      return `${glow(SHIELD)}<path d="${SHIELD}" fill="url(#${g})" ${edge}/><path d="${SHIELD_IN}" fill="${CORE}"/><path d="M34 40 L50 52 L66 40" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    case "Silver":
      return `${glow(SHIELD)}<path d="M19 22 L8 34 L19 46 Z M81 22 L92 34 L81 46 Z" fill="${deep}" stroke="${light}" stroke-width="1.6" stroke-linejoin="round"/><path d="${SHIELD}" fill="url(#${g})" ${edge}/><path d="${SHIELD_IN}" fill="${CORE}"/><path d="M34 34 L50 45 L66 34 M34 47 L50 58 L66 47" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
    case "Gold": {
      const leaves = [0, 1, 2, 3].map((k) => leaf(16 - k * 1.5, 30 + k * 13, -28 + k * 14, c) + leaf(84 + k * 1.5, 30 + k * 13, 28 - k * 14, c)).join("");
      return `<g opacity=".95">${leaves}</g>${glow(SHIELD)}<path d="${SHIELD}" fill="url(#${g})" ${edge}/><path d="${SHIELD_IN}" fill="${CORE}"/><path d="M50 30 L54 41 L65.5 41.5 L56.5 48.5 L59.5 60 L50 53.5 L40.5 60 L43.5 48.5 L34.5 41.5 L46 41 Z" fill="${c}"/>`;
    }
    case "Platinum":
      return `${wing(-1, 34, 26, deep)}${wing(1, 34, 26, deep)}${glow(HEX)}<path d="${HEX}" fill="url(#${g})" ${edge}/><path d="${HEX_IN}" fill="${CORE}"/><g fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"><path d="M50 32 L60 44 L50 56 L40 44 Z" fill="${c}" fill-opacity=".35"/><path d="M50 21 V32 M50 56 V66 M31 44 H40 M60 44 H69"/></g><g fill="${c}"><circle cx="50" cy="21" r="2.4"/><circle cx="50" cy="66" r="2.4"/><circle cx="31" cy="44" r="2.4"/><circle cx="69" cy="44" r="2.4"/></g>`;
    case "Diamond":
      return `${wing(-1, 30, 30, deep)}${wing(1, 30, 30, deep)}${wing(-1, 44, 22, deep, 0.8)}${wing(1, 44, 22, deep, 0.8)}<path d="M38 18 L42 4 L46 16 M54 16 L58 4 L62 18" fill="${c}" stroke="${light}" stroke-width="1.4" stroke-linejoin="round"/>${glow(GEM)}<path d="${GEM}" fill="url(#${g})" ${edge}/><path d="M50 17 L67 31 L50 71 L33 31 Z" fill="${CORE}"/><g fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"><path d="M33 31 H67 M42 31 L50 17 L58 31 M42 31 L50 71 L58 31"/></g><path d="M42 31 L50 17 L58 31 Z" fill="${c}" opacity=".55"/>`;
    case "Mythic": {
      const rays = Array.from({ length: 16 }, (_, k) => {
        const a = (k * Math.PI) / 8, r = k % 2 ? 40 : 47;
        return `${(50 + r * Math.sin(a)).toFixed(1)} ${(46 - r * Math.cos(a)).toFixed(1)} ${(50 + 20 * Math.sin(a + Math.PI / 16)).toFixed(1)} ${(46 - 20 * Math.cos(a + Math.PI / 16)).toFixed(1)}`;
      }).join(" ");
      return `<polygon points="${rays}" fill="${deep}" stroke="${c}" stroke-width="1.2" opacity=".9"/>${wing(-1, 38, 26, deep)}${wing(1, 38, 26, deep)}<path d="M30 26 L36 12 L43 22 L50 6 L57 22 L64 12 L70 26 Z" fill="${c}" stroke="${light}" stroke-width="1.6" stroke-linejoin="round"/>${glow("M50 24 L74 40 L50 84 L26 40 Z")}<path d="M50 24 L74 40 L50 84 L26 40 Z" fill="url(#${g})" ${edge}/><path d="M50 32 L65 42 L50 73 L35 42 Z" fill="${CORE}"/><circle cx="50" cy="47" r="7.5" fill="${c}"/><circle cx="50" cy="47" r="3.2" fill="#fff"/>`;
    }
    default:
      return `<path d="${SHIELD}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="5 4"/>`;
  }
}

/** One tier's emblem as an SVG (decorative: aria-hidden; its holder carries the tier's name). `pips` draws the three
 * step slots under the body with `pips` of them lit (null: no pips, as on the ladder's small emblems and Mythic). */
export function emblemSvg(tier: string, o: { pips?: number | null; px?: number; cls?: string; dim?: boolean; box?: { x: number; y: number; s: number } } = {}): string {
  const g = `eg${++uid}`;
  let c = S1_TIER_HEX[tier] ?? "#9aa0b8", light = mix(c, "#ffffff", 0.55), deep = mix(c, CORE, 0.55);
  let grad = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${deep}"/></linearGradient></defs>`;
  if (tier === "Mythic") {
    // The prism: the body lit by the four colours across it, the crown, rays, wings and the gem's heart in them too.
    grad = `<defs>${prismGradient(g, { toward: "#ffffff", t: 0.3 })}${prismGradient(`${g}c`)}${prismGradient(`${g}d`, { toward: CORE, t: 0.3, y2: 0 })}</defs>`;
    c = `url(#${g}c)`; deep = `url(#${g}d)`; light = mix(MYTHIC_SOLO, "#ffffff", 0.7);
  }
  const pips = o.pips == null ? "" : `<g class="pips"><rect x="29" y="87" width="42" height="14" rx="7" fill="${CORE}" stroke="${c}" stroke-width="1" stroke-opacity=".6"/>${[0, 1, 2].map((k) => `<circle class="${k < o.pips! ? "on" : "off"}" cx="${38 + k * 12}" cy="94" r="4.4" fill="${k < o.pips! ? light : CORE}" stroke="${c}" stroke-width="1.8"${k < o.pips! ? "" : ' opacity=".7"'}/>`).join("")}</g>`;
  const size = o.box ? ` x="${o.box.x.toFixed(1)}" y="${o.box.y.toFixed(1)}" width="${o.box.s}" height="${o.box.s}"` : o.px ? ` width="${o.px}" height="${o.px}"` : "";
  return `<svg class="emblem${o.cls ? " " + o.cls : ""}" data-tier="${tier}" viewBox="0 0 100 100"${size} aria-hidden="true"${o.dim ? ' opacity=".55"' : ""}>${grad}${silhouette(tier, c, light, deep, g)}${pips}</svg>`;
}

/** The placement emblem's two lines (owner 2026-12-03 fix 2: "3/5 placed" overflowed the shield on a wider sans).
 * Both sit up in the shield's wide part, clear of where its sides curve in: the count's baseline at 45 (20 units,
 * its top near 31, where the shield is 62 wide), "placed" at 59 (10.5 units; where its descender ends, about 62,
 * the shield is still about 51 wide inside its stroke and the word about 37 in the widest sans tried).
 * ci/tier-emblem-check.mjs measures the fit in six fonts at every size the badge is drawn. */
export const PLACE_TEXT = { count: { y: 45, size: 20 }, cap: { y: 59, size: 10.5 } } as const;

/** The placement emblem: the shield outlined and dimmed, the count inside (owner decision 1: "a player still placing
 * sees the emblem dimmed and outlined with the placement count"). */
export function placementEmblemSvg(done: number, of: number): string {
  return `<svg class="emblem placing" viewBox="0 0 100 100" aria-hidden="true"><path d="${SHIELD}" fill="color-mix(in srgb, currentColor 6%, transparent)" stroke="currentColor" stroke-width="2.6" stroke-dasharray="6 4" stroke-linejoin="round" opacity=".75"/><text x="50" y="${PLACE_TEXT.count.y}" text-anchor="middle" class="ecount">${done}/${of}</text><text x="50" y="${PLACE_TEXT.cap.y}" text-anchor="middle" class="ecap">placed</text></svg>`;
}

/** The Ladder L hero (owner decision 1): the player's emblem in a ring that is the progress to the next step, the
 * points under it as small text. Replaces the tier's text label: the name is in its accessible name and title (and a
 * screen-reader-only line, so every size of the tile names the same tier). */
export function emblemBadge(s: TierStep): string {
  const R = 46, C = 2 * Math.PI * R;
  const pct = s.pct;
  const myth = s.kind === "top" && s.tier === "Mythic";
  const rg = myth ? `er${++uid}` : "";
  const ring = `<svg class="ering" viewBox="0 0 100 100" aria-hidden="true">${myth ? `<defs>${prismGradient(rg)}</defs>` : ""}<circle cx="50" cy="50" r="${R}" class="trk"/>${pct > 0 ? `<circle cx="50" cy="50" r="${R}" class="prg"${myth ? ` style="stroke:url(#${rg})"` : ""} stroke-dasharray="${((pct / 100) * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 50 50)"/>` : ""}</svg>`;
  const tier = s.kind === "placement" ? "Placement" : s.tier;
  const inner = s.kind === "placement" ? placementEmblemSvg(s.done, s.of) : emblemSvg(s.tier, { pips: s.kind === "step" ? s.step : null });
  const said = s.kind === "placement" ? `In placement, ${s.done} of ${s.of} matches played; ${stepWords(s)}` : s.kind === "top" ? `${s.tier}, the top rank` : `${s.tier}, step ${s.step} of ${STEPS}; ${stepWords(s)}, ${Math.round(s.pct)}% of the way`;
  const title = s.kind === "step" ? s.name : tier;
  const tc = S1_TIER_HEX[tier] ?? "#9aa0b8";
  return `<div class="temb${s.kind === "placement" ? " placing" : ""}" data-fact="tier" data-step="${s.kind === "step" ? s.step : ""}" style="--tc:${tc}" role="img" aria-label="${said}" title="${title}"><span class="vh">${s.kind === "placement" ? `${s.done} of ${s.of} matches` : tier}</span>${ring}<span class="emi">${inner}</span></div>`;
}

export const EMBLEM_CSS = `
/* The tier emblem (render 109, owner 2026-11-30): Ladder L's hero beside the ladder. Its size is a share of the
   grid's unit, so it fits at 191, 218 and 231 px alike. The ring is the progress to the next step, in the tier's
   colour pulled toward the ink so it reads on the glass in light and dark. */
.temb { --px: calc(var(--unit, 218px) * .5); position: relative; width: var(--px); height: var(--px); flex: none; display: grid; place-items: center; }
.temb .ering { position: absolute; inset: 0; width: 100%; height: 100%; }
.temb .ering circle { fill: none; stroke-width: 4.5; } .temb .ering .trk { stroke: color-mix(in srgb, var(--ink) 14%, transparent); }
.temb .ering .prg { stroke: color-mix(in srgb, var(--tc) 62%, var(--ink)); stroke-linecap: round; }
.temb .emi { width: 80%; height: 80%; display: grid; place-items: center; filter: drop-shadow(0 0 calc(var(--px) * .06) color-mix(in srgb, var(--tc) 55%, transparent)); }
.temb .emi svg { width: 100%; height: 100%; overflow: visible; }
.temb.placing .emi { filter: none; color: var(--muted); }
.emblem .ecount { font: 700 ${PLACE_TEXT.count.size}px var(--sans); fill: var(--ink); letter-spacing: 0; } .emblem .ecap { font: 700 ${PLACE_TEXT.cap.size}px var(--sans); fill: var(--muted); letter-spacing: 0; }
`;
