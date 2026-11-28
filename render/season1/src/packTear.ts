// The opening's grip and tear, after the pick (render session 96; the
// owner's Season 1 plan, phase 3, "the pack opening rework, part one: the
// build-up: shake, tear, sound, no strobe", on the Crest design the owner
// picked, with the owner's 2026-11-28 entry, points 6-9):
//
//   8. Tearing the top of the picked pack starts the opening.
//   9. The tear is easier to hit. The grab zone is the whole top band of the
//      pack (about its top quarter, the crimp included) plus a margin above
//      and to each side, at least 48 px tall on a phone; a drag that starts
//      anywhere in it and moves about a third of the pack's width, either
//      way, tears (it needn't follow a line; a slanted drag counts); a tap or
//      click in the zone still tears (the 600 ms tear); a cue shows where to
//      tear until the first tear.
//
// And FLASH.md's storyboard, beats 2-4: the grip (hold the pack: it leans to
// the finger and trembles harder the longer it is held; the honest tell, the
// top seam glowing in the best card's colour for a hit, rising and holding,
// never pulsing), the tear (the foil rips along the finger's path, scraps
// thrown off the head of the cut, light leaking through it), and the open
// (the strip flies off, one slow swell of light, only for a hit, and the
// cards rise out as a stack, backs up).
//
// Pure: the zone, the gesture, the tremble, the torn edge and the light
// levels as plain functions. The page runs the same functions (TEAR_JS), so
// the browser and the tests can never disagree.

import { RUNG_OF, TELL_BACKDROPS, type TellRung } from "../../src/packOpening.js";

/** The tuning (owner 2026-11-28, point 9's starting values, tuned by hand
 * on a desktop and a phone in render session 96). */
export const TEAR = {
  /** The grab band: the top share of the pack's height (crimp included). */
  band: 0.25,
  /** The margin above the pack and past each side, as a share of its width. */
  margin: 0.14,
  /** The zone is never shorter than this (px) on a touch screen, nor its margin thinner than this. */
  minTouchPx: 48,
  minMarginPx: 16,
  /** A drag tears once it has moved this share of the pack's width, any direction. */
  tearShare: 1 / 3,
  /** Movement under this (px) is still a tap or a hold. */
  slopPx: 8,
  /** A tap's tear plays by itself over this long (ms). */
  tapMs: 600,
  /** Once a drag has torn, the cut runs the rest of the way in this long (ms). */
  finishMs: 260,
  /** A press held this long, unmoved, is a grip (ms); before it, a release is a tap. */
  holdMs: 220,
} as const;

export interface Box { left: number; top: number; width: number; height: number }
export interface Zone { left: number; top: number; right: number; bottom: number }

/** The grab zone for a pack drawn at `pack` (screen px): its top band plus a
 * margin above and to each side; on a touch screen never under 48 px tall. */
export function tearZone(pack: Box, touch: boolean): Zone {
  const margin = Math.max(TEAR.minMarginPx, pack.width * TEAR.margin);
  const band = Math.max(pack.height * TEAR.band, touch ? TEAR.minTouchPx : 0);
  return { left: pack.left - margin, right: pack.left + pack.width + margin, top: pack.top - margin, bottom: pack.top + band };
}

export const inZone = (z: Zone, x: number, y: number) => x >= z.left && x <= z.right && y >= z.top && y <= z.bottom;

/** How far a drag from (x0, y0) to (x, y) has torn a pack `packW` px wide:
 * 0 to 1, by the distance moved in any direction (a slanted or crooked drag
 * counts as much as a straight one), and which way the cut runs (+1 left to
 * right, -1 right to left; a drag with no sideways part runs from the side
 * it started nearer). */
export function tearProgress(x0: number, y0: number, x: number, y: number, packW: number, packCentreX: number): { progress: number; dir: 1 | -1 } {
  const dx = x - x0, dy = y - y0;
  const dist = Math.hypot(dx, dy);
  const p = Math.max(0, Math.min(1, dist / (packW * TEAR.tearShare)));
  const dir: 1 | -1 = Math.abs(dx) >= 4 ? (dx > 0 ? 1 : -1) : (x0 <= packCentreX ? 1 : -1);
  return { progress: +p.toFixed(4), dir };
}

