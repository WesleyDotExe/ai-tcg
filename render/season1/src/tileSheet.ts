// The Season 1 Home's design-only tile sheet (render session 101; the owner's
// 2026-11-29 entry "every tile gets serious thought", step (b)).
//
// Every board tile of layout C drawn at S, M and L, light and dark, for the
// two owners in the snapshot (Nova, weeks in; Wren, just signed up), each
// redesigned around one job and one hero visual:
//
//   My agent             the agent's portrait in a ring that says what it is doing
//   Card showcase        the owner's chosen cards: 1 at S, 3 at M, 6 at L, one card size
//   Ladder               the tier ladder with the agent (and its neighbours) on it
//   Match history        the last result as a banner, the ones before as chips
//   Watch live           the arena itself (stills of the real 3D arena)
//   Earned today         a ring built from the day's pay steps, filling to 90
//   Store                the pack art large with its price; L a shelf of packs
//   Packs                the stack of sealed packs with the count on it
//
// and the owner's call 1 from render 100: Watch live at L in the middle, at
// M, in the left column, and the session's recommended fourth, each as a
// whole board with its column heights measured.
//
// The sheet was the owner's to mark up (the entry's step (b), approved
// 2026-11-29); the approved tiles are built into the Home two or three at a
// time (step (c)) from the builders exported here, so the sheet and the Home
// cannot drift: render 103 the Ladder (ladderBody) and Watch live
// (watchBody, the Home passing the real arena where the sheet passes a still). The sheet draws from the same snapshot of the
// Season 0 owner API the Home uses (mockup/data/home-data.json), so every
// number on it is a real answer, and the cards are Season 0's own faces
// (output/card-face.js, the same packFaceHtml the reveal draws).
//
// Pure: data in, an HTML string out. Fenced off: nothing outside
// render/season1/ imports it.

import { FACTION_HEX, esc } from "../../src/site/siteModel.js";
import { FACE_CSS } from "../../src/site/siteFaces.js";
import { avatarSvg } from "../../src/avatar.js";
import { cardFaceOf } from "../../src/packOpening.js";
import { TICK, agentState, climbOf, dayMost, featured, homeArt, isPlaced, placementOf, resultOf, sealedPack, styleTag, when, type HomeData, type OwnerData } from "./homeFacts.js";
import { bCss } from "./homeMockupB.js";
import { packCss, packHtml, S1_FIRST, setTitle } from "./packWrapper.js";
import { startChoiceHtml } from "./playTime.js";
import { pager } from "./pager.js";
import { EMBLEM_CSS, S1_TIER_HEX, emblemBadge, emblemSvg, prismCss, prismGradient, stepTicks, stepWords, tierStepOf } from "./tierEmblem.js";

export type Size = "S" | "M" | "L";
export const SHEET_TILES = ["agent", "collection", "ladder", "history", "watch", "daily", "store", "packs"] as const;
export type SheetTile = (typeof SHEET_TILES)[number];
export const TILE_NAME: Record<SheetTile, string> = { agent: "My agent", collection: "Card showcase", ladder: "Ladder", history: "Match history", watch: "Watch live", daily: "Earned today", store: "Store", packs: "Packs" };

/** The grid the sheet draws on: the 1440 px Home's unit and gap. */
export const SHEET_UNIT = 218;
export const SHEET_GAP = 16;

/** The showcase rule (owner 2026-11-29, point 2): how many of a row of things
 * each size shows. The thing keeps its size at every size of tile. */
export const SHOW_PER: Record<Size, number> = { S: 1, M: 3, L: 6 };
/** How many cards an owner can pin to the showcase (owner 2026-11-30, point 6: enough to fill L). */
export const PIN_MAX = 6;
/** The shelf (Store) shows 1 pack at S, the featured pack at M, and at L the
 * featured pack plus 3 more on a shelf, every pack one size. */
export const SHELF_PER: Record<Size, number> = { S: 1, M: 1, L: 4 };
/** Anything that plays by itself pauses after this long at most (WCAG 2.2.2
 * asks for a pause control on motion over 5 s; the dwell per page is 4 s). */
export const AUTO_DWELL_MS = 4000;

/** A card's width at a unit: S's box (the unit less the padding and the
 * header) holds one card's height; M and L reuse the same size. Render 106:
 * the Home's S header wrapped "Your agent's cards" to two lines (layout C's rule:
 * a long name wraps, never cut), 10 px taller than the sheet's one line, so the
 * card is the unit less 76 px tall (it was 64: S cut the card's foot at 191 px).
 * Render 107: the tile is "Card showcase" now (owner 2026-11-30), which may
 * still wrap at a 191 px unit, and the owner kept the 101 px card (call 1). */
export const CARD_INSET = 76;
export const cardW = (unit: number) => Math.floor((unit - CARD_INSET) / 1.4);

/* ------------------------------------------------------------ helpers */

const n0 = (x: number) => Math.round(x).toLocaleString("en-AU");
const signed = (x: number) => (Math.round(x) > 0 ? `+${Math.round(x)}` : Math.round(x) < 0 ? `−${Math.abs(Math.round(x))}` : "0");
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

const FINISH_TO_REVEAL: Record<string, string> = { standard: "plain", foil: "foil", fullArt: "fullArt", altArt: "altArt", glitch: "glitch", gold: "gold", prototype: "prototype" };
const FINISH_RANK: Record<string, number> = { standard: 0, foil: 1, altArt: 2, fullArt: 3, glitch: 4, gold: 5, prototype: 6 };
const RARITY_RANK: Record<string, number> = { Common: 0, Uncommon: 1, Rare: 2, Mythic: 3 };

export interface ShowCard { cardId: string; name: string; finish: string; rarity: string; acquiredAt: string; pinned?: boolean }

/** Which cards the showcase shows (owner 2026-11-30: the owner's chosen
 * cards). The cards the owner pinned first, in their order, up to PIN_MAX
 * (six); then the fallback: the best finish, the rarity, the newest. A pin
 * the owner no longer holds is skipped. `collection.pinned` is a Season 1
 * field (a list of card ids) the owner API doesn't send yet: without it the
 * showcase is the fallback alone. */
export function showcaseCards(d: OwnerData): ShowCard[] {
  const all = fallbackCards(d);
  const byId = new Map(all.map((c) => [c.cardId, c]));
  const pins = [...new Set(d.collection.pinned ?? [])].map((id) => byId.get(id)).filter((c): c is ShowCard => !!c).slice(0, PIN_MAX);
  const pinned = new Set(pins.map((c) => c.cardId));
  return [...pins.map((c) => ({ ...c, pinned: true })), ...all.filter((c) => !pinned.has(c.cardId))];
}

function fallbackCards(d: OwnerData): ShowCard[] {
  return d.collection.cards.map((c) => {
    const copies = (c.copies ?? []) as { finish: string; acquiredAt?: string }[];
    const best = [...copies].sort((a, b) => (FINISH_RANK[b.finish] ?? 0) - (FINISH_RANK[a.finish] ?? 0))[0];
    const newest = copies.map((x) => x.acquiredAt ?? "").sort().pop() ?? "";
    return { cardId: c.cardId, name: c.name, rarity: c.rarity, finish: best?.finish ?? "standard", acquiredAt: newest };
  }).sort((a, b) => (FINISH_RANK[b.finish] ?? 0) - (FINISH_RANK[a.finish] ?? 0) || (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0) || b.acquiredAt.localeCompare(a.acquiredAt));
}

/** The card objects the face bundle draws (packFaceHtml's input). */
export function faceCards(cards: ShowCard[]) {
  return cards.map((c, i) => ({ cardId: c.cardId, finish: c.finish, reveal: FINISH_TO_REVEAL[c.finish] ?? "plain", collectorNumber: `S0-${String(i + 1).padStart(3, "0")}`, face: cardFaceOf({ cardId: c.cardId, name: c.name, rarity: c.rarity as never }) }));
}

/** A tile's frame: the name, the "?" and the arrow (layout C: no icons). */
function frame(tile: SheetTile, size: Size, inner: string, extra = "", headExtra = ""): string {
  return `<article class="tile ts s-${size}" data-tile="${tile}" data-size="${size}"${extra} aria-label="${esc(TILE_NAME[tile])}, ${size}">` +
    `<header><h3>${esc(TILE_NAME[tile])}</h3>${headExtra}<button type="button" class="qb" aria-label="What is ${esc(TILE_NAME[tile])} for?">?</button>` +
    `<a class="open" href="#" aria-label="Open ${esc(TILE_NAME[tile])}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></a></header>` +
    `<div class="tb">${inner}</div></article>`;
}
// `go`: the page the button opens on the Home's menu (render session 103: the Home builds the Ladder and Watch live
// from these builders, and its shell follows data-go; the sheet ignores it).
const btn = (label: string, primary = false, cls = "", go = "") => `<button type="button" class="btn${primary ? " pri" : ""}${cls ? " " + cls : ""}"${go ? ` data-go="${go}"` : ""}>${esc(label)}</button>`;
const pill = (label: string, tone: string) => `<span class="pill2 ${tone}">${esc(label)}</span>`;

/* --------------------------------------------------------- My agent */

/** The six play styles' icons (render 105). Exported (render 112, owner 2026-12-01 tidy-up 6) so the Agent page's
 * Play style cards carry the same icons as My agent L's: the same thing looks the same everywhere. */
export const STYLE_ICON: Record<string, string> = {
  calculator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h0M15 11h1M8 15h2M12 15h0M15 15h1M8 18h2M12 18h4"/>',
  rusher: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  controller: '<circle cx="12" cy="12" r="8"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4"/><circle cx="12" cy="12" r="2"/>',
  tempo: '<path d="M3 17c3-8 6-8 9 0s6 8 9 0"/><path d="M3 9h3M18 9h3"/>',
  fortress: '<path d="M12 2 4 5v6c0 5 3.5 9 8 11 4.5-2 8-6 8-11V5z"/><path d="M9 12l2 2 4-4"/>',
  gambler: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="16" cy="16" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="16" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="16" r="1.4" fill="currentColor"/>',
};

