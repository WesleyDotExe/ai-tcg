// The card viewer on the Cards & Store page (render session 121; owner 2026-12-02, call 4 on render 114: "the card
// viewer on Cards & Store: each card's copies, salvage and crafting, Season 0's viewer as the model").
// Fenced off: nothing outside render/season1/ imports this.
//
// A place in the binder opens it (a held card and an empty place alike: an empty place is where crafting starts). It
// shows the card large, what it is and where it comes from, its other versions, every copy held (finish, where it came
// from, account-bound or not), the saved decks that use it, Craft (the price in pack points, or why not) and, on a set
// place, Salvage (how many can go, for how many pack points, and why the rest can't). Both actions are confirmed first
// (they spend or destroy), then, as everywhere in this prototype, the page says what the site would send and sends
// nothing.
//
// Where the numbers come from. Season 0's viewer asks the server per card (`GET /api/collection/cards/:cardId`, the
// store's `cardHoldings`). The Home's snapshot (mockup/data/home-data.json) didn't make that call, but it holds what the
// answer is made of: every copy with its finish, origin and binding (`GET /api/collection`) and every saved deck's
// list (`GET /api/play`'s `decks`). So `holdingsFrom` is the store's own rule over them (the economy's exported
// `salvageBlockReason`, the same deck use count); the test builds a real store, opens real packs, saves a deck and
// checks it answers exactly what `cardHoldings` does for every card, and that it agrees with each card's `salvageable`
// in the snapshot. Craft is Season 0's own `craftView`, salvage Season 0's `salvageView`, the confirm text Season 0's
// `salvageConfirmText` (its plain-JS twin below is checked against it).
//
// Pure: data in, data and HTML out. The browser part is CARD_VIEWER_JS.

import { getCard } from "@ai-tcg/engine";
import { salvageBlockReason, SALVAGE_PACK_POINTS } from "@ai-tcg/economy";
import { esc } from "../../src/site/siteModel.js";
import {
  copiesByCard, copiesOfSlot, copyLines, craftView, faceOfSlot, originView, salvageView, slotCaption, versionsOf,
  type BinderSlot, type FaceInput, type SiteBinder, type SiteCopy, type SiteHoldings,
} from "../../src/site/siteCollection.js";
import type { SiteCollection } from "../../src/site/siteBoard.js";

/** A saved deck as `GET /api/play` lists it (`decks`: the store's `listDecks`). */
export interface ViewerDeck { deckId: string; name: string; active: boolean; list: { cardId: string; copies: number }[] }

/** The collection's cards with their copies (`GET /api/collection`'s `cards`). */
export type HeldCards = readonly { cardId: string; copies: readonly unknown[] }[];

/** The card viewer's holdings (`GET /api/collection/cards/:cardId`), from the copies and the decks: the store's
 * `cardHoldings` rule (economy/src/store.ts) over the collection and deck answers. */
export function holdingsFrom(cards: HeldCards, decks: readonly ViewerDeck[], cardId: string): SiteHoldings {
  const card = getCard(cardId);
  const rarity = (card?.rarity ?? "Mythic") as SiteHoldings["rarity"];
  const copies = (cards.find((c) => c.cardId === cardId)?.copies ?? []) as SiteCopy[];
  const reasons = new Map<string, number>();
  let salvageable = 0;
  for (const c of copies) {
    const why = salvageBlockReason({ accountBound: c.accountBound === true, origin: (c.origin ?? "pack") as never, finish: c.finish as never, seriesKind: (c.seriesKind ?? "set") as never });
    if (why === null) salvageable++;
    else reasons.set(why, (reasons.get(why) ?? 0) + 1);
  }
  const used = decks.flatMap((d) => {
    const uses = d.list.filter((e) => e.cardId === cardId).reduce((n, e) => n + e.copies, 0);
    return uses > 0 ? [{ deckId: d.deckId, name: d.name, uses, active: d.active }] : [];
  });
  return {
    cardId, rarity, owned: copies.length, salvageable, packPointsEach: SALVAGE_PACK_POINTS[rarity],
    notSalvageable: [...reasons].map(([reason, count]) => ({ reason, count })), decks: used,
  };
}

