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

describe("the Card showcase (render 106, from the approved tile sheet; render 107, the owner's 2026-11-30 decisions)", () => {
  const slots = (h: string) => [...h.matchAll(/<div class="cslot" data-card="(\d+)"(?: title="([^"]*)")?/g)];
  it("shows exactly the spec's facts at each size, in every state: the showcase, and the count at M and L", () => {
    const t = tileById("collection");
    for (const c of collectionStateCases(data)) for (const s of SIZES) expect(factsIn(gridTileHtml("collection", s, c.data)).sort(), `${c.id} ${s}`).toEqual([...t.sizes[s]].sort());
  });
  it("is named Card showcase (owner 2026-11-30, point 7)", () => {
    for (const s of SIZES) expect(gridTileHtml("collection", s, nova)).toMatch(/<h3[^>]*>Card showcase<\/h3>/);
    expect(gridTileHtml("collection", "L", nova)).not.toMatch(/agent builds its deck/i);
  });
  it("the header holds the total cards owned at M and L (\"49 cards\"), never one set's count; not at S", () => {
    for (const c of collectionStateCases(data)) {
      const e = collectionExpect(c.data);
      for (const s of ["M", "L"] as Size[]) {
        const h = gridTileHtml("collection", s, c.data);
        expect(h, `${c.id} ${s}`).toMatch(new RegExp(`<header>.*<span class="cnt" data-fact="completion"[^>]*>${e.owned} cards</span>.*</header>`));
        expect(h, `${c.id} ${s}`).not.toMatch(/\/124|of 124/);
      }
      expect(gridTileHtml("collection", "S", c.data), c.id).not.toContain('class="cnt"');
    }
  });
  it("the showcase: every card once, in the showcase's order, 1 / 3 / 6 a page, paging when there are more", () => {
    for (const c of collectionStateCases(data)) {
      const e = collectionExpect(c.data);
      for (const s of SIZES) {
        const h = gridTileHtml("collection", s, c.data), got = slots(h);
        expect(got.length, `${c.id} ${s}`).toBe(c.data.collection.cards.length);
        expect(got.map((m) => +m[1]!), `${c.id} ${s}`).toEqual(got.map((_, i) => i));
        expect(got[0]?.[2] ?? "", `${c.id} ${s}`).toBe(e.first.replace(/'/g, "&#39;") + (e.pins ? ", pinned" : ""));
        expect(h, `${c.id} ${s}`).toContain(`data-per="${{ S: 1, M: 3, L: 6 }[s]}" data-pages="${e.pages[s]}"`);
        // A pager with more than one page has its pause button (WCAG 2.2.2); one page has none.
        expect(h.includes('class="pz"'), `${c.id} ${s}`).toBe(e.pages[s] > 1);
      }
    }
    // The made-up Prototype comes first (the best finish), then the Gold.
    expect(slots(gridTileHtml("collection", "M", coll("five-factions"))).slice(0, 2).map((m) => m[2])).toEqual(["Patient Zero", "Prime Aegis"]);
  });
  it("L shows a sixth card, not the set's ring (owner 2026-11-30, point 2); no button on the tile", () => {
    for (const c of collectionStateCases(data)) {
      const e = collectionExpect(c.data), h = gridTileHtml("collection", "L", c.data);
      expect(h, c.id).not.toMatch(/ringc|cpanel|% of the set/);
      expect(h, c.id).not.toMatch(/<button[^>]*class="btn/);
      expect(slots(h).length >= e.l, c.id).toBe(true);
    }
    expect(text(gridTileHtml("collection", "L", wren))).toContain("Starter cards for now. The 3 packs waiting add more.");
    expect(text(gridTileHtml("collection", "L", nova))).toContain("Pin up to 6 cards in the binder");
  });
  it("the owner's pins lead, in their order, up to six; a pin not held is skipped (owner 2026-11-30, points 1 and 6)", () => {
    const two = coll("pinned-two"), max = coll("pinned-max");
    const e2 = collectionExpect(two), e6 = collectionExpect(max);
    expect(e2.pins).toBe(2);
    expect(e6.pins).toBe(6);
    const names = (h: string) => slots(h).map((m) => m[2]);
    const byId = (d: typeof nova) => new Map(d.collection.cards.map((c) => [c.cardId, c.name]));
    expect(names(gridTileHtml("collection", "L", two)).slice(0, 2)).toEqual(two.collection.pinned!.map((id) => byId(two).get(id) + ", pinned"));
    const held = max.collection.pinned!.filter((id) => byId(max).has(id)).slice(0, 6);
    expect(names(gridTileHtml("collection", "L", max)).slice(0, 7)).toEqual([...held.map((id) => byId(max).get(id) + ", pinned"), expect.not.stringContaining("pinned")]);
    expect(text(gridTileHtml("collection", "L", two))).toContain("Your 2 pinned cards first");
    // Without pins (Season 0's API) the fallback leads, nothing marked pinned.
    expect(gridTileHtml("collection", "L", nova)).not.toContain("data-pinned");
  });
  it("rare finds and cards by faction are the binder's, not the tile's", () => {
    for (const c of collectionStateCases(data)) for (const s of SIZES) {
      const h = gridTileHtml("collection", s, c.data);
      expect(h, `${c.id} ${s}`).not.toMatch(/data-fact="(chase|binder)"/);
    }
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