/** One play style's icon as an inline SVG (the tile's choice cards and the Agent page's Play style cards). */
export function styleIconSvg(id: string): string {
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${STYLE_ICON[id] ?? STYLE_ICON.calculator}</svg>`;
}

/** The agent's portrait in its state ring; its size is the tile's (AGENT_CSS: a share of the grid's unit). */
function portrait(d: OwnerData): string {
  const a = agentState(d);
  const name = d.play.connectedAgent?.name ?? "No agent";
  return `<span class="port ${a.tone}" aria-hidden="true"><span class="pring"></span><span class="pimg">${avatarSvg(name)}</span>${a.tone === "live" ? `<span class="plive">Live</span>` : ""}</span>`;
}

/** My agent's inside at one size (render 105: the sheet's frame and the Home's both wrap it). One job, is my agent
 * playing and how do I steer it: the portrait in its state ring is the hero (red with "Live" while it plays, green
 * when ready, amber when it stopped for a reason; still, no pulse). S the portrait, the name, the state and the play
 * style's name; M beside the portrait the state's short reason and the play style with Change; L the full reason,
 * today's record and the six play styles as six icon cards. Each card is a link to Agent with its style ready to
 * confirm (the tile never changes it itself); the current one has a tick, an accent edge and "Current". Play time and
 * the deck are on Agent, behind the arrow. Start is the loop's first step (data-step="start"); Tune, drawn hidden
 * beside Stop, is its last (the page shows it only when no earlier step waits). */
export function agentBody(size: Size, d: OwnerData): string {
  const a = agentState(d);
  const ag = d.play.connectedAgent;
  const name = ag?.name ?? "No agent yet";
  const style = d.play.playStyles.find((p) => p.id === ag?.playStyle) ?? d.play.playStyles[0]!;
  const tone = a.tone;
  const action = a.action === "Stop"
    ? `<button type="button" class="btn">Stop</button><button type="button" class="btn pri tune" data-go="agent" data-step="tune" hidden>Tune</button>`
    : `<button type="button" class="btn pri" data-step="start"${ag ? "" : ' data-go="agent"'}>${esc(a.action)}</button>${ag ? startChoiceHtml(d, esc) : ""}`;
  const foot = `<div class="foot" data-fact="startStop">${action}</div>`;
  const nm = `<p class="ag-nm" data-fact="agentName"><b class="big nm${name.length > 16 ? " long" : ""}" title="${esc(name)}">${esc(name)}</b></p>`;
  const why = size === "S" ? "" : size === "M" ? a.short : a.why;
  // L's full reason keeps to two lines (its whole text in the title), so the six cards keep their room at 191 px.
  const status = `<div class="ag-st" data-fact="agentStatus">${pill(a.label, tone)}${why ? `<p class="why"${size === "L" ? ` title="${esc(why)}"` : ""}>${esc(why)}</p>` : ""}</div>`;
  const styleName = `<b class="sn" data-style-name title="${esc(style.summary)}">${esc(ag ? style.name : "None yet")}</b>`;
  if (size === "S") {
    // S (render 105): the portrait beside the name, so the state, the style and the button fit a 191 px unit.
    return `<div class="ag-s"><div class="ag-row">${portrait(d)}${nm}</div>${status}<p class="kv ag-ps" data-fact="personality"><span>Play style</span>${styleName}</p></div>${foot}`;
  }
  if (size === "M") {
    const ps = `<p class="kv ag-ps" data-fact="personality"><span>Play style</span>${styleName}<a class="chg" href="#/agent" data-go="agent" data-style="" title="Choose how your agent plays, on Agent">Change</a></p>`;
    return `<div class="ag-m">${portrait(d)}<div class="ag-side">${nm}${status}${ps}${foot}</div></div>`;
  }
  const w = d.daily.wins.length, l = d.daily.losses;
  const today = `<p class="kv" data-fact="todayRecord"><span>Today</span><b>${w + l ? `${w} won · ${l} lost` : "No matches yet"}</b></p>`;
  const card = (p: OwnerData["play"]["playStyles"][number]) => {
    const on = !!ag && p.id === style.id;
    return `<li><a class="choice${on ? " on" : ""}" href="#/agent" data-go="agent" data-style="${esc(p.id)}" title="${esc(p.summary)}${on ? " (its play style now)" : " Tap to choose it on Agent."}"${on ? ' aria-current="true"' : ""}>` +
      `<span class="si">${styleIconSvg(p.id)}</span>` +
      `<i class="cur"><i class="tick" aria-hidden="true">${TICK}</i>Current</i><b>${esc(p.name)}</b><small class="ct">${esc(styleTag(p))}</small></a></li>`;
  };
  const styles = `<div class="ag-ps-l" data-fact="personality"><p class="styles-h"><b>Play style</b><span class="subt">personality</span><small>${ag ? "It changes how your agent plays, from its next match." : "Connect an agent, then choose how it plays."}</small></p>` +
    `<ul class="choices stys" aria-label="Play styles">${d.play.playStyles.map(card).join("")}</ul></div>`;
  return `<div class="ag-l"><div class="ag-top">${portrait(d)}<div class="ag-side">${nm}${status}${today}${foot}</div></div>${styles}</div>`;
}
function agentTile(size: Size, d: OwnerData): string {
  // The sheet shows Tune beside Stop (the Home shows it only when it is the loop's next step).
  return frame("agent", size, agentBody(size, d).replace(' class="btn pri tune" data-go="agent" data-step="tune" hidden>', ' class="btn tune" data-go="agent" data-step="tune">'));
}

/* ----------------------------------------------------- Card showcase */

function cardSlot(i: number, c?: ShowCard): string {
  // The slot names its card (role="img"); the printed face is a picture of it, drawn by the page.
  const name = c ? `${c.name}${c.pinned ? ", pinned" : ""}` : "";
  return `<div class="cslot" data-card="${i}"${c ? ` title="${esc(name)}" role="img" aria-label="${esc(name)}"${c.pinned ? " data-pinned" : ""}` : ""}><div class="cface" data-i="${i}" aria-hidden="true"></div></div>`;
}

/** The cards an owner holds in all, every set (owner 2026-11-30, point 5: the total, "49 cards"; a set's progress is
 * the binder's). Different cards, as the binder counts them; the copies are in the title. */
export function cardsOwned(d: OwnerData): { cards: number; copies: number } {
  return { cards: d.collection.distinctCards ?? d.collection.cards.length, copies: d.collection.cards.reduce((a, c) => a + (c.owned ?? 1), 0) };
}

/** The count in the Card showcase's header at M and L: the total cards owned. */
export function collectionHead(size: Size, d: OwnerData): string {
  if (size === "S") return "";
  const o = cardsOwned(d);
  return `<span class="cnt" data-fact="completion" title="${o.cards} different cards, ${o.copies} copies in all">${plural(o.cards, "card")}</span>`;
}

/** The Card showcase at one size (render 106; render 107: the owner's 2026-11-30 decisions). One job, show off the
 * owner's chosen cards: Season 0's own card faces, 1 at S, 3 at M, 6 at L, one card width at every size (--cw, from
 * the grid's unit); more page through by themselves (AUTO_DWELL_MS a page) with a pause, stopping on hover, focus and
 * touch, still under reduced motion (the owner's showcase rule, WCAG 2.2.2). The order: the owner's pins (up to six),
 * then the best finish, the rarity, the newest (showcaseCards). The slots are empty: the page fills each .cface from
 * its card list with the site's face bundle (SITE_FACE). The header holds the total cards owned (collectionHead); a
 * set's progress, rare finds and cards by faction are the binder's (PAGE_FACTS, "cards"), behind the tile's arrow. */
export function collectionBody(size: Size, d: OwnerData): string {
  const cards = showcaseCards(d);
  const slots = cards.map((c, i) => cardSlot(i, c));
  const show = (per: number, layout: string) => `<div class="cl-show" data-fact="bestCards" data-show="${cards.length}">${pager("show", per, slots, layout)}</div>`;
  if (size === "S") return show(SHOW_PER.S, "lrow");
  if (size === "M") return show(SHOW_PER.M, "lrow");
  const opened = d.collection.recentPulls.length > 0;
  const waiting = d.packs.unopened.length;
  const pins = cards.filter((c) => c.pinned).length;
  const note = `<p class="why cl-note">${!opened && waiting ? `Starter cards for now. The ${plural(waiting, "pack")} waiting add more.` : pins ? `Your ${plural(pins, "pinned card")} first, then your best finishes.${pins < PIN_MAX ? ` Pin up to ${PIN_MAX} in the binder.` : ""}` : `Your best finishes first. Pin up to ${PIN_MAX} cards in the binder to choose what shows here.`}</p>`;
  return `<div class="cl-wrap">${show(SHOW_PER.L, "lgrid")}</div>${note}`;
}

function collectionTile(size: Size, d: OwnerData): string {
  const n = showcaseCards(d).length;
  return frame("collection", size, collectionBody(size, d), ` data-show="${n}"`, collectionHead(size, d));
}

/* ------------------------------------------------------------- Ladder */

/** The ladder's span: the tiers' floors with a margin, and every agent on it. */
function ladderSpan(d: OwnerData) {
  const floors = d.ladder.tiers.filter((t) => t.from !== null).map((t) => t.from!) ;
  const ratings = d.ladder.standings.map((s) => s.rating);
  const lo = Math.min(floors[0]! - 150, ...ratings.map((r) => r - 40));
  const hi = Math.max(floors[floors.length - 1]! + 150, ...ratings.map((r) => r + 40));
  return { lo, hi };
}

/** The agent's small portrait in its ring on the ladder (render 109, owner 2026-11-30 point 2: "the agent's small
 * portrait in its ring (as on My agent)" in place of the dot). An avatar SVG nested at (cx, cy), clipped round. */
let ladUid = 0;
function ladderPortrait(name: string, cx: number, cy: number, r: number, start: boolean): string {
  const id = `lp${++ladUid}`, s = 2 * (r - 2.5);
  const av = avatarSvg(name).replace(/^<svg /, `<svg x="${(cx - s / 2).toFixed(1)}" y="${(cy - s / 2).toFixed(1)}" width="${s}" height="${s}" `).replace(' role="img" aria-label="avatar"', "");
  return `<g class="me${start ? " start" : ""}"><clipPath id="${id}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r - 2.5).toFixed(1)}"/></clipPath><circle class="pr" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}"/><g class="pa" clip-path="url(#${id})"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="#0b0e26"/>${av}</g></g>`;
}

/** The tier ladder as an SVG (render 109, owner 2026-11-30, "the tier ladder graphic should feel like a ladder, not
 * a chart"): the tiers as levels with thin gaps between them like rungs (below the agent's tier solid and lit, its own
 * tier brightest with a glow, above dimmed glass with a faint outline; in placement every tier is still to climb),
 * each tier below Mythic split in thirds by two faint ticks (its three steps), a small emblem at each level in place
 * of the text label, the agent's small portrait in its ring with "You · 1,774", this week's move as a ghost marker
 * where it was a week ago and an arrow to where it is (green up, red down; the arrow's direction and the label carry
 * it too), and at L the agents near it as small dots with their names. Each band is as tall as its span of rating.
 * `dir` v (vertical, top = Mythic) or h (horizontal, right = Mythic). */
let prismUid = 0;
export function ladderSvg(d: OwnerData, w: number, h: number, dir: "v" | "h", detail: "min" | "names"): string {
  const { lo, hi } = ladderSpan(d);
  const len = dir === "v" ? h - 8 : w - 8;
  const pos = (r: number) => 4 + ((Math.max(lo, Math.min(hi, r)) - lo) / (hi - lo)) * len;
  const at = (r: number) => (dir === "v" ? h - pos(r) : pos(r));
  const tiers = d.ladder.tiers.map((t, i, all) => ({ tier: t.tier, from: t.from ?? lo, to: all[i + 1]?.from ?? hi }));
  const placed = isPlaced(d);
  const me = placed ? d.rating.rating.rating : 1500;
  const mine = placed ? d.rating.rating.tier : null;
  const cur = tiers.findIndex((t) => t.tier === mine);
  // Render 112 (owner 2026-12-01, "Ladder L uses its space"): the vertical ladder's levels are broad glass, not a
  // thin rail; the small emblems keep their gutter on the left and the names sit beside the levels on the right.
  const railW = dir === "v" ? 46 : 18;
  const railX = dir === "v" ? 32 : 0;
  const railY = dir === "h" ? 34 : 0;
  const GAP = 1.6, EMB = dir === "v" ? 24 : 20;
  // A band's state: lit (earned, below the agent's tier), cur (its tier), dim (still to climb).
  const state = (i: number) => (cur < 0 ? "dim" : i < cur ? "lit" : i === cur ? "cur" : "dim");
  const bands = tiers.map((t, i) => {
    const a = at(t.from), b = at(t.to);
    const c = S1_TIER_HEX[t.tier] ?? "#9aa0b8";
    const st = state(i);
    const [p0, p1] = dir === "v" ? [b + GAP, a - GAP] : [a + GAP, b - GAP];
    // Mythic's level is the prism (owner 2026-12-03, render 125): its fill and glow the four faction colours across it;
    // a dim Mythic keeps the tint as a faint prism and its outline in the four averaged, mixed with the ink as every
    // dim level's is (ci/ladder-levels-contrast.mjs measures it).
    const myth = t.tier === "Mythic" ? `lp${++prismUid}` : "";
    const style = myth ? `--tc:${c};--tf:url(#${myth})` : `--tc:${c}`;
    const rect = (cls: string, grow = 0) => (dir === "v"
      ? `<rect class="${cls}${myth ? " myth" : ""}" x="${railX - grow}" y="${(p0 - grow).toFixed(1)}" width="${railW + 2 * grow}" height="${(p1 - p0 + 2 * grow).toFixed(1)}" rx="3" style="${style}"/>`
      : `<rect class="${cls}${myth ? " myth" : ""}" x="${(p0 - grow).toFixed(1)}" y="${railY - grow}" width="${(p1 - p0 + 2 * grow).toFixed(1)}" height="${railW + 2 * grow}" rx="3" style="${style}"/>`);
    const defs = myth ? `<defs>${prismGradient(myth, dir === "v" ? { x2: 1, y2: 0 } : { x2: 1, y2: 1 })}</defs>` : "";
    const mid = (a + b) / 2;
    const box = dir === "v" ? { x: railX - EMB - 5, y: mid - EMB / 2, s: EMB } : { x: mid - EMB / 2, y: railY + railW + 5, s: EMB };
    // Room for the emblem in the band's span (a squeezed Bronze or Mythic at the ladder's ends keeps it inside).
    if (dir === "v") box.y = Math.max(0, Math.min(h - EMB, box.y)); else box.x = Math.max(0, Math.min(w - EMB, box.x));
    const emb = emblemSvg(t.tier, { box, cls: `lv ${st}` });
    return defs + (st === "cur" ? rect("band glow", 3) : "") + rect(`band ${st}`) + emb;
  }).join("");
  // The steps: two ticks a tier below the top, at its thirds (the emblem's pips).
  const ticks = stepTicks(d.ladder.tiers).filter((r) => r > lo && r < hi).map((r) => {
    const i = tiers.findIndex((t) => r >= t.from && r < t.to);
    const p = at(r), cls = `tick ${state(i)}`;
    return dir === "v" ? `<line class="${cls}" x1="${railX + 3}" x2="${railX + railW - 3}" y1="${p.toFixed(1)}" y2="${p.toFixed(1)}"/>` : `<line class="${cls}" y1="${railY + 3}" y2="${railY + railW - 3}" x1="${p.toFixed(1)}" x2="${p.toFixed(1)}"/>`;
  }).join("");
  const others = detail === "names" ? d.ladder.standings.filter((s) => s.ownerName !== d.ladder.you.ownerName) : [];
  const cx = (r: number) => (dir === "v" ? railX + railW / 2 : at(r));
  const cy = (r: number) => (dir === "v" ? at(r) : railY + railW / 2);
  const R = dir === "v" ? 14 : 12;
  const name = d.play.connectedAgent?.name ?? "No agent"; // the same portrait as My agent's
  const otherDots = others.map((s) => `<g class="oth"><circle cx="${cx(s.rating).toFixed(1)}" cy="${cy(s.rating).toFixed(1)}" r="${dir === "v" ? 5 : 4.5}"/></g>`).join("");
  // This week's move (owner point 4): a ghost where the agent was a week ago and an arrow to where it is now. When the
  // move is too short to clear the portrait, the arrowhead alone sits on the portrait's edge, pointing the way it went.
  const week = placed ? d.stats.rating.weekChange : 0;
  let move = "";
  if (placed && Math.round(week) !== 0) {
    const up = week > 0, then = me - week;
    const g0 = dir === "v" ? cy(then) : cx(then), g1 = dir === "v" ? cy(me) : cx(me);
    const sgn = Math.sign(g1 - g0) || 1; // direction of travel on screen
    const tip = g1 - sgn * (R + 2);
    const head = (t: number) => (dir === "v"
      ? `<path class="ah" d="M${railX + railW / 2 - 5} ${(t - sgn * 6).toFixed(1)} L${railX + railW / 2} ${t.toFixed(1)} L${railX + railW / 2 + 5} ${(t - sgn * 6).toFixed(1)} Z"/>`
      : `<path class="ah" d="M${(t - sgn * 6).toFixed(1)} ${railY + railW / 2 - 5} L${t.toFixed(1)} ${railY + railW / 2} L${(t - sgn * 6).toFixed(1)} ${railY + railW / 2 + 5} Z"/>`);
    const ghost = Math.abs(g1 - g0) > R + 8;
    const line = (x0: number, x1: number) => (dir === "v" ? `M${railX + railW / 2} ${x0.toFixed(1)} V${x1.toFixed(1)}` : `M${x0.toFixed(1)} ${railY + railW / 2} H${x1.toFixed(1)}`);
    move = `<g class="wk ${up ? "up" : "down"}">${ghost ? `<circle class="ghost" cx="${dir === "v" ? cx(0) : g0.toFixed(1)}" cy="${dir === "v" ? g0.toFixed(1) : cy(0)}" r="6"/><path class="shaft halo" d="${line(g0 + sgn * 6, tip - sgn * 3)}"/><path class="shaft" d="${line(g0 + sgn * 6, tip - sgn * 3)}"/>${head(tip)}` : head(g1 - sgn * (R + 1.5))}</g>`;
  }
  const meG = ladderPortrait(name, cx(me), cy(me), R, !placed);
  const meText = placed ? `You · ${n0(me)}` : "You start here · 1,500";
  let labels = "";
  if (dir === "v" && detail === "names") {
    const pts = [...others.map((s) => ({ r: s.rating, cls: "oth", label: `${s.ownerName} · ${n0(s.rating)}` })), { r: me, cls: "me", label: meText }];
    const ls = pts.map((q) => ({ ...q, y: at(q.r) + 4, y0: at(q.r) })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < ls.length; i++) if (ls[i]!.y - ls[i - 1]!.y < 16) ls[i]!.y = ls[i - 1]!.y + 16;
    const over = ls.length ? ls[ls.length - 1]!.y - (h - 4) : 0;
    if (over > 0) for (const l of ls) l.y -= over;
    const lx = railX + railW + 12;
    // A long name is shortened with an ellipsis so its rating stays inside the ladder (its row on Results has it whole).
    const room = Math.floor((w - lx - 2) / 6.3);
    for (const l of ls) if (l.cls === "oth" && l.label.length > room) { const [nm, rt] = l.label.split(" · "); l.label = `${nm!.slice(0, Math.max(4, room - rt!.length - 4)).trimEnd()}… · ${rt}`; }
    labels = ls.map((l) => `${Math.abs(l.y - 4 - l.y0) > 2 ? `<path class="lead" d="M${railX + railW + 3} ${l.y0.toFixed(1)} L${lx - 3} ${(l.y - 4).toFixed(1)}"/>` : ""}<text x="${lx}" y="${l.y.toFixed(1)}" class="${l.cls === "me" ? "mel" : "othl"}">${esc(l.label)}</text>`).join("");
  } else if (dir === "h") {
    const p = at(me);
    labels = `<text x="${Math.min(w - 2, Math.max(2, p)).toFixed(1)}" y="${railY - 8}" text-anchor="${p < 60 ? "start" : p > w - 60 ? "end" : "middle"}" class="mel">${meText}</text>`;
  }
  const step = tierStepOf(d.ladder.tiers, me, { placed, ...placementOf(d) });
  const wk = placed && Math.round(week) ? `; this week ${week > 0 ? "up" : "down"} ${Math.abs(Math.round(week))} from ${n0(me - week)}` : "";
  const label = placed
    ? `The tier ladder, Bronze, Silver, Gold, Platinum, Diamond, Mythic, from the bottom; three steps in each tier below Mythic; your agent at ${n0(me)}, ${step.kind === "step" ? step.name : d.rating.rating.tier}${wk}`
    : "The tier ladder, Bronze, Silver, Gold, Platinum, Diamond, Mythic, from the bottom; three steps in each tier below Mythic; your agent starts at 1,500 once placed";
  return `<svg class="ladr ${dir}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">${bands}${ticks}${otherDots}${move}${meG}${labels}</svg>`;
}

