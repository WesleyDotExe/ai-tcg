// The odds table on the pack pick page (render session 114; owner 2026-12-01 point 5): "a 'Probability' line on the
// pick page opens a table listing the card tiers and the chance to pull each, as the average for the season's pack,
// not for any one pack's seed. Read from the same odds config the packs use, never restated."
//
// So nothing here holds a number of its own. The table is measured at build time by the game's own pack code
// (economy/src/packs.ts `rollPack`) under the live odds table (economy/src/config.ts `LIVE_PACK_ODDS`, S0-odds-3),
// over a long run of packs opened one after another as an owner opens them (the pity carried from pack to pack, so
// the average is the real one; the guarantees themselves are not named: whether they appear in the table is not
// decided, point 5). Each row is the chance that one pack holds at least one card of that tier. The seeds are fixed,
// so the build is repeatable; the run is long enough that every row is good to its shown precision (the test checks
// the rows the config fixes outright against the config itself).
//
// Pure: no DOM. Fenced off: nothing outside render/season1/ imports it.

import { CARD_SETS, LIVE_PACK_ODDS, nextPity, rollPack, type PityState } from "@ai-tcg/economy";

/** How many packs the measure opens (a 1-in-2,000 row is then seen about 100 times). */
export const ODDS_RUN = 200_000;

export interface OddsRow {
  id: string;
  /** The tier's name as the reveal calls it. */
  tier: string;
  /** What it is, in a few words. */
  what: string;
  /** Packs holding at least one, of ODDS_RUN. */
  packs: number;
  /** The chance a pack holds one, 0-1. */
  p: number;
  /** The chance in words: "Every pack", "1 in 8 packs", "12.6%". */
  words: string;
}

interface Tier { id: string; tier: string; what: string; has: (r: ReturnType<typeof rollPack>) => boolean }

/** The tiers, from the plainest to the rarest (the reveal's order). A finish is a version of a card; a pack's shine
 * slot rolls one, every other slot is Standard (a Jackpot pack aside). */
const TIERS: Tier[] = [
  { id: "common", tier: "Common", what: "a Common card", has: (r) => r.pulls.some((p) => p.rarity === "Common") },
  { id: "uncommon", tier: "Uncommon", what: "an Uncommon card", has: (r) => r.pulls.some((p) => p.rarity === "Uncommon") },
  { id: "rare", tier: "Rare", what: "a Rare card", has: (r) => r.pulls.some((p) => p.rarity === "Rare") },
  { id: "mythic", tier: "Mythic", what: "a Mythic card", has: (r) => r.pulls.some((p) => p.rarity === "Mythic") },
  { id: "foil", tier: "Foil", what: "a card in Foil", has: (r) => r.pulls.some((p) => p.finish === "foil") },
  { id: "fullArt", tier: "Full Art", what: "a card in Full Art", has: (r) => r.pulls.some((p) => p.finish === "fullArt") },
  { id: "glitch", tier: "Glitch", what: "a Glitch version", has: (r) => r.pulls.some((p) => p.finish === "glitch") },
  { id: "altArt", tier: "Alt Art", what: "a card in Alt Art", has: (r) => r.pulls.some((p) => p.finish === "altArt") },
  { id: "secret", tier: "Secret", what: "a secret illustration", has: (r) => r.pulls.some((p) => p.finish === "secret") },
  { id: "gold", tier: "Gold", what: "a Gold version", has: (r) => r.pulls.some((p) => p.finish === "gold") },
  { id: "zeroDay", tier: "Zero-Day", what: "a Zero-Day card", has: (r) => r.pulls.some((p) => p.finish === "zeroDay") },
  { id: "prototype", tier: "Prototype", what: "a serial-numbered sixth card", has: (r) => r.pulls.some((p) => p.finish === "prototype") },
  { id: "jackpot", tier: "Jackpot pack", what: "every card Foil or better", has: (r) => r.jackpot },
];

/** A chance in words: every pack; "1 in N packs" (N rounded to two figures) under 10%; else a percentage. */
export function chanceWords(p: number): string {
  if (p >= 0.9995) return "Every pack";
  if (p <= 0) return "None seen";
  if (p < 0.1) {
    const n = 1 / p;
    const k = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1));
    return `1 in ${(Math.round(n / k) * k).toLocaleString("en-AU")} packs`;
  }
  return `${(p * 100).toFixed(1)}%`;
}

let cache: { setCode: string; version: string; rows: OddsRow[] } | null = null;

