// The Season 1 Cards & Store page (render session 114; the owner's 2026-12-01 order, point 7: "114 the Cards & Store
// page (the binder with set counts, pinning the showcase, the full Store, the odds table if not already done)").
// Fenced off: nothing outside render/season1/ imports this.
//
// The menu's promise for Cards & Store (PLACES_C): "Packs: open the packs you have", "Store: buy packs and
// cosmetics", "The binder: every card, pins for the Card showcase, salvage and crafting". Three Home tiles open it
// (Packs, Store, Card showcase), each at its own section. The page's question, in an owner's words: "What cards does
// my agent have, and how do I get more?" One job per section:
//
//   1. Packs: the packs waiting (the stack with its count, where they came from), Open a pack (the pick row, where the
//      odds table is: owner 2026-12-01 point 5) and Open 10; a free daily pack waiting has its own Claim here, the same
//      request as Home's (owner 2026-12-02, decision 3 on render 116: claiming and opening on one page; it is the
//      page's filled button while it waits, the loop's order); the last openings, card by card.
//   2. Store: the balance and what it buys; every pack offer as 1 and 10 (the Store tile's own panels, larger); every
//      cosmetic on sale with its own preview (the coin painted by the game's coin code, a boast's emblem), what it is,
//      its price and Buy, or Owned, or how many more credits.
//   3. The binder (owner 2026-12-01 point 6): a tab per set with its count above the binder ("Season Zero · 49 of
//      124"); Season 0's Collection page's numbered empty slots for missing cards, its All / Owned / Missing filter and
//      its Set, Secrets, Prototypes and Promos tabs (with its faction filter); a pin on every card held, up to six, in
//      order: the pinned cards lead the Card showcase on Home (owner 2026-11-30 points 1 and 6).
//
// Everything is read from the owner API's answers in the Home's snapshot (server/OWNER_API.md "Packs", "The store
// and cosmetics", "The collection"); the binder is the store's own rule over the copies held (binderData.ts). A request
// a control would make (open 10, buy, save the pins) is named on it as data-cs-api; this prototype says what the site
// would send and sends nothing. Saving the pins needs a Season 1 request the owner API doesn't have yet (noted for the
// game lane): `collection.pinned` is the Season 1 field the showcase already reads.
//
// Render session 121 added the card viewer (cardViewer.ts; owner 2026-12-02, call 4 on render 114): every place in the
// binder, held or empty, is a button that opens it (each card's copies, the decks that use it, crafting and salvage).
//
// Pure: data in, HTML out. The faces are drawn in the browser by the site's own face bundle (card-face.js), from the
// lists cardsPageFaces makes.

import { CARD_SETS } from "@ai-tcg/economy";
import { FACTION_HEX, esc } from "../../src/site/siteModel.js";
import { binderBlocks, faceOfSlot, COLLECTION_TABS, FACTION_FILTERS, SHOW_FILTERS, type BinderBlock, type BinderSlot, type FaceInput, type SiteBinder } from "../../src/site/siteCollection.js";
import { unopenedGroups, shortWhen } from "../../src/site/siteStore.js";
import { cosmeticKind } from "../../src/site/siteShop.js";
import { coinSwatchHtml } from "../../src/site/siteCoinSwatch.js";
import { FINISH_NAMES, type SiteCollection } from "../../src/site/siteBoard.js";
import { cardFaceOf, revealKindOf } from "../../src/packOpening.js";
import { CARDS_PER_PACK, featuredOffer, packBuy, sealedPack, type OwnerData } from "./homeFacts.js";
import { binderOf, binderSets, copiesOf } from "./binderData.js";
import { PICK_ROW, PIN_MAX } from "./tileSheet.js";
import { viewerEntries, type ViewerDeck, type ViewerEntry } from "./cardViewer.js";

const n0 = (x: number) => Math.round(x).toLocaleString("en-AU");
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** Where a tile's link lands on the page. */
export const CARDS_SECTION: Record<string, string> = { packs: "packs", store: "store", collection: "binder" };

/* ------------------------------------------------------------------ the view */

export interface SetTab { code: string; name: string; held: number; total: number; label: string }

/** The binder's set tabs, newest set first, each with its count (owner 2026-12-01 point 6: "Season Zero · 49 of
 * 124", the base set's held of total, as the collection's `sets` counts it). A set the owner holds nothing of still
 * has its tab (0 of N), so a new set is there to fill. */
export function setTabs(d: OwnerData): SetTab[] {
  return binderSets().map((s) => {
    const c = d.collection.sets.find((x) => (x as { setCode?: string }).setCode === s.code);
    const b = c ? c.base : binderOf(s.code, []).base;
    const held = c ? c.base.held : 0;
    return { code: s.code, name: s.name, held, total: b.total, label: `${s.name} · ${held} of ${b.total}` };
  });
}