/** The Ladder's inside at one size (render session 103: the sheet's frame and the Home's both wrap it). Each fact
 * carries its spec name (`data-fact`, homeSpec.ts) so the Home's checks read what the tile shows. */
export function ladderBody(size: Size, d: OwnerData): string {
  const placed = isPlaced(d);
  const r = d.rating.rating;
  const c = climbOf(d);
  const p = placementOf(d);
  const tier = placed ? r.tier : "Placement";
  const tc = S1_TIER_HEX[tier] ?? "#7b84a8";
  const rank = d.ladder.you.rank;
  const ranked = d.ladder.standings.filter((x) => x.rank !== null).length;
  // In placement the tier's pill is the placement count (the tier it will be is not known yet). A fact the agent has
  // no answer for yet (its place, in placement; its week, before it is rated) is not drawn: the tile names it in
  // data-absent, so a check can tell "not yet" from "forgot".
  const head = placed
    ? `<b class="rt" data-fact="rating">${n0(r.rating)}</b><span class="tier" data-fact="tier" data-tier="${esc(tier)}" style="--tc:${tc}">${esc(tier)}</span>`
    : `<b class="rt sm" data-fact="rating">Placement</b><span class="tier" data-fact="tier" style="--tc:${tc}">${p.done} of ${p.of} matches</span>`;
  const next = c.kind === "next" ? `${c.points} to ${c.next}` : c.kind === "top" ? "Top tier" : `${p.of - p.done} more to place`;
  // Owner 2026-11-29 (the tile sheet's answers, point 6): S shows no coloured tier ladder, only the rating, the tier,
  // the place on the ladder and the points to the next tier (a player in placement: the placement count and what's
  // left). M and L keep the ladder.
  const nextS = c.kind === "next" ? `${c.points} points to ${c.next}` : c.kind === "top" ? "Top tier" : `${p.of - p.done} more to place`;
  const rk = rank ? `<span class="rk" data-fact="rank">#${rank} of ${ranked} ranked</span>` : "";
  const absent = [rank ? "" : "rank", placed || size !== "L" ? "" : "weekChange"].filter(Boolean).join(" ");
  const ab = absent ? ` data-absent="${absent}"` : "";
  if (size === "S") return `<div class="ld-s"${ab}><div class="ld-n">${head}${rk}<small class="nx" data-fact="climb">${esc(nextS)}</small></div></div>`;
  const lad = (w: number, h: number, dir: "v" | "h", detail: "min" | "names") => `<div class="ld-svg ${dir}" data-fact="tierLadder">${ladderSvg(d, w, h, dir, detail)}</div>`;
  // Owner 2026-12-02 (decision 1 on render 116): "Placement" is a game word, so M and L say what it means under it.
  const plWhy = placed ? "" : `<small class="plw">Its first ${p.of} matches set its rating</small>`;
  if (size === "M") return `<div class="ld-m"${ab}><div class="ld-top"><div>${head}${plWhy}</div><div class="ld-r">${rank ? `<span data-fact="rank"><b>#${rank}</b><small>of ${ranked} ranked</small></span>` : ""}<small data-fact="climb">${esc(next)}</small></div></div>${lad(420, 84, "h", "min")}</div>`;
  const week = d.stats.rating.weekChange;
  // Render 109 (owner 2026-11-30, the tier emblem): L's tier is the emblem, not a label; its ring is the way to the
  // next step and absorbs the "Next" line, whose number stays as small text under it.
  const step = tierStepOf(d.ladder.tiers, r.rating, { placed, ...p });
  const rating = placed ? `<b class="rt" data-fact="rating">${n0(r.rating)}</b>` : `<b class="rt sm" data-fact="rating">Placement</b>`;
  // Render 112 (owner 2026-12-01, call 1 changed): a small caption under the emblem names the tier and step
  // ("Platinum 3"; "Mythic" at the top), since a new player hasn't learnt the shapes yet. In placement the rating's
  // own line already says "Placement", so the caption isn't repeated.
  const cap = step.kind === "placement" ? "" : `<b class="tcap" aria-hidden="true">${esc(step.kind === "step" ? step.name : step.tier)}</b>`;
  const badge = `<div class="ld-emb">${emblemBadge(step)}${cap}<small class="nx" data-fact="climb">${esc(stepWords(step))}</small></div>`;
  return `<div class="ld-l"${ab}>${lad(252, 372, "v", "names")}<div class="ld-n">${rating}${badge}<div class="ld-k">${rk}${placed ? `<p class="kv" data-fact="weekChange"><span>This week</span><b>${signed(week)}</b></p>` : plWhy}</div><div class="foot">${btn(placed ? "Open Results" : "How placement works", false, "", "results")}</div></div></div>`;
}
function ladderTile(size: Size, d: OwnerData): string {
  return frame("ladder", size, ladderBody(size, d));
}

/* ------------------------------------------------------ Match history */

/** What a match paid and did to the rating, in the banner's words. */
const paidWords = (credits: number) => (credits ? `+${credits} credits` : "paid nothing");
const ratedWords = (m: { rating?: { change: number } | null }) => (m.rating ? `${signed(m.rating.change)} rating` : "not rated");

/** The matches before the last one, as chips (newest first), and their tally in words: wins and losses, and the
 * ones that paid nothing apart (a cancel or an abandon is never a loss here, and never "Drew"). */
export function matchStrip(d: OwnerData, size: Size) {
  // The API's own match list (the same rows the banner's last match is the first of), so the chips never disagree
  // with the banner; M one row of five, L two rows of ten (as many as the API served). Render 104: M had two rows
  // of five on the sheet, which ran 10 px past a 191 px unit (1280 px) once the tally wrapped.
  const recent = d.matches.matches.slice(1, size === "L" ? 21 : 6);
  const w = recent.filter((m) => m.result === "win").length, l = recent.filter((m) => m.result === "loss").length;
  const other = recent.length - w - l;
  const tally = `${w} W · ${l} L${other ? ` · ${other} other` : ""}`;
  return { recent, tally };
}

/** Match history's inside at one size (render 104: the sheet's frame and the Home's both wrap it). One job, how did
 * the last match go: the last result as a banner in its colour with both agents' portraits (S: the words only), the
 * matches before it as W / L chips (M and L), the last match's replay at L when one was kept. */
export function historyBody(size: Size, d: OwnerData): string {
  const ms = d.matches.matches;
  const last = ms[0];
  const meName = last?.agentName ?? d.play.connectedAgent?.name ?? "Your agent";
  if (!last) {
    // A new player: no banner colour, no made-up result; what a match pays at L (the economy rule).
    const empty = `<div class="banner none" data-fact="lastResult"><span class="bw">No match yet</span><small>Start your agent: its first match lands here.</small></div>`;
    const ghost = size !== "S" ? `<div class="chips ghost${size === "L" ? " l" : ""}" data-fact="matchStrip" aria-label="No matches before it yet">${"<i></i>".repeat(size === "L" ? 10 : 5)}</div>` : "";
    const first = d.daily.schedule[0]?.credits ?? 0;
    const pays = size === "L" ? `<p class="why" data-pays>A win pays most (the first today ${first} credits), a loss a little (${d.daily.nextLossPays}, up to ${d.daily.maxPaidLosses} losses a day), a cancelled or abandoned match nothing.</p>` : "";
    // Owner 2026-12-02 (decision 2 on render 116): "Open Agent", since it opens the Agent page; My agent's Start is the
    // one that starts the agent.
    const start = `<div class="foot">${btn("Open Agent", false, "", "agent")}</div>`;
    // M as the played tile: the banner on the left, the (empty) strip and the button beside it.
    if (size === "M") return `<div class="hi-m new">${empty}<div class="hi-side">${ghost}${start}</div></div>`;
    return `<div class="hi-${size.toLowerCase()} new"${size === "L" ? ' data-absent="replays"' : ""}>${empty}${ghost}${pays}${start}</div>`;
  }
  const r = resultOf(last.result);
  const pay = paidWords(last.credits), rc = ratedWords(last);
  const at = when(last.endedAt, d);
  const opp = last.opponent.agentName;
  const vs = (px: number) => `<span class="vs" aria-hidden="true"><span class="av" style="--px:${px}px">${avatarSvg(meName)}</span><i>vs</i><span class="av" style="--px:${px}px">${avatarSvg(opp)}</span></span>`;
  const { recent, tally } = matchStrip(d, size);
  const chips = recent.map((m) => { const x = resultOf(m.result); return `<i class="${x.tone}" title="${esc(x.word)}">${x.short}</i>`; }).join("");
  const strip = (cls: string) => recent.length
    ? `<div class="strip" data-fact="matchStrip"><p class="kv"><span>Before that</span><b>${esc(tally)}</b></p><div class="chips${cls}" role="img" aria-label="${esc(`The ${recent.length} matches before it, newest first: ${recent.map((m) => resultOf(m.result).word).join(", ")}`)}">${chips}</div></div>`
    : `<div class="strip" data-fact="matchStrip"><p class="why">Its first match: the ones after it line up here.</p></div>`;
  const banner = (cls: string, px: number, line1: string, line2: string) =>
    `<div class="banner ${cls}${r.tone}" data-fact="lastResult">${px ? vs(px) : ""}<span class="bw">${esc(r.word)}</span><small title="${esc(line1)}">${esc(line1)}</small><small title="${esc(line2)}">${esc(line2)}</small></div>`;
  if (size === "S") return `${banner("", 0, `vs ${opp}`, `${rc} · ${at}`)}<div class="foot">${btn("Open the last match", false, "", "results")}</div>`;
  if (size === "M") return `<div class="hi-m">${banner("", 34, `vs ${opp} · ${at}`, `${pay} · ${rc}`)}<div class="hi-side">${strip("")}<div class="foot">${btn("All matches", false, "", "results")}</div></div></div>`;
  const replay = last.hasReplay ? `<span data-fact="replays">${btn("Replay", false, "", "results")}</span>` : "";
  return `<div class="hi-l"${last.hasReplay ? "" : ' data-absent="replays"'}>${banner("big ", 64, `${meName} vs ${opp} · ${at}`, `${pay} · ${rc}${last.turns ? ` · ${last.turns} turns` : ""}`)}${strip(" l")}<div class="foot">${btn("All matches", false, "", "results")}${replay}</div></div>`;
}
function historyTile(size: Size, d: OwnerData): string {
  return frame("history", size, historyBody(size, d));
}

/* --------------------------------------------------------- Watch live */

export type WatchShape = "S" | "M" | "Ltall" | "Lsq";
/** Watch live's shapes in units (w x h) at the 1440 px unit. The tall L is
 * the arena 9:16 across the tile's width with its lists moved to Watch
 * (2x4; the built tile was 2x5 with them); the square L is the arena across
 * the width, landscape, in the grid's own L box (2x2). */
export const WATCH_SHAPE: Record<WatchShape, { w: number; h: number; still: string }> = {
  S: { w: 1, h: 1, still: "W" },
  M: { w: 1, h: 2, still: "M" },
  Ltall: { w: 2, h: 4, still: "L" },
  Lsq: { w: 2, h: 2, still: "W" },
};

/** What draws the arena in a Watch live tile: the sheet a still, the Home the real arena itself (render 103). `k` is
 * the still's key (WATCH_SHAPE), `alt` the words for it. */
export type ArenaMedia = (k: string, alt: string, shape: WatchShape) => string;
export const stillMedia = (stills: Record<string, string>): ArenaMedia => (k, alt) => `<img class="arena" src="${stills[k]}" alt="${esc(alt)}">`;

/** Watch live's inside at one shape (the sheet's frame and the Home's both wrap it). */
export function watchBody(shape: WatchShape, d: OwnerData, media: ArenaMedia): string {
  const m = featured(d);
  if (!m) return `<p class="why" data-fact="liveArena">No match is on. The next round starts on the hour.</p><div class="foot">${btn("See the schedule", false, "", "watch")}</div>`;
  const s1 = m.now.p1, s2 = m.now.p2;
  const side = (p: typeof m.p1, s: typeof s1) => `<span class="ws" style="--fc:${FACTION_HEX[p.faction] ?? "#999"}"><b title="${esc(p.agentName)}">${esc(p.agentName)}</b><i style="--hp:${Math.max(0, (100 * s.health) / s.maxHealth).toFixed(0)}%"></i><small>${s.health}</small></span>`;
  const others = d.live.matches.length - 1;
  // The arena is of a captured replay (the arena's own build), not of this live match: the words say so.
  const alt = `The arena (a still of a captured replay, standing in for ${m.p1.agentName} against ${m.p2.agentName})`;
  if (shape === "S") return `<div class="w-s" data-fact="liveMatch">${media("W", alt, shape)}<div class="w-ov">${side(m.p2, s2)}<span class="wt">Turn ${m.now.turn}</span>${side(m.p1, s1)}</div></div><div class="foot">${btn("Watch", true, "", "watch")}</div>`;
  if (shape === "M") return `<div class="w-img" data-fact="liveArena">${media("M", alt, shape)}</div><div class="foot">${btn("Full screen", false, "", "watch")}</div>`;
  const more = `<span class="more" data-fact="alsoLive">${others > 0 ? `${plural(others, "more match", "more matches")} live` : "No other match live"}</span>`;
  return `<div class="w-img" data-fact="liveArena">${media(WATCH_SHAPE[shape].still, alt, shape)}</div><div class="foot">${more}${btn("Full screen", false, "", "watch")}</div>`;
}
function watchTile(shape: WatchShape, d: OwnerData, stills: Record<string, string>): string {
  const sh = WATCH_SHAPE[shape];
  const size: Size = shape === "S" ? "S" : shape === "M" ? "M" : "L";
  const extra = ` data-shape="${shape}" style="--uw:${sh.w};--uh:${sh.h}"`;
  return frame("watch", size, watchBody(shape, d, stillMedia(stills)), extra, featured(d) ? `<span class="livebadge">Live</span>` : "");
}

