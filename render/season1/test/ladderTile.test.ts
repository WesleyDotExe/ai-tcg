// The Ladder tile (render session 89, phase 2 "the tiles in groups", group
// 2; rebuilt in render session 103 from the approved tile sheet, step c):
// one job ("where does my agent stand?") and one hero, the tier ladder. S the
// rating, the tier, the place and the points to the next tier (owner
// 2026-11-29: no ladder at S); M and L the ladder with the agent on it, L the
// agents near it named. The chart, the form, the streak, the standings and
// the decks moved to Results (the sheet's call 2).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gridTileHtml } from "../src/homePage.js";
import { absentIn, climbOf, factsIn, standingsRows, tileById, type HomeData } from "../src/homeFacts.js";
import { ladderStateCases, ladderStatesPage } from "../src/ladderStates.js";
import { type Size } from "../src/homeSpec.js";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const cases = ladderStateCases(data);
const byId = Object.fromEntries(cases.map((c) => [c.id, c.data]));
const SIZES: Size[] = ["S", "M", "L"];
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

describe("the Ladder tile", () => {
  it("shows exactly the spec's facts at each size, in every state (an unanswered one named absent)", () => {
    const t = tileById("ladder");
    for (const c of cases) for (const s of SIZES) {
      const html = gridTileHtml("ladder", s, c.data);
      expect([...factsIn(html), ...absentIn(html)].sort(), `${c.id} ${s}`).toEqual([...t.sizes[s]].sort());
      // Only the place and the week may be absent, and only when there is no answer yet.
      for (const f of absentIn(html)) expect(f === "rank" ? c.data.ladder.you.rank === null : f === "weekChange" && c.data.rating.rating.tier === "Placement", `${c.id} ${s} ${f}`).toBe(true);
    }
  });

  it("S has no tier ladder: the rating, the tier, the place, the points to the next tier (owner 2026-11-29)", () => {
    const s = gridTileHtml("ladder", "S", byId.placed!);
    expect(s).not.toContain('class="ladr');
    expect(text(s)).toMatch(/1,774 Platinum #1 of 2 ranked 26 points to Diamond/);
    const p = gridTileHtml("ladder", "S", byId.placing!);
    expect(text(p)).toMatch(/Placement 3 of 5 matches 2 more to place/);
    expect(p).not.toContain('data-fact="rank"');
  });

  it("M and L draw the tier ladder with the agent on it; L names the agents near it; a new player starts at 1,500", () => {
    for (const c of cases) for (const s of ["M", "L"] as Size[]) expect(gridTileHtml("ladder", s, c.data), `${c.id} ${s}`).toMatch(/data-fact="tierLadder"><svg class="ladr (h|v)"/);
    expect(gridTileHtml("ladder", "L", byId.placed!)).toContain("You · 1,774");
    expect((gridTileHtml("ladder", "L", byId["far-down"]!).match(/class="othl"/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(text(gridTileHtml("ladder", "L", byId.new!))).toContain("You start here · 1,500");
    expect(text(gridTileHtml("ladder", "L", byId.new!))).toContain("How placement works");
    expect(gridTileHtml("ladder", "L", byId.placed!)).toMatch(/<button type="button" class="btn" data-go="results">Open Results<\/button>/);
  });

  it("keeps the chart, the form, the streak, the standings and the decks off the tile (they moved to Results)", () => {
    for (const c of cases) for (const s of SIZES) {
      const h = gridTileHtml("ladder", s, c.data);
      for (const f of ["trend", "form", "streak", "standings", "factionWinRate", "ratingSettled"]) expect(h, `${c.id} ${s} ${f}`).not.toContain(`data-fact="${f}"`);
      expect(h).not.toContain('class="chart"');
    }
  });

  it("one bar: placement until placed, then the next tier; the top tier has none above", () => {
    expect(climbOf(byId.new!)).toMatchObject({ kind: "placement", done: 0, of: 5, pct: 0 });
    expect(climbOf(byId.placing!)).toMatchObject({ kind: "placement", done: 3, of: 5, pct: 60 });
    // Nova 1774 Platinum (1650) -> Diamond (1800): 26 points, 82.8% of the span.
    const n = climbOf(byId.placed!);
    expect(n).toMatchObject({ kind: "next", points: 26, next: "Diamond", nextFrom: 1800 });
    expect(n.pct).toBeCloseTo((100 * (1774.26 - 1650)) / 150, 0);
    expect(climbOf(byId["top-tier"]!)).toMatchObject({ kind: "top", pct: 100 });
    // Bronze has no floor: its bar runs over the next tier's span below Silver.
    const b = climbOf(byId["far-down"]!);
    expect(b).toMatchObject({ kind: "next", next: "Silver", points: 59 });
    expect(b.pct).toBeGreaterThan(0);
    expect(b.pct).toBeLessThan(100);
  });

  it("never says the placement count and the next tier at once, and never ±", () => {
    for (const c of cases) for (const s of SIZES) {
      const t = text(gridTileHtml("ladder", s, c.data));
      expect(/placement matches|of 5 matches/.test(t) && /points to/.test(t), `${c.id} ${s}`).toBe(false);
      expect(t, `${c.id} ${s}`).not.toContain("±");
    }
  });

  it("the standings: the top, you on the list (with a gap when you're below), four ranked rows at most", () => {
    const top = standingsRows(byId.placed!);
    expect(top.map((r) => [r.rank, r.me])).toEqual([[1, true], [2, false]]);
    const far = standingsRows(byId["far-down"]!);
    expect(far.map((r) => (r.gap ? "gap" : r.rank))).toEqual([1, 2, "gap", 4, 5]);
    expect(far.at(-1)).toMatchObject({ me: true, rating: 1291 });
    const unplaced = standingsRows(byId.new!);
    expect(unplaced.at(-1)).toMatchObject({ me: true, rank: null, rating: null, name: "Wren" });
    for (const c of cases) expect(standingsRows(c.data).filter((r) => !r.gap).length).toBeLessThanOrEqual(4);
  });

  it("every state's tier follows its rating and the ladder's floors (the sheet's data is the API's shape)", () => {
    for (const c of cases) {
      const r = c.data.rating.rating;
      if (r.tier === "Placement") continue;
      const tier = [...c.data.ladder.tiers].reverse().find((t) => t.from === null || t.from <= r.rating)!.tier;
      expect(r.tier, c.id).toBe(tier);
      const me = c.data.ladder.standings.find((s) => s.rank === c.data.ladder.you.rank)!;
      expect(me.rating, c.id).toBe(r.rating);
    }
  });

  it("draws every state at S, M and L on each of the grid's three units", () => {
    const html = ladderStatesPage(data);
    expect((html.match(/<article class="tile[^"]*" data-tile="ladder"/g) ?? []).length).toBe(cases.length * 3 * 3);
    expect(html).not.toMatch(/<article class="tile[^"]* hero/);
  });
});
