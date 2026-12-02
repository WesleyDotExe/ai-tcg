// The Cards & Store page (render session 114): the binder is the store's own, the set tabs carry the API's counts, the
// pins keep to six held cards, the Store reads the API's offers and cosmetics, and the odds table on the pick page is
// the game's own pack roll (owner 2026-12-01 points 5 and 6).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EconomyStore, LIVE_PACK_ODDS } from "@ai-tcg/economy";
import { binderOf, copiesOf } from "../src/binderData.js";
import { binderTabs, cardsPageFaces, cardsPageHtml, setTabs, startPins } from "../src/cardsPage.js";
import { chanceWords, oddsHtml, oddsTable } from "../src/packOdds.js";
import { from } from "../src/statesSheet.js";
import { PIN_MAX } from "../src/tileSheet.js";
import type { HomeData } from "../src/homeFacts.js";

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const nova = data.owners.nova!, wren = data.owners.wren!;
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe("binderOf (the store's binder over the copies held)", () => {
  it("answers exactly what a real store's binder answers, after a starter grant and 40 real packs", () => {
    const s = EconomyStore.open(":memory:");
    const o = s.createAccount({ name: "Test", username: "binder-test", password: "a long enough password" });
    s.grantStarterCollection(o.ownerId, "Cortex");
    for (let i = 0; i < 40; i++) { s.grantPack(o.ownerId, "S0", "weeklyChallenge"); s.openPack(o.ownerId, undefined, { seed: 1000 + i }); }
    const want = s.binder(o.ownerId, "S0");
    const got = binderOf("S0", s.collection(o.ownerId));
    expect({ ...got, prototypes: got.prototypes.map(({ found: _f, ...r }) => r) }).toEqual({ ...want, prototypes: want.prototypes.map(({ found: _f, ...r }) => r) });
    expect(got.base.held).toBeGreaterThan(20);
  });
  it("matches the snapshot's own set counts (`collection.sets`) for both owners", () => {
    for (const d of [nova, wren]) {
      const b = binderOf("S0", copiesOf(d.collection.cards));
      const s = d.collection.sets[0] as unknown as Record<string, { held: number; total: number }>;
      for (const k of ["base", "secrets", "glitch", "gold"] as const) expect([b[k].held, b[k].total]).toEqual([s[k]!.held, s[k]!.total]);
    }
  });
});