/* ------------------------------------------------------- Earned today */

/** The day's paid wins, one per arc: the served schedule (1: 30; 2-4: 10; 5-10: 5), so 90 in all. */
export function paySteps(d: OwnerData): number[] {
  return d.daily.schedule.filter((s) => s.toWin !== null && s.credits > 0).flatMap((s) => Array.from({ length: s.toWin! - s.fromWin + 1 }, () => s.credits));
}

/** The ring: one arc per paid win, its length that win's pay, so the ring is
 * the day's schedule (30, then 10 x3, then 5 x6 = 90) and fills as the
 * agent wins. Gaps between arcs; the earned ones in colour, the next one
 * lit (still: it never pulses). Inside, the day's credits from wins and, at
 * S, what the next win pays. */
export function payRing(d: OwnerData, px: number, stroke: number, inside = ""): string {
  const steps = paySteps(d);
  const total = steps.reduce((a, b) => a + b, 0) || 1;
  const won = Math.min(steps.length, (d.daily.rewardedWins ?? []).length);
  const r = (px - stroke) / 2, C = 2 * Math.PI * r, gap = 3;
  let off = 0;
  const arcs = steps.map((c, i) => {
    const len = (c / total) * C;
    const a = `<circle cx="${px / 2}" cy="${px / 2}" r="${r.toFixed(2)}" class="${i < won ? "got" : i === won ? "next" : "todo"}" stroke-width="${stroke}" stroke-dasharray="${Math.max(1, len - gap).toFixed(2)} ${(C - Math.max(1, len - gap)).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"/>`;
    off += len;
    return a;
  }).join("");
  const most = dayMost(d);
  const next = d.daily.nextWinPays;
  const sched = d.daily.schedule.filter((x) => x.toWin !== null && x.credits > 0).map((x) => (x.fromWin === x.toWin ? `${x.credits} for win ${x.fromWin}` : `${x.credits} each for wins ${x.fromWin} to ${x.toWin}`)).join(", then ");
  const label = `${d.daily.creditsFromWins} of ${most} credits from wins today: ${won} of ${steps.length} paid wins in${next ? `; the next win pays ${next}` : ""}. The day pays ${sched}.`;
  return `<span class="pring2" data-fact="earnedToday" style="--px:${px}px" role="img" aria-label="${esc(label)}"><svg viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" aria-hidden="true" style="transform:rotate(-90deg)">${arcs}</svg><span class="pr-in" aria-hidden="true"><b class="big">${d.daily.creditsFromWins}</b><small>of ${most}</small>${inside}</span></span>`;
}

/** The free pack, in words, when none waits (the button is the answer when one does). */
const freeWords = (d: OwnerData) => (d.dailyPack.waiting > 1 ? `${d.dailyPack.waiting} free packs waiting` : d.dailyPack.waiting ? "1 free pack waiting" : "Free pack claimed");

/** Earned today's inside at one size (render 104: the sheet's frame and the Home's both wrap it). One job, what has
 * my agent earned today and what's next: the ring of the day's pay is the hero. S the ring with the next win's pay
 * in it and Claim free pack; M beside it the next win and the free pack; L under them today's paid wins, what a
 * loss pays and when the day resets. Claim free pack is the loop's second step (data-step="claim"). */
export function dailyBody(size: Size, d: OwnerData): string {
  const next = d.daily.nextWinPays;
  const w = d.dailyPack.waiting;
  const claim = w ? `<button type="button" class="btn pri" data-step="claim" data-go="home">Claim free pack</button>` : "";
  const nextKv = `<p class="kv" data-fact="nextWinPays"><span>${d.daily.wins.length ? "Next win" : "First win"}</span><b>${next ? `+${next}` : "All earned today"}</b></p>`;
  const freeKv = `<p class="kv" data-fact="freePack"><span>Free pack</span>${w ? `<b class="pill2 ok">${w > 1 ? `${w} waiting` : "Ready"}</b>` : `<b class="done">Claimed</b>`}</p>`;
  if (size === "S") {
    const inS = `<small class="nx" data-fact="nextWinPays">${next ? `next +${next}` : "all in"}</small>`;
    const free = w ? `<span data-fact="freePack">${claim}</span>` : `<small class="claimed" data-fact="freePack">${esc(freeWords(d))}</small>`;
    return `<div class="dy-s">${payRing(d, 92, 10, inS)}</div><div class="foot">${free}</div>`;
  }
  const two = w > 1 ? `<p class="why">Claim one so the next can come.</p>` : "";
  if (size === "M") return `<div class="dy-m">${payRing(d, 124, 13)}<div class="dy-side">${nextKv}${freeKv}${two}<div class="foot">${claim}</div></div></div>`;
  const rw = d.daily.rewardedWins ?? [];
  const unpaid = d.daily.wins.length - rw.length;
  const items = [
    ...rw.map((x) => `<li><span>${esc(when(x.endedAt, d))}</span><b>+${x.credits}</b></li>`),
    ...(unpaid > 0 ? [`<li class="un"><span>${plural(unpaid, "win")} more, unpaid</span></li>`] : []),
    ...(d.daily.losses ? [`<li class="ls"><span>${plural(d.daily.losses, "loss", "losses")}</span><b>+${d.daily.creditsFromLosses ?? 0}</b></li>`] : []),
  ];
  const lossLine = d.daily.nextLossPays ? `A loss pays ${d.daily.nextLossPays} (up to ${d.daily.maxPaidLosses} a day).` : `Losses pay nothing more today (${d.daily.maxPaidLosses} paid).`;
  const paid = items.length
    ? `<div class="dy-paid" data-fact="paidToday"><b class="lab">Today's results</b><ol class="wins">${items.join("")}</ol><p class="why">${esc(lossLine)}</p></div>`
    : `<div class="dy-paid" data-fact="paidToday"><b class="lab">Today's results</b><p class="why">No match has finished today yet. ${d.matches.total ? "Each win pays the next arc." : "Start your agent in My agent: each win pays the next arc, up to " + dayMost(d) + " a day."} ${esc(lossLine)}</p></div>`;
  const reset = `<p class="kv" data-fact="dayReset"><span>Resets</span><b>at midnight ${esc(d.daily.timeZone === "Australia/Sydney" ? "Sydney" : d.daily.timeZone.split("/").pop()!.replace(/_/g, " "))}</b></p>`;
  return `<div class="dy-l"><div class="dy-top">${payRing(d, 150, 15)}<div class="dy-side">${nextKv}${freeKv}${two}${reset}<div class="foot">${claim}</div></div></div>${paid}</div>`;
}
function dailyTile(size: Size, d: OwnerData): string {
  return frame("daily", size, dailyBody(size, d));
}

/* -------------------------------------------------------------- Store */

interface ShelfItem { set: "S1" | "S0"; count: number; price: number; name: string }
function shelfItems(d: OwnerData): ShelfItem[] {
  const s0 = d.packs.offer[0]!;
  // Season 1's first set has no price yet: the stand-in uses Season 0's.
  return [
    { set: "S1", count: 1, price: s0.priceCredits, name: setTitle(S1_FIRST) },
    { set: "S1", count: 10, price: s0.priceCredits * 10, name: setTitle(S1_FIRST) },
    { set: "S0", count: 1, price: s0.priceCredits, name: s0.name },
    { set: "S0", count: 10, price: s0.priceCredits * 10, name: s0.name },
  ];
}
const PACK_PX = 84;
function packArt(it: ShelfItem, px = PACK_PX): string {
  const one = it.set === "S1" ? packHtml({ cover: "Cortex", px }) : sealedPack("S0", px, it.name);
  if (it.count === 1) return `<span class="pa1">${one}</span>`;
  return `<span class="pa10">${one}${one}${one}<b>×${it.count}</b></span>`;
}
function shelfCell(it: ShelfItem, d: OwnerData): string {
  const short = it.price - d.wallet.credits;
  return `<figure class="shc" data-set="${it.set}" data-count="${it.count}">${packArt(it)}<figcaption><b>${esc(it.count === 1 ? "1 pack" : `${it.count} packs`)}</b><small>${esc(it.name)}</small></figcaption><span class="price"><i class="coin" aria-hidden="true"></i>${n0(it.price)}</span>${short > 0 ? `<span class="need">${n0(short)} more</span>` : btn("Buy", false, "sm")}</figure>`;
}

function storeTile(size: Size, d: OwnerData): string {
  const items = shelfItems(d);
  const it = items[0]!;
  const short = it.price - d.wallet.credits;
  const buy = short > 0 ? `<span class="need">${n0(short)} more credits</span>` : btn("Buy", false);
  const priceTag = `<span class="price big"><i class="coin" aria-hidden="true"></i>${n0(it.price)}</span>`;
  if (size === "S") return frame("store", "S", `<div class="st-s">${packArt(it)}<div class="st-side">${priceTag}<small>1 pack · 5 cards</small>${buy}</div></div>`);
  if (size === "M") {
    const afford = Math.floor(d.wallet.credits / it.price);
    return frame("store", "M", `<div class="st-m">${packArt(it)}<div class="st-side"><b class="nm big2">${esc(setTitle(S1_FIRST))}</b><small>Season 1 · S1-01 · 5 cards a pack</small>${priceTag}<p class="why">${afford ? `Enough for ${plural(afford, "pack")}.` : "Wins pay credits; a pack is 100."}</p><div class="foot">${buy}${btn("See the whole Store")}</div></div></div>`);
  }
  // L: the featured pack as at M on top, the rest of the shelf under it at
  // the same pack size (more of the hero, never smaller), paging when the
  // Store sells more than three other ways to buy.
  const afford = Math.floor(d.wallet.credits / it.price);
  return frame("store", "L", `<div class="st-m">${packArt(it)}<div class="st-side"><b class="nm big2">${esc(setTitle(S1_FIRST))}</b><small>New this season · Season 1 · S1-01 · 5 cards a pack</small>${priceTag}<p class="why">${afford ? `Enough for ${plural(afford, "pack")}.` : "Wins pay credits; a pack is 100."}</p><div class="foot">${buy}</div></div></div>` +
    `<div class="st-more"><small>More packs (the arrow opens the whole Store)</small>${pager("shelf", 3, items.slice(1).map((x) => shelfCell(x, d)), "lrow")}</div>`);
}

/* -------------------------------------------------------------- Packs */

/** Where a tap on Packs goes: the pick row (render 95), the Season 1 opening prototype beside home.html. */
export const PICK_ROW = "pack-pick.html";

/** Packs' inside at one size (render 108: the sheet's frame and the Home's both wrap it). One job, do I have packs to
 * open: the stack of sealed packs with the count on it is the hero, sized from the grid's unit (PACKS_CSS). S the
 * stack and Open a pack; M beside it how many wait and where new cards go; L the same, the stack larger (owner
 * 2026-12-01 point 4: no information about the packs on the tile, so render 114 took L's two guarantee meters off and
 * gave their room to the stack). A tap on the stack or Open a pack opens the pick row; Open a pack
 * is the loop's third step (data-step="open"), the tile's one button (the sheet's "Open 10" is the Packs page's, behind
 * the arrow: render 108, Part C, absorbed, so every size keeps one action). With none waiting, the stack is an empty outline with 0 and the button
 * goes to the Store. Last pulls are the binder's and the opening summary's (PAGE_FACTS, "cards"). */
export function packsBody(size: Size, d: OwnerData): string {
  const n = d.packs.unopened.length;
  const setCode = (d.packs.unopened[0] as { setCode?: string } | undefined)?.setCode ?? "S0";
  const label = n ? `${plural(n, "pack")} waiting. Open one.` : "No packs waiting";
  const packs = n ? Array.from({ length: Math.min(3, n) }, () => sealedPack(setCode, "var(--px)")).join("") : `<span class="ghost"></span>`;
  const stack = n
    ? `<a class="stack" href="${PICK_ROW}" tabindex="-1" aria-hidden="true">${packs}<b class="cnt2">${n0(n)}</b></a>`
    : `<span class="stack none" aria-hidden="true">${packs}<b class="cnt2">0</b></span>`;
  const open = n
    ? `<a class="btn pri" href="${PICK_ROW}" data-step="open">Open a pack</a>`
    // S's unit is too narrow for the long words on one line (191 px): "Buy packs", the Store in its accessible name.
    : `<button type="button" class="btn" data-go="cards"${size === "S" ? ' aria-label="Buy packs in the Store"' : ""}>${size === "S" ? "Buy packs" : "Get packs in the Store"}</button>`;
  const words = n
    ? `<p class="pk-n"><b class="nm big2">${plural(n, "pack")} waiting</b></p><small class="goes">${d.collection.recentPulls.length ? "New cards go straight to your agent." : "Open them to add cards your agent can use."}</small>`
    : `<p class="pk-n"><b class="nm big2">No packs waiting</b></p><small class="goes">Wins pay credits; the Store sells packs.</small>`;
  const unopened = (inner: string, cls: string) => `<div class="${cls}" data-fact="unopened" role="group" aria-label="${esc(label)}">${inner}</div>`;
  const foot = () => `<div class="foot">${open}</div>`;
  if (size === "S") return unopened(stack, "pk-s") + foot();
  // M: Open a pack under the words, beside the stack (the sheet's M), so the stack takes the tile's whole height.
  if (size === "M") return `<div class="pk-m">${unopened(`${stack}<div class="pk-side">${words}${foot()}</div>`, "pk-u")}</div>`;
  return `<div class="pk-l">${unopened(`${stack}<div class="pk-side">${words}</div>`, "pk-u")}</div>${foot()}`;
}
function packsTile(size: Size, d: OwnerData): string {
  return frame("packs", size, packsBody(size, d));
}

/* --------------------------------------------------------- the sheet */

export function tileHtml(tile: SheetTile, size: Size, d: OwnerData, stills: Record<string, string>): string {
  switch (tile) {
    case "agent": return agentTile(size, d);
    case "collection": return collectionTile(size, d);
    case "ladder": return ladderTile(size, d);
    case "history": return historyTile(size, d);
    case "watch": return watchTile(size === "L" ? "Lsq" : size, d, stills);
    case "daily": return dailyTile(size, d);
    case "store": return storeTile(size, d);
    case "packs": return packsTile(size, d);
  }
}

