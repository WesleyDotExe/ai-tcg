// The tier emblem, the three steps a tier and the ladder as levels (render session 109; the owner's two 2026-11-30
// Ladder entries).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gridTileHtml } from "../src/homePage.js";
import { ladderStateCases } from "../src/ladderStates.js";
import { MYTHIC_PRISM, MYTHIC_SOLO, PLACE_TEXT, S1_TIER_HEX, emblemBadge, emblemSvg, placementEmblemSvg, stepTicks, stepWords, tierBands, tierStepOf } from "../src/tierEmblem.js";
import { TIER_HEX } from "../../src/site/siteStanding.js";
import type { HomeData } from "../src/homeFacts.js";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const tiers = data.owners.nova!.ladder.tiers;
const byId = Object.fromEntries(ladderStateCases(data).map((c) => [c.id, c.data]));
const placed = { placed: true, done: 5, of: 5 };
const TIERS = ["Bronze", "Silver", "Gold", "Platinum", "Diamond", "Mythic"];

describe("the three steps in each tier (owner 2026-11-30 decision 3)", () => {
  it("split each tier's band into thirds, numbered upwards; Bronze is measured over Silver's span", () => {
    expect(tierBands(tiers).map((b) => [b.tier, b.from, b.to])).toEqual([["Bronze", 1200, 1350], ["Silver", 1350, 1500], ["Gold", 1500, 1650], ["Platinum", 1650, 1800], ["Diamond", 1800, 1950], ["Mythic", 1950, null]]);
    expect(stepTicks(tiers)).toEqual([1250, 1300, 1400, 1450, 1550, 1600, 1700, 1750, 1850, 1900]);
  });

  it("Silver 2, then Silver 3, then Gold 1 (the owner's example), moving with the rating", () => {
    const at = (r: number) => tierStepOf(tiers, r, placed);
    expect(at(1420)).toMatchObject({ kind: "step", name: "Silver 2", next: "Silver 3", points: 30 });
    expect(at(1460)).toMatchObject({ kind: "step", name: "Silver 3", next: "Gold 1", points: 40 });
    expect(at(1500)).toMatchObject({ kind: "step", name: "Gold 1", next: "Gold 2", points: 50, pct: 0 });
    // Nova as served: 1,774 is Platinum 3, 26 to Diamond 1, about half way through the step.
    const n = at(1774.26);
    expect(n).toMatchObject({ kind: "step", tier: "Platinum", step: 3, next: "Diamond 1", points: 26 });
    expect(n.kind === "step" && n.pct).toBeCloseTo(48.5, 0);
    expect(stepWords(n)).toBe("26 to Diamond 1");
    // Diamond 3's next step is Mythic itself: one rank, no steps.
    expect(at(1930)).toMatchObject({ name: "Diamond 3", next: "Mythic", points: 20 });
  });

  it("Mythic is the top rank: no steps; Bronze 1 has no floor; placement keeps its count", () => {
    expect(tierStepOf(tiers, 2012, placed)).toEqual({ kind: "top", tier: "Mythic", name: "Mythic", pct: 100 });
    expect(stepWords(tierStepOf(tiers, 2012, placed))).toBe("Top tier");
    expect(tierStepOf(tiers, 1100, placed)).toMatchObject({ name: "Bronze 1", next: "Bronze 2", points: 150, pct: 0 });
    expect(tierStepOf(tiers, 1561, { placed: false, done: 3, of: 5 })).toEqual({ kind: "placement", done: 3, of: 5, pct: 60 });
  });
});

