// The opening's reveal (render session 98): the storyboard's beats 5-8 and
// the Zero-Day takeover. The plan per card (Season 0's reveal ladder, one
// bloom per hit), the light levels (climbing glow, capped bloom, everything
// under the flash line with Reduce flashing), the tap rule, the summary's
// fan, the colours (no saturated red), the stand-in server's answer (no seed,
// no odds) and the page (no card in it before the tear).
import { ODDS_CSS, ODDS_JS } from "../src/packOdds.js";
import { describe, expect, it } from "vitest";
import { openShowcase } from "../../src/packDemo.js";
import { FACTION_TELL_HEX, RUNG_OF, TELL_BACKDROPS } from "../../src/packOpening.js";
import { answerOf, bloomStart, fanPose, newOnce, planCard, REVEAL, REVEAL_COLOURS, REVEAL_JS, redShare, revealLight, STANDIN_PACK, tapAction, ZERO_DAY, ZERO_DAY_LINES, type AnswerCard } from "../src/packReveal.js";
import { REDUCED_CEILING, STORYBOARD } from "../src/openingStoryboard.js";
import { packPickPage } from "../src/packWrapperPage.js";

const showcase = openShowcase();
const pack = (label: string) => answerOf(showcase.find((s) => s.label === label)!.reveal);
const shine = (label: string) => { const a = pack(label); return a.cards[a.cards.length - 1]!; };

describe("the stand-in server's answer", () => {
  it("names a real opening for every best finish the page takes", () => {
    for (const label of Object.values(STANDIN_PACK)) expect(showcase.some((s) => s.label === label), label).toBe(true);
  });
  it("carries only what the page draws: no seed, no odds, no pity", () => {
    const text = JSON.stringify(Object.values(STANDIN_PACK).map(pack));
    expect(text).not.toMatch(/"seed"|odds|pity|"tell"/i);
    const a = pack("Gold");
    expect(a.cards).toHaveLength(5);
    expect(a.packPoints).toBeGreaterThan(0);
    expect(Object.keys(a.cards[0]!).sort()).toEqual(["build", "collectorNumber", "copyId", "face", "finish", "hit", "isNew", "ownedAfter", "prototype", "reveal", "secret", "slot"]);
  });
  it("keeps Season 0's reveal order: the four slots as rolled, then the shine slot, then a Prototype's bonus card", () => {
    expect(pack("Gold").cards.map((c) => c.slot)).toEqual(["Common", "Common", "Uncommon", "Rare", "shine"]);
    expect(pack("Prototype").cards.map((c) => c.slot)).toEqual(["Common", "Common", "Uncommon", "Rare", "shine", "bonus"]);
  });
});

describe("each card's plan", () => {
  it("a plain Common or Uncommon snaps (150 ms, edge-on), held for nothing", () => {
    const c = pack("No hit").cards[0]!;
    const p = planCard(c);
    expect(p).toMatchObject({ mode: "snap", hit: false, flipMs: REVEAL.snapFlipMs, stages: [] });
  });
  it("a held card plays Season 0's ladder: its stages, its flip time; only a hit blooms", () => {
    const gold = planCard(shine("Gold"));
    expect(gold.mode).toBe("held");
    expect(gold.hit).toBe(true);
    expect(gold.stages.map((s) => s.colour)).toEqual(shine("Gold").build.timeline.stages.map((s) => s.colour));
    expect(gold.flipAt).toBe(shine("Gold").build.timeline.flipAt);
    const foil = shine("Foil");
    expect(planCard(foil)).toMatchObject({ mode: "held", hit: false });
    expect(revealLight(foil, false).bloom).toBe(0);
    expect(revealLight(foil, false).settle).toBeGreaterThan(0);
  });
  it("a Zero-Day takes the takeover; its colour is the cold green-white, not the tell's", () => {
    const z = planCard(shine("Zero-Day"));
    expect(z.mode).toBe("zeroDay");
    expect(z.colour).toBe(REVEAL_COLOURS.zeroDayBloom);
  });
  it("the escalation holds: a better finish never builds shorter than a lesser one", () => {
    const order = ["Foil", "Full Art", "Glitch", "Gold", "Zero-Day"].map((l) => planCard(shine(l)));
    for (let i = 1; i < order.length; i++) expect(order[i]!.flipAt + order[i]!.flipMs).toBeGreaterThanOrEqual(order[i - 1]!.flipAt + order[i - 1]!.flipMs);
  });
});