/** Each tile's one job and hero, as the sheet's caption (and the write-up). */
export const TILE_NOTES: Record<SheetTile, { job: string; hero: string; moved: string }> = {
  agent: { job: "Is my agent playing, and how do I steer it?", hero: "The agent's portrait in a ring that is its state: red and \"Live\" while it plays, green when ready, amber when it stopped for a reason.", moved: "Play time and the deck move to Agent (behind the arrow). L keeps the six play styles, now six small cards with an icon each." },
  collection: { job: "Which cards am I showing off?", hero: "The showcase: the owner's chosen cards (up to six pinned, then the best finishes) as Season 0's own card faces, 1 at S, 3 at M, 6 at L, the same size at every size; more page through by themselves (4 s a page), with a pause.", moved: "A set's progress, rare finds and cards by faction move to the binder. The header holds the total cards owned (owner 2026-11-30)." },
  ladder: { job: "Where does my agent stand?", hero: "The tier ladder, Bronze to Mythic, as levels (render 109: earned lit, yours brightest, the rest dimmed; three steps a tier; a small emblem at each level; your portrait and this week's move), each band as tall as its span of rating; L names the agents just above and below on the rail itself, and the tier emblem with its ring to the next step stands beside it. S has no ladder (owner 2026-11-29): the rating, the tier, the place and the points to the next tier.", moved: "The 30-day rating chart and the form chips move to Results (one hero; the chart was the owner's point 8, so this is call 3)." },
  history: { job: "How did the last match go?", hero: "The last result as a banner in its colour, both agents' portraits facing; the matches before as a strip of W / L chips.", moved: "The per-match rows (paid, rating) move to Results; the banner keeps the last match's own numbers." },
  watch: { job: "What is on right now?", hero: "The arena itself: stills of the real 3D arena in its tile mode (a real replay), never a drawing of it.", moved: "Also live and the play-by-play move to Watch; the tile keeps a count of the other matches." },
  daily: { job: "What has my agent earned today, and what's next?", hero: "A ring made of the day's pay: one arc per paid win (30, then 10 three times, then 5 six times = 90), filled as it wins; the next arc glows.", moved: "The step list becomes the ring itself; L lists today's paid wins beside it. The free pack is claimed here." },
  store: { job: "What can I buy?", hero: "The pack art large with its price: Season 1's Crest wrapper. L adds a shelf of the other ways to buy under it, every pack the same size (three a page, paging when there are more).", moved: "Nothing new: the Store's hero is the packs (owner 2026-11-28). Season 1's first set has no price yet; the stand-in is Season 0's 100. Superseded on the Home (owner 2026-11-30, render 108): the Store keeps render 91's layout with its packs larger; this drawing stays as the sheet's record." },
  packs: { job: "Do I have packs to open?", hero: "The stack of sealed packs with the count on it; a tap opens the pick row.", moved: "Last pulls move to the binder and the opening's summary; L has no information about the packs (owner 2026-12-01: the stack, the count and Open a pack). Built in render 108 (packsBody); opening ten is the Packs page's, so the tile keeps one button." },
};

/** The four Watch live placements (render 100's call 1), as boards at the
 * 1440 px grid (6 columns: three lanes of two). Each tile's shape in units. */
export interface BoardTile { tile: SheetTile; size: Size; shape?: WatchShape; lane: number }
export const PLACEMENTS: { id: string; title: string; note: string; board: BoardTile[] }[] = [
  { id: "p1", title: "1. Watch live L in the middle (as built, arena 9:16)", note: "The arena across the middle column at 9:16 (2x4 once its lists move to Watch; the built tile is 2x5).", board: [
    { tile: "agent", size: "L", lane: 0 }, { tile: "collection", size: "L", lane: 0 },
    { tile: "ladder", size: "M", lane: 1 }, { tile: "history", size: "M", lane: 1 }, { tile: "watch", size: "L", shape: "Ltall", lane: 1 },
    { tile: "daily", size: "M", lane: 2 }, { tile: "store", size: "M", lane: 2 }, { tile: "packs", size: "L", lane: 2 }] },
  { id: "p2", title: "2. Watch live M in the middle", note: "The arena one unit wide, two tall: the columns end level but a 1x2 hole sits beside it.", board: [
    { tile: "agent", size: "L", lane: 0 }, { tile: "collection", size: "L", lane: 0 },
    { tile: "ladder", size: "M", lane: 1 }, { tile: "history", size: "M", lane: 1 }, { tile: "watch", size: "M", shape: "M", lane: 1 },
    { tile: "daily", size: "M", lane: 2 }, { tile: "store", size: "M", lane: 2 }, { tile: "packs", size: "L", lane: 2 }] },
  { id: "p3", title: "3. Watch live L in the left column", note: "With the agent: the left column runs twice as long as the others.", board: [
    { tile: "agent", size: "L", lane: 0 }, { tile: "collection", size: "L", lane: 0 }, { tile: "watch", size: "L", shape: "Ltall", lane: 0 },
    { tile: "ladder", size: "M", lane: 1 }, { tile: "history", size: "M", lane: 1 },
    { tile: "daily", size: "M", lane: 2 }, { tile: "store", size: "M", lane: 2 }, { tile: "packs", size: "L", lane: 2 }] },
  { id: "p4", title: "4. Recommended: Watch live L at 2x2 in the middle, the arena landscape", note: "The arena across the tile's width in the grid's own L box. Every column is four rows, nothing empty, and the cards on the arena are drawn at the same size as in 1.", board: [
    { tile: "agent", size: "L", lane: 0 }, { tile: "collection", size: "L", lane: 0 },
    { tile: "ladder", size: "M", lane: 1 }, { tile: "history", size: "M", lane: 1 }, { tile: "watch", size: "L", shape: "Lsq", lane: 1 },
    { tile: "daily", size: "M", lane: 2 }, { tile: "store", size: "M", lane: 2 }, { tile: "packs", size: "L", lane: 2 }] },
];

/** A tile's shape in units. */
export function shapeOfTile(t: BoardTile): { w: number; h: number } {
  if (t.tile === "watch") { const s = WATCH_SHAPE[t.shape ?? (t.size === "L" ? "Lsq" : t.size)]; return { w: s.w, h: s.h }; }
  return t.size === "S" ? { w: 1, h: 1 } : t.size === "M" ? { w: 2, h: 1 } : { w: 2, h: 2 };
}

/** Place a board lane by lane (each lane two columns, first free spot row by
 * row, as layout C does): positions, each lane's height and the holes. */
export function placeLanes(board: BoardTile[]) {
  const lanes = [0, 1, 2].map((k) => {
    const taken: boolean[][] = [];
    const free = (x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (taken[j]?.[i]) return false; return true; };
    const placed: { t: BoardTile; x: number; y: number; w: number; h: number }[] = [];
    let rows = 0;
    for (const t of board.filter((b) => b.lane === k)) {
      const { w, h } = shapeOfTile(t);
      let at: { x: number; y: number } | null = null;
      for (let y = 0; !at; y++) for (let x = 0; x + w <= 2; x++) if (free(x, y, w, h)) { at = { x, y }; break; }
      for (let j = at.y; j < at.y + h; j++) { taken[j] ??= []; for (let i = at.x; i < at.x + w; i++) taken[j]![i] = true; }
      placed.push({ t, x: at.x + 2 * k, y: at.y, w, h });
      rows = Math.max(rows, at.y + h);
    }
    let holes = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < 2; i++) if (!taken[j]?.[i]) holes++;
    return { placed, rows, holes };
  });
  const rows = Math.max(...lanes.map((l) => l.rows));
  return { placed: lanes.flatMap((l) => l.placed), heights: lanes.map((l) => l.rows), inner: lanes.reduce((a, l) => a + l.holes, 0), rows, below: lanes.reduce((a, l) => a + 2 * (rows - l.rows), 0) };
}

/** The Ladder's and Watch live's own styles (shared with the Home since render 103). */
export const LADDER_CSS = `
/* Ladder (render 109, owner 2026-11-30: the tiers as levels). Earned tiers solid and lit, the agent's own brightest
   with a glow, the ones still to climb dimmed glass with a faint outline in their colour pulled toward the ink (so the
   edge reads on the glass in light and dark); thin gaps between, like rungs. */
.ladr { --halo: #fff; } :root[data-theme="dark"] .ladr { --halo: #161a40; }
.ladr .band.lit { fill: var(--tc); }
.ladr .band.cur { fill: var(--tc); stroke: color-mix(in srgb, var(--tc) 45%, #fff); stroke-width: 1.2; }
.ladr .band.glow { fill: none; stroke: var(--tc); stroke-width: 3; opacity: .45; filter: blur(2px); }
.ladr .band.dim { fill: color-mix(in srgb, var(--tc) 14%, transparent); stroke: color-mix(in srgb, var(--tc) 55%, var(--ink)); stroke-width: 1.2; }
.ladr .band.myth.lit, .ladr .band.myth.cur { fill: var(--tf); } .ladr .band.myth.glow { stroke: var(--tf); }
.ladr .band.myth.dim { fill: var(--tf); fill-opacity: .16; }
.ladr .emblem.lv.dim { opacity: .5; }
.ladr .tick { stroke-width: 1.2; stroke-linecap: round; } .ladr .tick.lit, .ladr .tick.cur { stroke: rgba(11,14,38,.45); } .ladr .tick.dim { stroke: color-mix(in srgb, var(--ink) 30%, transparent); }
.ladr .me .pr { fill: var(--halo); stroke: color-mix(in srgb, var(--ink) 85%, transparent); stroke-width: 2.4; } .ladr .me .pa { color: #e8ecff; }
.ladr .me.start .pr { fill: none; stroke-dasharray: 3 3; stroke-width: 2; } .ladr .me.start .pa { opacity: .55; }
.ladr .wk .ghost { fill: none; stroke: var(--ink); stroke-width: 1.6; stroke-dasharray: 2.5 2.5; opacity: .75; }
.ladr .wk .shaft { fill: none; stroke-width: 3; stroke-linecap: round; } .ladr .wk .shaft.halo { stroke: var(--halo); stroke-width: 6; opacity: .8; }
.ladr .wk.up .shaft:not(.halo) { stroke: var(--ok); } .ladr .wk.down .shaft:not(.halo) { stroke: var(--live); }
.ladr .wk.up .ah { fill: var(--ok); } .ladr .wk.down .ah { fill: var(--live); }
/* The arrowhead keeps a halo so it reads on any tier's colour (green on Platinum's teal, red on Bronze). */
.ladr .wk .ah { stroke: var(--halo); stroke-width: 2.4; stroke-linejoin: round; paint-order: stroke; }
.ladr .mel { font: 700 12.5px var(--sans); fill: var(--ink); } .ladr .lead { stroke: var(--muted); stroke-width: 1; fill: none; }
.ladr .oth circle { fill: var(--muted); stroke: var(--glass); stroke-width: 2; } .ladr .othl { font: 400 11.5px var(--sans); fill: var(--muted); }
.ld-emb { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; } .ld-emb .nx { font-size: 12.5px; color: var(--muted); font-weight: 700; }
.ld-emb .tcap { font: 700 14px/1.2 var(--sans); color: var(--ink); margin-top: 2px; }
${EMBLEM_CSS}
.ld-s { display: flex; gap: 14px; align-items: stretch; flex: 1; min-height: 0; } .ld-s .ld-n { gap: 6px; } .ld-s .nx { font-size: 13px; color: var(--muted); }
.ld-n { display: flex; flex-direction: column; gap: 4px; min-width: 0; justify-content: center; }
.tile[data-tile="ladder"] .plw { font-size: 13px; line-height: 1.3; color: var(--muted); }
/* Scoped to the Ladder: the Home's Match history has its own .rt (render 103: the sheet's rule had grown it 4 px). */
.tile[data-tile="ladder"] .rt { font: 700 30px/1 var(--sans); letter-spacing: -.02em; } .tile[data-tile="ladder"] .rt.sm { font-size: 22px; }
.tile[data-tile="ladder"] .tier { width: max-content; font: 700 12.5px var(--sans); padding: 2px 9px; border-radius: 999px; color: color-mix(in srgb, var(--tc) 40%, var(--ink)); background: color-mix(in srgb, var(--tc) 22%, transparent); }
.tile[data-tile="ladder"] .tier[data-tier="Mythic"] { color: var(--ink); background: ${prismCss("90deg", 26)}; }
.tile[data-tile="ladder"] .rk { font: 700 13px var(--sans); }
.ld-m { display: flex; flex-direction: column; gap: 6px; flex: 1; justify-content: space-between; }
.ld-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; } .ld-top > div:first-child { display: flex; flex-direction: column; gap: 4px; }
.ld-r { display: flex; flex-direction: column; align-items: flex-end; text-align: right; } .ld-r b { font-size: 22px; line-height: 1; }
.ld-r > span { display: flex; flex-direction: column; align-items: flex-end; }
/* The ladder's SVG scales with its box (the sheet draws it at the 1440 px unit; the Home's unit is 188-218 px). */
.ld-svg { display: flex; min-width: 0; min-height: 0; }
.ld-svg.v { flex: none; align-self: stretch; } .ld-svg.v svg { height: 100%; width: auto; max-height: 372px; }
.ld-svg.h svg { width: 100%; height: auto; }
/* M: the horizontal ladder takes the height left under the numbers, so a 188-191 px unit (1280 px) keeps it inside. */
.ld-m .ld-svg.h { flex: 1 1 0; min-height: 0; } .ld-m .ld-svg.h svg { height: 100%; max-height: 84px; }
/* L (render 112, owner 2026-12-01: "Ladder L uses its space"): the ladder takes the larger share with broad levels;
   the emblem side spreads top to foot (the rating, the emblem with its caption and next step centred in the room
   between, the place and the week, the button), so no band of empty glass is left under "This week". */
.ld-l { display: flex; gap: 10px; flex: 1; min-height: 0; } .ld-l .ld-n { justify-content: space-between; padding-top: 4px; gap: 6px; flex: 1 0 168px; min-height: 0; }
/* The emblem side keeps 168 px (its button on one line at a 188-191 px unit); the ladder takes the rest, up to its full
   height. The parts spread evenly top to foot (no auto margin pushing one big gap above the button). */
.ld-l .ld-n { container-type: size; } .tile .ld-l .ld-n > .foot { margin-top: 0; justify-content: center; } .ld-l .ld-svg.v { flex: 0 1 auto; min-width: 0; } .ld-l .ld-svg.v svg { max-width: 100%; }
/* The emblem grows into the height the column has (a taller L at a larger unit), never past its width. */
.ld-l .ld-emb { align-items: center; text-align: center; } .ld-l .ld-emb .temb { --px: max(calc(var(--unit, 218px) * .5), min(92cqw, calc(100cqh - 180px))); }
.ld-l .ld-n { align-items: center; text-align: center; } .ld-l .ld-n .kv { gap: 10px; }
.ld-k { display: flex; flex-direction: column; align-items: center; gap: 4px; }
`;
export const WATCH_CSS = `
/* Watch live. */
.tile[data-tile="watch"] .livebadge { margin-right: 2px; }
.w-img { flex: 1 1 auto; min-height: 0; border-radius: 14px; overflow: hidden; background: #0b0e26; display: grid; }
.w-img .arena { width: 100%; height: 100%; object-fit: contain; display: block; }
.w-s { position: relative; flex: 1; min-height: 0; border-radius: 14px; overflow: hidden; background: #0b0e26; }
.w-s .arena { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 55%; filter: saturate(1.1); }
.w-ov { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: space-between; padding: 7px 8px; background: linear-gradient(rgba(6,8,26,.82), rgba(6,8,26,.25) 40%, rgba(6,8,26,.25) 60%, rgba(6,8,26,.85)); color: #fff; }
.ws { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 6px; align-items: center; padding: 2px 7px; border-radius: 8px; background: rgba(6,8,26,.78); } .ws b { font-size: 12.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: color-mix(in srgb, var(--fc) 45%, #fff); }
.ws i { grid-column: 1; height: 4px; border-radius: 2px; background: linear-gradient(90deg, var(--fc) var(--hp), rgba(255,255,255,.18) 0); } .ws small { grid-row: 1 / 3; grid-column: 2; color: #fff; font: 700 15px var(--sans); }
.wt { align-self: center; font: 700 11px var(--sans); padding: 1px 8px; border-radius: 999px; background: rgba(6,8,26,.78); box-shadow: inset 0 0 0 1px rgba(255,255,255,.28); }
.tile[data-tile="watch"] .foot { justify-content: flex-end; } .tile[data-tile="watch"] .more { margin-right: auto; font-size: 12.5px; color: var(--muted); }
.tile[data-tile="watch"].s-S .foot .btn { width: 100%; }
`;