/** The cut's length across the pack (0 to 1 of its width) while the finger
 * drags: it leads the finger a little, so the head of the cut is where the
 * finger is going; at 1 (torn) the page runs it to the far edge. */
export const cutLength = (progress: number) => +Math.min(1, 0.08 + progress * 0.62).toFixed(4);

/** The grip's tremble: grows from 0.5 px to 3 px (at a 270 px pack; scaled
 * to the pack) over 1.6 s of holding, 18 times a second. A shake moves the
 * pack; it never changes the light. */
export const TREMBLE = { fromPx: 0.5, toPx: 3, rampMs: 1600, hz: 18, atPackPx: 270 } as const;
export function trembleAmp(heldMs: number, packPx: number): number {
  const k = Math.max(0, Math.min(1, heldMs / TREMBLE.rampMs));
  const eased = k * k * (3 - 2 * k);
  return +((TREMBLE.fromPx + (TREMBLE.toPx - TREMBLE.fromPx) * eased) * (packPx / TREMBLE.atPackPx)).toFixed(3);
}
/** The tremble's offset at `t` ms into the hold (two frequencies, so it reads as a hand, not a buzz). */
export function trembleAt(t: number, packPx: number): { x: number; y: number } {
  const a = trembleAmp(t, packPx), w = (2 * Math.PI * TREMBLE.hz) / 1000;
  return { x: +(a * Math.sin(w * t)).toFixed(3), y: +(a * 0.6 * Math.sin(w * 1.37 * t + 1.1)).toFixed(3) };
}

/** Where the tear runs: just under the top crimp (pack units of 100 x 160;
 * the crimp is 9 tall), so the strip that flies off is the seal and a sliver
 * of foil. */
export const TEAR_Y = 12.5;

/** A small seeded random source (mulberry32): the same `rip` always gives
 * the same numbers, so a tear can be drawn again exactly (the checks' stills),
 * and every tear on the site gets its own. It is cosmetic only: it shapes the
 * torn foil and has nothing to do with the pack's cards. */
export function ripRandom(rip: number): () => number {
  let a = rip >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** The torn foil's tuning (owner 2026-11-29, point 6: torn foil, not a drawn
 * line), in pack units (the pack is 100 x 160; at the pick row's 270 px one
 * unit is 2.7 px). */
export const FOIL = {
  /** The edge never strays further than this from TEAR_Y. */
  reach: 2.2,
  /** The gap behind the head opens to this (units), over `gapRamp` units of cut. */
  gap: 2.3, gapRamp: 20,
  /** Once torn through, the gap opens this much more as the strip lifts. */
  gapOpen: 3,
  /** The silver lining along the body's lip, and the thinner one on the strip's. */
  lining: [0.42, 1.05] as const, stripLining: [0.16, 0.42] as const,
  /** The lip's curl: how much more of the lining shows as it curls up, and the soft shadow under it. */
  curl: 0.55, curlRamp: 10, shadow: 1.2,
  /** The tip of the cut runs this far ahead of the cut's head (and so ahead of the finger), as a fine split. */
  tipLead: 3.2,
  /** Fibres: small strands of foil left along the cut. */
  fibres: [8, 14] as const,
} as const;

export interface Pt { x: number; y: number }

/** The torn edge as points across the pack (x 0-100, y in pack units of the
 * 160 height): ragged, not a regular zigzag (owner 2026-11-29, point 6):
 * uneven spacing, teeth of every size with now and then a deep notch, and a
 * slow wander under it, from a seeded walk (`rip`): a new edge on every tear,
 * the same edge for the same rip. Never further than FOIL.reach from TEAR_Y.
 * Both pieces are cut along this one line, so their edges match. */
