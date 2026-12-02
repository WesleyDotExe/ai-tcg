// The card viewer on Cards & Store (render session 121): its holdings are the store's own (`cardHoldings`) over the
// collection and deck answers, its confirm text is Season 0's, and every place in the binder opens it.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EconomyStore } from "@ai-tcg/economy";
import { salvageConfirmText } from "../../src/site/siteCollection.js";
import { holdingsFrom, SALVAGE_CONFIRM_JS } from "../src/cardViewer.js";
import { cardsPageHtml, cardsViewer } from "../src/cardsPage.js";
import { from } from "../src/statesSheet.js";
import type { HomeData } from "../src/homeFacts.js";

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const nova = data.owners.nova!, wren = data.owners.wren!;
const decksOf = (d: typeof nova) => (d.play as unknown as { decks: { deckId: string; name: string; active: boolean; list: { cardId: string; copies: number }[] }[] }).decks;

describe("holdingsFrom (the store's card viewer answer, from the copies and the decks)", () => {
  it("answers exactly what a real store's cardHoldings answers for every card, with a saved deck and 30 real packs", () => {
    const s = EconomyStore.open(":memory:");
    const o = s.createAccount({ name: "Test", username: "viewer-test", password: "a long enough password" });
    s.grantStarterCollection(o.ownerId, "Cortex");
    for (let i = 0; i < 30; i++) { s.grantPack(o.ownerId, "S0", "weeklyChallenge"); s.openPack(o.ownerId, undefined, { seed: 2000 + i }); }
    const starter = s.collection(o.ownerId).filter((c) => c.origin === "starter").map((c) => c.copyId);
    const deck = s.saveDeck(o.ownerId, "Starter, saved", starter);
    s.setActiveDeck(o.ownerId, deck.deckId);
    const copies = s.collection(o.ownerId);
    const cards = [...new Set(copies.map((c) => c.cardId))].map((cardId) => ({ cardId, copies: copies.filter((c) => c.cardId === cardId) }));
    const decks = s.listDecks(o.ownerId);
    expect(decks).toHaveLength(1);
    let salvageable = 0, used = 0;
    for (const { cardId } of cards) {
      const want = s.cardHoldings(o.ownerId, cardId);
      const got = holdingsFrom(cards, decks, cardId);
      expect(got).toEqual({ cardId: want.cardId, rarity: want.rarity, owned: want.owned, salvageable: want.salvageable, packPointsEach: want.packPointsEach, notSalvageable: want.notSalvageable, decks: want.decks });
      salvageable += got.salvageable; used += got.decks.length;
    }
    // The case is real: some copies can go, some can't, and the saved deck uses cards.
    expect(salvageable).toBeGreaterThan(10);
    expect(used).toBeGreaterThan(10);
  });
  it("agrees with each card's `salvageable` in the snapshot, for both owners", () => {
    for (const d of [nova, wren]) {
      for (const c of d.collection.cards) expect(holdingsFrom(d.collection.cards, decksOf(d), c.cardId).salvageable).toBe((c as unknown as { salvageable: number }).salvageable);
    }
  });
});

describe("the salvage confirm", () => {
  it("the page's plain-JS text is Season 0's salvageConfirmText, word for word", () => {
    const js = new Function(`${SALVAGE_CONFIRM_JS}; return salvageConfirmText;`)() as typeof salvageConfirmText;
    const decks = [{ deckId: "a", name: "Agent's deck", uses: 3, owned: 1, active: true }, { deckId: "b", name: "Cortex, my tweak", uses: 2, owned: 1, active: false }];
    for (const [q, after, ds] of [[1, 2, []], [2, 1, decks.slice(0, 1)], [3, 0, decks]] as const) {
      const plan = { quantity: q, packPoints: q * 10, ownedAfter: after };
      expect(js("Acid Drone", plan, ds as never)).toBe(salvageConfirmText("Acid Drone", plan, ds as never));
    }
  });
});