export const PAGER_CSS = `
/* The showcase and the shelf (render 106 on the Home): a pager of same-size things, shared by the Card showcase and
   (next) the Store's shelf. */
.pager { position: relative; flex: 1 1 auto; min-height: 0; overflow: hidden; border-radius: 12px; outline-offset: 2px; }
.pager .track { display: flex; height: 100%; transition: transform .45s cubic-bezier(.2,.7,.2,1); }
.pager .pgp { flex: 0 0 100%; min-width: 0; display: flex; gap: 8px; align-items: flex-start; justify-content: flex-start; }
.pager.lgrid .pgp { display: grid; grid-template-columns: repeat(3, var(--cw)); grid-auto-rows: calc(var(--cw) * 1.4); gap: 8px; align-content: start; }
/* The pager's controls sit in the gutter beside the things, never over them. */
.pctl { position: absolute; right: 0; bottom: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; }
.pz { width: 24px; height: 24px; border: 0; border-radius: 50%; display: grid; place-items: center; cursor: pointer; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); }
.pz .i-play { display: none; } .pz[aria-pressed="true"] .i-pause { display: none; } .pz[aria-pressed="true"] .i-play { display: block; }
.pnum { font: 700 11px var(--sans); color: var(--muted); }
@media (prefers-reduced-motion: reduce) { .pager .track { transition: none; } }
`;

export const COLLECTION_CSS = `
/* The Card showcase (render 106 on the Home; render 107 renamed, owner 2026-11-30): the showcase is the hero. One card width at every size, from the grid's
   unit: the card is as tall as S's box under its two-line header (unit - CARD_INSET), so M and L draw the same card. */
.cslot { width: var(--cw); flex: none; }
.cslot .cface { width: var(--cw); }
.tile[data-tile="collection"] { --cw: calc((var(--unit, ${SHEET_UNIT}px) - ${CARD_INSET}px) / 1.4); }
.cnt { font: 700 13px var(--sans); color: var(--ink); } .cnt small { font-weight: 400; }
.cl-wrap { position: relative; flex: 1; min-height: 0; display: flex; }
.cl-note { padding-right: 40px; }
.cslot { border-radius: calc(var(--cw) * .05); }
.cl-show { flex: 1 1 auto; min-height: 0; min-width: 0; display: flex; }
.cl-show .pager { min-width: 0; }
.cl-wrap .cl-show, .cl-wrap .pager { flex: 1; }
.tile[data-tile="collection"].s-S .pager .pgp { justify-content: center; }
/* M and L (render 106, the design review): the cards centred in the room left of the pager's control gutter, not
   hugging the left with an empty band on the right. Render 107: L shows six cards (owner 2026-11-30), no set ring. */
.tile[data-tile="collection"] { --pg-gut: 30px; }
.tile[data-tile="collection"]:is(.s-M, .s-L) .pager .pgp { justify-content: center; padding-right: var(--pg-gut); box-sizing: border-box; }
`;

export const PACKS_CSS = `
/* Packs (render 108 on the Home, from the approved sheet): the stack of sealed packs with the count on it is the hero.
   Its size comes from the grid's unit (--px is one pack's width), so it fills S, M and L at 191, 218 and 231 px alike. */
.tile[data-tile="packs"] { --u: var(--unit, ${SHEET_UNIT}px); }
.tile[data-tile="packs"].s-S { --px: calc((var(--u) - 104px) / 1.8); }
.tile[data-tile="packs"].s-M { --px: calc((var(--u) - 68px) / 1.8); }
.tile[data-tile="packs"].s-L { --px: calc(var(--u) * .62); }
/* L (render 114, owner 2026-12-01 point 4): no guarantees, so the stack takes their room: one pack .62 of the unit. */
/* The box holds the turned back packs' corners too (1.8: a pack is 1.6 tall, turned 10 degrees). */
.stack { position: relative; width: calc(var(--px) * 1.6); height: calc(var(--px) * 1.8); flex: none; display: block; text-decoration: none; cursor: pointer; }
.stack.none { cursor: default; }
.stack .spk { position: absolute; top: calc(var(--px) * .08); left: calc(var(--px) * .3); box-shadow: 0 8px 18px rgba(0,0,0,.4); transition: transform .2s ease; }
.stack .spk:nth-child(1) { transform: rotate(-10deg) translateX(-16%); } .stack .spk:nth-child(2) { transform: rotate(8deg) translateX(16%); }
.stack:hover .spk:last-of-type { transform: translateY(-4px); }
/* The count: white on a deep coral (5:1 and more; the brighter coral read 2.6:1). */
.stack .cnt2 { position: absolute; right: 0; bottom: 0; z-index: 5; min-width: calc(var(--px) * .62); padding: 2px 8px; text-align: center; border-radius: 12px; font: 700 calc(var(--px) * .32)/1.15 var(--sans); color: #fff; background: linear-gradient(135deg, #c4381b, #b3205a); box-shadow: 0 4px 12px rgba(179,32,90,.4), 0 0 0 2px var(--glass-edge); }
.stack.none .ghost { position: absolute; top: 8%; left: 19%; width: 62%; height: 80%; border-radius: 6px; border: 2px dashed var(--edge); }
.stack.none .cnt2 { background: #4f5576; box-shadow: none; }
.pk-s { flex: 1; display: grid; place-items: center; min-height: 0; }
.tile[data-tile="packs"].s-S .foot { justify-content: center; }
.pk-u { display: flex; gap: 16px; align-items: center; min-width: 0; }
.pk-m { flex: 1; display: flex; align-items: center; min-height: 0; } .pk-m .pk-u { flex: 1; }
/* M: the left back pack turns out past the stack's box by about 5 px; keep it inside the tile's padding. */
.pk-m .stack { margin-left: 6px; }
.pk-l { flex: 1; display: flex; flex-direction: column; gap: 10px; min-height: 0; justify-content: center; }
.pk-l .pk-u { flex-direction: column; align-items: stretch; gap: 8px; } .pk-l .stack { align-self: center; }
.pk-side { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1; }
.pk-m .pk-side .foot { margin-top: 6px; }
.tile a.btn { text-decoration: none; display: inline-flex; align-items: center; justify-content: center; }
.pk-n { margin: 0; min-width: 0; }
.tile[data-tile="packs"] .nm { font: 700 19px/1.2 var(--sans); letter-spacing: -.01em; display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tile[data-tile="packs"] .goes { font-size: 12.5px; line-height: 1.4; color: var(--muted); }
`;

export const AGENT_CSS = `
/* My agent (render 105 on the Home): the portrait in its state ring is the hero. Its size is a share of the grid's
   unit (--unit), so it fits the tile at 191, 218 and 231 px alike. The ring is still (owner 2026-11-29, call 5). */
.port { --tc: #8d94b8; --px: calc(var(--unit, 218px) * .36); position: relative; width: var(--px); height: var(--px); flex: none; display: grid; place-items: center; }
.port.live { --tc: var(--live); } .port.ok { --tc: var(--ok); } .port.warn { --tc: var(--warn); }
.port .pring { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(var(--tc), color-mix(in srgb, var(--tc) 35%, transparent), var(--tc)); -webkit-mask: radial-gradient(closest-side, transparent calc(100% - var(--px) * .05), #000 calc(100% - var(--px) * .045)); mask: radial-gradient(closest-side, transparent calc(100% - var(--px) * .05), #000 calc(100% - var(--px) * .045)); box-shadow: 0 0 calc(var(--px) * .12) color-mix(in srgb, var(--tc) 45%, transparent); }
.port .pimg { width: 78%; height: 78%; border-radius: 50%; overflow: hidden; display: grid; place-items: center; background: radial-gradient(circle at 50% 35%, #2a2f6e, #0b0e26); box-shadow: inset 0 0 0 2px rgba(255,255,255,.1); }
.port .pimg svg { width: 74%; height: 74%; }
.port .plive { position: absolute; bottom: -4%; left: 50%; transform: translateX(-50%); font: 700 11px var(--sans); color: #fff; background: #c81e45; padding: 1px 8px; border-radius: 999px; box-shadow: 0 0 0 2px var(--glass-edge, #fff); }
.tile[data-tile="agent"] .ag-nm { margin: 0; min-width: 0; }
.tile[data-tile="agent"] .ag-nm .big { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; font: 700 20px/1.1 var(--sans); letter-spacing: -.01em; }
.tile[data-tile="agent"] .ag-nm .big.long { font-size: 16px; }
.tile[data-tile="agent"] .ag-st { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.tile[data-tile="agent"] .pill2, .ap .pill2 { display: inline-flex; width: max-content; max-width: 100%; align-items: center; gap: 6px; font: 700 12px var(--sans); padding: 1px 9px; border-radius: 999px; white-space: nowrap; }
.tile[data-tile="agent"] .pill2::before, .ap .pill2::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; flex: none; }
.tile[data-tile="agent"] .pill2.live, .ap .pill2.live { color: color-mix(in srgb, var(--live) 45%, var(--ink)); background: color-mix(in srgb, var(--live) 14%, transparent); }
.tile[data-tile="agent"] .pill2.ok, .ap .pill2.ok { color: color-mix(in srgb, var(--ok) 45%, var(--ink)); background: color-mix(in srgb, var(--ok) 14%, transparent); }
.tile[data-tile="agent"] .pill2.warn, .ap .pill2.warn { color: color-mix(in srgb, var(--warn) 45%, var(--ink)); background: color-mix(in srgb, var(--warn) 16%, transparent); }
.tile[data-tile="agent"] .pill2.off, .ap .pill2.off { color: var(--muted); background: var(--soft); }
.tile[data-tile="agent"] .why { line-height: 1.3; }
.tile[data-tile="agent"] .ag-ps { min-width: 0; } .tile[data-tile="agent"] .ag-ps .sn { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tile[data-tile="agent"] .chg { flex: none; font-size: 12px; font-weight: 700; color: color-mix(in srgb, var(--accent) 62%, var(--ink)); text-decoration: none; cursor: pointer; }
.tile[data-tile="agent"] .chg:hover { text-decoration: underline; }
/* S: the portrait beside the name, then the state and the style, centred; the button under them. */
.ag-s { display: flex; flex-direction: column; align-items: center; gap: 5px; text-align: center; min-width: 0; flex: 1; min-height: 0; justify-content: center; }
.ag-s .ag-row { display: flex; align-items: center; gap: 8px; min-width: 0; max-width: 100%; }
.ag-s .port { --px: calc(var(--unit, 218px) * .25); }
.ag-s .ag-nm { min-width: 0; text-align: left; }
.ag-s .ag-nm .big { font-size: 15px; -webkit-line-clamp: 2; line-height: 1.12; } .ag-s .ag-nm .big.long { font-size: 13.5px; }
.ag-s .ag-st { align-items: center; } .ag-s .pill2 { font-size: 11.5px; padding: 0 8px; }
.ag-s .ag-ps { justify-content: center; font-size: 12.5px; gap: 5px; max-width: 100%; } .tile[data-tile="agent"] .ag-s .ag-ps span { min-width: 0; font-size: 12px; }
.tile[data-tile="agent"].s-S .foot { justify-content: center; margin-top: 0; }
/* Start's play time (owner 2026-11-30, call 4): a small line under Start shows the choice (until today's rewards are
   done, by default) and changes it; Start itself starts at once. A native select: one tap, the system's list on a phone. */
/* S: the line under Start, the tile 3 px tighter and the portrait smaller to make its room at a 191 px unit. M and L:
   the line beside Start (under the state), so L's six cards keep their two-line tags. */
.tile[data-tile="agent"] .foot:has(.ptl) { flex-wrap: nowrap; align-items: center; gap: 6px; }
.tile[data-tile="agent"] .foot:has(.ptl) .btn { flex: none; }
.tile[data-tile="agent"].s-S .foot:has(.ptl) { flex-direction: column; gap: 0; }
.tile[data-tile="agent"].s-S:has(.ptl) .ag-s { gap: 3px; } .tile[data-tile="agent"].s-S:has(.ptl) .ag-s .port { --px: calc(var(--unit, 218px) * .22); }
.tile[data-tile="agent"].s-S .ptl select { min-height: 22px; padding: 0 14px 0 2px; font-size: 11.5px; background-position: calc(100% - 7px) 55%, calc(100% - 3px) 55%; }
.tile[data-tile="agent"] .ptl, .ap .ptl { display: inline-flex; align-items: center; min-width: 0; max-width: 100%; position: relative; }
.tile[data-tile="agent"] .ptl select, .ap .ptl select { appearance: none; -webkit-appearance: none; max-width: 100%; min-height: 24px; margin: 0; padding: 2px 18px 2px 4px; border: 0; border-radius: 8px; background: transparent; font: 400 12px var(--sans); color: var(--muted); text-overflow: ellipsis; white-space: nowrap; overflow: hidden; cursor: pointer;
  background-image: linear-gradient(45deg, transparent 50%, currentColor 50%), linear-gradient(135deg, currentColor 50%, transparent 50%); background-position: calc(100% - 9px) 55%, calc(100% - 5px) 55%; background-size: 4px 4px; background-repeat: no-repeat; }
.tile[data-tile="agent"] .ptl select:hover, .ap .ptl select:hover { color: var(--ink); background-color: var(--soft); }
.tile[data-tile="agent"] .ptl select:focus-visible, .ap .ptl select:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
.tile[data-tile="agent"] .ptl option { color: #111; background: #fff; }
.tile[data-tile="agent"].s-S .foot .btn { padding: 5px 14px; }
/* M: the portrait as tall as the tile allows, the name, state, style and buttons beside it. */
.ag-m, .ag-top { display: flex; gap: 14px; align-items: center; min-width: 0; }
.ag-m { flex: 1; min-height: 0; } .ag-m .port { --px: calc(var(--unit, 218px) * .6); }
.ag-side { display: flex; flex-direction: column; gap: 4px; min-width: 0; flex: 1; }
.ag-side .foot { margin-top: 2px; }
.tile[data-tile="agent"] .ag-m .why { font-size: 12px; }
.tile[data-tile="agent"] .ag-l .ag-st .why { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.tile[data-tile="agent"] .ag-side .kv span { min-width: 64px; }
/* L: the portrait with the state, today and the buttons beside it; under them the six play styles as cards. */
.ag-l { display: flex; flex-direction: column; gap: 8px; flex: 1; min-height: 0; } .ag-l .port { --px: calc(var(--unit, 218px) * .56); }
.ag-ps-l { display: flex; flex-direction: column; gap: 5px; flex: 1; min-height: 0; }
.styles-h { display: flex; flex-wrap: wrap; gap: 0 8px; align-items: baseline; margin: 0; } .styles-h b { font-size: 13px; }
.tile[data-tile="agent"] .styles-h .subt { font-size: 12px; color: var(--muted); }
.tile[data-tile="agent"] .styles-h small { flex-basis: 100%; font-size: 12px; line-height: 1.3; }
.stys { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); gap: 6px; flex: 1; min-height: 0; }
.stys li { display: flex; min-width: 0; min-height: 0; }
/* Each card: a link to Agent with its style ready to confirm. The current one: a tick, an accent edge, "Current" and
   its icon filled; the others read as tappable (a pointer, a hover that lifts, a press that sinks). .hov and .prs
   draw the same two looks for the states sheet and its contrast check. */
.tile[data-tile="agent"] .choice { position: relative; flex: 1; display: grid; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: auto auto minmax(0, 1fr); column-gap: 6px; align-content: start; padding: 6px 7px; border-radius: 12px; min-width: 0; color: var(--ink); text-decoration: none; cursor: pointer;
  background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); transition: background-color .12s, box-shadow .12s, transform .12s; -webkit-tap-highlight-color: transparent; }
.tile[data-tile="agent"] .choice .si { grid-row: 1 / 3; width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; color: color-mix(in srgb, var(--accent) 70%, var(--ink)); background: color-mix(in srgb, var(--accent) 12%, transparent); }
.tile[data-tile="agent"] .choice b { grid-column: 2; grid-row: 1 / 3; align-self: center; font-size: 13px; line-height: 1.15; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tile[data-tile="agent"] .choice .ct { grid-column: 1 / -1; margin-top: 3px; font-size: 11.5px; line-height: 1.2; color: var(--muted); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.tile[data-tile="agent"] .choice .cur { display: none; }
.tile[data-tile="agent"] .choice.on { background: color-mix(in srgb, var(--accent) 14%, var(--soft)); box-shadow: inset 0 0 0 2px var(--accent); cursor: default; }
.tile[data-tile="agent"] .choice.on .si { color: #fff; background: var(--accent); }
.tile[data-tile="agent"] .choice.on b { grid-row: 1; align-self: end; }
.tile[data-tile="agent"] .choice.on .cur { display: inline-flex; grid-column: 2; grid-row: 2; align-items: center; gap: 3px; font: 700 11px var(--sans); font-style: normal; color: color-mix(in srgb, var(--accent) 40%, var(--ink)); }
.tile[data-tile="agent"] .choice.on .tick { display: inline-grid; place-items: center; width: 13px; height: 13px; border-radius: 50%; background: var(--accent); color: #fff; } .tile[data-tile="agent"] .choice .tick svg { width: 9px; height: 9px; }
.tile[data-tile="agent"] .choice:not(.on):is(:hover, .hov) { background: color-mix(in srgb, var(--accent) 9%, var(--soft)); box-shadow: 0 3px 10px rgba(30,30,90,.14), inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 55%, transparent); transform: translateY(-1px); }
.tile[data-tile="agent"] .choice:not(.on):is(:active, .prs) { background: color-mix(in srgb, var(--accent) 20%, var(--soft)); box-shadow: inset 0 1px 3px rgba(30,30,90,.22), inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 70%, transparent); transform: translateY(0) scale(.98); }
.tile[data-tile="agent"] .choice:is(.on, :hover, .hov, :active, .prs) .ct { color: color-mix(in srgb, var(--muted) 55%, var(--ink)); }
.tile[data-tile="agent"] .choice:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
@media (prefers-reduced-motion: reduce) { .tile[data-tile="agent"] .choice { transition: none; } .tile[data-tile="agent"] .choice:not(.on):is(:hover, .hov, :active, .prs) { transform: none; } }
`;