/** The binder's blocks for a set, every tab, unfiltered (the page filters in the browser). */
export function binderTabs(d: OwnerData, setCode: string): { tab: string; blocks: BinderBlock[] }[] {
  const b = binderOf(setCode, copiesOf(d.collection.cards)) as unknown as SiteBinder;
  const c = d.collection as unknown as SiteCollection;
  return COLLECTION_TABS.filter((t) => t.id !== "promos").map((t) => ({ tab: t.id, blocks: binderBlocks(b, c, { tab: t.id, faction: "All", show: "all" }) }));
}

/** The pins the page starts with: the owner's saved pins (a Season 1 field), only cards still held, up to six. */
export function startPins(d: OwnerData): string[] {
  const held = new Set(d.collection.cards.filter((c) => c.owned > 0).map((c) => c.cardId));
  return [...new Set(d.collection.pinned ?? [])].filter((id) => held.has(id)).slice(0, PIN_MAX);
}

/** The face lists the page's slots draw from (the site's face bundle, in the browser): `binder` one per slot held in
 * every tab of the first set, `pulls` one per card of the last openings. */
export function cardsPageFaces(d: OwnerData): { binder: FaceInput[]; pulls: FaceInput[] } {
  const set = setTabs(d)[0]!;
  const binder = binderTabs(d, set.code).flatMap((t) => t.blocks.flatMap((b) => b.slots.filter((s) => s.owned > 0).map((s) => faceOfSlot(s))));
  const numberOf = new Map([...CARD_SETS.values()].flatMap((s) => s.cards.map((c) => [c.cardId, c.collectorNumber] as const)));
  const pulls = recentPacks(d).flatMap((p) => p.cards.map((k) => {
    const finish = k.finish as FaceInput["finish"];
    return { face: cardFaceOf({ cardId: k.cardId, name: k.name, rarity: k.rarity as never }), finish, reveal: revealKindOf(finish), collectorNumber: numberOf.get(k.cardId) ?? "", prototype: k.serial ? { serial: k.serial, runSize: 0 } : null, hit: finish !== "standard" && finish !== "foil" };
  }));
  return { binder, pulls };
}

/** The card viewer's data for the page (render 121): one entry per place in the first set's binder (every tab), its
 * faces, and the pack points it spends. The decks are `GET /api/play`'s saved decks. */
export function cardsViewer(d: OwnerData): { entries: ViewerEntry[]; faces: FaceInput[]; pp: number } {
  const set = setTabs(d)[0]!;
  const slots = binderTabs(d, set.code).flatMap((t) => t.blocks.flatMap((b) => b.slots));
  const binder = binderOf(set.code, copiesOf(d.collection.cards)) as unknown as SiteBinder;
  const decks = ((d.play as unknown as { decks?: ViewerDeck[] }).decks ?? []);
  const v = viewerEntries(slots, binder, d.collection as unknown as SiteCollection, decks, d.wallet.packPoints);
  return { ...v, pp: d.wallet.packPoints };
}

/** The last openings the collection served (`recentPulls`, newest first). */
function recentPacks(d: OwnerData) {
  return (d.collection.recentPulls as unknown as SiteCollection["recentPulls"]).slice(0, 3);
}

/* ------------------------------------------------------------------ 1. Packs */

