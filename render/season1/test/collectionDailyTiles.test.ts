// The Collection and Daily rewards tiles (render session 93, phase 2 "the
// tiles in groups", group 4).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { factsIn, tileById, tileFacts, type HomeData } from "../src/homeFacts.js";
import { gridTileHtml } from "../src/homePage.js";
import { collectionExpect, collectionStateCases } from "../src/collectionStates.js";
import { dailyExpect, dailyStateCases } from "../src/dailyStates.js";
import type { Size } from "../src/homeSpec.js";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const nova = data.owners.nova!, wren = data.owners.wren!;
const SIZES: Size[] = ["S", "M", "L"];
const text = (html: string) => html.replace(/&#39;|&#x27;/g, "'").replace(/<[^>]+>/g, " ").replace(/&[#a-z0-9]+;/g, " ").replace(/\s+/g, " ").replace(/ ([.,:])/g, "$1").trim();
const fact = (tile: string, size: Size, d: typeof nova, f: string) => text(tileFacts(tileById(tile), size, d).find((h) => h.includes(`data-fact="${f}"`)) ?? "");
const daily = (id: string) => dailyStateCases(data).find((c) => c.id === id)!.data;
const coll = (id: string) => collectionStateCases(data).find((c) => c.id === id)!.data;

describe("the Collection tile", () => {
  it("the held count is the headline number at every size; the share in words at L only", () => {
    for (const s of SIZES) expect(gridTileHtml("collection", s, nova)).toMatch(/<b class="big">49<\/b><span class="of"[^>]*>of 124 cards/);
    expect(fact("collection", "S", nova, "completion")).toBe("49 of 124 cards");
    expect(fact("collection", "M", nova, "completion")).toBe("49 of 124 cards");
    expect(fact("collection", "L", nova, "completion")).toBe("49 of 124 cards · 40% Your agent builds its deck from these; new cards join from its next match.");
  });
  it("a new player: the starter named at S and L; at M the cards' label says it and the rare finds say where they come from", () => {
    expect(fact("collection", "S", wren, "completion")).toContain("your starter deck");
    expect(fact("collection", "M", wren, "completion")).not.toContain("starter");
    expect(fact("collection", "M", wren, "bestCards")).toContain("Your starter's best");
    expect(fact("collection", "M", wren, "chase")).toBe("Secrets and Prototypes come in packs.");
    expect(fact("collection", "L", wren, "chase")).toBe("Rare finds Secrets 0 of 19 Prototypes 0 of 15");
  });
  it("M draws three best cards and L five (fewer when fewer are held); the best first", () => {
    for (const c of collectionStateCases(data)) {
      const e = collectionExpect(c.data);
      expect(gridTileHtml("collection", "M", c.data).match(/class="mcard/g)?.length, c.id).toBe(e.m);
      expect(gridTileHtml("collection", "L", c.data).match(/class="mcard/g)?.length ?? 0, c.id).toBeGreaterThanOrEqual(e.l);
    }
    // The made-up Mythics with special finishes come first, the Prototype at the top.
    expect(fact("collection", "M", coll("five-factions"), "bestCards")).toMatch(/^Best cards 3 Patient Zero 2\/4 Prototype 6 Prime Aegis 4\/8 Gold/);
  });
  it("L's cards by faction has a row per faction held", () => {
    for (const c of collectionStateCases(data)) expect((gridTileHtml("collection", "L", c.data).match(/<li>/g) ?? []).length, c.id).toBe(collectionExpect(c.data).factions);
  });
});

describe("the Earned today tile (render 104, from the approved tile sheet)", () => {
  const arcs = (h: string) => [...h.matchAll(/<circle [^>]*class="(got|next|todo)"/g)].map((m) => m[1]);
  it("shows exactly the spec's facts at each size, in every state", () => {
    const t = tileById("daily");
    for (const c of dailyStateCases(data)) for (const s of SIZES) expect(factsIn(gridTileHtml("daily", s, c.data)).sort(), `${c.id} ${s}`).toEqual([...t.sizes[s]].sort());
  });
  it("the ring is the day's pay: one arc per paid win (30, 10 x3, 5 x6), the earned ones filled, the next one lit", () => {
    for (const c of dailyStateCases(data)) for (const s of SIZES) {
      const e = dailyExpect(c.data), a = arcs(gridTileHtml("daily", s, c.data));
      expect(a.length, `${c.id} ${s}`).toBe(e.arcs);
      expect(a.filter((x) => x === "got").length, `${c.id} ${s}`).toBe(e.got);
      expect(a.filter((x) => x === "next").length, `${c.id} ${s}`).toBe(e.next);
      expect(gridTileHtml("daily", s, c.data), `${c.id} ${s}`).toContain(`<b class="big">${e.earned}</b><small>of 90</small>`);
    }
    // The arcs' lengths follow the pay: the first win's arc is three times a 10's.
    const dash = [...gridTileHtml("daily", "L", nova).matchAll(/stroke-dasharray="([\d.]+) /g)].map((m) => Number(m[1]) + 3);
    expect(dash[0]! / dash[1]!).toBeCloseTo(3, 1);
    expect(dash[1]! / dash[4]!).toBeCloseTo(2, 1);
    expect(gridTileHtml("daily", "M", nova)).toContain('aria-label="65 of 90 credits from wins today: 5 of 10 paid wins in; the next win pays 5. The day pays 30 for win 1, then 10 each for wins 2 to 4, then 5 each for wins 5 to 10."');
  });
  it("the next win's pay at every size (inside the ring at S); all in once every paid win is", () => {
    expect(text(gridTileHtml("daily", "S", nova))).toContain("65 of 90 next +5");
    expect(text(gridTileHtml("daily", "M", nova))).toContain("Next win +5");
    expect(text(gridTileHtml("daily", "M", wren))).toContain("First win +30");
    expect(text(gridTileHtml("daily", "S", daily("maxed")))).toContain("all in");
    expect(text(gridTileHtml("daily", "L", daily("maxed")))).toContain("Next win All earned today");
  });
  it("Claim free pack only when one waits, and it is the loop's claim step; two waiting say to claim one", () => {
    for (const c of dailyStateCases(data)) for (const s of SIZES) {
      const h = gridTileHtml("daily", s, c.data);
      expect(h.includes('class="btn pri" data-step="claim" data-go="home">Claim free pack<'), `${c.id} ${s}`).toBe(c.data.dailyPack.waiting > 0);
    }
    expect(text(gridTileHtml("daily", "M", daily("two-packs")))).toContain("Free pack 2 waiting Claim one so the next can come.");
    expect(text(gridTileHtml("daily", "S", daily("claimed")))).toContain("Free pack claimed");
    expect(text(gridTileHtml("daily", "M", daily("claimed")))).toContain("Free pack Claimed");
  });
  it("L lists today's results (each paid win's time and pay, the unpaid wins as one, the losses as one) and what a loss pays", () => {
    expect(text(gridTileHtml("daily", "L", nova))).toContain("Today's results 12:15 pm +30 1:22 pm +10 11:40 am +10 11:44 am +10 11:56 am +5 2 losses +4 A loss pays 2 (up to 10 a day).");
    for (const c of dailyStateCases(data)) expect((gridTileHtml("daily", "L", c.data).match(/<li[ >]/g) ?? []).length, c.id).toBe(dailyExpect(c.data).results);
    expect(text(gridTileHtml("daily", "L", daily("maxed")))).toContain("2 wins more, unpaid");
    expect(text(gridTileHtml("daily", "L", daily("losses")))).toContain("Losses pay nothing more today (10 paid).");
    expect(text(gridTileHtml("daily", "L", wren))).toContain("Start your agent in My agent: each win pays the next arc, up to 90 a day.");
    for (const c of dailyStateCases(data)) expect(text(gridTileHtml("daily", "L", c.data)), c.id).not.toMatch(/loss pays 0/);
    expect(text(gridTileHtml("daily", "L", nova))).toContain("Resets at midnight Sydney");
  });
  it("the step list moved to Results (the ring is the steps)", () => {
    for (const c of dailyStateCases(data)) for (const s of SIZES) expect(gridTileHtml("daily", s, c.data), `${c.id} ${s}`).not.toContain('data-fact="winSchedule"');
  });
});