export const HISTORY_CSS = `
/* Match history (render 104 on the Home): the last result as a banner in its colour, the ones before as chips. */
.banner { --bc: #5a6080; position: relative; display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border-radius: 14px; color: #fff; min-width: 0;
  background: linear-gradient(135deg, var(--bc), color-mix(in srgb, var(--bc) 62%, #0b0e26)); box-shadow: inset 0 1px 0 rgba(255,255,255,.2); overflow: hidden; }
.banner.win { --bc: #12804a; } .banner.loss { --bc: #b0213f; } .banner.void { --bc: #555b78; } .banner.draw { --bc: #6b5fb0; }
.banner.none { --bc: transparent; color: var(--ink); background: var(--soft); border: 1.5px dashed var(--edge); box-shadow: none; }
.tile .tb .banner.none small { color: var(--muted); white-space: normal; }
.banner .bw { font: 700 28px/1.05 var(--sans); letter-spacing: -.01em; }
.tile .tb .banner small { color: #fff; font-size: 12px; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.banner.big { align-items: center; text-align: center; padding: 12px 14px; } .banner.big .bw { font-size: 36px; }
.banner .vs { display: flex; align-items: center; gap: 8px; margin-bottom: 3px; } .banner .vs i { font: 700 12px var(--sans); font-style: normal; }
.banner .av { width: var(--px); height: var(--px); border-radius: 50%; overflow: hidden; display: grid; place-items: center; flex: none; background: #0b0e26; box-shadow: 0 0 0 2px rgba(255,255,255,.55); } .banner .av svg { width: 76%; height: 76%; }
.tile[data-tile="history"].s-S .banner { flex: 1 1 auto; min-height: 0; justify-content: center; }
.hi-m { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 14px; flex: 1; min-height: 0; }
.hi-m .banner { justify-content: center; }
.hi-side { display: flex; flex-direction: column; gap: 8px; min-width: 0; min-height: 0; }
.hi-l { display: flex; flex-direction: column; gap: 10px; flex: 1; min-height: 0; } .hi-l .banner { flex: 1 1 auto; min-height: 0; justify-content: center; }
.hi-s.new { display: flex; flex-direction: column; gap: 8px; flex: 1; min-height: 0; } .hi-s.new .banner { flex: 1 0 auto; justify-content: center; }
/* Render 107 (the design review, phone): a new player's S word was 28 px over three lines, the largest type on the
   phone's Home, outweighing My agent's Start (the loop's first step). It is a status, not a result: 20 px, two lines. */
.hi-s.new .banner .bw { font-size: 20px; line-height: 1.15; }
/* S keeps the word alone on screen (the button under it says what to do); the line stays for screen readers. */
.tile .tb .hi-s.new .banner small { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; } .hi-m.new .banner .bw { font-size: 24px; }
.hi-l.new .banner { flex: 1 0 auto; }
.strip { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.chips { display: grid; grid-template-columns: repeat(5, 26px); gap: 5px; } .chips.l { grid-template-columns: repeat(10, minmax(0, 1fr)); }
.chips i { display: grid; place-items: center; height: 26px; border-radius: 7px; font: 700 12px var(--sans); font-style: normal; color: #fff; background: #474c66; }
.chips i.win { background: #0f6a3c; } .chips i.loss { background: #9a1f37; } .chips i.draw { background: #5a4fa0; }
.chips.ghost i { background: transparent; border: 1.5px dashed var(--line); }
.chips.ghost.l { grid-template-columns: repeat(10, minmax(0, 1fr)); }
`;
export const DAILY_CSS = `
/* Earned today (render 104 on the Home): the ring of the day's pay is the hero. */
.pring2 { position: relative; width: var(--px); height: var(--px); flex: none; display: grid; place-items: center; }
.pring2 svg { position: absolute; inset: 0; } .pring2 circle { fill: none; stroke-linecap: butt; }
.pring2 .got { stroke: #1fa86a; } .pring2 .next { stroke: color-mix(in srgb, #1fa86a 45%, transparent); filter: drop-shadow(0 0 4px #22c58b); } .pring2 .todo { stroke: color-mix(in srgb, var(--ink) 13%, transparent); }
.pr-in { display: flex; flex-direction: column; align-items: center; line-height: 1; } .pr-in b { font: 700 calc(var(--px) * .27)/1 var(--sans); letter-spacing: -.02em; } .pr-in small { margin-top: 3px; font-size: 11.5px; }
.pr-in .nx { font-weight: 700; color: color-mix(in srgb, var(--ok) 50%, var(--ink)); }
.dy-s { flex: 1; display: grid; place-items: center; min-height: 0; }
.tile[data-tile="daily"].s-S .foot { justify-content: center; } .tile[data-tile="daily"] .claimed { font-size: 12.5px; }
.dy-m { display: flex; gap: 16px; align-items: center; flex: 1; min-height: 0; }
.dy-l { display: flex; flex-direction: column; justify-content: center; gap: 10px; flex: 1; min-height: 0; }
.dy-top { display: flex; gap: 16px; align-items: center; }
.dy-side { display: flex; flex-direction: column; gap: 5px; min-width: 0; flex: 1; }
.tile[data-tile="daily"] .kv span { min-width: 70px; }
.tile[data-tile="daily"] .pill2 { display: inline-flex; width: max-content; align-items: center; gap: 6px; font: 700 12px var(--sans); padding: 1px 9px; border-radius: 999px; color: color-mix(in srgb, var(--ok) 45%, var(--ink)); background: color-mix(in srgb, var(--ok) 14%, transparent); }
.tile[data-tile="daily"] .pill2::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.tile[data-tile="daily"] .done { font-weight: 400; color: var(--muted); }
.dy-paid { display: flex; flex-direction: column; gap: 4px; min-height: 0; } .dy-paid .lab { font-size: 12px; color: var(--muted); font-weight: 700; }
.wins { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px 14px; font-size: 12.5px; }
.wins li { display: flex; gap: 6px; align-items: baseline; min-width: 0; } .wins li span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .wins li b { margin-left: auto; color: color-mix(in srgb, var(--ok) 50%, var(--ink)); }
.wins li.un, .wins li.ls { color: var(--muted); } .wins li.un { grid-column: span 2; }
`;

const SHEET_CSS = `
main { max-width: 1500px; }
.sheet-intro { max-width: 900px; font-size: 15px; line-height: 1.5; }
.sheet-intro li { margin: 3px 0; }
.ctl { position: sticky; top: 0; z-index: 20; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 26px; font: 700 13px var(--sans); background: var(--glass); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-bottom: 1px solid var(--glass-edge); }
.ctl button { border: 0; border-radius: 9px; padding: 5px 12px; font: 700 13px var(--sans); cursor: pointer; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); }
.ctl button[aria-pressed="true"] { background: var(--accent); color: #fff; box-shadow: none; }
.ctl a { color: var(--accent); font-weight: 700; }
section.tsec { margin: 34px 0 10px; }
section.tsec > h2 { font: 700 22px/1.2 var(--sans); margin: 0 0 4px; }
.tnote { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px 22px; max-width: 1300px; margin: 6px 0 12px; font-size: 13.5px; line-height: 1.45; }
.tnote p { margin: 0; } .tnote b { display: block; font-size: 11.5px; color: var(--muted); }
.who { font: 700 13px var(--sans); color: var(--muted); margin: 14px 0 6px; }
.scroll { overflow-x: auto; padding-bottom: 6px; }
.sgrid { --u: ${SHEET_UNIT}px; --g: ${SHEET_GAP}px; display: grid; grid-template-columns: repeat(var(--cols, 5), var(--u)); grid-auto-rows: var(--u); gap: var(--g); }
.sgrid > .tile { min-height: 0; height: 100%; margin: 0; }
.sgrid .s-S { grid-column: span 1; grid-row: span 1; } .sgrid .s-M { grid-column: span 2; grid-row: span 1; } .sgrid .s-L { grid-column: span 2; grid-row: span 2; }
.sgrid .tile[data-shape] { grid-column: span var(--uw); grid-row: span var(--uh); }
.sgrid .hole { border-radius: 24px; border: 1.5px dashed color-mix(in srgb, var(--live) 55%, transparent); background: color-mix(in srgb, var(--live) 6%, transparent); display: grid; place-items: center; font: 700 12px var(--sans); color: var(--muted); }
/* The tile, as the sheet draws it. */
.tile.ts { padding: 12px 14px; gap: 6px; border-radius: 22px; }
.tile.ts header { gap: 6px; min-height: 26px; }
.tile.ts h3 { font-size: 14.5px; }
.tile.ts .tb { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 6px; position: relative; }
.tile.ts .foot { display: flex; gap: 8px; align-items: center; margin-top: auto; flex-wrap: wrap; }
.tile.ts .btn { padding: 6px 13px; font-size: 13px; border-radius: 10px; }
.tile.ts .btn.sm { padding: 3px 10px; font-size: 12px; }
.nm { font: 700 15px/1.2 var(--sans); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nm.big2 { font-size: 19px; letter-spacing: -.01em; }
.why { margin: 0; font-size: 12.5px; line-height: 1.45; color: var(--muted); }
.kv { margin: 0; display: flex; gap: 8px; align-items: baseline; font-size: 13px; } .kv span { color: var(--muted); font-size: 12px; min-width: 64px; } .kv b { font-weight: 700; }
small { font-size: 12px; color: var(--muted); }
.pill2 { display: inline-flex; width: max-content; align-items: center; gap: 6px; font: 700 12px var(--sans); padding: 2px 9px; border-radius: 999px; }
.pill2::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.pill2.live { color: color-mix(in srgb, var(--live) 50%, var(--ink)); background: color-mix(in srgb, var(--live) 14%, transparent); }
.pill2.ok { color: color-mix(in srgb, var(--ok) 50%, var(--ink)); background: color-mix(in srgb, var(--ok) 14%, transparent); }
.pill2.warn { color: color-mix(in srgb, var(--warn) 50%, var(--ink)); background: color-mix(in srgb, var(--warn) 16%, transparent); }
.pill2.off { color: var(--muted); background: var(--soft); }
.livebadge { font: 700 11px var(--sans); color: #fff; background: #c81e45; padding: 2px 8px; border-radius: 999px; }
${PAGER_CSS}
${COLLECTION_CSS}
${LADDER_CSS}
${AGENT_CSS}
${HISTORY_CSS}
${WATCH_CSS}
${DAILY_CSS}
/* Store: the pack art large with its price. */
.pa1, .pa10 { position: relative; display: grid; place-items: center; width: ${PACK_PX + 10}px; height: ${Math.round(PACK_PX * 1.6) + 4}px; flex: none; border-radius: 12px;
  background: radial-gradient(ellipse 80% 70% at 50% 60%, rgba(139,92,255,.45), transparent 70%), linear-gradient(180deg, #0b0f2a, #161a44); }
.pa10 > * { position: absolute; } .pa10 > :nth-child(1) { transform: rotate(-9deg) translateX(-8px) scale(.8); } .pa10 > :nth-child(2) { transform: rotate(9deg) translateX(8px) scale(.8); } .pa10 > :nth-child(3) { transform: scale(.84); }
.pa10 b { right: 2px; bottom: 2px; z-index: 3; font-size: 12px; padding: 1px 6px; border-radius: 7px; background: #0b0f2a; color: #fff; box-shadow: inset 0 0 0 1px rgba(255,255,255,.3); }
.price { display: inline-flex; width: max-content; align-items: center; gap: 4px; font: 700 13px var(--sans); } .price.big { font-size: 22px; letter-spacing: -.01em; }
.need { font-size: 12px; color: var(--muted); }
.st-s, .st-m { display: flex; gap: 12px; align-items: center; flex: 1; min-height: 0; }
.st-side { display: flex; flex-direction: column; gap: 5px; min-width: 0; flex: 1; }
.st-l-top { display: flex; flex-direction: column; }
.shc { margin: 0; flex: 0 0 calc((100% - 16px) / 3); display: flex; flex-direction: column; align-items: center; gap: 3px; text-align: center; min-width: 0; }
.shc figcaption { display: flex; flex-direction: column; line-height: 1.2; } .shc figcaption b { font-size: 13px; }
.tile[data-tile="store"] .pager { flex: 0 0 auto; height: 214px; } .st-more { display: flex; flex-direction: column; gap: 4px; } .tile[data-tile="store"].s-L .st-m { flex: 0 0 auto; }
${PACKS_CSS}
/* The board previews (Watch live placements): the 1440 px board, scaled. */
.boards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 26px; }
.bprev h3 { font: 700 15px var(--sans); margin: 0 0 2px; } .bprev p { margin: 0 0 8px; font-size: 13px; color: var(--muted); }
.bprev .meas { font: 700 12.5px var(--sans); color: var(--ink); margin: 0 0 8px; }
.bprev.rec { padding: 10px; border-radius: 18px; box-shadow: inset 0 0 0 2px var(--accent); }
.bwrap { zoom: .4; } .bwrap .sgrid { --cols: 6; }
@media (max-width: 900px) { .tnote, .boards { grid-template-columns: minmax(0, 1fr); } .bprev { overflow-x: auto; min-width: 0; } .ctl { padding: 8px 14px; } }
@media (prefers-reduced-motion: reduce) { .pager .track { transition: none; } .sty:hover { transform: none; } }
`;