/** What the viewer draws for one place in the binder (all of it decided here; the browser only lays it out). */
export interface ViewerEntry {
  key: string;
  name: string;
  caption: string;
  /** Index into the page's `viewer` face list. */
  face: number;
  held: boolean;
  origin: { tag: string; line: string } | null;
  versions: { key: string; label: string; number: string; held: boolean; current: boolean }[];
  copies: { finish: string; origin: string; bound: boolean; serial: string | null }[];
  /** The saved decks using the card, in words ("Agent's deck (playing) uses 2"). */
  decks: string[];
  craft: { cost: number | null; can: boolean; why: string; api: string | null };
  /** Set places only (salvage is per card, and takes only unbound standard copies from packs). */
  salvage: { max: number; owned: number; each: number; why: string[]; decks: { name: string; uses: number; active: boolean }[]; api: string } | null;
}

/** One entry per place in the binder (every tab's slots, in the page's order), with the faces it draws. The keys are the
 * slots' own (`base:SW-104`, `secrets:...`), unique on the page. */
export function viewerEntries(slots: readonly BinderSlot[], binder: SiteBinder, collection: SiteCollection, decks: readonly ViewerDeck[], packPoints: number): { entries: ViewerEntry[]; faces: FaceInput[] } {
  const byCard = copiesByCard(collection);
  const seen = new Set<string>();
  const entries: ViewerEntry[] = [];
  const faces: FaceInput[] = [];
  for (const s of slots) {
    if (seen.has(s.key)) continue;
    seen.add(s.key);
    const copies = copiesOfSlot(s, byCard);
    const all = byCard.get(s.cardId) ?? [];
    const cv = craftView(s, { cardCopies: all.length }, packPoints);
    const h = holdingsFrom(collection.cards as HeldCards, decks, s.cardId);
    const o = originView(s);
    let salvage: ViewerEntry["salvage"] = null;
    if (s.section === "base") {
      const sv = salvageView(h, 1);
      salvage = { max: sv.max, owned: h.owned, each: sv.each, why: sv.why, decks: h.decks.map((d) => ({ name: d.name, uses: d.uses, active: d.active })), api: `POST /api/collection/cards/${s.cardId}/salvage` };
    }
    entries.push({
      key: s.key,
      name: s.name,
      caption: slotCaption(s, binder.base.total, binder.setCode),
      face: faces.length,
      held: s.owned > 0,
      origin: o ? { tag: o.tag, line: o.line } : null,
      versions: versionsOf(s, binder, collection),
      copies: copyLines(copies).map((l) => ({ finish: l.finish, origin: l.origin, bound: l.bound, serial: l.serial })),
      decks: h.decks.map((d) => `${d.name}${d.active ? " (playing)" : ""} uses ${d.uses}`),
      craft: { cost: cv.cost, can: cv.can, why: cv.why, api: cv.call ? (cv.call.kind === "card" ? `POST /api/collection/cards/${cv.call.cardId}/craft` : `POST /api/collection/secrets/${cv.call.code}/craft`) : null },
      salvage,
    });
    faces.push(faceOfSlot(s));
  }
  return { entries, faces };
}

/** The viewer's fixed frame: one, on <body> (CARD_VIEWER_JS puts it there and fills it). Not inside the page: the
 * page's sections are glass with a backdrop blur, and an ancestor with one would contain a fixed element and swallow
 * its own blur. */
export function viewerFrameHtml(): string {
  return `<div class="cvw-back" id="cvw" hidden><section class="cvw" role="dialog" aria-modal="true" aria-labelledby="cvw-t">` +
    `<button type="button" class="cvw-x" id="cvw-x" aria-label="Close the card viewer"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>` +
    `<div class="cvw-in" id="cvw-in"></div></section></div>`;
}

/** Season 0's `salvageConfirmText` (siteCollection.ts), as the plain JS the page runs; the test checks they agree. */
export const SALVAGE_CONFIRM_JS = `function salvageConfirmText(name, plan, decks) {
  var head = (plan.quantity === 1 ? 'One copy' : plan.quantity + ' copies') + ' of ' + name + ' for ' + plan.packPoints + ' pack points. You\\'ll hold ' + plan.ownedAfter + '.';
  if (!decks.length) return head;
  var list = decks.map(function (d) { return d.name + (d.active ? ' (playing)' : '') + ' uses ' + d.uses; }).join('; ');
  return head + ' ' + (decks.length === 1 ? 'This deck' : 'These decks') + ' would be short until you hold the copies again or change ' + (decks.length === 1 ? 'it' : 'them') + ': ' + list + '.';
}`;

