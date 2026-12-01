// A set's binder from the owner's collection (render session 114, the Cards & Store page's binder).
//
// The Season 0 site asks the server for the binder (`GET /api/collection/binder/:setCode`, the store's `binder`). The
// Home's snapshot (mockup/data/home-data.json) was taken from the Home's reads, which don't include that call, but it
// does hold every copy the owner has (`GET /api/collection`, each card's copies with finish, secret code and series).
// So the binder here is the store's own rule applied to those copies, over the set's own lists (economy/src/packs.ts
// `CARD_SETS`: the numbered cards, the secret cards, the Glitch list, the Gold numbers, the Prototype runs). The test
// (`test/cardsPage.test.ts`) builds a real store, opens real packs and checks this answers exactly what the store's
// `binder` answers, so this can't drift from the server's binder unnoticed.
//
// One field the copies can't give: how many of each Prototype run were found by everyone (a season-wide count).
// `found` is null here and the page says nothing about it; the live site reads it from the binder call.
//
// Pure. Fenced off: nothing outside render/season1/ imports it.

import { CARD_SETS } from "@ai-tcg/economy";
import { getCard } from "@ai-tcg/engine";
import type { SiteBinder, SiteBinderEntry, SiteBinderSection } from "../../src/site/siteCollection.js";

/** The copy fields the binder reads (the collection's own shape). */
export interface BinderCopy { cardId: string; finish: string; secretCode: string | null; seriesKind?: string; seriesCode?: string | null; serial: number | null }

export type BinderOf = Omit<SiteBinder, "prototypes"> & { prototypes: (Omit<SiteBinder["prototypes"][number], "found"> & { found: number | null })[] };

/** The set's binder for these copies (economy/src/store.ts `binder`, the same five sections in the same order). */
export function binderOf(setCode: string, held: readonly BinderCopy[]): BinderOf {
  const set = CARD_SETS.get(setCode);
  if (!set) throw new Error(`no card set "${setCode}"`);
  const count = (keep: (c: BinderCopy) => boolean) => held.filter(keep).length;
  const section = (title: string, entries: SiteBinderEntry[]): SiteBinderSection => ({ title, held: entries.filter((e) => e.owned > 0).length, total: entries.length, entries });
  const base = set.cards.map((c) => ({ number: c.collectorNumber, kind: "card" as const, cardId: c.cardId, secretCode: null, name: c.name, rarity: c.rarity, owned: count((x) => x.cardId === c.cardId) }));
  const secrets = set.secrets.map((s) => ({ number: s.collectorNumber, kind: s.kind, cardId: s.cardId, secretCode: s.code, name: s.name, rarity: s.rarity, owned: count((x) => x.secretCode === s.code) }));
  const glitch = set.cards.filter((c) => set.glitch.includes(c.cardId)).map((c) => ({ number: c.collectorNumber, kind: "glitch" as const, cardId: c.cardId, secretCode: null, name: c.name, rarity: c.rarity, owned: count((x) => x.cardId === c.cardId && x.finish === "glitch") }));
  const gold = set.cards.flatMap((c) => (c.goldNumber === null ? [] : [{ number: c.goldNumber, kind: "gold" as const, cardId: c.cardId, secretCode: null, name: c.name, rarity: c.rarity, owned: count((x) => x.cardId === c.cardId && x.finish === "gold") }]));
  return {
    setCode: set.code,
    base: section("Base set", base),
    secrets: section("Secret cards", secrets),
    glitch: section("Glitch", glitch),
    gold: section("Gold", gold),
    prototypes: set.prototypes.map((r) => ({
      runCode: r.code, cardId: r.cardId, name: getCard(r.cardId)!.name, runSize: r.runSize, found: null,
      serialsHeld: held.filter((x) => x.seriesKind === "prototype" && x.seriesCode === r.code).map((x) => x.serial!).sort((a, b) => a - b),
    })),
  };
}

/** Every copy in a collection answer (`GET /api/collection`: each card's copies). */
export const copiesOf = (cards: readonly { copies: readonly unknown[] }[]): BinderCopy[] => cards.flatMap((c) => c.copies as BinderCopy[]);

/** The sets the binder has tabs for, newest first, with their names (the Store's offer names them). */
export function binderSets(): { code: string; name: string }[] {
  return [...CARD_SETS.values()].reverse().map((s) => ({ code: s.code, name: s.name }));
}