/** The pagers and the card faces, shared by the sheet and the Home (render 106): window.S1_PAGER.faces(root, cardsOf)
 * fills every empty .cface[data-i] under root from its list (cardsOf(el), the card objects faceCards makes) with the
 * site's face bundle (window.SITE_FACE); .init(root) starts every pager under root. A pager waits AUTO_DWELL_MS a page,
 * stops on hover, focus and touch, has a pause button, pages by wheel, swipe and the arrow keys, and never moves by
 * itself under reduced motion. The Home redraws its board, so a pager whose element has left the page stops. */
export const PAGER_JS = String.raw`
window.S1_PAGER = (function () {
  var DWELL = ${AUTO_DWELL_MS};
  function faces(root, cardsOf) {
    var F = window.SITE_FACE;
    root.querySelectorAll('.cface[data-i]').forEach(function (el) {
      if (el.dataset.drawn) return;
      var list = cardsOf(el) || [];
      var c = list[+el.getAttribute('data-i')];
      if (c && F) { el.innerHTML = F.packFaceHtml(c, { settled: true }, 'S0'); el.dataset.drawn = '1'; }
      el.setAttribute('data-finish', c ? c.finish : '');
    });
  }
  function init(root) {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.querySelectorAll('.pager').forEach(function (p) {
      if (p.dataset.ready) return;
      p.dataset.ready = '1';
      var n = +p.dataset.pages, i = 0, held = false, paused = reduce, timer = null;
      var track = p.querySelector('.track'), pz = p.querySelector('.pz'), num = p.querySelector('.pnum');
      p.dataset.page = '0'; p.dataset.auto = paused ? 'off' : 'on';
      function go(k) {
        i = ((k % n) + n) % n; p.dataset.page = String(i);
        track.style.transform = 'translateX(' + (-100 * i) + '%)';
        track.querySelectorAll('.pgp').forEach(function (g, j) { g.setAttribute('aria-hidden', j === i ? 'false' : 'true'); if (j === i) g.removeAttribute('inert'); else g.setAttribute('inert', ''); });
        if (num) num.textContent = (i + 1) + '/' + n;
      }
      function tick() { clearTimeout(timer); if (n > 1 && !paused && !held) timer = setTimeout(function () { if (!p.isConnected) return; go(i + 1); tick(); }, DWELL); }
      if (n < 2 || p.closest('.bwrap')) return; // a board preview is a still of the layout: it never pages
      track.querySelectorAll('.pgp').forEach(function (g, j) { if (j) g.setAttribute('inert', ''); });
      pz.addEventListener('click', function () { paused = !paused; pz.setAttribute('aria-pressed', String(paused)); pz.setAttribute('aria-label', paused ? 'Play' : 'Pause'); p.dataset.auto = paused ? 'off' : 'on'; tick(); });
      function hold(on) { held = on; p.dataset.held = on ? '1' : ''; if (on) clearTimeout(timer); else tick(); }
      p.addEventListener('pointerenter', function () { hold(true); });
      p.addEventListener('pointerleave', function () { hold(false); });
      p.addEventListener('focusin', function () { hold(true); });
      p.addEventListener('focusout', function () { hold(false); });
      p.addEventListener('touchstart', function () { hold(true); }, { passive: true });
      var acc = 0, last = 0;
      p.addEventListener('wheel', function (e) {
        var dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
        if (!dx) return; e.preventDefault();
        var now = Date.now(); if (now - last > 400) acc = 0; acc += dx;
        if (Math.abs(acc) > 40 && now - last > 350) { go(i + (acc > 0 ? 1 : -1)); acc = 0; last = now; }
      }, { passive: false });
      var sx = null;
      p.addEventListener('pointerdown', function (e) { sx = e.clientX; });
      p.addEventListener('pointerup', function (e) { if (sx !== null && Math.abs(e.clientX - sx) > 30) go(i + (e.clientX < sx ? 1 : -1)); sx = null; });
      p.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { go(i + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { go(i - 1); e.preventDefault(); } });
      tick();
    });
  }
  return { faces: faces, init: init };
})();
`;

/** The page's script: the card faces, the pagers, the theme. */
const SHEET_JS = String.raw`
(function () {
  var D = window.__SHEET;
  S1_PAGER.faces(document, function (el) { return D.cards[el.closest('[data-owner]').getAttribute('data-owner')]; });
  S1_PAGER.init(document);
  var root = document.documentElement;
  var q = new URLSearchParams(location.search);
  function theme(t) { root.setAttribute('data-theme', t); document.querySelectorAll('[data-theme-btn]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-btn') === t)); }); }
  document.querySelectorAll('[data-theme-btn]').forEach(function (b) { b.addEventListener('click', function () { theme(b.getAttribute('data-theme-btn')); }); });
  theme(q.get('theme') === 'dark' ? 'dark' : 'light');
  if (q.has('still')) document.querySelector('.ctl').style.position = 'static';
  window.__sheetReady = true;
})();
`;

export function tileSheetPage(data: HomeData, stills: Record<string, string>): string {
  const art = homeArt();
  const owners = [["nova", "Nova, weeks in (23 matches, 49 of 124 cards, 11 packs waiting, 449 credits)"], ["wren", "Wren, just signed up (no match yet, 20 starter cards, 3 packs waiting, 0 credits)"]] as const;
  const cards: Record<string, unknown> = {};
  for (const [id] of owners) cards[id] = faceCards(showcaseCards(data.owners[id]!));
  const place: Record<Size, string> = { S: "1 / 1 / 2 / 2", M: "1 / 2 / 2 / 4", L: "1 / 4 / 3 / 6" };
  const tileRow = (tile: SheetTile, owner: string) => {
    const d = data.owners[owner]!;
    if (tile === "watch") {
      // S, M and the recommended L (2x2) on the row; the tall L is drawn on the boards below.
      const s = watchTile("S", d, stills).replace('style="--uw', `style="grid-area:1 / 1 / 2 / 2;--uw`);
      const m = watchTile("M", d, stills).replace('style="--uw', `style="grid-area:1 / 2 / 3 / 3;--uw`);
      const l = watchTile("Lsq", d, stills).replace('style="--uw', `style="grid-area:1 / 3 / 3 / 5;--uw`);
      return `<div class="sgrid" style="--cols:4" data-owner="${owner}">${s}${m}${l}</div>`;
    }
    return `<div class="sgrid" style="--cols:5" data-owner="${owner}">${(["S", "M", "L"] as Size[]).map((s) => tileHtml(tile, s, d, stills).replace("<article ", `<article style="grid-area:${place[s]}" `)).join("")}</div>`;
  };
  const sections = SHEET_TILES.map((t) => {
    const n = TILE_NOTES[t];
    return `<section class="tsec" id="t-${t}" data-sheet-tile="${t}"><h2>${esc(TILE_NAME[t])}</h2>` +
      `<div class="tnote"><p><b>One job</b>${esc(n.job)}</p><p><b>The hero</b>${esc(n.hero)}</p><p><b>What moves off the tile</b>${esc(n.moved)}</p></div>` +
      owners.map(([id, who]) => `<p class="who">${esc(who)}</p><div class="scroll">${tileRow(t, id)}</div>`).join("") + `</section>`;
  }).join("");
  const nova = data.owners.nova!;
  const boards = PLACEMENTS.map((p) => {
    const lay = placeLanes(p.board);
    const tiles = lay.placed.map((q) => {
      const html = q.t.tile === "watch" ? watchTile(q.t.shape!, nova, stills) : tileHtml(q.t.tile, q.t.size, nova, stills);
      const area = `grid-area:${q.y + 1} / ${q.x + 1} / ${q.y + q.h + 1} / ${q.x + q.w + 1}`;
      return html.includes('style="--uw') ? html.replace('style="--uw', `style="${area};--uw`) : html.replace("<article ", `<article style="${area}" `);
    }).join("");
    // Holes inside a lane (above its last tile) drawn as dashed cells.
    const holes: string[] = [];
    for (let k = 0; k < 3; k++) {
      const mine = lay.placed.filter((q) => q.x >= 2 * k && q.x < 2 * k + 2);
      const rows = lay.heights[k]!;
      for (let y = 0; y < rows; y++) for (let x = 2 * k; x < 2 * k + 2; x++) if (!mine.some((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h)) holes.push(`<div class="hole" style="grid-area:${y + 1} / ${x + 1} / ${y + 2} / ${x + 2}">empty</div>`);
    }
    const meas = `Column heights ${lay.heights.join(" / ")} rows · ${lay.inner} empty cell${lay.inner === 1 ? "" : "s"} inside a column · ${lay.below} empty under the shorter columns`;
    return `<div class="bprev${p.id === "p4" ? " rec" : ""}" data-placement="${p.id}" data-heights="${lay.heights.join(",")}" data-inner="${lay.inner}" data-below="${lay.below}"><h3>${esc(p.title)}</h3><p>${esc(p.note)}</p><p class="meas">${esc(meas)}</p><div class="bwrap"><div class="sgrid" data-owner="nova" style="--cols:6">${holes.join("")}${tiles}</div></div></div>`;
  }).join("");
  return `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Season 1 tile sheet</title>
<style>
${bCss(art)}
${FACE_CSS}
${packCss()}
${SHEET_CSS}
</style></head><body>
<div class="ctl" role="toolbar" aria-label="Sheet controls"><span>Theme</span><button type="button" data-theme-btn="light" aria-pressed="true">Light</button><button type="button" data-theme-btn="dark" aria-pressed="false">Dark</button>
<span style="margin-left:12px">Tiles:</span>${SHEET_TILES.map((t) => `<a href="#t-${t}">${esc(TILE_NAME[t])}</a>`).join(" ")} <a href="#boards">Watch live placements</a></div>
<main id="main">
<div class="top"><div><h1>Season 1 Home: the tile sheet</h1></div></div>
<div class="sheet-intro"><p>A design sheet, not the Home: nothing on it is built into <code>home.html</code>. Render session 101, the owner's 2026-11-29 entry "every tile gets serious thought", step (b). Every board tile of layout C at S, M and L on the 1440 px grid (unit ${SHEET_UNIT} px), for the two owners in the Season 0 snapshot. Mark it up; the approved tiles are built two or three at a time.</p>
<ul><li><b>One job, one hero.</b> Each tile's facts support its picture; what doesn't serve the job moves to the page behind the arrow (named under each tile).</li>
<li><b>The showcase rule.</b> Card showcase: 1 at S, 3 at M, 6 at L, every card ${cardW(SHEET_UNIT)} px wide at all three; more page through. The Store's shelf the same, its packs one size.</li>
<li><b>Moving by itself.</b> A row that pages by itself waits ${AUTO_DWELL_MS / 1000} s a page, stops on hover, focus or touch, has a pause button, and never moves under reduced motion. Nothing else on the sheet moves.</li>
<li><b>Watch live</b> is the real 3D arena (stills from its tile mode, of a captured replay: its names are that replay's, not the live match's). Its placement, render 100's call 1, is drawn as four whole boards at the end.</li></ul></div>
${sections}
<section class="tsec" id="boards"><h2>Watch live: where it goes (render 100, call 1)</h2><div class="boards">${boards}</div></section>
</main>
${art.defs}
<script>window.__SHEET = ${JSON.stringify({ cards }).replace(/</g, "\\u003c")};</script>
<script src="card-face.js"></script>
<script>${PAGER_JS}</script>
<script>${SHEET_JS}</script>
</body></html>`;
}