export const CARD_VIEWER_CSS = `
/* The card viewer (render session 121): a dialog over the page, the card large on the left, what you hold and can do on
   the right; Season 0's viewer as the model. A solid fill, as the top bar's panels: the binder's cards showed through
   an 84% glass in the first build (render 121's stills). */
.cvw-back { position: fixed; inset: 0; z-index: 80; display: flex; align-items: flex-start; justify-content: center; overflow: auto; padding: 40px 24px; background: rgba(16,20,52,.42); }
.cvw-back[hidden] { display: none; }
.cvw { position: relative; width: min(980px, 100%); border-radius: 26px; padding: 28px 28px 22px; color: var(--ink); font-family: var(--sans);
  background: #f3f4fc; box-shadow: 0 24px 70px rgba(16,20,60,.34), inset 0 0 0 1px var(--glass-edge); }
:root[data-theme="dark"] .cvw { background: #171c44; }
.cvw-x { position: absolute; right: 14px; top: 14px; display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 50%; color: var(--ink); background: none; cursor: pointer; box-shadow: inset 0 0 0 1.5px var(--edge); }
.cvw-x:hover { box-shadow: inset 0 0 0 1.5px var(--accent); }
.cvw-in { display: grid; grid-template-columns: minmax(220px, 320px) minmax(0, 1fr); gap: 28px; align-items: start; }
.cvw-card { display: flex; flex-direction: column; gap: 10px; }
.cvw-card .cface { display: block; width: 100%; aspect-ratio: 5 / 7; border-radius: 14px; overflow: hidden; container-type: inline-size; }
.cvw-card.missing .cface { filter: grayscale(1) opacity(.55); }
.cvw-miss { margin: 0; font-size: 15px; color: var(--muted); text-align: center; }
.cvw-nav { display: flex; gap: 8px; justify-content: center; }
.cvw-nav .btn { min-width: 64px; justify-content: center; }
.cvw-info { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding-right: 40px; }
.cvw-info h2 { margin: 0; font: 700 26px/1.2 var(--sans); }
.cvw-info .cap { margin: 0; font-size: 16px; color: var(--muted); }
.cvw-info h3 { margin: 16px 0 2px; font-size: 17px; font-weight: 700; }
.cvw-info p { margin: 0; font-size: 16px; line-height: 1.5; }
.cvw-org { display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: baseline; }
.cvw-tag { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 13.5px; font-weight: 700; color: var(--ink); background: color-mix(in srgb, var(--accent) 12%, transparent); }
.cvw-vers { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
.cvw-v { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 14px; border: 0; border-radius: 999px; font: 700 14.5px var(--sans); color: var(--ink); background: none; cursor: pointer; box-shadow: inset 0 0 0 1.5px var(--edge); }
.cvw-v small { font-weight: 400; color: var(--muted); font-size: 13.5px; }
.cvw-v[aria-current="true"] { cursor: default; box-shadow: inset 0 0 0 2px var(--accent); background: color-mix(in srgb, var(--accent) 10%, transparent); }
.cvw-v.not { color: var(--muted); }
.cvw-copies { list-style: none; margin: 2px 0 0; padding: 0; display: flex; flex-direction: column; gap: 2px; font-size: 16px; line-height: 1.45; }
.cvw-bound { margin-left: 6px; padding: 1px 8px; border-radius: 999px; font-size: 13px; font-weight: 700; background: color-mix(in srgb, var(--ink) 9%, transparent); }
.cvw-act { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 6px; }
.cvw .btn { min-height: 44px; padding: 0 20px; font-size: 16px; display: inline-flex; align-items: center; }
.cvw .btn:disabled { opacity: .55; cursor: not-allowed; }
.cvw-step { display: inline-flex; align-items: center; gap: 4px; border-radius: 999px; padding: 2px; box-shadow: inset 0 0 0 1.5px var(--edge); }
.cvw-step button { width: 40px; height: 40px; border: 0; border-radius: 50%; font: 700 20px var(--sans); color: var(--ink); background: none; cursor: pointer; }
.cvw-step button:disabled { opacity: .4; cursor: not-allowed; }
.cvw-step output { min-width: 28px; text-align: center; font: 700 17px var(--sans); font-variant-numeric: tabular-nums; }
.cvw-why { margin: 4px 0 0; padding-left: 20px; font-size: 15px; line-height: 1.45; color: var(--muted); }
.cvw-ok { margin-top: 8px; padding: 12px 14px; border-radius: 14px; box-shadow: inset 0 0 0 1.5px var(--accent); display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
.cvw-ok p { flex: 1 1 260px; }
.cvw .mut { color: var(--muted); }
.cvw button:focus-visible, .cvw a:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
/* The binder's places open it: a held card's face and an empty place are buttons now. */
.bopen { display: block; width: 100%; padding: 0; border: 0; border-radius: 9px; background: none; cursor: pointer; color: inherit; font: inherit; text-align: center; }
.bopen:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.bopen:hover .cface, .bopen:hover .bmiss { box-shadow: 0 0 0 2px var(--accent); }
@media (max-width: 720px) {
  .cvw-back { padding: 8px; }
  .cvw { padding: 20px 14px 16px; border-radius: 20px; }
  .cvw-in { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .cvw-card { max-width: 240px; margin: 0 auto; width: 100%; }
  .cvw-info { padding-right: 0; }
  .cvw-info h2 { font-size: 22px; padding-right: 48px; }
}
`;

