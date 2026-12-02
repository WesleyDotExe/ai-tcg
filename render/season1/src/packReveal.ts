// The opening's reveal (render session 98; the owner's Season 1 plan, phase
// 3: "the pack opening rework in two parts ... then the reveal and big-pull
// moments within the flash limit, plus a reduced-flash setting"). FLASH.md's
// storyboard beats 5-8 (plain cards, the build, the hit, the summary) and the
// big pull's takeover (7a-7c), played from the stack of backs render 96
// leaves on screen after the tear.
//
// Pure: the reveal's plan per card, its light levels, the stand-in server's
// answer, the Zero-Day terminal's lines and the colours the reveal may use.
// The page runs the same functions and numbers (REVEAL_JS), so the browser
// and the tests can't disagree. The build's own timing (its glow stages, the
// pauses, the flip) is Season 0's reveal ladder (src/packOpening.ts,
// revealBuildOf: the owner's escalation, "no finish builds shorter than one
// below it"); what changes is the light it makes: one bloom per hit, capped,
// rising over 250 ms and falling over 900 ms, never Season 0's instant
// screen flash.

import { RUNG_OF, TELL_BACKDROPS, type PackReveal, type RevealCard, type RevealKind } from "../../src/packOpening.js";
import type { BestFinish } from "./packTear.js";

/** The beats' timings (ms), from the storyboard. */
export const REVEAL = {
  /** Beat 5: a plain card turns about its long edge (edge-on at the middle, so the change is a sliver, never a full-card cut)... */
  snapFlipMs: 150,
  /** ...and flies off to the right on the next tap. */
  flyMs: 300,
  /** Reduced motion: the face cross-fades instead of the flip, and the card slides instead of flying. */
  fadeMs: 200,
  /** Beat 6: the room dims while a held card builds (reduced flash: a slower fade). */
  dimMs: 500,
  dimReducedMs: 900,
  /** Beat 7: the bloom (rise, fall) and the room coming back up behind it. */
  bloomRiseMs: 250,
  bloomFallMs: 900,
  roomUpMs: 700,
  /** Big lights at least this far apart (FLASH.md's budget): a bloom that would start sooner waits. */
  minGapMs: 1000,
  /** The finish's own shine starts once the bloom has fallen. */
  shineAfterMs: 250 + 900,
  /** A held card that isn't a hit lands on a soft settle under the flash line (no bloom: one bloom per hit). */
  settleMs: 600,
  /** Beat 8: the fan deals in 70 ms apart... */
  fanStepMs: 70,
  fanMs: 420,
  /** ...as a cross-fade: the last card fades out as the fan fades in, so the screen's light moves slowly (render 98:
   * the last card cut away and the fan popping in made a counted flash on top of the bloom's fall). */
  sumFadeMs: 500,
  fanFadeMs: 650,
  /** The fan's finishes start their shine once it has settled. */
  fanShineAfterMs: 1100,
  /** NEW stamps after the fan, this far apart. */
  stampStepMs: 160,
} as const;

/** The Zero-Day takeover (BIG_PULL 7a-7c), ms. */
export const ZERO_DAY = {
  blackMs: 600,
  blackReducedMs: 900,
  /** Each character typed, the pause between lines, and the hold after the last line. */
  typeMs: 26,
  lineGapMs: 170,
  holdMs: 520,
  /** The terminal fading out as the card arrives, the arrival's scale and its length. */
  fadeMs: 500,
  arriveMs: 900,
  fromScale: 1.5,
  /** The cursor blinks at 1.25 Hz (on a tiny area). */
  cursorMs: 800,
  /** The ring round the card turns once in this long. */
  ringTurnMs: 12000,
} as const;

/** What the terminal types (phosphor green), in order. The first line is the
 * heading. */
export const ZERO_DAY_LINES = [
  "ZERO-DAY DETECTED",
  "> scanning set S1-01 ......... 1 anomaly",
  "> privilege ................. ROOT",
  "> payload ................... unsigned",
  "> containment ............... FAILED",
] as const;

/** Every colour the reveal's lights and takeover use beyond the finishes'
 * own glows: phosphor, the Zero-Day bloom (a cold green-white) and the ring's
 * two bands (green and violet). None is saturated red (the test checks, with
 * WCAG's measure). */
export const REVEAL_COLOURS = {
  phosphor: "#6dffa8",
  phosphorDim: "#2f9f62",
  zeroDayBloom: "#dcffee",
  ringA: "#3dff9a",
  ringB: "#9a6bff",
  room: "#9fb4ff",
} as const;

/** Each reveal kind's colour: its tell rung's glow (Season 0's ladder of colours). */
export const TELL_GLOW = Object.fromEntries(Object.entries(RUNG_OF).map(([k, r]) => [k, TELL_BACKDROPS[r].glow])) as Record<RevealKind, string>;