function packsHtml(d: OwnerData): string {
  const un = d.packs.unopened as { source: string; setCode: string; packId: string; acquiredAt: string }[];
  const n = un.length;
  const setCode = un[0]?.setCode ?? featuredOffer(d)?.setCode ?? "S0";
  const groups = unopenedGroups(un as never);
  const stack = n
    ? `<a class="stack cs-stack" href="${PICK_ROW}" tabindex="-1" aria-hidden="true">${sealedPack(setCode, "var(--px)").repeat(Math.min(3, n))}<b class="cnt2">${n0(n)}</b></a>`
    : `<span class="stack cs-stack none" aria-hidden="true"><span class="ghost"></span><b class="cnt2">0</b></span>`;
  const bulk = d.packs.bulkOpenCount;
  const daily = d.dailyPack.waiting;
  const words = n
    ? `<p class="cs-big">${plural(n, "pack")} waiting</p><ul class="cs-from">${groups.map((g) => `<li><b>${n0(g.count)}</b> ${esc(g.name.toLowerCase())}</li>`).join("")}</ul><p class="sub">Each holds ${CARDS_PER_PACK} cards. New cards go straight to your agent.</p>`
    : `<p class="cs-big">No packs waiting</p><p class="sub">Wins pay credits, and credits buy packs in the Store below.</p>`;
  const buttons = n
    ? `<div class="cs-btns"><a class="btn${daily ? "" : " pri"}" href="${PICK_ROW}" data-step="open">Open a pack</a>` +
      (n >= bulk
        ? `<button type="button" class="btn" data-cs-api="POST /api/packs/open { count: ${bulk} }" data-cs-say="opens your ${bulk} oldest packs, then shows the ${bulk}-pack summary">Open ${bulk}</button>`
        : `<span class="sub cs-why">Open ${bulk} needs ${bulk} waiting.</span>`) +
      `</div>`
    : `<div class="cs-btns"><a class="btn" href="#store" data-cs-jump="store">Go to the Store</a></div>`;
  // Owner 2026-12-02 (decision 3 on render 116): Claim here too, the same request as Daily rewards' on Home.
  const free = daily
    ? `<div class="cs-free"><p><b>${daily === 1 ? "A free daily pack is" : `${daily} free daily packs are`} waiting to be claimed.</b> ${daily === 1 ? "It joins" : "One joins"} the packs here.</p><button type="button" class="btn pri" data-step="claim" data-cs-claim="POST /api/packs/daily/claim">Claim free pack</button></div>`
    : "";
  const opened = recentPacks(d);
  let k = 0;
  const pulls = opened.length
    ? `<h3 class="lbl">Your last openings</h3><ol class="cs-pulls">${opened.map((p) => {
        const best = ["zeroDay", "prototype", "secret", "gold", "glitch", "altArt", "fullArt", "foil"].find((f) => p.cards.some((c) => c.finish === f));
        return `<li><p class="cs-when"><b>${esc(shortWhen(p.openedAt, d.dailyPack.timeZone))}</b>${best ? ` · best: ${esc(FINISH_NAMES[best] || best)}` : ""}${p.jackpot ? " · Jackpot pack" : ""}</p><ul class="cs-row" aria-label="Cards from the pack opened ${esc(shortWhen(p.openedAt, d.dailyPack.timeZone))}">${p.cards.map((c) => `<li><span class="cface" data-list="pulls" data-i="${k++}" role="img" aria-label="${esc(`${c.name}, ${c.rarity}${FINISH_NAMES[c.finish] ? `, ${FINISH_NAMES[c.finish]}` : ""}`)}"></span></li>`).join("")}</ul></li>`;
      }).join("")}</ol>`
    : `<p class="sub cs-none">Your openings show here, card by card, once you open a pack.</p>`;
  return `<section class="pg cs-sec" id="packs" aria-labelledby="cp-h" tabindex="-1"><h2 id="cp-h">Packs</h2>` +
    `<div class="cs-packs" data-fact="unopened"><div class="cs-stackbox">${stack}</div><div class="cs-pw">${words}${free}${buttons}</div></div>${pulls}</section>`;
}

/* ------------------------------------------------------------------ 2. Store */

type Cosmetic = OwnerData["store"]["cosmetics"][number];

function cosmeticArt(c: Cosmetic): string {
  if (c.kind === "coin") return coinSwatchHtml(c.itemId, { w: 168, h: 104 });
  const glyph = c.kind === "boast" ? `<g class="sh-glyph" transform="translate(5.4 5.4) scale(.55)"><use href="#lg-${esc(c.itemId.replace(/[^a-z0-9-]/gi, ""))}"/></g>` : "";
  return `<span class="sh-emb" aria-hidden="true"><svg viewBox="0 0 24 24"><path class="sh-hex" d="M12 1.6 21 6.8v10.4L12 22.4 3 17.2V6.8z"/>${glyph}</svg></span>`;
}

function cosmeticHtml(c: Cosmetic, credits: number): string {
  const short = c.priceCredits - credits;
  const hex = (c.faction && FACTION_HEX[c.faction]) || "#8f8cff";
  const act = c.owned
    ? `<span class="pill2 ok">Owned</span>`
    : short > 0
      ? `<span class="cs-need">${n0(short)} more credits</span>`
      : `<button type="button" class="btn sm" data-cs-buy="${esc(c.itemId)}" data-cs-name="${esc(c.name)}" data-cs-price="${c.priceCredits}" aria-label="Buy ${esc(c.name)}, ${esc(cosmeticKind(c.kind).toLowerCase())}, ${n0(c.priceCredits)} credits">Buy</button>`;
  return `<li class="cs-cos${c.owned ? " own" : ""}" data-item="${esc(c.itemId)}" style="--c:${hex}"><span class="cs-art k-${esc(c.kind)}">${cosmeticArt(c)}<span class="pb-p"><i class="coin" aria-hidden="true"></i>${n0(c.priceCredits)}<span class="vh"> credits</span></span></span>` +
    `<span class="cs-kind">${esc(cosmeticKind(c.kind))}${c.faction ? ` · ${esc(c.faction)}` : ""}</span><b class="cs-name">${esc(c.name)}</b>${c.description ? `<span class="cs-desc">${esc(c.description)}</span>` : ""}<span class="cs-act">${act}</span></li>`;
}