export function tornEdge(rip = 96): Pt[] {
  const rnd = ripRandom(rip);
  const ph1 = rnd() * 6.283, ph2 = rnd() * 6.283, f1 = 0.05 + rnd() * 0.04, f2 = 0.16 + rnd() * 0.1;
  const pts: Pt[] = [];
  let x = 0, sign = rnd() < 0.5 ? 1 : -1, tooth = 0;
  for (;;) {
    // a slow wander under the teeth, then the tooth, held within FOIL.reach of the line
    const wander = 0.75 * Math.sin(x * f1 + ph1) + 0.3 * Math.sin(x * f2 + ph2);
    pts.push({ x: +x.toFixed(2), y: +Math.max(TEAR_Y - FOIL.reach, Math.min(TEAR_Y + FOIL.reach, TEAR_Y + wander + tooth)).toFixed(2) });
    if (x >= 100) break;
    const step = 0.6 + Math.pow(rnd(), 1.7) * 3.6;
    x = x + step > 99.2 ? 100 : x + step;
    if (rnd() < 0.78) sign = -sign; // mostly alternating, sometimes two teeth the same way
    const deep = rnd() < 0.07;
    const amp = deep ? 1.1 + rnd() * 0.6 : 0.08 + Math.pow(rnd(), 2) * 0.95;
    tooth = x >= 100 ? 0 : sign * amp;
  }
  return pts;
}

/** The silver lining's width at each point of the edge (units): uneven,
 * smoothed with its neighbours so it swells and thins like a real torn lip. */
export function liningWidths(edge: Pt[], rip = 96, range: readonly [number, number] = FOIL.lining): number[] {
  const rnd = ripRandom(rip ^ 0x5bd1e995);
  const raw = edge.map(() => range[0] + rnd() * (range[1] - range[0]));
  return raw.map((w, i) => +(((raw[i - 1] ?? w) + 2 * w + (raw[i + 1] ?? w)) / 4).toFixed(3));
}

/** A fibre: a short curved strand of foil from a point on the edge, hanging
 * from the body's lip (down) or the strip's (up). */
export interface Fibre { x: number; y: number; cx: number; cy: number; x2: number; y2: number; side: "body" | "strip"; w: number }
export function tornFibres(edge: Pt[], rip = 96): Fibre[] {
  const rnd = ripRandom(rip ^ 0x27d4eb2f);
  const n = FOIL.fibres[0] + Math.floor(rnd() * (FOIL.fibres[1] - FOIL.fibres[0] + 1));
  const out: Fibre[] = [];
  for (let k = 0; k < n; k++) {
    const i = 1 + Math.floor(rnd() * (edge.length - 2)), p = edge[i]!;
    const side = rnd() < 0.62 ? "body" : "strip", s = side === "body" ? 1 : -1;
    const len = 0.45 + rnd() * 1.25, ang = (rnd() - 0.5) * 1.6; // radians off the vertical
    const x2 = p.x + Math.sin(ang) * len, y2 = p.y + s * Math.cos(ang) * len;
    const bend = (rnd() - 0.5) * 0.9;
    out.push({ x: p.x, y: p.y, cx: +((p.x + x2) / 2 + bend).toFixed(3), cy: +((p.y + y2) / 2).toFixed(3), x2: +x2.toFixed(3), y2: +y2.toFixed(3), side, w: +(0.08 + rnd() * 0.12).toFixed(3) });
  }
  return out;
}

/** The torn edge from the side the cut starts, as far as it has run (`len`,
 * 0 to 1 of the width), ending at the head; and the fine split running
 * FOIL.tipLead units on ahead of it. */
export function cutRun(edge: Pt[], len: number, dir: 1 | -1, lead = 0): Pt[] {
  const x1 = dir > 0 ? len * 100 + lead : 100 - len * 100 - lead;
  const pts = dir > 0 ? edge : edge.slice().reverse();
  const out: Pt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    if (dir > 0 ? p.x <= x1 : p.x >= x1) { out.push(p); continue; }
    const a = pts[i - 1]; if (!a) break;
    const f = (x1 - a.x) / (p.x - a.x);
    out.push({ x: +x1.toFixed(3), y: +(a.y + (p.y - a.y) * f).toFixed(3) });
    break;
  }
  return out;
}