/** How a card is revealed on this page. */
export type RevealMode = "snap" | "held" | "zeroDay";

/** A card as the stand-in server sends it after the tear: what the face code
 * draws and what the reveal needs. No seed, no odds. */
export interface AnswerCard {
  copyId: string;
  face: RevealCard["face"];
  finish: RevealCard["finish"];
  reveal: RevealKind;
  slot: RevealCard["slot"];
  collectorNumber: string;
  hit: boolean;
  isNew: boolean;
  ownedAfter: number;
  prototype: RevealCard["prototype"];
  secret: RevealCard["secret"];
  build: Pick<RevealCard["build"], "step" | "weight" | "held" | "stages" | "flipMs" | "dim" | "shakePx" | "shakeMs" | "bass" | "motes" | "ward" | "hold" | "pitch" | "timeline">;
}

/** The stand-in server's answer to "the pack is torn: its cards" (one pack,
 * the picked slot's). */
export interface OpenAnswer {
  setCode: string;
  packPoints: number;
  /** Packs still waiting after this one (render 122): the site's open answers the wallet, and this is its
   * `wallet.unopenedPacks.length`. The summary's Open another goes to the next one's row; at 0 it reads Get packs. */
  waitingAfter?: number;
  cards: AnswerCard[];
}

/** The server's answer, cut from a full opening (the showcase's real
 * openings, from the economy's own store): only what the page draws. */
export function answerOf(r: PackReveal): OpenAnswer {
  return {
    setCode: r.setCode,
    packPoints: r.packPoints,
    cards: r.cards.map((c) => ({
      copyId: c.copyId, face: c.face, finish: c.finish, reveal: c.reveal, slot: c.slot, collectorNumber: c.collectorNumber,
      hit: c.hit, isNew: c.isNew, ownedAfter: c.ownedAfter, prototype: c.prototype, secret: c.secret,
      build: {
        step: c.build.step, weight: c.build.weight, held: c.build.held, stages: c.build.stages, flipMs: c.build.flipMs, dim: c.build.dim,
        shakePx: c.build.shakePx, shakeMs: c.build.shakeMs, bass: c.build.bass, motes: c.build.motes, ward: c.build.ward, hold: c.build.hold,
        pitch: c.build.pitch, timeline: c.build.timeline,
      },
    })),
  };
}

/** Which showcase pack the stand-in answers with for each best finish (the
 * `?best=` the pick page already takes for the tell). */
export const STANDIN_PACK: Record<BestFinish, string> = {
  plain: "No hit", foil: "Foil", fullArt: "Full Art", altArt: "Alt Art", glitch: "Glitch", secret: "Secret", gold: "Gold", prototype: "Prototype", zeroDay: "Zero-Day",
};

/** One card's plan on this page. */
export interface CardPlan {
  mode: RevealMode;
  /** A hit (Full Art or better): the only cards that bloom. */
  hit: boolean;
  /** The glow stages before the flip (ms from the tap, colour), Season 0's ladder. */
  stages: { at: number; colour: string }[];
  /** When the flip starts and how long it takes (ms from the tap). */
  flipAt: number;
  flipMs: number;
  /** The card's colour: its finish's glow (the tell's rung), Zero-Day's cold green-white. */
  colour: string;
  /** After it lands, before a tap moves on (a tap during it is ignored). */
  holdMs: number;
}

export function planCard(c: Pick<AnswerCard, "reveal" | "hit" | "build">): CardPlan {
  const colour = c.reveal === "zeroDay" ? REVEAL_COLOURS.zeroDayBloom : TELL_GLOW[c.reveal];
  if (!c.build.held) return { mode: "snap", hit: false, stages: [], flipAt: 0, flipMs: REVEAL.snapFlipMs, colour, holdMs: c.build.hold };
  return {
    mode: c.reveal === "zeroDay" ? "zeroDay" : "held",
    hit: c.hit,
    stages: c.build.timeline.stages.map((s) => ({ at: s.at, colour: s.colour })),
    flipAt: c.build.timeline.flipAt,
    flipMs: c.build.flipMs,
    colour,
    holdMs: c.build.hold,
  };
}

/** The light each beat may make, as the alpha of a soft glow over the dark
 * room (the storyboard's light plan, beats 6-7 and 7c, with its reduced-flash
 * levels). The flash sampler measures the built page against FLASH.md's
 * budget: at most one counted flash a second, big lights at least 1 s apart;
 * with Reduce flashing, none at all. */
