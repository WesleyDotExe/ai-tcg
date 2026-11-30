// The Store and Packs tiles (render session 91, phase 2 "the tiles in
// groups", group 3; owner 2026-11-28 point 9: the Store tile's hero is the
// packs, the cosmetics stay in the Store page).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LIVE_PACK_ODDS } from "@ai-tcg/economy";
import { CARDS_PER_PACK, FACTS, PACK_INSET, PACK_W, SHELF_L, homeArt, nextAction, tileById, tileFacts, type HomeData } from "../src/homeFacts.js";
import { PICK_ROW, packGuarantees } from "../src/tileSheet.js";
import { gridTileHtml } from "../src/homePage.js";
import { storeStateCases } from "../src/storeStates.js";
import { packsStateCases } from "../src/packsStates.js";
import type { Size } from "../src/homeSpec.js";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const nova = data.owners.nova!, wren = data.owners.wren!;
const SIZES: Size[] = ["S", "M", "L"];
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&[#a-z0-9]+;/g, " ").replace(/\s+/g, " ").replace(/ ([.,])/g, "$1");
const packsIn = (html: string) => [...html.matchAll(/<figure class="pb (\w+)" data-offer="(\w+)" data-count="(\d+)" data-price="(\d+)">([\s\S]*?)<\/figure>/g)].map((m) => ({ look: m[1]!, offer: m[2]!, count: Number(m[3]), price: Number(m[4]), buy: /data-buy="(\w+:\d+)"/.exec(m[5]!)?.[1] ?? null, need: /class="pb-need"/.test(m[5]!) }));

describe("the Store tile: the packs are the hero (owner 2026-11-28, point 9)", () => {
  it("has no cosmetics fact any more, and no tile shows cosmetics", () => {
    expect(Object.keys(FACTS)).not.toContain("cosmetics");
    for (const c of storeStateCases(data)) for (const s of SIZES) expect(gridTileHtml("store", s, c.data)).not.toMatch(/data-fact="cosmetics"|data-coin=|#lg-|class="si[ "]/);
  });
  it("a pack holds the live table's five cards", () => {
    expect(CARDS_PER_PACK).toBe(Object.values(LIVE_PACK_ODDS.slots).reduce((a, b) => a + b, 0) + 1);
    expect(CARDS_PER_PACK).toBe(5);
  });
  it("S: how many packs the credits buy (the balance is the top bar's since layout C); no pack drawn; Buy a pack carries its purchase", () => {
    const h = gridTileHtml("store", "S", nova);
    expect(text(h)).toMatch(/Enough for 4 packs\./);
    expect(text(h)).not.toContain("449");
    expect(packsIn(h)).toEqual([]);
    expect(h).toMatch(/data-go="cards" data-buy="S0:1">Buy a pack</);
    expect(nextAction(tileById("store"), "S", wren).label).toBe("How to earn credits");
  });
  it("M: the featured pack as the hero, with its price and Buy; L: 1 and 10 of each offer", () => {
    expect(packsIn(gridTileHtml("store", "M", nova))).toEqual([{ look: "hero", offer: "S0", count: 1, price: 100, buy: "S0:1", need: false }]);
    expect(packsIn(gridTileHtml("store", "L", nova))).toEqual([
      { look: "shelf", offer: "S0", count: 1, price: 100, buy: "S0:1", need: false },
      { look: "shelf", offer: "S0", count: 10, price: 1000, buy: null, need: true },
    ]);
    expect(text(gridTileHtml("store", "L", nova))).toContain("551 more credits");
  });
  it("every state: Buy only when the credits cover it (else how many more), never both; L pages every offer, one a page (render 108)", () => {
    for (const c of storeStateCases(data)) {
      const offers = c.data.packs.offer;
      for (const s of ["M", "L"] as const) {
        const ps = packsIn(gridTileHtml("store", s, c.data));
        expect(ps.length, `${c.id} ${s}`).toBe(!offers.length ? 0 : s === "M" ? 1 : offers.length * 2);
        for (const p of ps) {
          expect(p.buy !== null, `${c.id} ${s} ${p.offer}x${p.count}`).toBe(c.data.wallet.credits >= p.price);
          expect(p.need).toBe(p.buy === null);
          if (p.buy) expect(p.buy).toBe(`${p.offer}:${p.count}`);
        }
      }
      const L = gridTileHtml("store", "L", c.data);
      if (offers.length) {
        // The shelf is the shared pager: SHELF_L (2) a page, so each page is one offer's 1 and 10.
        expect(L).toContain(`class="pager shelf pshelf" data-per="${SHELF_L}" data-pages="${offers.length}"`);
        const pages = [...L.matchAll(/<div class="pgp"[^>]*>([\s\S]*?)<\/figure><\/div>/g)].map((m) => packsIn(m[1]! + "</figure>").map((p) => `${p.offer}x${p.count}`));
        expect(pages, c.id).toEqual(offers.map((o) => [`${o.setCode}x1`, `${o.setCode}x10`]));
        // A pause control only when it pages (WCAG 2.2.2).
        expect(L.includes('class="pctl"')).toBe(offers.length > 1);
      }
      expect(text(L)).not.toMatch(/more pack(s)? in the Store/);
    }
  });
  it("every pack is one size, from the grid's unit, at M and L alike: the 10 is three of the same packs (owner 2026-11-30)", () => {
    for (const s of ["M", "L"] as const) {
      const h = gridTileHtml("store", s, nova);
      const widths = [...h.matchAll(/<div class="spk" style="--pw:([^"]+)"/g)].map((m) => m[1]);
      expect(widths.length).toBe(s === "M" ? 1 : 4);
      expect(new Set(widths)).toEqual(new Set(["var(--pkw)"]));
    }
    expect(PACK_W).toBe(`calc((var(--unit, 218px) - ${PACK_INSET}px) / 1.6)`);
    const css = homeArt().css;
    expect(css).toContain(`.pb { --c: #8b5cff; --pkw: ${PACK_W};`);
    expect(css).not.toMatch(/zoom: \.78|\.pshelf\.n4/);
  });
  it("the affordable line counts packs only, named when more than one pack is on sale", () => {
    const at = (id: string) => text(tileFacts(tileById("store"), "S", storeStateCases(data).find((c) => c.id === id)!.data).join(""));
    expect(at("short")).toContain("40 more credits for a pack.");
    expect(at("one")).toContain("Enough for 1 pack.");
    expect(at("ten")).toContain("Enough for 23 packs.");
    expect(at("two-offers")).toContain("Enough for 8 Season One packs.");
    expect(at("none")).toContain("Credits buy packs when a pack is on sale.");
  });
});

describe("the Packs tile (render 108, from the approved tile sheet)", () => {
  it("is the stack of sealed packs with the count on it at every size; the stack and Open a pack open the pick row", () => {
    for (const s of SIZES) {
      const h = gridTileHtml("packs", s, nova);
      expect(h).toContain('class="tile sheet');
      expect(h).toMatch(/<a class="stack" href="pack-pick\.html" tabindex="-1" aria-hidden="true">(<div class="spk"[^]*?){3}<b class="cnt2">11<\/b><\/a>/);
      expect(h).toContain(`<a class="btn pri" href="${PICK_ROW}" data-step="open">Open a pack</a>`);
      expect(h).toContain('data-fact="unopened" role="group" aria-label="11 packs waiting. Open one."');
    }
  });
  it("says where new cards go at M and L (layout C, owner 2026-11-29 point 6); a new player is told to open them; S keeps to the stack", () => {
    for (const s of ["M", "L"] as const) {
      expect(text(gridTileHtml("packs", s, nova))).toContain("New cards go straight to your agent.");
      expect(text(gridTileHtml("packs", s, wren))).toContain("Open them to add cards your agent can use.");
    }
    expect(text(gridTileHtml("packs", "S", nova).replace(/<p class="q"[^]*?<\/p>/, ""))).not.toMatch(/waiting|New cards/);
    expect(gridTileHtml("packs", "S", nova)).toContain("Do I have packs to open for my agent?");
  });
  it("L draws the two guarantees as meters with their words, from the live pity table; 'in the next pack' when due", () => {
    const due = packsStateCases(data).find((c) => c.id === "due")!.data;
    expect(text(gridTileHtml("packs", "L", due))).toMatch(/A Full Art in the next pack A Mythic in the next pack/);
    expect(text(gridTileHtml("packs", "L", nova))).toMatch(/A Full Art within 3 packs A Mythic within 38 packs/);
    expect(packGuarantees(nova).map((g) => g.of)).toEqual([LIVE_PACK_ODDS.pity.fullArtAfter, LIVE_PACK_ODDS.pity.mythicAfter]);
    expect(gridTileHtml("packs", "M", nova)).not.toContain('data-fact="guarantee"');
    expect(gridTileHtml("packs", "L", nova)).toMatch(/<i style="--p:70\.0%" aria-hidden="true">/);
  });
  it("no last pulls on the tile (the binder and the opening's summary have them); one button at every size (Open 10 is the Packs page's)", () => {
    for (const c of packsStateCases(data)) for (const s of SIZES) {
      const h = gridTileHtml("packs", s, c.data);
      expect(h).not.toMatch(/data-fact="lastPulls"|Last pulls|class="pslots"/);
      expect([...h.matchAll(/class="btn[ "]/g)].length, `${c.id} ${s}`).toBe(1);
      expect(h).not.toContain(">Open 10<");
    }
  });
  it("with none waiting: an empty outline with 0, and the button goes to the Store (not a loop step)", () => {
    const none = packsStateCases(data).find((c) => c.id === "none")!.data;
    for (const s of SIZES) {
      const h = gridTileHtml("packs", s, none);
      expect(h).toContain('<span class="stack none" aria-hidden="true"><span class="ghost"></span><b class="cnt2">0</b></span>');
      expect(h).toContain(s === "S" ? '<button type="button" class="btn" data-go="cards" aria-label="Buy packs in the Store">Buy packs</button>' : '<button type="button" class="btn" data-go="cards">Get packs in the Store</button>');
      expect(h).not.toContain("data-step=");
    }
  });
  it("every size says the same count in every state", () => {
    for (const c of packsStateCases(data)) {
      const counts = SIZES.map((s) => /<b class="cnt2">([^<]*)<\/b>/.exec(gridTileHtml("packs", s, c.data))?.[1] ?? "none");
      expect(new Set(counts).size, c.id).toBe(1);
      expect(counts[0]).toBe(String(c.data.packs.unopened.length));
    }
  });
});