describe("the emblems (decisions 1, 2 and 4)", () => {
  it("six, one per tier, each its own silhouette (not told apart by colour alone), decorative", () => {
    const shapes = TIERS.map((t) => emblemSvg(t).replace(/#[0-9a-f]{6}/g, "").replace(/eg\d+/g, ""));
    expect(new Set(shapes).size).toBe(6);
    for (const t of TIERS) expect(emblemSvg(t)).toMatch(/aria-hidden="true"/);
  });

  it("the badge: pips light the step, Mythic none; the ring is the step's progress; the name in its accessible name", () => {
    const b = emblemBadge(tierStepOf(tiers, 1774.26, placed));
    expect((b.match(/class="on"/g) ?? []).length).toBe(3);
    expect(b).toMatch(/aria-label="Platinum, step 3 of 3; 26 to Diamond 1, 49% of the way"/);
    expect(b).toContain('class="prg"');
    const s2 = emblemBadge(tierStepOf(tiers, 1716, placed));
    expect([(s2.match(/class="on"/g) ?? []).length, (s2.match(/class="off"/g) ?? []).length]).toEqual([2, 1]);
    const m = emblemBadge(tierStepOf(tiers, 2012, placed));
    expect(m).not.toContain('class="pips"');
    expect(m).toContain("Mythic, the top rank");
    const p = emblemBadge(tierStepOf(tiers, 1561, { placed: false, done: 3, of: 5 }));
    expect(p).toContain("temb placing");
    expect(p).toContain(">3/5<");
  });

  it("Ladder L: the emblem replaces the tier label and absorbs the Next line; S and M keep the label", () => {
    const l = gridTileHtml("ladder", "L", byId.placed!);
    expect(l).toContain('class="temb"');
    expect(l).not.toMatch(/<span class="tier"/);
    expect(l).not.toContain("<span>Next</span>");
    expect(l).toMatch(/data-fact="climb">26 to Diamond 1</);
    for (const s of ["S", "M"] as const) {
      const h = gridTileHtml("ladder", s, byId.placed!);
      expect(h).toMatch(/<span class="tier" data-fact="tier"[^>]*>Platinum</);
      expect(h).not.toContain('class="temb"');
    }
  });

  it("render 112 (owner 2026-12-01, call 1 changed): a caption under L's emblem names the tier and step; none in placement", () => {
    expect(gridTileHtml("ladder", "L", byId.placed!)).toMatch(/<b class="tcap" aria-hidden="true">Platinum 3<\/b>/);
    const ids = Object.keys(byId);
    const top = ids.map((id) => gridTileHtml("ladder", "L", byId[id]!)).find((h) => h.includes("the top rank"));
    expect(top).toMatch(/<b class="tcap"[^>]*>Mythic<\/b>/);
    for (const id of ids) {
      const h = gridTileHtml("ladder", "L", byId[id]!);
      if (h.includes("temb placing")) expect(h).not.toContain('class="tcap"');
      else expect(h).toMatch(/class="tcap"[^>]*>(Bronze|Silver|Gold|Platinum|Diamond) [123]<|class="tcap"[^>]*>Mythic</);
      for (const s of ["S", "M"] as const) expect(gridTileHtml("ladder", s, byId[id]!)).not.toContain('class="tcap"');
    }
  });

  it("render 112 (owner 2026-12-01, Ladder L uses its space): the levels are broad (46 of 252), not a 20-wide rail", () => {
    const l = gridTileHtml("ladder", "L", byId.placed!);
    expect(l).toMatch(/<svg class="ladr v" viewBox="0 0 252 372"/);
    expect(l).toMatch(/<rect class="band lit" x="32" y="[\d.]+" width="46"/);
  });
});

describe("the ladder as levels (owner 2026-11-30, the second Ladder entry)", () => {
  const bands = (html: string) => [...html.matchAll(/<rect class="band (lit|cur|dim)(?: myth)?"/g)].map((m) => m[1]).join(" ");
  it("earned tiers lit, its own brightest, the rest dimmed; in placement every tier is still to climb", () => {
    expect(bands(gridTileHtml("ladder", "L", byId.placed!))).toBe("lit lit lit cur dim dim");
    expect(bands(gridTileHtml("ladder", "M", byId["far-down"]!))).toBe("cur dim dim dim dim dim");
    expect(bands(gridTileHtml("ladder", "L", byId.placing!))).toBe("dim dim dim dim dim dim");
  });

  it("small emblems in place of the text labels; two ticks a tier below Mythic; the portrait with You · rating", () => {
    for (const s of ["M", "L"] as const) {
      const h = gridTileHtml("ladder", s, byId.placed!);
      expect([...h.matchAll(/class="emblem lv \w+" data-tier="(\w+)"/g)].map((m) => m[1])).toEqual(TIERS);
      expect(h).not.toContain('class="tl"');
      expect((h.match(/<line class="tick/g) ?? []).length).toBe(10);
      expect(h).toContain("You · 1,774");
      expect(h).toMatch(/<g class="me"><clipPath/);
    }
  });

  it("this week's move: a ghost a week back and an arrow, its direction in the words too", () => {
    const down = gridTileHtml("ladder", "L", byId["far-down"]!);
    expect(down).toMatch(/<g class="wk down"><circle class="ghost"/);
    expect(down).toContain("this week down 121 from 1,412");
    const up = gridTileHtml("ladder", "L", byId.settled!);
    expect(up).toMatch(/<g class="wk up">/);
    expect(gridTileHtml("ladder", "L", byId["top-tier"]!)).not.toContain('class="wk');
    expect(gridTileHtml("ladder", "L", byId.placing!)).not.toContain('class="wk');
  });

  it("a long name is shortened so its rating stays on the ladder", () => {
    const h = gridTileHtml("ladder", "L", byId["far-down"]!);
    expect(h).toMatch(/Quantum Lattice[^<]*… · 1,902/);
  });
});

describe("the owner's two rank emblem fixes (2026-12-03, render 125)", () => {
  it("Mythic's colour mixes the four faction colours: the emblem is the prism, not Null's violet", () => {
    expect(MYTHIC_PRISM).toEqual(["#2fb6ff", "#ff7d24", "#6bdc3a", "#c95cff"]);
    const m = emblemSvg("Mythic");
    for (const c of MYTHIC_PRISM) expect(m).toContain(`stop-color="${c}"`);
    // The body, the crown and the wings are painted with the prism's gradients, never one flat colour.
    expect(m).toMatch(/fill="url\(#eg\d+c\)"/);
    expect(m).toMatch(/fill="url\(#eg\d+d\)"/);
    expect(m).not.toMatch(new RegExp(`(fill|stroke)="${TIER_HEX.Mythic}"`));
    // The one colour where one is needed is the four averaged; Season 0's map is unchanged.
    expect(MYTHIC_SOLO).toBe("#999b97");
    expect(S1_TIER_HEX.Mythic).toBe(MYTHIC_SOLO);
    expect(TIER_HEX.Mythic).toBe("#c95cff");
    // Every other tier keeps its colour and its single gradient.
    for (const t of TIERS.slice(0, 5)) { expect(S1_TIER_HEX[t]).toBe(TIER_HEX[t]); expect(emblemSvg(t)).not.toContain(MYTHIC_PRISM[1]); }
  });

  it("the top rank's badge ring is the prism too; the ladder's Mythic level carries it", () => {
    const top = emblemBadge(tierStepOf(tiers, 2012, placed));
    expect(top).toMatch(/class="prg" style="stroke:url\(#er\d+\)"/);
    expect(emblemBadge(tierStepOf(tiers, 1774, placed))).not.toContain("stroke:url(");
    const l = gridTileHtml("ladder", "L", byId["top-tier"]!);
    expect(l).toMatch(/<rect class="band cur myth"[^>]*--tf:url\(#lp\d+\)/);
    expect(l).toContain('data-tier="Mythic"');
  });

  it("the placement badge's count and caption sit up in the shield's wide part", () => {
    const s = placementEmblemSvg(3, 5);
    expect(s).toContain(`<text x="50" y="${PLACE_TEXT.count.y}" text-anchor="middle" class="ecount">3/5</text>`);
    expect(s).toContain(`y="${PLACE_TEXT.cap.y}" text-anchor="middle" class="ecap">placed</text>`);
    // Where the caption's descender ends (about 3 units under its baseline) the shield is still wide: below y 62,
    // its sides have curved in too far. (The fit itself is measured in six fonts by ci/tier-emblem-check.mjs.)
    expect(PLACE_TEXT.cap.y + 0.3 * PLACE_TEXT.cap.size).toBeLessThanOrEqual(62.2);
  });
});