describe("the light (FLASH.md's budget)", () => {
  const hits = ["Full Art", "Alt Art", "Glitch", "Secret", "Gold", "Zero-Day"].map(shine);
  it("the glow only climbs, stage to stage, and never past 0.78", () => {
    for (const c of hits) {
      const g = revealLight(c, false).glow;
      expect(g.length).toBe(c.build.stages);
      for (let i = 1; i < g.length; i++) expect(g[i]!).toBeGreaterThan(g[i - 1]!);
      expect(Math.max(...g)).toBeLessThanOrEqual(0.78);
    }
  });
  it("one bloom per hit, capped, bigger for a bigger pull", () => {
    const blooms = hits.map((c) => revealLight(c, false).bloom);
    for (const b of blooms) { expect(b).toBeGreaterThan(0.3); expect(b).toBeLessThanOrEqual(0.62); }
    expect(revealLight(shine("Zero-Day"), false).bloom).toBeGreaterThan(revealLight(shine("Full Art"), false).bloom);
    expect(pack("No hit").cards.map((c) => revealLight(c, false).bloom)).toEqual([0, 0, 0, 0, 0]);
  });
  it("the bloom rises over 250 ms and falls over 900 (the storyboard's hit), at least 1 s after the last big light", () => {
    const hit = STORYBOARD.find((b) => b.id === "hit")!.lights.find((l) => l.colour === "finish")!;
    expect(REVEAL.bloomRiseMs).toBe(hit.riseMs);
    expect(REVEAL.bloomFallMs).toBe(hit.fallMs);
    expect(bloomStart(5000, 4500)).toBe(5500);
    expect(bloomStart(5000, 3000)).toBe(5000);
  });
  it("Reduce flashing keeps every light low: the bloom under the storyboard's ceiling, the glow and the settle soft", () => {
    for (const c of [...hits, shine("Foil"), shine("No hit")]) {
      const L = revealLight(c, true);
      expect(L.bloom).toBeLessThan(REDUCED_CEILING);
      expect(L.settle).toBeLessThan(REDUCED_CEILING);
      for (const g of L.glow) expect(g).toBeLessThanOrEqual(0.2);
      expect(L.dim).toBeLessThanOrEqual(0.35);
    }
  });
  it("no colour the reveal uses is saturated red (WCAG's 0.8 share in linear light): the finishes' glows, the takeover, the wards as drawn", () => {
    const glows = Object.values(RUNG_OF).map((r) => TELL_BACKDROPS[r].glow);
    for (const hex of [...glows, ...Object.values(REVEAL_COLOURS)]) expect(redShare(hex), hex).toBeLessThan(0.8);
    // The wards and motes are each faction's colour mixed 60/40 with white (the page's color-mix): Aegis's orange alone would be 0.82.
    const mix = (hex: string) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.6 + 255 * 0.4).toString(16).padStart(2, "0")).join("");
    expect(redShare(FACTION_TELL_HEX.Aegis!)).toBeGreaterThan(0.8);
    for (const hex of Object.values(FACTION_TELL_HEX)) expect(redShare(mix(hex)), hex).toBeLessThan(0.8);
    expect(redShare("#ff1e3c")).toBeGreaterThan(0.8); // Season 0's ring red: the measure isn't blind
  });
});

describe("the tap", () => {
  const st = (o: Partial<Parameters<typeof tapAction>[0]>) => tapAction({ top: 0, count: 5, face: "down", holdDone: true, held: false, ...o });
  it("turns a plain card, starts a held card's build, moves on once the hold has passed, and ends in the summary", () => {
    expect(st({})).toBe("flip");
    expect(st({ held: true })).toBe("build");
    expect(st({ face: "up" })).toBe("fly");
    expect(st({ face: "up", top: 4 })).toBe("summary");
  });
  it("is ignored mid-flip, mid-build and during the hold (a double tap can't skip a reveal)", () => {
    expect(st({ face: "busy" })).toBe("wait");
    expect(st({ face: "up", holdDone: false })).toBe("wait");
  });
});

describe("the summary's fan", () => {
  it("is symmetric, the middle card upright, fanning out", () => {
    const f = [0, 1, 2, 3, 4].map((i) => fanPose(i, 5, false));
    expect(f[2]).toEqual({ x: 0, rot: 0, y: 0 });
    expect(f[0]!.x).toBe(-f[4]!.x);
    expect(f[0]!.rot).toBe(-f[4]!.rot);
    expect(f[4]!.y).toBeGreaterThan(f[3]!.y);
  });
  it("closes up on a phone so five (or six) cards fit", () => {
    expect(Math.abs(fanPose(0, 6, true).x)).toBeLessThan(Math.abs(fanPose(0, 6, false).x));
  });
});