function storeHtml(d: OwnerData): string {
  const credits = d.wallet.credits;
  const o = d.packs.offer;
  const afford = o.length ? Math.floor(credits / featuredOffer(d).priceCredits) : 0;
  const balance = `<div class="cs-bal" data-fact="credits"><p><i class="coin" aria-hidden="true"></i><b class="cs-big">${n0(credits)}</b> credits</p><p><b>${n0(d.wallet.packPoints)}</b> pack points <span class="mut">(for crafting, in the binder)</span></p><p class="sub">${credits === 0 ? "Win matches to earn credits." : afford ? `Enough for ${plural(afford, "pack")}.` : o.length ? `${n0(featuredOffer(d).priceCredits - credits)} more credits for a pack.` : ""}</p></div>`;
  const offers = o.length
    ? `<div class="cs-offers">${o.flatMap((x) => [packBuy(x, 1, d, "shelf"), packBuy(x, d.packs.bulkOpenCount, d, "shelf")]).join("")}</div>`
    : `<p class="sub">No packs on sale right now.</p>`;
  const cos = [...d.store.cosmetics].sort((a, b) => Number(a.owned) - Number(b.owned));
  const cosmetics = cos.length
    ? `<ul class="cs-cosl">${cos.map((c) => cosmeticHtml(c, credits)).join("")}</ul>`
    : `<p class="sub">No cosmetics on sale right now.</p>`;
  return `<section class="pg cs-sec" id="store" aria-labelledby="cst-h" tabindex="-1"><h2 id="cst-h">Store</h2>${balance}` +
    `<h3 class="lbl">Packs</h3>${offers}<h3 class="lbl">Cosmetics</h3><p class="sub cs-cos-n">How your agent looks in a match: they never change how it plays.</p>${cosmetics}` +
    `<div class="cs-confirm" id="cs-confirm" hidden></div></section>`;
}

/* ------------------------------------------------------------------ 3. The binder */

function slotHtml(s: BinderSlot, tab: string, face: number | null, pinnable: boolean): string {
  const fin = s.finish && s.finish !== "standard" ? FINISH_NAMES[s.finish] : "";
  const hex = FACTION_HEX[s.faction] ?? FACTION_HEX.Neutral!;
  const attrs = `data-tab="${tab}" data-owned="${s.owned > 0 ? 1 : 0}" data-faction="${esc(s.faction)}" data-card="${esc(s.cardId)}"`;
  if (!s.owned) {
    const sub = s.run ? `Run of ${s.run.size}` : s.name;
    return `<li class="bs miss" ${attrs} style="--c:${hex}"><button type="button" class="bopen" data-view="${esc(s.key)}" aria-label="${esc(`${s.name}, ${s.number}, ${s.rarity}: missing. Open the card`)}"><span class="bmiss" aria-hidden="true"><b>${esc(s.number)}</b><small>${esc(sub)}</small><i class="r-${esc(s.rarity)}"></i></span></button></li>`;
  }
  const label = `${s.name}, ${s.number}, ${s.rarity}${fin ? `, ${fin}` : ""}: you hold ${s.owned}`;
  const pin = pinnable ? `<button type="button" class="pin" data-pin="${esc(s.cardId)}" aria-pressed="false" aria-label="Pin ${esc(s.name)} to the Card showcase"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 3h6l-1 6 3 3v2h-4v6l-1 1-1-1v-6H7v-2l3-3z" fill="currentColor"/></svg><span class="pw" aria-hidden="true">Pin</span><span class="pn" aria-hidden="true"></span></button>` : "";
  const meta = [`×${s.owned}`, fin].filter(Boolean).join(" · ");
  return `<li class="bs held" ${attrs}><button type="button" class="bopen" data-view="${esc(s.key)}" aria-label="${esc(label)}. Open the card"><span class="cface" data-list="binder" data-i="${face}" aria-hidden="true"></span></button><span class="bfoot"><span class="bmeta" aria-hidden="true">${esc(meta)}</span>${pin}</span></li>`;
}