describe("the binder on the page", () => {
  it("names each set with its count above the binder (owner 2026-12-01 point 6)", () => {
    expect(setTabs(nova)[0]).toMatchObject({ code: "S0", label: "Season Zero · 49 of 124" });
    expect(setTabs(wren)[0]!.label).toBe("Season Zero · 20 of 124");
    const h = cardsPageHtml(nova);
    expect(text(h)).toContain("The binder Season Zero · 49 of 124");
    expect(h).toMatch(/class="bset" data-set="S0" aria-pressed="true"><b>Season Zero<\/b><span>49 of 124<\/span>/);
  });
  it("keeps Season 0's tabs and filters: Set, Secrets, Prototypes, Promos; All / Owned / Missing; the factions", () => {
    const h = cardsPageHtml(nova);
    for (const t of ["set", "secrets", "prototypes", "promos"]) expect(h).toContain(`data-btab="${t}"`);
    for (const f of ["all", "owned", "missing"]) expect(h).toContain(`data-bshow="${f}"`);
    for (const f of ["All", "Cortex", "Aegis", "Swarm", "Null", "Neutral"]) expect(h).toContain(`data-bfac="${f}"`);
  });
  it("every place in the set is there, a missing one numbered and empty, a held one a face; one face per held place", () => {
    const tabs = binderTabs(nova, "S0");
    const set = tabs.find((t) => t.tab === "set")!.blocks.flatMap((b) => b.slots);
    expect(set).toHaveLength(124);
    expect(set.filter((s) => s.owned > 0)).toHaveLength(49);
    const h = cardsPageHtml(nova);
    expect([...h.matchAll(/class="bs miss" data-tab="set"/g)]).toHaveLength(75);
    expect(h).toMatch(/<b>025\/124<\/b><small>Brood Skitterer<\/small>/);
    const faces = cardsPageFaces(nova).binder;
    expect([...h.matchAll(/data-list="binder" data-i="/g)]).toHaveLength(faces.length);
    expect(faces.length).toBe(tabs.flatMap((t) => t.blocks.flatMap((b) => b.slots)).filter((s) => s.owned > 0).length);
  });
  it("a pin on every card held in the Set tab, none on a missing place or another tab", () => {
    const h = cardsPageHtml(nova);
    expect([...h.matchAll(/class="pin" data-pin="/g)]).toHaveLength(49);
    expect(h).not.toMatch(/class="bs miss"[^>]*>(?:(?!<\/li>).)*class="pin"/);
  });
  it("starts from the saved pins (a Season 1 field), only cards still held, at most six", () => {
    expect(startPins(nova)).toEqual([]);
    const held = nova.collection.cards.map((c) => c.cardId);
    const d = from(nova, (x) => { x.collection.pinned = ["NOT-HELD", ...held.slice(0, 8), held[0]!]; });
    expect(startPins(d)).toEqual(held.slice(0, PIN_MAX));
  });
});

describe("Packs and Store", () => {
  it("Packs: the count, where they came from, Open a pack to the pick row, Open 10 only with ten waiting; Claim here too (render 121)", () => {
    const t = text(cardsPageHtml(nova));
    expect(t).toContain("11 packs waiting 10 weekly challenge 1 bought");
    expect(cardsPageHtml(nova)).toContain('href="pack-pick.html" data-step="open">Open a pack');
    expect(cardsPageHtml(nova)).toContain('data-cs-api="POST /api/packs/open { count: 10 }"');
    expect(t).toContain("A free daily pack is waiting to be claimed. It joins the packs here. Claim free pack Open a pack");
    const w = cardsPageHtml(wren);
    expect(w).not.toContain("data-cs-api=\"POST /api/packs/open");
    expect(text(w)).toContain("Open 10 needs 10 waiting.");
  });
  it("Packs: the last openings card by card, one face each", () => {
    const faces = cardsPageFaces(nova).pulls;
    expect(faces).toHaveLength(nova.collection.recentPulls.slice(0, 3).reduce((a, p) => a + p.cards.length, 0));
    expect(faces[0]!.collectorNumber).toMatch(/^\d{3}\/124$/);
    expect(text(cardsPageHtml(wren))).toContain("Your openings show here, card by card, once you open a pack.");
  });
  it("Store: the balance, 1 and 10 of every offer, every cosmetic with its price and Buy, Owned or how many more", () => {
    const h = cardsPageHtml(nova), t = text(h);
    expect(t).toContain("449 credits 65 pack points");
    expect(h).toContain('data-offer="S0" data-count="1" data-price="100"');
    expect(h).toContain('data-offer="S0" data-count="10" data-price="1000"');
    for (const c of nova.store.cosmetics) expect(h).toContain(`data-item="${c.itemId}"`);
    expect([...h.matchAll(/data-cs-buy="/g)]).toHaveLength(4); // 449 credits cover each 300-credit item
    const w = cardsPageHtml(wren);
    expect([...w.matchAll(/data-cs-buy="/g)]).toHaveLength(0);
    expect(text(w)).toContain("300 more credits");
    const owned = from(nova, (x) => { x.store.cosmetics[0]!.owned = true; });
    expect(text(cardsPageHtml(owned))).toMatch(/Owned/);
    expect([...cardsPageHtml(owned).matchAll(/data-cs-buy="/g)]).toHaveLength(3);
  });
});

describe("the odds table (owner 2026-12-01 point 5)", () => {
  const t = oddsTable();
  const row = (id: string) => t.rows.find((r) => r.id === id)!;
  it("is the live table's version, every tier from Common to the Jackpot pack", () => {
    expect(t.version).toBe(LIVE_PACK_ODDS.version);
    expect(t.rows.map((r) => r.tier)).toEqual(["Common", "Uncommon", "Rare", "Mythic", "Foil", "Full Art", "Glitch", "Alt Art", "Secret", "Gold", "Zero-Day", "Prototype", "Jackpot pack"]);
  });
  it("agrees with what the config fixes outright: Common and Uncommon every pack; the shine slot's finishes, the Prototype bonus and the Jackpot pack near their own numbers", () => {
    expect(row("common").p).toBe(1);
    expect(row("uncommon").p).toBe(1);
    const f = LIVE_PACK_ODDS.shineFinish as Record<string, number>;
    // Only the shine slot rolls a finish (pity can force a Full Art or better; the Jackpot pack makes every card Foil
    // or better), so each finish's measured chance sits at or a little above the shine table's.
    for (const k of ["glitch", "altArt", "secret", "gold", "zeroDay"]) { expect(row(k).p).toBeGreaterThan(f[k]! / 100 * 0.85); expect(row(k).p).toBeLessThan(f[k]! / 100 * 1.25); }
    expect(row("fullArt").p).toBeGreaterThanOrEqual(f.fullArt! / 100 * 0.95);
    expect(Math.abs(row("prototype").p - LIVE_PACK_ODDS.prototypeBonus) / LIVE_PACK_ODDS.prototypeBonus).toBeLessThan(0.2);
    expect(Math.abs(row("jackpot").p - LIVE_PACK_ODDS.jackpotPack) / LIVE_PACK_ODDS.jackpotPack).toBeLessThan(0.3);
    expect(row("mythic").p).toBeGreaterThan(LIVE_PACK_ODDS.mythicInRareSlot);
  });
  it("says a chance plainly", () => {
    expect(chanceWords(1)).toBe("Every pack");
    expect(chanceWords(0.183)).toBe("18.3%");
    expect(chanceWords(0.0998)).toBe("1 in 10 packs");
    expect(chanceWords(1 / 2000)).toBe("1 in 2,000 packs");
    expect(chanceWords(0.00215)).toBe("1 in 470 packs");
  });
  it("is a 'Probability' line that opens a table, and names no guarantee (not decided)", () => {
    const h = oddsHtml("Season Zero");
    expect(h).toContain('<button type="button" class="odds-b" id="odds-b" aria-expanded="false" aria-controls="odds-p">Probability</button>');
    expect([...h.matchAll(/<tr data-tier=/g)]).toHaveLength(13);
    expect(h).not.toMatch(/guarantee|pity|Guaranteed/i);
  });
});