/** The table for a set's pack, measured from the game's own roll (see the top of this file). */
export function oddsTable(setCode = "S0", run = ODDS_RUN): { setCode: string; version: string; run: number; rows: OddsRow[] } {
  if (cache && cache.setCode === setCode && run === ODDS_RUN) return { ...cache, run };
  const set = CARD_SETS.get(setCode);
  if (!set) throw new Error(`no card set ${setCode}`);
  // Every Prototype run as at the season's start (a run's serials are shared by every owner; the table is the pack's
  // average, not any one moment's).
  const runs = new Map(set.prototypes.map((r) => [r.code, r.runSize]));
  const hits = new Array(TIERS.length).fill(0) as number[];
  let pity: PityState = { packsSinceFullArt: 0, packsSinceMythic: 0 };
  for (let i = 0; i < run; i++) {
    const r = rollPack(0x5eed0000 + i, set, pity, runs, LIVE_PACK_ODDS);
    TIERS.forEach((t, k) => { if (t.has(r)) hits[k]!++; });
    pity = nextPity(pity, r.pulls);
  }
  const rows = TIERS.map((t, k) => ({ id: t.id, tier: t.tier, what: t.what, packs: hits[k]!, p: hits[k]! / run, words: chanceWords(hits[k]! / run) }));
  if (run === ODDS_RUN) cache = { setCode, version: LIVE_PACK_ODDS.version, rows };
  return { setCode, version: LIVE_PACK_ODDS.version, run, rows };
}

/** The "Probability" line and its table (HTML). The line is a button: it opens the table on hover, on tap and on
 * keyboard focus (a phone has no hover; a keyboard user tabs to it), and Escape or a tap elsewhere closes it. */
export function oddsHtml(setName: string, setCode = "S0"): string {
  const t = oddsTable(setCode);
  const rows = t.rows.map((r) => `<tr data-tier="${r.id}"><th scope="row">${r.tier} <small>${r.what}</small></th><td>${r.words}</td></tr>`).join("");
  return `<div class="odds" data-odds>` +
    `<button type="button" class="odds-b" id="odds-b" aria-expanded="false" aria-controls="odds-p">Probability</button>` +
    `<div class="odds-p" id="odds-p" role="region" aria-label="The chance to pull each tier" tabindex="0" hidden>` +
    `<table><caption>The chance a ${setName} pack holds each tier</caption><thead><tr><th scope="col">Tier</th><th scope="col">Chance a pack holds one</th></tr></thead><tbody>${rows}</tbody></table>` +
    `<p class="odds-n">The average for every pack of this set: each pack in the row has the same odds. Measured over ${t.run.toLocaleString("en-AU")} packs rolled by the game's own pack code (odds table ${t.version}).</p>` +
    `</div></div>`;
}

export const ODDS_CSS = `
.odds { position: relative; display: inline-block; }
.odds-b { font: 700 14px/1 var(--sans, system-ui); color: inherit; background: none; border: 0; padding: 12px 6px; min-height: 44px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.odds-b:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; border-radius: 6px; }
.odds-p { position: absolute; z-index: 20; left: 50%; bottom: calc(100% + 4px); transform: translateX(-50%); width: min(440px, calc(100vw - 32px)); max-height: calc(100vh - 120px); overflow: auto; padding: 12px 14px; border-radius: 14px; text-align: left;
  color: #eef0ff; background: rgba(10,12,36,.96); box-shadow: 0 12px 40px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.16); }
.odds-p table { width: 100%; border-collapse: collapse; font-size: 13px; }
.odds-p caption { text-align: left; font-weight: 700; font-size: 14px; padding-bottom: 6px; }
.odds-p thead th { font-size: 11.5px; font-weight: 700; color: #b9bee0; text-align: left; padding: 0 0 4px; } .odds-p thead th:last-child { text-align: right; }
.odds-p tbody th { text-align: left; font-weight: 700; padding: 3px 8px 3px 0; line-height: 1.3; } .odds-p tbody th small { font-weight: 400; font-size: 11.5px; color: #b9bee0; }
.odds-p td { text-align: right; white-space: nowrap; padding: 3px 0; font-variant-numeric: tabular-nums; }
.odds-p tbody tr + tr > * { border-top: 1px solid rgba(255,255,255,.1); }
/* A phone: a sheet along the screen's foot, scrolling inside itself when the screen is short. */
@media (max-width: 600px) { .odds-p { position: fixed; left: 16px; right: 16px; bottom: 16px; width: auto; transform: none; max-height: 72vh; } }
.odds-n { margin: 8px 0 0; font-size: 11.5px; line-height: 1.4; color: #b9bee0; }
`;

/** Opens on hover (with a short grace so the pointer can travel into the table), on focus and on a tap; closes on
 * Escape (focus back on the line), a tap elsewhere, or the pointer and focus both leaving. */
export const ODDS_JS = String.raw`
(function () {
  document.querySelectorAll('[data-odds]').forEach(function (w) {
    var b = w.querySelector('.odds-b'), p = w.querySelector('.odds-p'), t = null, pinned = false, quiet = false;
    function show(on) { clearTimeout(t); p.hidden = !on; b.setAttribute('aria-expanded', String(on)); if (!on) pinned = false; }
    w.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(true); });
    w.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !pinned && !w.contains(document.activeElement)) t = setTimeout(function () { show(false); }, 250); });
    b.addEventListener('focus', function () { if (!quiet) show(true); });
    w.addEventListener('focusout', function (e) { if (!w.contains(e.relatedTarget)) show(false); });
    b.addEventListener('click', function () { var on = p.hidden || !pinned; pinned = on; show(on); pinned = on; });
    document.addEventListener('pointerdown', function (e) { if (!w.contains(e.target)) show(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !p.hidden) { show(false); quiet = true; b.focus({ preventScroll: true }); quiet = false; } });
  });
})();
`;