const smooth = (k: number) => { const t = Math.max(0, Math.min(1, k)); return t * t * (3 - 2 * t); };
const P = (p: Pt) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`;

/** Everything the cut draws at one moment, as SVG point lists in pack units:
 * - `gap`: the opening between the two lips (it widens behind the head, and
 *   further as the strip lifts: `open` 0 to 1);
 * - `lip`: the body's silver lining along the torn lip, wider where the lip
 *   has curled (`still`: reduced motion, the curl is drawn at rest, the same
 *   all along, so nothing moves but the cut itself);
 * - `shadow`: the soft shadow under the curled lip;
 * - `stripLip`: the strip's thinner lining, above the gap;
 * - `tip`: the fine split ahead of the head; `head`: where the cut is. */
export interface CutShape { gap: string; lip: string; shadow: string; stripLip: string; tip: string; head: Pt | null; fibres: Fibre[] }
export function cutShape(edge: Pt[], widths: number[], stripWidths: number[], fibres: Fibre[], len: number, dir: 1 | -1, open: number, still: boolean): CutShape {
  const run = cutRun(edge, len, dir);
  if (run.length < 2) return { gap: "", lip: "", shadow: "", stripLip: "", tip: "", head: run[0] ?? null, fibres: [] };
  const head = run[run.length - 1]!;
  const top: Pt[] = [], lipLow: Pt[] = [], shLow: Pt[] = [], stripHigh: Pt[] = [];
  for (const p of run) {
    const i = Math.max(0, edge.findIndex((q) => q.x >= p.x - 1e-6)), behind = Math.abs(head.x - p.x);
    const gap = FOIL.gap * smooth(behind / FOIL.gapRamp) + FOIL.gapOpen * open;
    const curl = still ? FOIL.curl : FOIL.curl * smooth(behind / FOIL.curlRamp);
    const lipW = (widths[i] ?? FOIL.lining[0]) * (1 + curl);
    top.push({ x: p.x, y: p.y - gap });
    lipLow.push({ x: p.x, y: p.y + lipW });
    shLow.push({ x: p.x, y: p.y + lipW + FOIL.shadow * (0.4 + curl) });
    stripHigh.push({ x: p.x, y: p.y - gap - (stripWidths[i] ?? FOIL.stripLining[0]) });
  }
  const tipRun = cutRun(edge, len, dir, FOIL.tipLead);
  const lo = Math.min(run[0]!.x, head.x), hi = Math.max(run[0]!.x, head.x);
  return {
    gap: [...run, ...top.slice().reverse()].map(P).join(" "),
    lip: [...run, ...lipLow.slice().reverse()].map(P).join(" "),
    shadow: [...lipLow, ...shLow.slice().reverse()].map(P).join(" "),
    stripLip: [...stripHigh, ...top.slice().reverse()].map(P).join(" "),
    tip: tipRun.slice(Math.max(0, run.length - 2)).map(P).join(" "),
    head,
    fibres: fibres.filter((f) => f.x >= lo && f.x <= hi && Math.abs(head.x - f.x) > 1.2),
  };
}

/** The lips the two pieces carry once they part (the open): the body's
 * silver lining and the shadow under its curl (at rest), and the strip's
 * thinner lining, each right on the torn edge (no gap: the pieces are apart). */
export function pieceLips(edge: Pt[], widths: number[], stripWidths: number[]): { body: string; shadow: string; strip: string } {
  const low: Pt[] = [], sh: Pt[] = [], high: Pt[] = [];
  edge.forEach((p, i) => {
    const w = (widths[i] ?? FOIL.lining[0]) * (1 + FOIL.curl);
    low.push({ x: p.x, y: p.y + w }); sh.push({ x: p.x, y: p.y + w + FOIL.shadow * (0.4 + FOIL.curl) });
    high.push({ x: p.x, y: p.y - (stripWidths[i] ?? FOIL.stripLining[0]) });
  });
  return {
    body: [...edge, ...low.slice().reverse()].map(P).join(" "),
    shadow: [...low, ...sh.slice().reverse()].map(P).join(" "),
    strip: [...high, ...edge.slice().reverse()].map(P).join(" "),
  };
}

/** A few tiny flecks of foil just ahead of the head of the cut (at the
 * finger): placed from the rip and how far the cut has run, so they shift as
 * the cut moves and hold still when it stops (and under reduced motion). */
export function tipFlecks(head: Pt, dir: 1 | -1, cut: number, rip = 96): { x: number; y: number; r: number }[] {
  const rnd = ripRandom((rip ^ Math.floor(cut * 60) * 0x9e3779b1) >>> 0);
  const out: { x: number; y: number; r: number }[] = [];
  for (let k = 0; k < 4; k++) out.push({ x: +(head.x + dir * (0.4 + rnd() * 2.6)).toFixed(2), y: +(head.y + (rnd() - 0.5) * 2.4).toFixed(2), r: +(0.16 + rnd() * 0.26).toFixed(2) });
  return out;
}

/** The two clip paths the torn pack is drawn with (CSS polygons in % of the
 * pack's box): the body below the torn edge and the strip above it, each
 * reaching past the box so the glow and the reflection aren't cut. */
export function tornClips(edge = tornEdge()): { body: string; strip: string } {
  const line = edge.map((p) => `${p.x.toFixed(2)}% ${((p.y / 160) * 100).toFixed(2)}%`);
  const lead = `-30% ${((edge[0]!.y / 160) * 100).toFixed(2)}%`, tail = `130% ${((edge[edge.length - 1]!.y / 160) * 100).toFixed(2)}%`;
  return {
    body: `polygon(${[lead, ...line, tail, "130% 160%", "-30% 160%"].join(", ")})`,
    strip: `polygon(${["-30% -40%", "130% -40%", tail, ...line.slice().reverse(), lead].join(", ")})`,
  };
}

// ---------- the light: the honest tell and the open ----------

/** What the page learns from the server after the pick: the best card's
 * finish, and nothing else until the reveal (render/season1/PACKS.md). */
export type BestFinish = keyof typeof RUNG_OF;

/** The rungs that are a hit (the storyboard: Full Art or better): the seam glows for these, and only these. */
const HIT_RUNGS: readonly TellRung[] = ["charged", "radiant", "overload"];
export const isHit = (best: BestFinish) => HIT_RUNGS.includes(RUNG_OF[best]);

/** The light each beat may make, as the alpha of a soft glow over the dark
 * foil (the storyboard's light plan, beats 2-4, with its reduced-flash
 * levels). The page's glows are white-ish colours at these alphas over a room
 * at 0.03; the flash sampler measures the built page against FLASH.md's
 * budget (at most one counted flash a second; reduced flash: none). */
export interface TearLight { colour: string | null; seam: number; leak: number; swell: number; swellArea: number }
export function tearLight(best: BestFinish, reducedFlash: boolean): TearLight {
  const hit = isHit(best);
  const colour = hit ? TELL_BACKDROPS[RUNG_OF[best]].glow : null;
  if (reducedFlash) return { colour: colour ?? "#9fb4ff", seam: hit ? 0.22 : 0, leak: hit ? 0.2 : 0.18, swell: hit ? 0.1 : 0.06, swellArea: 0.45 };
  // Without a hit the open's light is the room's own blue, low: a swell is
  // the honest tell's job, so a plain pack's open never looks like a hit.
  return { colour: colour ?? "#9fb4ff", seam: hit ? 0.85 : 0, leak: hit ? 0.75 : 0.45, swell: hit ? 0.55 : 0.16, swellArea: 0.45 };
}

/** The swell's timing (the storyboard's beat 4: rise 300 ms, hold 100, fall 800). */
export const SWELL = { riseMs: 300, holdMs: 100, fallMs: 800 } as const;
/** The open: the strip flies off, then the stack of five rises out of the pack, backs up. */
export const OPEN = { stripMs: 650, stackDelayMs: 180, stackMs: 1100, cards: 5 } as const;

/** The script the page runs: the same functions and numbers, as plain JavaScript. */
export const TEAR_JS = `const TEAR=${JSON.stringify(TEAR)};const TREMBLE=${JSON.stringify(TREMBLE)};const SWELL=${JSON.stringify(SWELL)};const OPEN=${JSON.stringify(OPEN)};` +
  `const tearZone=${tearZone.toString()};const inZone=${inZone.toString()};const tearProgress=${tearProgress.toString()};const cutLength=${cutLength.toString()};` +
  `const trembleAmp=${trembleAmp.toString()};const trembleAt=${trembleAt.toString()};const TEAR_Y=${TEAR_Y};const FOIL=${JSON.stringify(FOIL)};` +
  `const ripRandom=${ripRandom.toString()};const tornEdge=${tornEdge.toString()};const liningWidths=${liningWidths.toString()};const tornFibres=${tornFibres.toString()};` +
  `const cutRun=${cutRun.toString()};const smooth=${smooth.toString()};const P=${P.toString()};const cutShape=${cutShape.toString()};const pieceLips=${pieceLips.toString()};const tipFlecks=${tipFlecks.toString()};const tornClips=${tornClips.toString()};`;