describe("cardsViewer (one entry per place in the binder)", () => {
  it("every place on the page opens an entry, keys unique, one face each", () => {
    const v = cardsViewer(nova);
    const keys = v.entries.map((e) => e.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(v.faces).toHaveLength(v.entries.length);
    const h = cardsPageHtml(nova);
    const opens = [...h.matchAll(/data-view="([^"]+)"/g)].map((m) => m[1]!);
    expect(opens.length).toBeGreaterThanOrEqual(124);
    for (const k of opens) expect(keys).toContain(k);
    expect(v.entries.filter((e) => e.key.startsWith("base:"))).toHaveLength(124);
    expect(v.pp).toBe(nova.wallet.packPoints);
  });
  it("a held booster card: its copies, the decks using it, Craft's price or why not, Salvage's count and pay", () => {
    const v = cardsViewer(nova);
    const e = v.entries.find((x) => x.key === "base:SW-104")!; // Acid Drone, 3 standard pack copies
    expect(e.held).toBe(true);
    expect(e.copies).toHaveLength(3);
    expect(e.copies[0]).toMatchObject({ finish: "Standard", origin: "From a pack", bound: false });
    expect(e.salvage).toMatchObject({ max: 3, owned: 3, each: 10, api: "POST /api/collection/cards/SW-104/salvage" });
    expect(e.craft.cost).toBe(80);
    expect(e.craft.can).toBe(false); // 3 held: the playable limit
    expect(e.craft.why).toMatch(/playable limit of 3/);
    // A card the active deck uses names it.
    const inDeck = v.entries.find((x) => x.decks.some((d) => d.includes("(playing)")))!;
    expect(inDeck.decks.join(" ")).toMatch(/Agent's deck \(playing\) uses \d/);
  });
  it("an empty place: not held, Craft's price (or how many pack points short)", () => {
    const v = cardsViewer(nova);
    const e = v.entries.find((x) => x.key.startsWith("base:") && !x.held && x.craft.cost !== null)!;
    expect(e.copies).toHaveLength(0);
    expect(e.salvage!.max).toBe(0);
    expect(e.craft.api).toMatch(/^POST \/api\/collection\/cards\/[A-Z]+-\d+\/craft$/);
    if (!e.craft.can) expect(e.craft.why).toMatch(/pack points short: you have 65/);
  });
  it("a new owner's starter copies are account-bound: nothing salvages, and the reason says so", () => {
    const v = cardsViewer(wren);
    const held = v.entries.filter((x) => x.key.startsWith("base:") && x.held);
    expect(held).toHaveLength(20);
    for (const e of held) {
      expect(e.salvage!.max).toBe(0);
      expect(e.copies.every((c) => c.bound && c.origin === "Starter deck")).toBe(true);
      expect(e.salvage!.why.join(" ")).toMatch(/Account-bound \(starter copy\)/);
    }
  });
});

describe("Packs: Claim on the page (owner 2026-12-02, decision 3 on render 116)", () => {
  it("a free pack waiting: Claim free pack is the page's filled button, the same request as Home's; Open a pack outlined", () => {
    const h = cardsPageHtml(nova);
    expect(h).toContain(`<button type="button" class="btn pri" data-step="claim" data-cs-claim="POST /api/packs/daily/claim">Claim free pack</button>`);
    expect(h).toMatch(/<a class="btn" href="[^"]+" data-step="open">Open a pack<\/a>/);
    expect(h).not.toContain("Claim on Home");
    expect([...h.matchAll(/class="btn pri"/g)]).toHaveLength(1);
  });
  it("none waiting: no Claim, and Open a pack is filled again", () => {
    const h = cardsPageHtml(from(nova, (x) => { x.dailyPack.waiting = 0; }));
    expect(h).not.toContain('data-step="claim"');
    expect(h).toMatch(/<a class="btn pri" href="[^"]+" data-step="open">Open a pack<\/a>/);
  });
});