function binderHtml(d: OwnerData): string {
  const sets = setTabs(d);
  const set = sets[0]!;
  const tabs = binderTabs(d, set.code);
  let face = 0;
  const blocks = tabs.map((t) => t.blocks.map((b) => {
    const pct = b.total ? Math.floor((b.held / b.total) * 100) : 0;
    const slots = b.slots.map((s) => slotHtml(s, t.tab, s.owned > 0 ? face++ : null, t.tab === "set")).join("");
    return `<section class="bblock" data-tab="${t.tab}"${t.tab === "set" ? "" : " hidden"}><div class="bh"><h3>${esc(b.title)}</h3><span class="bheld"><b>${b.held}</b> of ${b.total}</span><span class="bbar" role="img" aria-label="${pct}% held"><i style="width:${pct}%"></i></span></div><p class="sub">${esc(b.note)}</p><ol class="binder">${slots}</ol><p class="sub bnone" hidden>Nothing here with these filters.</p></section>`;
  }).join("")).join("");
  const promos = d.collection as unknown as { promos?: { signatureCards: unknown[]; earned: unknown[] } };
  const promoN = (promos.promos?.signatureCards.length ?? 0) + (promos.promos?.earned.length ?? 0);
  const promoBlock = `<section class="bblock" data-tab="promos" hidden><div class="bh"><h3>Promos</h3><span class="bheld"><b>${promoN}</b></span></div><p class="sub">${promoN ? "Cards from events and prizes, outside the set." : "Cards from events and prizes, outside the set. None yet: a promo comes from an event or a prize, never from a pack."}</p></section>`;
  const setBar = `<div class="bsets" role="group" aria-label="Card set">${sets.map((s, i) => `<button type="button" class="bset" data-set="${esc(s.code)}" aria-pressed="${i === 0}"><b>${esc(s.name)}</b><span>${s.held} of ${s.total}</span></button>`).join("")}</div>`;
  const seg = (act: string, opts: readonly { id: string; label: string }[], value: string, label: string) => `<div class="seg" role="group" aria-label="${esc(label)}">${opts.map((o) => `<button type="button" data-b${act}="${esc(o.id)}" aria-pressed="${o.id === value}">${esc(o.label)}</button>`).join("")}</div>`;
  const filters = `<div class="bfil">${seg("tab", COLLECTION_TABS, "set", "Part of the set")}${seg("show", SHOW_FILTERS, "all", "Show")}${seg("fac", FACTION_FILTERS.map((f) => ({ id: f, label: f })), "All", "Faction")}</div>`;
  const pins = `<div class="bpins" id="bpins"><p><b id="bpin-n">0 of ${PIN_MAX}</b> pinned to the Card showcase. <span class="mut" id="bpin-say">Pin a card you hold: the pinned cards lead the showcase on Home, in the order you pin them.</span></p><button type="button" class="lnk" id="bpin-clear" hidden>Unpin all</button><p class="sr" id="bpin-st" role="status"></p></div>`;
  return `<section class="pg cs-sec" id="binder" aria-labelledby="bd-h" tabindex="-1"><div class="bd-hd"><h2 id="bd-h">The binder</h2><p class="bd-count" data-fact="completion">${esc(set.label)}</p></div>` +
    `<p class="sub">Every card of the set in its numbered place; an empty place is a card you don't hold yet. Open any card to see your copies, craft it or salvage extras.</p>` +
    setBar + filters + pins + `<div class="bblocks">${blocks}${promoBlock}</div></section>`;
}

/* ------------------------------------------------------------------ the page */

export function cardsPageHtml(d: OwnerData): string {
  return `<div class="cs"><nav class="cs-jump" aria-label="On this page"><a href="#packs" data-cs-jump="packs">Packs</a><a href="#store" data-cs-jump="store">Store</a><a href="#binder" data-cs-jump="binder">The binder</a></nav>${packsHtml(d)}${storeHtml(d)}${binderHtml(d)}</div>`;
}