export interface RevealLight {
  /** The dark layer over the room while a card builds (the room going darker is a light change too: slow). */
  dim: number;
  /** The glow round the card's back at each stage: it only ever climbs. */
  glow: number[];
  /** The bloom's peak (0 for a card that isn't a hit). */
  bloom: number;
  /** The settle a held card that isn't a hit lands on. */
  settle: number;
  /** The blackout's depth (Zero-Day) and the terminal's glow. */
  black: number;
  terminal: number;
}

export function revealLight(c: Pick<AnswerCard, "reveal" | "hit" | "build">, reducedFlash: boolean): RevealLight {
  const w = c.build.weight;
  const stages = c.build.held ? c.build.stages : 0;
  // Each stage a step up from the last; the top stage never above 0.78 (0.2 with Reduce flashing).
  const glow = Array.from({ length: stages }, (_, k) => +((reducedFlash ? 0.08 + 0.03 * k : 0.34 + 0.14 * k)).toFixed(3));
  const dim = c.build.held ? +Math.min(reducedFlash ? 0.35 : 0.7, c.build.dim).toFixed(3) : 0;
  const bloom = c.hit ? +(reducedFlash ? 0.07 : Math.min(0.62, 0.34 + 0.3 * w)).toFixed(3) : 0;
  return { dim, glow, bloom, settle: c.build.held && !c.hit ? (reducedFlash ? 0.05 : 0.12) : 0, black: 0.94, terminal: reducedFlash ? 0.05 : 0.12 };
}

/** When a bloom may start: not before `minGapMs` after the last big light (the open's swell or the last bloom). */
export const bloomStart = (wantAt: number, lastBigLightAt: number) => Math.max(wantAt, lastBigLightAt + REVEAL.minGapMs);

/** What a tap (or Enter, or a swipe) does next. `top` is the card on top,
 * its state, and whether its hold has passed. */
export type TapAction = "flip" | "build" | "fly" | "summary" | "wait";
export function tapAction(state: { top: number; count: number; face: "down" | "up" | "busy"; holdDone: boolean; held: boolean }): TapAction {
  if (state.top >= state.count) return "summary";
  if (state.face === "busy") return "wait";
  if (state.face === "down") return state.held ? "build" : "flip";
  if (!state.holdDone) return "wait";
  return state.top + 1 >= state.count ? "summary" : "fly";
}

/** The summary's fan: each card's x offset (share of a card's width), its
 * turn (deg) and its drop (share of its height), for n cards. On a narrow
 * screen (`narrow`) the fan closes up so it fits. */
/** Which of a pack's cards carry NEW in the summary (render 116, the NN/g review): the first copy of each new
 * entry only, as the economy counts "new to your collection" (store.ts: one per card across a bulk open) and as
 * Season 0's summary folds it. The economy marks every copy of a card the owner didn't hold as new, so two copies of
 * one card in a pack would otherwise read "NEW" twice and count twice. An entry is the binder's place: a secret's
 * code, a Glitch version, or the card itself (any other finish); the collector number names the card here. */
export function newOnce(cards: { isNew: boolean; collectorNumber: string; finish: string; secret: { code: string } | null }[]): boolean[] {
  const seen = new Set();
  return cards.map((c) => {
    if (!c.isNew) return false;
    const key = c.secret ? 'secret:' + c.secret.code : c.finish === 'glitch' ? 'glitch:' + c.collectorNumber : 'card:' + c.collectorNumber;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function fanPose(i: number, n: number, narrow: boolean): { x: number; rot: number; y: number } {
  const mid = (n - 1) / 2, d = i - mid;
  const spread = narrow ? 0.5 : 0.78, turn = narrow ? 6 : 5;
  return { x: +(d * spread).toFixed(3), rot: +(d * turn).toFixed(2), y: +(Math.abs(d) * Math.abs(d) * (narrow ? 0.018 : 0.025)).toFixed(4) };
}

/** A colour's share of red in linear light (WCAG's saturated red: 0.8 or more). */
export function redShare(hex: string): number {
  const v = hex.replace("#", "");
  const ch = [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255).map((s) => (s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)));
  const sum = ch[0]! + ch[1]! + ch[2]!;
  return sum ? ch[0]! / sum : 0;
}

/** The script the page runs: the same functions and numbers, as plain JavaScript. */
export const REVEAL_JS = `const REVEAL=${JSON.stringify(REVEAL)};const ZERO_DAY=${JSON.stringify(ZERO_DAY)};const ZERO_DAY_LINES=${JSON.stringify(ZERO_DAY_LINES)};const REVEAL_COLOURS=${JSON.stringify(REVEAL_COLOURS)};` +
  `const TELL_GLOW=${JSON.stringify(TELL_GLOW)};` +
  `const planCard=${planCard.toString()};const revealLight=${revealLight.toString()};const bloomStart=${bloomStart.toString()};const tapAction=${tapAction.toString()};const fanPose=${fanPose.toString()};const newOnce=${newOnce.toString()};`;