/** The viewer's script: open from a place (a click, Enter or Space on its button), draw the entry, move with Previous /
 * Next (the places visible under the filters, in order) and the arrow keys, a version chip opens that place, Craft and
 * Salvage confirm then say what the site would send. A modal dialog: focus on Close, Tab kept inside, Escape closes (a
 * confirm first), focus back on the place it opened from. Its data: window.S1_CARDS.viewer = { entries, faces, pp }. */
export const CARD_VIEWER_JS = `(() => {
  ${SALVAGE_CONFIRM_JS}
  const C = window.S1_CARDS = window.S1_CARDS || {};
  const V = C.view = { key: null, from: null, q: 1, ask: null };
  const frame = () => { if (!document.getElementById('cvw')) document.body.insertAdjacentHTML('beforeend', ${JSON.stringify(viewerFrameHtml())}); };
  // Made on first use: the Home's shell draws the body after this script runs.
  // Leaving Cards & Store (the browser's Back) closes it.
  addEventListener('hashchange', () => { if (location.hash.indexOf('#/cards') !== 0) C.closeView && C.closeView(); });
  const n0 = (x) => Math.round(x).toLocaleString('en-AU');
  const e = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const box = () => { frame(); return document.getElementById('cvw'); };
  const data = () => C.viewer || { entries: [], faces: [], pp: 0 };
  const entry = (k) => data().entries.find((x) => x.key === k);
  // Previous / Next walk the places the filters show, in the page's order.
  const order = () => [...document.querySelectorAll('.cs .bblock:not([hidden]) .bs:not([hidden]) [data-view]')].map((b) => b.dataset.view);
  function draw() {
    const x = entry(V.key); if (!x) return;
    const D = data(), list = order(), i = list.indexOf(x.key);
    const prev = i > 0 ? list[i - 1] : null, next = i >= 0 && i < list.length - 1 ? list[i + 1] : null;
    const vers = x.versions.length ? '<h3>Versions</h3><div class="cvw-vers" role="group" aria-label="This card\\'s versions">' + x.versions.map((v) => v.current
      ? '<span class="cvw-v" aria-current="true">' + e(v.label) + ' <small>' + e(v.number) + (v.held ? ' · held' : ' · not held') + '</small></span>'
      : '<button type="button" class="cvw-v' + (v.held ? '' : ' not') + '" data-cvw-go="' + e(v.key) + '">' + e(v.label) + ' <small>' + e(v.number) + (v.held ? ' · held' : ' · not held') + '</small></button>').join('') + '</div>' : '';
    const held = x.copies.length
      ? '<ul class="cvw-copies">' + x.copies.map((c) => '<li><b>' + e(c.finish) + '</b>' + (c.serial ? ' · serial ' + e(c.serial) : '') + '<span class="mut"> · ' + e(c.origin || 'Held') + '</span>' + (c.bound ? '<span class="cvw-bound" title="Plays, but never sells or salvages">Account-bound</span>' : '') + '</li>').join('') + '</ul>'
      : '<p class="mut">Not in your collection yet.</p>';
    const decks = x.decks.length ? '<p class="mut">In your saved decks: ' + x.decks.map(e).join('; ') + '.</p>' : '';
    // Craft: the price and the button, or why not (Season 0's craftView words).
    const cr = x.craft;
    const craft = cr.cost === null
      ? '<p class="mut">' + e(cr.why) + '</p>'
      : '<div class="cvw-act"><button type="button" class="btn' + (cr.can ? ' pri' : '') + '" id="cvw-craft"' + (cr.can ? '' : ' disabled') + '>Craft · ' + n0(cr.cost) + ' pack points</button></div><p class="mut">' + e(cr.why) + ' You have ' + n0(D.pp) + ' pack points.</p>';
    // Salvage (set places only): how many, for how many pack points, and why the rest can't go.
    let salv = '';
    const s = x.salvage;
    if (s) {
      const q = Math.max(1, Math.min(s.max, V.q));
      const why = s.why.length ? '<ul class="cvw-why">' + s.why.map((w) => '<li>' + e(w) + '</li>').join('') + '</ul>' : '';
      salv = '<h3>Salvage</h3>' + (s.max
        ? '<div class="cvw-act"><div class="cvw-step" role="group" aria-label="How many to salvage"><button type="button" id="cvw-minus" aria-label="One fewer"' + (q <= 1 ? ' disabled' : '') + '>−</button><output id="cvw-q" aria-live="polite">' + q + '</output><button type="button" id="cvw-plus" aria-label="One more"' + (q >= s.max ? ' disabled' : '') + '>+</button></div><button type="button" class="btn" id="cvw-salv">Salvage ' + q + ' · +' + n0(q * s.each) + ' pack points</button></div><p class="mut">' + s.max + ' of ' + s.owned + ' can be salvaged, ' + s.each + ' pack points each. Pack points craft other cards.</p>' + why
        : s.owned ? '<p class="mut">Nothing to salvage: only extra standard copies from packs can go.</p>' + why
        // Render 121's review: an empty place already says "You hold 0"; one line, not a line and a bullet.
        : '<p class="mut">Nothing to salvage: you hold no copies.</p>');
    }
    const ask = V.ask ? '<div class="cvw-ok" id="cvw-ask"><p role="status"><b>' + e(V.ask.text) + '</b></p>' + (V.ask.done ? '' : '<button type="button" class="btn pri" id="cvw-yes">' + e(V.ask.yes) + '</button><button type="button" class="btn" id="cvw-no">Cancel</button>') + '</div>' : '';
    document.getElementById('cvw-in').innerHTML =
      '<div class="cvw-card' + (x.held ? '' : ' missing') + '"><span class="cface" data-list="viewer" data-i="' + x.face + '" role="img" aria-label="' + e(x.name) + (x.held ? '' : ', not held') + '"></span>' + (x.held ? '' : '<p class="cvw-miss">Not held yet</p>') +
      '<div class="cvw-nav"><button type="button" class="btn" id="cvw-prev" aria-label="Previous card"' + (prev ? ' data-cvw-go="' + e(prev) + '"' : ' disabled') + '>‹</button><button type="button" class="btn" id="cvw-next" aria-label="Next card"' + (next ? ' data-cvw-go="' + e(next) + '"' : ' disabled') + '>›</button></div></div>' +
      '<div class="cvw-info"><h2 id="cvw-t">' + e(x.name) + '</h2><p class="cap">' + e(x.caption) + '</p>' +
      (x.origin ? '<p class="cvw-org"><span class="cvw-tag">' + e(x.origin.tag) + '</span><span class="mut">' + e(x.origin.line) + '</span></p>' : '') + vers +
      '<h3>You hold ' + x.copies.length + '</h3>' + held + decks + '<h3>Craft</h3>' + craft + salv + ask + '</div>';
    window.S1_PAGER && S1_PAGER.faces(document.getElementById('cvw'), () => D.faces);
  }
  C.openView = (key, from) => {
    if (!entry(key)) return;
    V.key = key; V.q = 1; V.ask = null; if (from) V.from = from;
    const b = box(); b.hidden = false; document.documentElement.style.overflow = 'hidden';
    draw(); document.getElementById('cvw-x').focus({ preventScroll: true });
  };
  C.closeView = () => {
    const b = box(); if (!b || b.hidden) return;
    b.hidden = true; document.documentElement.style.overflow = '';
    // Back to the place the viewer last showed (Previous / Next may have moved it), else where it opened from.
    const at = V.key && document.querySelector('.cs [data-view="' + V.key + '"]');
    const t = at && at.offsetParent ? at : V.from; V.key = null; V.ask = null;
    if (t && t.isConnected) t.focus({ preventScroll: false });
  };
  function go(k) { V.key = k; V.q = 1; V.ask = null; draw(); }
  document.addEventListener('click', (ev) => {
    const opener = ev.target.closest('.cs [data-view]');
    if (opener) { C.openView(opener.dataset.view, opener); return; }
    const b = box(); if (!b || b.hidden) return;
    if (ev.target === b) { C.closeView(); return; } // a click on the backdrop
    const t = ev.target.closest('#cvw-x, [data-cvw-go], #cvw-craft, #cvw-salv, #cvw-minus, #cvw-plus, #cvw-yes, #cvw-no');
    if (!t || t.disabled) return;
    const x = entry(V.key);
    if (t.id === 'cvw-x') return C.closeView();
    if (t.dataset.cvwGo) { const id = t.id; go(t.dataset.cvwGo); const again = id && document.getElementById(id); (again && !again.disabled ? again : document.getElementById('cvw-x')).focus({ preventScroll: true }); return; }
    if (t.id === 'cvw-minus' || t.id === 'cvw-plus') { V.q = Math.max(1, Math.min(x.salvage.max, V.q + (t.id === 'cvw-plus' ? 1 : -1))); V.ask = null; draw(); const f = document.getElementById(t.id); (f && !f.disabled ? f : document.getElementById('cvw-salv')).focus({ preventScroll: true }); return; }
    if (t.id === 'cvw-craft') {
      V.ask = { kind: 'craft', yes: 'Craft for ' + n0(x.craft.cost), text: 'Craft one Standard copy of ' + x.name + ' for ' + n0(x.craft.cost) + ' pack points? You keep ' + n0(data().pp - x.craft.cost) + '. A crafted copy is account-bound: it plays, never salvages.' };
    } else if (t.id === 'cvw-salv') {
      const s = x.salvage, q = Math.max(1, Math.min(s.max, V.q)), after = s.owned - q;
      const short = s.decks.filter((d) => d.uses > after);
      V.ask = { kind: 'salvage', q: q, short: short.length, yes: 'Salvage ' + q, text: 'Salvage? ' + salvageConfirmText(x.name, { quantity: q, packPoints: q * s.each, ownedAfter: after }, short) + ' This can\\'t be undone.' };
    } else if (t.id === 'cvw-no') {
      V.ask = { done: true, text: 'Nothing changed.' };
    } else if (t.id === 'cvw-yes') {
      const a = V.ask;
      V.ask = { done: true, text: a.kind === 'craft'
        ? 'Prototype: the site sends ' + x.craft.api + ', adds the copy and takes the pack points; nothing is spent here.'
        : 'Prototype: the site sends ' + x.salvage.api + ' { quantity: ' + a.q + (a.short ? ', confirmDeckImpact: true' : '') + ' } and adds the pack points; nothing is salvaged here.' };
    }
    draw();
    const f = document.getElementById('cvw-yes') || document.querySelector('#cvw-ask p');
    if (f) { if (!f.id) f.tabIndex = -1; f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'nearest' }); }
  });
  document.addEventListener('keydown', (ev) => {
    const b = box(); if (!b || b.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); if (V.ask && !V.ask.done) { V.ask = null; draw(); document.getElementById('cvw-x').focus({ preventScroll: true }); } else C.closeView(); return; }
    if ((ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && !ev.target.closest('.cvw-step')) {
      const btn = document.getElementById(ev.key === 'ArrowLeft' ? 'cvw-prev' : 'cvw-next');
      if (btn && !btn.disabled) { ev.preventDefault(); go(btn.dataset.cvwGo); document.getElementById(btn.id).focus({ preventScroll: true }); }
      return;
    }
    if (ev.key !== 'Tab') return;
    const f = [...b.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (ev.shiftKey && (document.activeElement === first || !b.contains(document.activeElement))) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && (document.activeElement === last || !b.contains(document.activeElement))) { ev.preventDefault(); first.focus(); }
  });
})();`;