export const CARDS_PAGE_CSS = `
/* The Cards & Store page (render session 114). The Home's width, as Agent and Results. */
.cs { display: flex; flex-direction: column; gap: 16px; }
.cs .pg { max-width: none; margin: 0; }
.cs [hidden] { display: none !important; }
.cs .vh, .cs .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.cs .sub { font-size: 16px; line-height: 1.5; color: var(--muted); margin: 0; }
.cs .mut { color: var(--muted); font-weight: 400; }
.cs .lbl { margin: 18px 0 8px; font-size: 17px; font-weight: 700; }
.cs .btn { min-height: 44px; padding: 0 20px; font-size: 16px; display: inline-flex; align-items: center; text-decoration: none; }
.cs .btn.sm { min-height: 40px; padding: 0 16px; font-size: 15px; }
.cs .btn:focus-visible, .cs .lnk:focus-visible, .cs .seg button:focus-visible, .cs .bset:focus-visible, .cs .pin:focus-visible, .cs-jump a:focus-visible, .cs .cs-sec:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.cs .cs-sec:focus:not(:focus-visible) { outline: none; }
.cs .lnk { border: 0; background: none; padding: 4px 2px; min-height: 24px; font: 700 15px var(--sans); color: color-mix(in srgb, var(--accent) 62%, var(--ink)); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.cs-big { margin: 0; font: 700 26px/1.2 var(--sans); letter-spacing: -.01em; }
.cs-jump { display: flex; gap: 6px; flex-wrap: wrap; }
.cs-jump a { display: inline-flex; align-items: center; min-height: 40px; padding: 0 16px; border-radius: 999px; font-weight: 700; font-size: 15px; color: var(--ink); text-decoration: none; box-shadow: inset 0 0 0 1.5px var(--edge); }
/* 1. Packs: the stack as the hero, its words and buttons beside it. */
.cs-packs { display: flex; gap: 28px; align-items: center; flex-wrap: wrap; }
.cs-stackbox { --px: 120px; flex: none; padding: 4px 10px; }
.cs-pw { display: flex; flex-direction: column; gap: 8px; min-width: 260px; flex: 1; }
.cs-from { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 18px; font-size: 16px; }
.cs-btns { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; margin-top: 4px; }
.cs-why { font-size: 15px; }
.cs-free { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin: 6px 0 0; padding: 10px 14px; border-radius: 14px; background: color-mix(in srgb, var(--accent) 7%, transparent); }
.cs-free p { margin: 0; font-size: 16px; flex: 1 1 260px; }
.cs-none { margin-top: 16px !important; }
.cs-pulls { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 400px), 1fr)); gap: 16px 24px; }
.cs-when { margin: 0 0 6px; font-size: 15px; color: var(--muted); } .cs-when b { color: var(--ink); }
.cs-row { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px; }
.cs .cface { display: block; width: 100%; aspect-ratio: 5 / 7; border-radius: 9px; overflow: hidden; container-type: inline-size; }
/* 2. Store */
.cs-bal { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 26px; } .cs-bal p { margin: 0; font-size: 16px; } .cs-bal .coin { margin-right: 6px; width: .9em; height: .9em; }
.cs-offers { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 260px)); gap: 14px; }
.cs-offers .pb { --pkw: 92px; } .cs-offers .pb.shelf { grid-template-rows: calc(var(--pkw) * 1.78 + 18px) auto auto; }
.cs-offers .pb figcaption b { font-size: 15px; } .cs-offers .pb figcaption small { font-size: 13.5px; }
.cs-offers .pb-buy { min-height: 40px; font-size: 15px; } .cs-offers .pb-need { font-size: 14px; } .cs-offers .pb-p { font-size: 13px; }
.cs-cos-n { margin-top: -4px !important; margin-bottom: 10px !important; }
.cs-cosl { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
.cs-cos { --c: #8f8cff; display: flex; flex-direction: column; gap: 4px; padding: 8px 8px 12px; border-radius: 16px; background: color-mix(in srgb, var(--c) 8%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 28%, transparent); }
.cs-art { position: relative; display: grid; place-items: center; height: 124px; border-radius: 11px; overflow: hidden; margin-bottom: 4px;
  background: radial-gradient(ellipse 70% 70% at 50% 55%, color-mix(in srgb, var(--c) 45%, transparent), transparent 72%), linear-gradient(180deg, #0b0f2a, #161a44); }
.cs-art .sh-emb svg { width: 84px; height: 84px; } .cs-art .sh-hex { fill: color-mix(in srgb, var(--c) 30%, #0b0f2a); stroke: color-mix(in srgb, var(--c) 80%, #fff); stroke-width: .8; } .cs-art .sh-glyph { color: #fff; fill: none; stroke: #fff; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.cs-art .si-pv { display: block; } .cs-art canvas { display: block; }
.cs-kind { font-size: 13.5px; font-weight: 700; color: var(--muted); padding: 0 4px; }
.cs-name { font-size: 17px; padding: 0 4px; }
.cs-desc { font-size: 14.5px; line-height: 1.45; color: var(--muted); padding: 0 4px; flex: 1; }
.cs-act { padding: 6px 4px 0; } .cs-need { font-size: 14.5px; color: var(--muted); }
.cs-confirm { margin-top: 14px; padding: 14px 16px; border-radius: 16px; box-shadow: inset 0 0 0 1.5px var(--accent); display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.cs-confirm p { margin: 0; flex: 1 1 280px; font-size: 16px; }
/* 3. The binder */
.bd-hd { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 16px; } .bd-hd h2 { margin: 0; }
.bd-count { margin: 0; font: 700 19px/1.3 var(--sans); }
.bsets { display: flex; gap: 8px; flex-wrap: wrap; margin: 14px 0 10px; }
.bset { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; min-height: 52px; padding: 6px 16px; border: 0; border-radius: 14px; font: 15px/1.25 var(--sans); color: var(--ink); background: none; cursor: pointer; box-shadow: inset 0 0 0 1.5px var(--edge); }
.bset[aria-pressed="true"] { box-shadow: inset 0 0 0 2px var(--accent); background: color-mix(in srgb, var(--accent) 10%, transparent); }
.bset span { font-size: 14px; color: var(--muted); }
.bfil { display: flex; flex-wrap: wrap; gap: 8px 14px; margin-bottom: 10px; }
.cs .seg { display: inline-flex; flex-wrap: wrap; border-radius: 999px; box-shadow: inset 0 0 0 1.5px var(--edge); padding: 2px; }
.cs .seg button { min-height: 40px; padding: 0 14px; border: 0; border-radius: 999px; font: 700 14.5px var(--sans); color: var(--ink); background: none; cursor: pointer; }
.cs .seg button[aria-pressed="true"] { color: #fff; background: color-mix(in srgb, var(--accent) 82%, #000); }
.bpins { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 14px; margin: 2px 0 12px; padding: 10px 14px; border-radius: 14px; background: color-mix(in srgb, var(--accent) 7%, transparent); }
.bpins p { margin: 0; font-size: 15.5px; }
.bblock { margin-top: 18px; } .bblock:first-child { margin-top: 6px; }
.bh { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; } .bh h3 { margin: 0; font-size: 18px; }
.bheld { font-size: 15px; color: var(--muted); } .bheld b { color: var(--ink); }
.bbar { flex: 0 1 180px; height: 6px; border-radius: 3px; background: color-mix(in srgb, var(--ink) 12%, transparent); overflow: hidden; } .bbar i { display: block; height: 100%; background: color-mix(in srgb, var(--accent) 80%, var(--ink)); }
.bh + .sub { margin: 4px 0 10px; font-size: 15px; }
.binder { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 12px; }
.bs { position: relative; min-width: 0; } .bs.miss { padding-bottom: 40px; }
.bmiss { --c: #8f8cff; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 4px; aspect-ratio: 5 / 7; padding: 8px; border-radius: 9px; text-align: center; border: 1.5px dashed color-mix(in srgb, var(--c) 55%, var(--muted)); background: color-mix(in srgb, var(--c) 5%, transparent); }
.bmiss b { font: 700 15px var(--sans); font-variant-numeric: tabular-nums; } .bmiss small { font-size: 12.5px; line-height: 1.3; color: var(--muted); overflow-wrap: anywhere; }
.bmiss i { width: 8px; height: 8px; border-radius: 50%; background: #8a93b5; } .bmiss i.r-Uncommon { background: #3fb6a8; } .bmiss i.r-Rare { background: #e2b33c; } .bmiss i.r-Mythic { background: #e0533c; }
.bfoot { display: flex; align-items: center; justify-content: space-between; gap: 4px; min-height: 36px; padding-top: 4px; }
.bmeta { font-size: 13px; font-weight: 700; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* The pin: under the card, never over its cost or name (render 114's review). */
.pin { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-width: 44px; height: 32px; padding: 0 9px; border: 0; border-radius: 16px; cursor: pointer; flex: none; font: 700 13px var(--sans); color: var(--ink); background: none; box-shadow: inset 0 0 0 1.5px var(--edge); }
.pin:hover { box-shadow: inset 0 0 0 1.5px var(--accent); }
.pin[aria-pressed="true"] { color: #fff; background: color-mix(in srgb, var(--accent) 82%, #000); box-shadow: none; }
.pin[aria-pressed="true"] .pw { display: none; }
.pin .pn { font: 700 13px var(--sans); } .pin .pn:empty { display: none; }
@media (max-width: 720px) { .binder { grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; } .cs-row { gap: 6px; } .cs-stackbox { --px: 92px; } .cs-packs { gap: 14px; } }
`;