describe("the Zero-Day takeover", () => {
  it("types ZERO-DAY DETECTED and the breach lines; the cursor blinks at 1.25 Hz; the ring turns slowly", () => {
    expect(ZERO_DAY_LINES[0]).toBe("ZERO-DAY DETECTED");
    expect(ZERO_DAY_LINES.some((l) => l.includes("FAILED"))).toBe(true);
    expect(1000 / ZERO_DAY.cursorMs).toBe(1.25);
    expect(ZERO_DAY.ringTurnMs).toBeGreaterThanOrEqual(10000);
    expect(ZERO_DAY.blackMs).toBeGreaterThanOrEqual(600);
  });
});

describe("the page", () => {
  const html = packPickPage();
  it("has a way out before the pick and three ways on after the summary (render 122)", () => {
    // render 116's finding 6: a "Cards & Store" back link, the page's first thing
    expect(html).toMatch(/<main>\s*<div class="toprow"><nav class="backbar" aria-label="Leave the opening"><a class="back" id="back" href="home\.html#\/cards">/);
    // the owner's call 4 on render 98: Open another while packs wait, else Get packs to the Store; Done to Cards & Store
    expect(html).toContain(`data-act="again" href="' + SITE.next(left) + '">Open another</a>`);
    expect(html).toContain(`data-act="getpacks" href="' + SITE.cards('store') + '">Get packs</a>`);
    expect(html).toContain(`<a data-act="done" href="' + SITE.cards() + '">Done</a>`);
    expect(html).not.toContain("location.reload()");
  });
  it("holds no card, seed or odds before the tear: the cards come from the stand-in, asked for once the pack is torn", () => {
    // Render 114 (owner 2026-12-01 point 5): the one odds line is the pick page's average table, outside the row (packOdds.ts).
    expect(html.replace(/<div class="oddsline">[\s\S]*?<\/table>[\s\S]*?<\/div><\/div><\/div>/, "").replace(ODDS_JS, "").replace(ODDS_CSS, "")).not.toMatch(/seed|\bodds\b|data-card|cardId/i);
    for (const c of pack("Gold").cards) expect(html).not.toContain(c.face.name);
    expect(html).toContain('<script src="card-face.js"></script>');
    expect(html).not.toContain('src="pack-standin.js"');
    expect(html).toMatch(/O\.phase = 'finishing'[^\n]*\n[^\n]*\n\s*if \(window\.__askCards\) window\.__askCards\(\);/);
  });
  it("runs the same reveal functions the tests run", () => {
    expect(html).toContain(REVEAL_JS);
    expect(REVEAL_JS).not.toMatch(/TELL_BACKDROPS|RUNG_OF/);
    // the page's copy of planCard gives the same plan
    const fn = new Function(`${REVEAL_JS}; return planCard;`)() as (c: AnswerCard) => unknown;
    for (const l of ["No hit", "Gold", "Zero-Day"]) for (const c of pack(l).cards) expect(fn(c)).toEqual(planCard(c));
  });
});

describe("the summary's NEW (render 116)", () => {
  const c = (n: string, isNew: boolean, finish = "standard", secret: { code: string } | null = null) => ({ collectorNumber: n, isNew, finish, secret });
  it("marks the first copy of each new card only, as the economy counts it", () => {
    // two copies of one card the owner didn't hold: both arrive isNew from the economy; one NEW
    expect(newOnce([c("104/124", true), c("104/124", true), c("113/124", true), c("118/124", false)])).toEqual([true, false, true, false]);
  });
  it("counts a Glitch version and a secret as their own binder places", () => {
    expect(newOnce([c("104/124", true), c("104/124", true, "glitch"), c("104/124", true, "secret", { code: "S0-S03" }), c("104/124", true, "glitch")])).toEqual([true, true, true, false]);
  });
  it("is the page's own copy", () => {
    const fn = new Function(`${REVEAL_JS}; return newOnce;`)() as typeof newOnce;
    const cards = [c("1/9", true), c("1/9", true), c("2/9", true)];
    expect(fn(cards)).toEqual(newOnce(cards));
  });
});