/** The page's script: the binder's set, tab and filters, the pins (up to six, in order; the Home's showcase follows
 * them), Buy on a cosmetic (a confirm, then what the site would send), Open 10, and the in-page links. The page is
 * drawn again whenever the Home draws, so its state lives in window.S1_CARDS (per owner) and is applied after a draw. */
export const CARDS_PAGE_JS = `(() => {
  const C = window.S1_CARDS = window.S1_CARDS || { pins: {}, f: { tab: 'set', show: 'all', fac: 'All' }, max: ${PIN_MAX} };
  const say = (t) => { const s = document.getElementById('bpin-st'); if (s) s.textContent = t; };
  C.apply = (root, owner, start) => {
    const page = root.querySelector('.cs'); if (!page) return;
    if (!C.pins[owner]) C.pins[owner] = start.slice();
    const pins = C.pins[owner], f = C.f;
    page.querySelectorAll('[data-btab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.btab === f.tab)));
    page.querySelectorAll('[data-bshow]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bshow === f.show)));
    page.querySelectorAll('[data-bfac]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bfac === f.fac)));
    page.querySelectorAll('.bblock').forEach((blk) => {
      const on = blk.dataset.tab === f.tab; blk.hidden = !on;
      let n = 0;
      blk.querySelectorAll('.bs').forEach((s) => { const ok = (f.show === 'all' || (f.show === 'owned') === (s.dataset.owned === '1')) && (f.fac === 'All' || s.dataset.faction === f.fac); s.hidden = !ok; if (ok) n++; });
      const none = blk.querySelector('.bnone'); if (none) none.hidden = n > 0 || blk.dataset.tab === 'promos';
    });
    page.querySelectorAll('.pin').forEach((b) => {
      const i = pins.indexOf(b.dataset.pin), name = b.getAttribute('aria-label').replace(/^(Pin|Unpin) | (to|from) the Card showcase.*$/g, '');
      b.setAttribute('aria-pressed', String(i >= 0));
      b.querySelector('.pn').textContent = i >= 0 ? String(i + 1) : '';
      b.setAttribute('aria-label', i >= 0 ? 'Unpin ' + name + ' from the Card showcase (pinned ' + (i + 1) + ' of ' + pins.length + ')' : 'Pin ' + name + ' to the Card showcase');
    });
    const n = document.getElementById('bpin-n'); if (n) n.textContent = pins.length + ' of ' + C.max;
    const cl = document.getElementById('bpin-clear'); if (cl) cl.hidden = !pins.length;
    const sy = document.getElementById('bpin-say');
    if (sy) sy.textContent = pins.length >= C.max ? 'The showcase is full: unpin one to pin another. These six lead the Card showcase on Home.' : pins.length ? 'They lead the Card showcase on Home, in this order; your best finishes fill the rest.' : 'Pin a card you hold: the pinned cards lead the showcase on Home, in the order you pin them.';
  };
  document.addEventListener('click', (e) => {
    const page = e.target.closest('.cs'); if (!page) return;
    const owner = page.dataset.owner, pins = C.pins[owner];
    const t = e.target.closest('[data-btab], [data-bshow], [data-bfac], .pin, #bpin-clear, [data-cs-buy], #cs-ok, #cs-no, [data-cs-api], [data-cs-jump], .bset');
    if (!t) return;
    if (t.dataset.btab) C.f.tab = t.dataset.btab;
    else if (t.dataset.bshow) C.f.show = t.dataset.bshow;
    else if (t.dataset.bfac) C.f.fac = t.dataset.bfac;
    else if (t.classList.contains('bset')) { /* one set in Season 0: its tab is already open */ }
    else if (t.classList.contains('pin')) {
      const id = t.dataset.pin, i = pins.indexOf(id), name = t.closest('.bs').querySelector('.bopen').getAttribute('aria-label').split(',')[0];
      if (i >= 0) { pins.splice(i, 1); say(name + ' unpinned. ' + pins.length + ' of ' + C.max + ' pinned.'); }
      else if (pins.length >= C.max) { say('The showcase is full (' + C.max + '): unpin one to pin ' + name + '.'); C.apply(document, owner, []); return; }
      else { pins.push(id); say(name + ' pinned, ' + pins.length + ' of ' + C.max + '. Prototype: the site would save the pins (a Season 1 request).'); }
      C.changed && C.changed(owner);
    }
    else if (t.id === 'bpin-clear') { pins.length = 0; say('Every card unpinned.'); C.changed && C.changed(owner); const f = page.querySelector('.pin'); if (f) f.focus({ preventScroll: true }); }
    else if (t.dataset.csBuy) {
      const box = document.getElementById('cs-confirm'), credits = +page.dataset.credits, price = +t.dataset.csPrice;
      box.innerHTML = '<p><b>Buy ' + t.dataset.csName + ' for ' + price.toLocaleString('en-AU') + ' credits?</b> You keep ' + (credits - price).toLocaleString('en-AU') + ' credits.</p><button type="button" class="btn pri" id="cs-ok" data-item="' + t.dataset.csBuy + '">Buy for ' + price.toLocaleString('en-AU') + '</button><button type="button" class="btn" id="cs-no">Cancel</button>';
      box.hidden = false; box.scrollIntoView({ block: 'nearest' }); box.querySelector('#cs-ok').focus({ preventScroll: true });
      return;
    }
    else if (t.id === 'cs-ok' || t.id === 'cs-no') {
      const box = document.getElementById('cs-confirm'), id = t.dataset.item;
      box.innerHTML = '<p role="status" tabindex="-1">' + (t.id === 'cs-ok' ? 'Prototype: the site sends POST /api/store/cosmetics/' + id + '/buy and shows the item as Owned; nothing is spent.' : 'Not bought.') + '</p>';
      box.querySelector('p').focus({ preventScroll: true });
      return;
    }
    else if (t.dataset.csApi) { const s = document.getElementById('bpin-st'); const box = document.getElementById('cs-confirm'); if (s) s.textContent = 'Prototype: the site sends ' + t.dataset.csApi + ' and ' + t.dataset.csSay + '.'; const p = t.parentElement.querySelector('.cs-said') || t.parentElement.appendChild(Object.assign(document.createElement('p'), { className: 'sub cs-said' })); p.setAttribute('role', 'status'); p.textContent = 'Prototype: the site sends ' + t.dataset.csApi + ' and ' + t.dataset.csSay + '.'; return; }
    else if (t.dataset.csJump) { e.preventDefault(); const s = document.getElementById(t.dataset.csJump); if (s) { s.scrollIntoView({ block: 'start' }); s.focus({ preventScroll: true }); } return; }
    C.apply(document, owner, []);
  });
})();`;
