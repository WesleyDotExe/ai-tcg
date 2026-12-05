// The Season 1 Home tiles drawn from real answers (render session 83; owner
// 2026-11-22, plan item 18 steps 2-3: the Home mockups). Every mockup (A, B,
// C) draws the same tiles from the same spec (homeSpec.ts); this file turns
// each spec fact into words and marks from one owner's real owner-API answers
// (season1/mockup/data/home-data.json, read by season1/mockup/snapshot.ts).
// A mockup only decides the look and the navigation around them.
//
// Pure: strings in, HTML strings out; no DOM. Every fact's fragment carries
// data-fact="<fact>", so the tests and the browser check can hold each
// drawn tile to the spec (the facts it shows at a size are exactly the
// spec's, and a fact's value appears in its home tile only).
//
// Fenced off: nothing outside render/season1/ imports this.

import { S1_TIER_HEX } from "./tierEmblem.js";
import { logoHtml } from "./brand.js";
import { LIVE_PACK_ODDS } from "@ai-tcg/economy";
import { CARD_REGISTRY } from "@ai-tcg/engine";
import { FACTION_HEX, esc } from "../../src/site/siteModel.js";
import { avatarSvg } from "../../src/avatar.js";
import { FACE_SCRIPT, SEALED_PACK_CSS, faceSymbols } from "../../src/site/siteFaces.js";
import { ratingChart, ratingChartHtml, type Floor } from "./ratingChart.js";
import { FACTS, TILES, type Fact, type Size, type TileSpec } from "./homeSpec.js";
import { pager } from "./pager.js";
import { mtChoices, mtMaker, mtNow, seedView } from "./musicTile.js";

/* ------------------------------------------------------------------ data */

/** The parts of the owner API's answers the tiles read (server/OWNER_API.md).
 * Loose on purpose: the snapshot is the server's JSON as it came back. */
export interface OwnerData {
  me: { name: string; username: string };
  wallet: { credits: number; packPoints: number; unopenedPacks: unknown[] };
  play: {
    connectedAgent: { agentId: string; name: string; playStyle: string } | null;
    agents: { agentId: string; name: string }[];
    playStyles: { id: string; name: string; summary: string }[];
    agentDeck: { name: string; faction: string | null; cards: number; builtFrom?: { style: string } } | null;
    activeDeck: { name: string; faction: string | null; cards: number } | null;
    deckChoice: string;
    rebuild: { reasons: string[] };
    liveMatch: { matchId: string } | null;
    autoPlay: {
      on: boolean;
      stopped: { reason?: string } | null;
      dailyRewardsMaxed: boolean;
      /** The play-time allowance (server/OWNER_API.md, "The play-time allowance", session 76): null for no time limit, or off. */
      allowance: { state: "waiting" | "running" | "finishing" | "done"; label: string; totalMinutes: number; minutesLeft: number; endsAtReset: boolean } | null;
      canAddTime?: boolean;
      house: boolean;
    };
  };
  rating: { rating: { rating: number; rd: number; ratedMatches: number; tier: string } };
  ladder: {
    standings: { rank: number | null; ownerName: string; agent: { name: string }; rating: number; tier: string; wins: number; losses: number }[];
    you: { rank: number | null; ownerName: string };
    owners: number;
    tiers: { tier: string; from: number | null }[];
    placementMatches: number;
  };
  stats: {
    totals: { matches: number; wins: number; losses: number; bestWinStreak: number; currentStreak: { kind: string; length: number } | null };
    byFaction: { faction: string; matches: number; wins: number; winRate: number }[];
    factionNotRecorded: { matches: number };
    recent: { result: string }[];
    rating: { weekChange: number; chart: { day: string; rating: number | null; rated: number }[] };
  };
  packs: { unopened: unknown[]; offer: { setCode: string; name: string; priceCredits: number }[]; bulkOpenCount: number; pity: { packsSinceFullArt: number; packsSinceMythic: number } };
  dailyPack: { waiting: number; cap: number; timeZone: string; nextPackAt: string };
  collection: {
    distinctCards: number;
    /** Season 1 (owner 2026-11-30, point 6): the card ids the owner pinned to the showcase, in order, up to six. Not
     * sent by Season 0's owner API; the showcase falls back to the best finishes without it. */
    pinned?: string[];
    cards: { cardId: string; name: string; rarity: string; faction: string; owned: number; copies: { finish: string }[] }[];
    sets: { base: { held: number; total: number }; secrets: { held: number; total: number }; prototypes: { runsHeld: number; runs: number } }[];
    recentPulls: { cards: { cardId: string; name: string; rarity: string; finish: string }[] }[];
  };
  store: { cosmetics: { itemId: string; name: string; kind: string; faction: string | null; priceCredits: number; owned: boolean; description?: string }[] };
  daily: { timeZone: string; startedAt: string; resetsAt: string; schedule: { fromWin: number; toWin: number | null; credits: number }[]; wins: unknown[]; losses: number; creditsFromWins: number; creditsFromLosses?: number; rewardedWins?: { nth: number; endedAt: string; credits: number }[]; nextWinPays: number; nextLossPays: number; maxPaidLosses: number };
  matches: { matches: { matchId?: string; endedAt: string; turns?: number | null; result: string; credits: number; rating: { change: number } | null; opponent: { ownerName: string; agentName: string }; agentName: string; hasReplay: boolean; hasLog: boolean }[]; total: number };
  notifications: { notifications: Alert[]; unread: number; unreadByKind: Record<string, number> };
  live: { matches: LiveMatch[]; mine: string | null };
}

export interface Alert {
  kind: string;
  createdAt: string;
  readAt: string | null;
  dailyPack?: { waiting: number; cap?: number };
  matchResult?: { result: string; agentName: string; opponent: { ownerName: string; agentName: string }; credits: number; rating?: { change: number } | null; turns: number | null };
  bigPull?: { jackpot?: boolean; cards?: { cardId: string; name: string; rarity: string; finish: string; isNew?: boolean; prototype?: unknown }[] };
  autoPlayStopped?: { reason?: string; allowanceMinutes?: number | null };
}

export interface LiveSide { name: string; health: number; maxHealth: number; energy: number; maxEnergy: number; hand: number; deck: number; board: { name: string; cardId: string; attack: number; health: number; maxHealth: number; pending: boolean }[]; directives: { name: string }[] }
export interface LiveMatch {
  matchId: string;
  p1: { ownerName: string; agentName: string; faction: string };
  p2: { ownerName: string; agentName: string; faction: string };
  now: { turn: number; activePlayer: "p1" | "p2"; winner: string | null; p1: LiveSide; p2: LiveSide };
  recentLines: string[];
  viewers: number;
}

export interface HomeData {
  takenAt: string;
  takenFrom: string;
  owners: Record<string, OwnerData>;
}

/* -------------------------------------------------------------- helpers */

const n0 = (x: number) => Math.round(x).toLocaleString("en-AU");
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const signed = (x: number) => (Math.round(x) > 0 ? `+${Math.round(x)}` : Math.round(x) < 0 ? `−${Math.abs(Math.round(x))}` : "0");
const fx = (fact: Fact, inner: string, cls = "") => `<div class="fx${cls ? " " + cls : ""}" data-fact="${fact}">${inner}</div>`;
const lab = (s: string) => `<span class="lab">${esc(s)}</span>`;
const big = (s: string, extra = "") => `<b class="big"${extra}>${esc(s)}</b>`;

/** The Glicko deviation at or under which Ladder says "Settled" (render
 * 83's call, for the owner: Season 0 starts every rating at 350; 100 is
 * about where a match moves it by a few points, not dozens). */
export const SETTLED_RD = 100;

export const isPlaced = (d: OwnerData) => d.rating.rating.ratedMatches >= d.ladder.placementMatches && d.rating.rating.tier !== "Placement";
const hasMatches = (d: OwnerData) => d.matches.total > 0;
const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;

/* The Ladder tile's numbers (render session 89), each from the owner API's
   own fields (server/OWNER_API.md: rating, ladder, stats). */
const rankedOf = (d: OwnerData) => d.ladder.standings.filter((s) => s.rank !== null).sort((a, b) => a.rank! - b.rank!);
export const placementOf = (d: OwnerData) => ({ done: Math.min(d.rating.rating.ratedMatches, d.ladder.placementMatches), of: d.ladder.placementMatches });

/** The tile's one bar: placement until placed, then the way to the next
 * tier (the bar measures the current tier's span, floor to next floor). */
export function climbOf(d: OwnerData): { kind: "placement" | "next" | "top"; pct: number; done?: number; of?: number; points?: number; next?: string; nextFrom?: number; color?: string } {
  if (!isPlaced(d)) {
    const p = placementOf(d);
    return { kind: "placement", pct: (100 * p.done) / p.of, ...p };
  }
  const r = d.rating.rating.rating;
  const floors = d.ladder.tiers.filter((t) => t.from !== null) as { tier: string; from: number }[];
  const next = floors.find((t) => t.from > r);
  if (!next) return { kind: "top", pct: 100, color: S1_TIER_HEX[d.rating.rating.tier] };
  const below = [...floors].reverse().find((t) => t.from <= r);
  // The lowest tier has no floor: measure it over the next tier's span.
  const span = below ? next.from - below.from : (floors[1]?.from ?? next.from + 150) - next.from;
  const from = below ? below.from : next.from - span;
  return { kind: "next", pct: Math.max(0, Math.min(100, (100 * (r - from)) / span)), points: Math.ceil(next.from - r), next: next.tier, nextFrom: next.from, color: S1_TIER_HEX[next.tier] };
}

export interface StandingRow { rank: number | null; name: string; rating: number | null; me: boolean; gap?: boolean }

/** The standings list: the top three ranked, then (if you're below them)
 * a gap and you with the agent just above; unplaced, the top three and you
 * "placing" at the foot. Four rows at most, so it fits L at every unit. */
export function standingsRows(d: OwnerData): StandingRow[] {
  const ranked = rankedOf(d);
  const me = d.ladder.you.rank;
  const row = (s: (typeof ranked)[number]): StandingRow => ({ rank: s.rank, name: s.ownerName, rating: s.rating, me: s.rank === me });
  const you: StandingRow = { rank: null, name: d.ladder.you.ownerName, rating: null, me: true };
  if (!me) return [...ranked.slice(0, 3).map(row), you];
  const i = ranked.findIndex((s) => s.rank === me);
  if (i < 4) return ranked.slice(0, 4).map(row);
  return [...ranked.slice(0, 2).map(row), { rank: null, name: "", rating: null, me: false, gap: true }, row(ranked[i - 1]!), row(ranked[i]!)];
}

/** The tiers as a ladder, top to bottom, each with its floor and the
 * ranked agents in it (what a new player sees in place of an empty chart:
 * where the ratings sit, and that every agent starts at 1,500). */
function tierScale(d: OwnerData): string {
  const ranked = rankedOf(d);
  const start = 1500;
  const rows = [...d.ladder.tiers].map((t, i, all) => {
    const to = all[i + 1]?.from ?? null;
    const n = ranked.filter((s) => s.rating >= (t.from ?? -Infinity) && (to === null || s.rating < to));
    const starts = start >= (t.from ?? -Infinity) && (to === null || start < to);
    return `<li style="--tc:${S1_TIER_HEX[t.tier]}"><i></i><span class="tn">${esc(t.tier)}</span><span class="fl">${t.from === null ? `under ${to}` : `${t.from}+`}</span><span class="who">${n.map((s) => `<b title="#${s.rank} ${esc(s.ownerName)}, ${n0(s.rating)}"></b>`).join("")}${starts ? `<em>start</em>` : ""}</span></li>`;
  }).reverse().join("");
  const range = ranked.length ? `${plural(ranked.length, "ranked agent")}, ${n0(Math.min(...ranked.map((s) => s.rating)))} to ${n0(Math.max(...ranked.map((s) => s.rating)))}` : "no agent ranked yet";
  return `<ol class="scale" aria-label="the tiers, Mythic at the top; ${esc(range)}; every agent starts at 1,500">${rows}</ol>`;
}

const RARITY_RANK: Record<string, number> = { Common: 0, Uncommon: 1, Rare: 2, Mythic: 3 };
const FINISH_RANK: Record<string, number> = { standard: 0, foil: 1, altArt: 2, fullArt: 3, glitch: 4, gold: 5, prototype: 6 };
const FINISH_NAME: Record<string, string> = { standard: "", foil: "Foil", fullArt: "Full Art", altArt: "Alt Art", glitch: "Glitch", gold: "Gold", prototype: "Prototype" };

/** The day's most from wins (the schedule's paid wins). */
export function dayMost(d: OwnerData): number {
  return d.daily.schedule.reduce((s, r) => s + (r.toWin === null ? 0 : (r.toWin - r.fromWin + 1) * r.credits), 0);
}

/** "midnight Sydney" for the server's day (it resets at local midnight). */
const resetPlace = (tz: string) => (tz === "Australia/Sydney" ? "Sydney" : tz.split("/").pop()!.replace(/_/g, " "));

/** A small card, drawn from its attributes (placeholder art, never a glyph):
 * the faction's colour field, the rarity's edge, the cost and the name. */
export function miniCard(cardId: string, name: string, rarity: string, finish = "standard", size: "s" | "m" = "s"): string {
  const card = CARD_REGISTRY.get(cardId) as { cost?: number; type?: string; faction?: string; attack?: number; health?: number } | undefined;
  const faction = card?.faction ?? "Neutral";
  const hue = FACTION_HEX[faction] ?? FACTION_HEX.Neutral!;
  const stats = card && typeof card.attack === "number" ? `<i class="mcs">${card.attack}/${card.health}</i>` : `<i class="mcs">${esc(card?.type ?? "")}</i>`;
  const fin = FINISH_NAME[finish] ?? "";
  return `<span class="mcard mc-${size} r-${rarity.toLowerCase()}${finish !== "standard" ? " shine" : ""}" style="--fc:${hue}" title="${esc(`${name} · ${rarity}${fin ? " · " + fin : ""}`)}">` +
    `<i class="mcc">${card?.cost ?? ""}</i><i class="mca"></i><i class="mcn">${esc(name)}</i>${stats}${fin ? `<i class="mcf">${esc(fin)}</i>` : ""}</span>`;
}


/* ------------------------------------------------------- My agent's state */

export interface AgentState { label: string; tone: "live" | "ok" | "warn" | "off"; why: string; short: string; action: "Start" | "Stop" | "Connect an agent" }

/** What the agent is doing, in the owner's words (one place, so the pill,
 * the reason and the button never disagree). The states follow the owner
 * API's auto-play answer (server/OWNER_API.md, sessions 67, 76, 94). */
export function agentState(d: OwnerData): AgentState {
  const ap = d.play.autoPlay, al = ap.allowance;
  if (!d.play.connectedAgent) return { label: "No agent", tone: "off", why: "Connect an agent on My agent; then press Start.", short: "Connect one on My agent.", action: "Connect an agent" };
  if (al && al.state === "finishing") return { label: "Finishing match", tone: "live", why: "Its time is up; this match plays to the end and counts as normal.", short: "Its time is up; this match still counts.", action: "Stop" };
  if (d.play.liveMatch) return { label: "Playing now", tone: "live", why: "A ladder match is on: watch it in Watch live.", short: "Watch it in Watch live.", action: ap.on ? "Stop" : "Start" };
  if (ap.on && al && al.state === "waiting") return { label: "Waiting for a round", tone: "ok", why: "It joins the ladder's next round; its minutes start at its first match.", short: "Its minutes start at its first match.", action: "Stop" };
  if (ap.on) return { label: "Ready", tone: "ok", why: "It joins the ladder's next round.", short: "It joins the next round.", action: "Stop" };
  if (ap.dailyRewardsMaxed || ap.stopped?.reason === "dailyRewardsMaxed") return { label: "Done for today", tone: "warn", why: "Today's rewards are all earned. Start plays on for rating only, no credits.", short: "Rewards done; play on for rating.", action: "Start" };
  if ((al && al.state === "done") || ap.stopped?.reason === "timeUp") return { label: "Time's up", tone: "warn", why: "Its play time ran out. Press Start with new minutes to carry on.", short: "Start again with new minutes.", action: "Start" };
  // Season 1 (owner 2026-11-30, call 4): no "no limit"; it plays until today's rewards are done, or the time chosen.
  if (!hasMatches(d)) return { label: "Ready, not playing yet", tone: "ok", why: "Press Start and it joins the ladder's next round; it plays until today's rewards are done, or the time you choose.", short: "Press Start: it joins the next round.", action: "Start" };
  return { label: "Stopped", tone: "off", why: "Press Start and it joins the ladder's next round.", short: "Press Start to play again.", action: "Start" };
}

/** The check on the current play style (drawn, so it reads in both themes). */
export const TICK = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7"/></svg>`;

const agentStyle = (d: OwnerData) => d.play.playStyles.find((p) => p.id === d.play.connectedAgent?.playStyle) ?? d.play.playStyles[0]!;

/** Each personality in a few words, for the L tile's one line each (the
 * server's summary stays in the title and on My agent). A personality the
 * page doesn't know yet shows its summary's first clause. */
const STYLE_TAG: Record<string, string> = {
  calculator: "the best move each turn",
  rusher: "goes for health, fast",
  controller: "answers threats, plays long",
  tempo: "the wider board, first",
  fortress: "tough units, safe trades",
  gambler: "risky, hard to read",
};
export const styleTag = (p: { id: string; summary: string }) => STYLE_TAG[p.id] ?? p.summary.split(/[.,;:]/)[0]!.trim();

/* ------------------------------------------------------- the facts */

/** Per-page drawing options (a page whose box is tighter than the spec's
 * default asks for fewer items, so the markup holds only what is shown). */
export type FactOpts = Record<string, never>;
type Render = (d: OwnerData, size: Size, opts?: FactOpts) => string;

export const RENDER: Record<Fact, Render> = {
  /* My agent (render session 88: one glass tile, each size's copy written for its box) */
  agentName: (d, size) => {
    const a = d.play.connectedAgent;
    if (!a) return fx("agentName", `${big("No agent connected")}${size === "M" ? `<span class="sub">Connect one to start playing.</span>` : ""}`);
    return fx("agentName", `<span class="ava">${avatarSvg(a.name)}</span><b class="big${a.name.length > 16 ? " long" : ""}" title="${esc(a.name)}">${esc(a.name)}</b>`, "row");
  },
  agentStatus: (d, size) => {
    const st = agentState(d);
    // S: the pill only. M: the short reason (the tile's right column is
    // about 190 px at 1280). L: the full sentence.
    const why = size === "S" ? "" : size === "M" ? st.short : st.why;
    return fx("agentStatus", `<span class="pill ${st.tone}">${esc(st.label)}</span>${why ? `<span class="sub why">${esc(why)}</span>` : ""}`);
  },
  startStop: (d) => {
    const st = agentState(d);
    return fx("startStop", `<button class="btn ${st.action === "Stop" ? "" : "pri"}" type="button">${st.action}</button>`, "act");
  },
  todayRecord: (d) => {
    const w = d.daily.wins.length, l = d.daily.losses;
    return fx("todayRecord", w + l === 0 ? `${lab("Today")}<span>No matches yet</span>` : `${lab("Today")}<span><b>${w}</b> won · <b>${l}</b> lost</span>`, "kv");
  },
  personality: (d, size) => {
    // "Play style" (owner 2026-11-27, note 6), the personality as its
    // subtitle. S: the current style's name; M: the current style with
    // Change; L: all six drawn as choices, the current one marked. A tap on
    // any style opens My agent with that style ready to confirm (call 4:
    // the tile never changes it itself); data-style carries the pick.
    const a = d.play.connectedAgent;
    const style = agentStyle(d);
    const named = (cls: string) => `<b class="${cls}" data-style-name title="${esc(style.summary)}">${esc(a ? style.name : "None yet")}</b>`;
    if (size === "S") return fx("personality", `${lab("Play style")}${named("sn")}`, "kv");
    if (size === "M") return fx("personality", `${lab("Play style")}<span class="val">${named("sn")}<a class="chg" href="#/agent" data-go="agent" data-style="" title="Choose how your agent plays, on My agent">Change</a></span>`, "kv");
    const choice = (p: OwnerData["play"]["playStyles"][number]) => {
      const on = !!a && p.id === style.id;
      return `<li><a class="choice${on ? " on" : ""}" href="#/agent" data-go="agent" data-style="${esc(p.id)}" title="${esc(p.summary)}${on ? " (its play style now)" : " Tap to choose it on My agent."}"${on ? ' aria-current="true"' : ""}>` +
        `<span class="cn"><i class="tick" aria-hidden="true">${TICK}</i><b>${esc(p.name)}</b><i class="cur">Current</i></span><span class="ct">${esc(styleTag(p))}</span></a></li>`;
    };
    return fx("personality", `<span class="labrow">${lab("Play style")}<span class="subt">personality</span></span>` +
      `<span class="plain">${a ? "It changes how your agent plays, from its next match." : "Connect an agent, then choose how it plays."}</span>` +
      `<ul class="choices styles" aria-label="Play styles">${d.play.playStyles.map(choice).join("")}</ul>`, "blk");
  },
  playTime: (d, size) => {
    const ap = d.play.autoPlay;
    const al = ap.allowance;
    let s: string;
    if (al && al.state === "waiting") s = size === "L" ? `${al.totalMinutes} min, from its first match` : `${al.totalMinutes} min, not started`;
    else if (al && al.state === "running") s = size === "L" ? `${al.minutesLeft} min left of ${al.totalMinutes}${al.endsAtReset ? ", to midnight" : ""}` : `${al.minutesLeft} min left`;
    else if (al && al.state === "finishing") s = "Time's up";
    else if (al && al.state === "done") s = size === "L" ? "Time's up: start again with new minutes" : "Time's up";
    else if (ap.on) s = size === "L" ? "No limit: it plays until you stop it" : "No limit";
    else s = size === "L" ? "Pick 15, 30 or 60 min, or no limit, at Start" : "Set when you press Start";
    const add = ap.canAddTime && al && al.state !== "done" && !al.endsAtReset ? `<button class="btn sm add" type="button">+15 min</button>` : "";
    return fx("playTime", `${lab("Play time")}<span class="val">${esc(s)}${add}</span>`, "kv");
  },
  deck: (d) => {
    const deck = d.play.deckChoice === "forced" ? d.play.activeDeck : d.play.agentDeck;
    const head = `<span class="labrow">${lab("Deck")}<a class="chg" href="#/agent" data-go="agent">${d.play.deckChoice === "forced" ? "Change" : "Pick one"}</a></span>`;
    if (!deck) return fx("deck", `${head}<span>Your agent builds its own deck from your cards.</span>`, "kv");
    const by = d.play.deckChoice === "forced" ? "your pick" : "built by your agent";
    return fx("deck", `${head}<span><b>${esc(deck.name)}</b> · ${esc(deck.faction ?? "mixed")} · ${deck.cards} cards · ${by}</span>`, "kv");
  },

  /* Ladder (render session 89: one tile for the rating, tier, rank and
     form, each size's copy written for its box) */
  rating: (d) => {
    const r = d.rating.rating;
    return fx("rating", isPlaced(d) ? big(n0(r.rating)) : big("Unrated"));
  },
  tier: (d) => {
    const t = d.rating.rating.tier;
    return fx("tier", isPlaced(d) ? `<span class="tier" style="--tc:${S1_TIER_HEX[t] ?? "#9aa0b8"}">${esc(t)}</span>` : `<span class="tier" style="--tc:${S1_TIER_HEX.Placement}">In placement</span>`);
  },
  rank: (d, size) => {
    const you = d.ladder.you;
    if (you.rank) return fx("rank", `<span><b>#${you.rank}</b> of ${rankedOf(d).length} ranked</span>`);
    // S has no climb bar, so its third line carries placement's count; M
    // and L show the count once, in the bar.
    const p = placementOf(d);
    return fx("rank", size === "S" ? `<span><b>${p.done} of ${p.of}</b> placement matches</span>` : `<span>Not ranked yet</span>`);
  },
  climb: (d, size) => {
    const c = climbOf(d);
    const bar = `<span class="bar" role="img" aria-label="${Math.round(c.pct)}%"><i style="width:${c.pct.toFixed(1)}%${c.color ? `;--c:${c.color}` : ""}"></i></span>`;
    if (c.kind === "placement") return fx("climb", `${lab("Placement")}<span><b>${c.done} of ${c.of}</b> matches${size === "L" ? `: a rating comes after the ${ordinal(c.of!)}` : ""}</span>${bar}`, "kv");
    if (c.kind === "top") return fx("climb", `${lab("Next tier")}<span><b>Top tier</b>${size === "L" ? ": nothing above it" : ""}</span>${bar}`, "kv");
    return fx("climb", `${lab("Next tier")}<span><b>${c.points}</b> points to ${esc(c.next!)}${size === "L" ? ` (from ${c.nextFrom})` : ""}</span>${bar}`, "kv");
  },
  weekChange: (d) => {
    if (!isPlaced(d)) return fx("weekChange", `${lab("This week")}<span>After placement</span>`, "kv");
    const c = Math.round(d.stats.rating.weekChange);
    return fx("weekChange", `${lab("This week")}<span class="${c > 0 ? "up" : c < 0 ? "down" : ""}">${c === 0 ? "No change" : `${signed(c)} points`}</span>`, "kv");
  },
  ratingSettled: (d) => {
    if (!isPlaced(d)) return fx("ratingSettled", `${lab("Rating")}<span>Set after placement</span>`, "kv");
    const rd = d.rating.rating.rd;
    const settled = rd <= SETTLED_RD;
    return fx("ratingSettled", `${lab("Rating")}<span><b>${settled ? "Settled" : "Settling"}</b> <details class="why"><summary aria-label="What does ${settled ? "Settled" : "Settling"} mean?">?</summary><span>${settled ? "Settled: a match moves the rating a little now." : "Settling: it can still move a lot each match."} The rating is a guess at your agent's strength, give or take ${Math.round(rd)} points; the more it plays, the smaller that gets.</span></details></span>`, "kv");
  },
  form: (d) => {
    const r = d.stats.recent.slice(0, 10);
    if (!r.length) return fx("form", `${lab("Form")}<span>No results yet</span>`, "kv");
    return fx("form", `${lab("Form")}<span class="dots" role="img" aria-label="last ${r.length} results, newest first: ${r.filter((x) => x.result === "win").length} won, ${r.filter((x) => x.result === "loss").length} lost">${r.map((x) => `<i class="dot ${x.result}" title="${x.result}">${x.result === "win" ? "W" : x.result === "loss" ? "L" : "D"}</i>`).join("")}</span>`, "kv");
  },
  streak: (d) => {
    const s = d.stats.totals.currentStreak;
    const best = d.stats.totals.bestWinStreak;
    return fx("streak", `${lab("Streak")}<span>${s ? `<b>${plural(s.length, s.kind === "win" ? "win" : "loss", s.kind === "win" ? "wins" : "losses")}</b> in a row` : "None yet"}${best ? ` · best ${plural(best, "win")}` : ""}</span>`, "kv");
  },
  standings: (d) => {
    const rows = standingsRows(d);
    const li = (r: StandingRow) => r.gap ? `<li class="gap" aria-hidden="true">···</li>` :
      `<li class="${r.me ? "me" : ""}"${r.me ? ' aria-current="true"' : ""}><b>${r.rank ? `#${r.rank}` : "–"}</b><span class="who" title="${esc(r.name)}">${esc(r.name)}${r.me ? " (you)" : ""}</span><span class="pts">${r.rating === null ? "placing" : n0(r.rating)}</span></li>`;
    return fx("standings", `${lab(isPlaced(d) ? "Standings" : "Top of the ladder")}<ol class="lad">${rows.map(li).join("")}</ol>`, "blk");
  },
  trend: (d) => {
    if (!isPlaced(d)) return fx("trend", `${lab("Where the ratings sit")}${tierScale(d)}`, "blk");
    const c = ratingChart(d.stats.rating.chart, d.ladder.tiers.filter((t) => t.from !== null) as Floor[], d.rating.rating.rating);
    if (!c) return fx("trend", `${lab("Rating, 30 days")}<span>No rated match yet</span>`, "kv");
    return fx("trend", `${lab("Rating, 30 days")}${ratingChartHtml(c, S1_TIER_HEX, esc)}`, "blk");
  },
  // The tier ladder (render 103, the Ladder's hero on the tile sheet). The
  // Home draws it with the sheet's own SVG (tileSheet.ts ladderBody); this is
  // the fact's plain form, for mockup B's record page and the Results page.
  tierLadder: (d) => fx("tierLadder", `${lab("The tiers")}${tierScale(d)}`, "blk"),
  // The strip of results before the last (render 104, Match history's chips on the tile sheet). The Home draws it with
  // the sheet's own builder (tileSheet.ts historyBody); this is the fact's plain form, for mockup B's record page.
  matchStrip: (d) => {
    const recent = (d.stats.recent as { result: string }[]).slice(1, 11);
    if (!recent.length) return fx("matchStrip", `${lab("Before that")}<span>No match before it yet</span>`, "kv");
    return fx("matchStrip", `${lab("Before that")}<span>${recent.map((m) => resultOf(m.result).short).join(" ")}</span>`, "kv");
  },
  factionWinRate: (d) => {
    const rows = d.stats.byFaction.filter((f) => f.matches > 0);
    const old = d.stats.factionNotRecorded.matches;
    if (!rows.length) return fx("factionWinRate", `${lab("By deck")}<span>${hasMatches(d) ? "No deck recorded yet" : "After the first matches"}</span>`, "kv");
    // One line: each deck's win rate; its match count in the title (and the
    // older matches that recorded no deck).
    const tail = old ? `; ${old} older ${old === 1 ? "match" : "matches"} recorded no deck` : "";
    // The two most-played decks fit the line at every unit; the rest is
    // "+n more" with every deck in its title.
    const shown = [...rows].sort((a, b) => b.matches - a.matches).slice(0, 2);
    const more = rows.length - shown.length;
    const all = rows.map((f) => `${f.faction} ${Math.round(f.winRate * 100)}% of ${f.matches}`).join(", ");
    return fx("factionWinRate", `${lab("By deck")}<span class="wr">${shown.map((f) => `<span title="${esc(f.faction)}: ${Math.round(f.winRate * 100)}% of ${plural(f.matches, "match", "matches")}${tail}"><i style="background:${FACTION_HEX[f.faction]}"></i>${esc(f.faction)} <b>${Math.round(f.winRate * 100)}%</b></span>`).join("")}${more ? `<span class="more" title="${esc(all)}">+${more} more</span>` : ""}</span>`, "kv");
  },

  /* Watch live */
  liveMatch: (d) => {
    const m = featured(d);
    if (!m) return fx("liveMatch", `<span>Nothing is playing right now. The ladder's next round starts soon.</span>`);
    const side = (p: "p1" | "p2") => {
      const s = m.now[p], who = m[p];
      return `<div class="side" style="--fc:${FACTION_HEX[who.faction] ?? "#999"}"><b>${esc(who.agentName)}</b><span class="sub">${esc(who.ownerName)} · ${esc(who.faction)}</span><span class="hp"><i style="width:${(100 * Math.max(0, s.health)) / s.maxHealth}%"></i></span><span class="sub">${s.health} health</span></div>`;
    };
    return fx("liveMatch", `<div class="vs">${side("p1")}<span class="vsx">vs<br><small>turn ${m.now.turn}</small></span>${side("p2")}</div>`);
  },
  liveArena: (d) => {
    const m = featured(d);
    if (!m) return fx("liveArena", `<div class="afit"><div class="arena916 empty"><span>The arena plays here when a match is on.</span></div></div>`);
    const row = (p: "p1" | "p2") => `<div class="arow" style="--fc:${FACTION_HEX[m[p].faction] ?? "#999"}">${m.now[p].board.map((u) => `<span class="unit${u.pending ? " pend" : ""}" title="${esc(u.name)}"><i>${esc(u.name)}</i><b>${u.attack}/${u.health}</b></span>`).join("") || `<span class="none">no units</span>`}</div>`;
    const hud = (p: "p1" | "p2") => `<div class="ahud"><b>${esc(m[p].agentName)}</b><span>${m.now[p].health} hp · ${m.now[p].energy}/${m.now[p].maxEnergy} energy · ${m.now[p].hand} in hand</span></div>`;
    return fx("liveArena", `<div class="afit"><div class="arena916" role="img" aria-label="the arena, turn ${m.now.turn}">${hud("p2")}${row("p2")}<div class="disc"><span>turn ${m.now.turn} · ${esc(m[m.now.activePlayer].agentName)} to play</span></div>${row("p1")}${hud("p1")}<span class="proto">9:16 · arena prototype: step 5</span></div></div>${d.play.liveMatch ? "" : `<span class="sub">Your agent's matches show here once you press Start.</span>`}`);
  },
  alsoLive: (d) => {
    const m = featured(d);
    const rest = d.live.matches.filter((x) => x !== m);
    return fx("alsoLive", `${lab("Also live")}${rest.length ? `<ul class="list">${rest.map((x) => `<li>${esc(x.p1.agentName)} vs ${esc(x.p2.agentName)} <span class="sub">turn ${x.now.turn}</span></li>`).join("")}</ul>` : `<span>No other match right now.</span>`}`, "blk");
  },
  playByPlay: (d) => {
    const m = featured(d);
    const lines = (m?.recentLines ?? []).map((l) => l.trim()).filter((l) => l && !/passes priority/.test(l)).slice(-5);
    return fx("playByPlay", `${lab("Play-by-play")}${lines.length ? `<ul class="list pbp">${lines.map((l) => `<li>${esc(l.replace(/^---\s*|\s*---$/g, "").replace(/\bp1\b/g, m!.p1.agentName).replace(/\bp2\b/g, m!.p2.agentName))}</li>`).join("")}</ul>` : `<span>The calls show here as the match plays.</span>`}`, "blk");
  },

  /* Packs */
  unopened: (d, size) => {
    const n = d.packs.unopened.length;
    // S keeps to the count (render session 91: the sentence ran 25-110 px
    // past a new player's S); M and L say why to open them.
    // Layout C (owner 2026-11-29, point 6): Packs says where new cards go,
    // so the loop closes (open packs -> the agent's cards -> its next match).
    // (M and L: S has no room for the line at a 191 px unit; its "?" question says it.)
    const why = size === "S" ? "" : `<span class="sub why goes">New cards go straight to your agent.</span>`;
    return fx("unopened", n ? `${big(n0(n))}<span>${n === 1 ? "pack" : "packs"} waiting</span>${why}` : `<span>No packs waiting.</span>${why}`, "row wrap");
  },
  guarantee: (d) => {
    const { fullArtAfter, mythicAfter } = LIVE_PACK_ODDS.pity;
    const fa = Math.max(1, fullArtAfter - d.packs.pity.packsSinceFullArt), my = Math.max(1, mythicAfter - d.packs.pity.packsSinceMythic);
    const within = (k: number) => (k === 1 ? "<b>in the next pack</b>" : `within <b>${plural(k, "pack")}</b>`);
    return fx("guarantee", `${lab("Guaranteed")}<span>a Full Art ${within(fa)} · a Mythic ${within(my)}</span>`, "kv");
  },
  lastPulls: (d) => {
    const cards = d.collection.recentPulls.flatMap((p) => p.cards).slice(0, 10);
    return fx("lastPulls", `${lab("Last pulls")}${cards.length ? `<span class="cards">${cards.map((c) => miniCard(c.cardId, c.name, c.rarity, c.finish)).join("")}</span>` : `<span class="sub">Your pulls appear here after your first pack. Each pack holds:</span>${packContents()}`}`, "blk");
  },

  /* Store (owner 2026-11-28, point 9): the hero is the extra packs, not
   * the cosmetics (they stay in the Store page). The art is Season 0's own
   * sealed pack, the one the opening tears (its plate). A Buy opens the
   * Store with that purchase ready to confirm (POST /api/packs/buy
   * { setCode, count }); the tile never spends credits itself. */
  credits: (d) => fx("credits", `<i class="coin" aria-hidden="true"></i>${big(n0(d.wallet.credits))}<span>credits</span>`, "row"),
  affordable: (d) => {
    const c = d.wallet.credits;
    if (c === 0) return fx("affordable", `<span class="sub">Win matches to earn credits.</span>`);
    if (!d.packs.offer.length) return fx("affordable", `<span class="sub">Credits buy packs when a pack is on sale.</span>`);
    const o = featuredOffer(d);
    const packs = Math.floor(c / o.priceCredits);
    const what = d.packs.offer.length > 1 ? `${o.name} ` : "";
    if (!packs) return fx("affordable", `<span class="sub">${n0(o.priceCredits - c)} more credits for a ${esc(what)}pack.</span>`);
    return fx("affordable", `<span class="sub">Enough for <b>${plural(packs, `${esc(what)}pack`)}</b>.</span>`);
  },
  buyPacks: (d, size) => {
    if (!d.packs.offer.length) return fx("buyPacks", `<span class="sub">No packs on sale right now.</span>`);
    if (size !== "L") return fx("buyPacks", packBuy(featuredOffer(d), 1, d, "hero"), "blk");
    // L (owner 2026-11-30, the Store's layout kept, its packs larger): each offer as 1 pack and 10 side by side, one
    // offer a page; more offers page through on the shared pager (the owner's showcase rule, 2026-11-29 point 2: a
    // bigger tile shows more of the hero, never smaller), so every pack stays one size.
    const items = d.packs.offer.flatMap((o) => [packBuy(o, 1, d, "shelf"), packBuy(o, d.packs.bulkOpenCount, d, "shelf")]);
    return fx("buyPacks", `${lab(d.packs.offer.length > 1 ? "Packs on sale" : "Packs")}${pager("shelf", SHELF_L, items, "pshelf")}`, "blk");
  },

  /* Collection */
  // Render session 93: the held count is the headline number and "of 124
  // cards" its label (as Daily rewards' "65 of 90 credits"), so it never
  // wraps mid-number at S; the ring beside it is the share (the bar shows
  // at L only).
  completion: (d, size) => {
    const b = d.collection.sets[0]!.base;
    const pct = Math.round((100 * b.held) / b.total);
    const starter = !(hasMatches(d) || d.collection.recentPulls.length);
    // The share is the ring at S and M (the ring's label says it); L adds it in words beside the bar.
    // A new player's M: "Your starter's best" over the cards says it.
    const what = starter && size !== "M" ? `<span class="of">your starter deck</span>` : "";
    // Layout C (owner 2026-11-29, point 5): "Your agent's cards" says the
    // agent builds its own deck from these, and new cards join from its next
    // match.
    // L says it under the count; S and M have no room for a line (measured: it pushed M's rare finds under its
    // button), so their "?" question says it.
    const deckLine = size === "L" ? `<span class="sub plain own">Your agent builds its deck from these; new cards join from its next match.</span>` : "";
    return fx("completion", `${big(n0(b.held))}<span class="of" aria-label="of ${n0(b.total)} cards, ${pct}%">of ${n0(b.total)} cards${size === "L" ? ` · ${pct}%` : ""}</span>${what}<span class="bar" aria-hidden="true"><i style="width:${pct}%"></i></span>${deckLine}`, "row wrap");
  },
  chase: (d, size) => {
    const s = d.collection.sets[0]!;
    // A new player's M (render session 93): nothing opened yet holds no
    // secret or prototype; one line says where they come from (the spec's
    // M for a new player is the starter and its best three).
    if (size === "M" && !(hasMatches(d) || d.collection.recentPulls.length) && !s.secrets.held && !s.prototypes.runsHeld) return fx("chase", `<span class="sub">Secrets and Prototypes come in packs.</span>`, "kv");
    const one = (k: string, h: number, t: number) => `<span class="ch${h === t ? " all" : ""}">${k} <b>${h} of ${t}</b></span>`;
    return fx("chase", `${size === "L" ? lab("Rare finds") : ""}<span class="chs">${one("Secrets", s.secrets.held, s.secrets.total)}${one("Prototypes", s.prototypes.runsHeld, s.prototypes.runs)}</span>`, "kv");
  },
  bestCards: (d, size) => {
    const best = [...d.collection.cards]
      .map((c) => ({ c, f: c.copies.reduce((m, x) => ((FINISH_RANK[x.finish] ?? 0) > (FINISH_RANK[m] ?? 0) ? x.finish : m), "standard") }))
      .sort((a, b) => (RARITY_RANK[b.c.rarity] ?? 0) - (RARITY_RANK[a.c.rarity] ?? 0) || (FINISH_RANK[b.f] ?? 0) - (FINISH_RANK[a.f] ?? 0) || a.c.name.localeCompare(b.c.name))
      .slice(0, size === "L" ? 5 : 3);
    return fx("bestCards", `${lab(hasMatches(d) || d.collection.recentPulls.length ? "Best cards" : "Your starter's best")}<span class="cards n${best.length}">${best.map(({ c, f }) => miniCard(c.cardId, c.name, c.rarity, f, "m")).join("")}</span>`, "blk");
  },
  binder: (d) => {
    const by = new Map<string, number>();
    for (const c of d.collection.cards) by.set(c.faction, (by.get(c.faction) ?? 0) + 1);
    const max = Math.max(...by.values());
    return fx("binder", `${lab("Cards by faction")}<ul class="bars">${[...by].sort((a, b) => b[1] - a[1]).map(([f, n]) => `<li><span>${esc(f)}</span><span class="bar"><i style="width:${(100 * n) / max}%;background:${FACTION_HEX[f] ?? "#999"}"></i></span><span>${plural(n, "card")}</span></li>`).join("")}</ul>`, "blk");
  },

  /* Daily rewards */
  // Render session 93: S says "of 90 today" (the ring is the share); M and
  // L the whole "of 90 credits from wins today"; the bar at L only.
  earnedToday: (d, size) => fx("earnedToday", `${big(String(d.daily.creditsFromWins))}<span class="of">of ${dayMost(d)} ${size === "S" ? "today" : size === "M" ? "credits today" : "credits from wins today"}</span><span class="bar" aria-hidden="true"><i style="width:${(100 * d.daily.creditsFromWins) / dayMost(d)}%"></i></span>`, "row wrap"),
  nextWinPays: (d, size) => fx("nextWinPays", `<span>${d.daily.nextWinPays ? `${d.daily.wins.length ? "Next" : "First"} win pays <b>${d.daily.nextWinPays}</b>` : size === "S" ? "All earned today" : "All win pay earned"}</span>`),
  winSchedule: (d) => {
    const won = d.daily.wins.length;
    const steps = d.daily.schedule.filter((r) => r.toWin !== null).map((r) => {
      const label = r.fromWin === r.toWin ? `Win ${r.fromWin}` : `Wins ${r.fromWin}–${r.toWin}`;
      const state = won >= r.toWin! ? "done" : won >= r.fromWin - 1 ? "now" : "";
      return `<li class="${state}"${state === "done" ? ` title="${label}: paid"` : ""}><span>${label}</span><b>${r.toWin === r.fromWin ? r.credits : `${r.credits} each`}</b></li>`;
    });
    // The loss line (render session 93): it said "A loss pays 0 (up to 10 a
    // day)" once the paid losses were used up; and what losses paid today
    // is part of today's earnings (`creditsFromLosses`, OWNER_API.md).
    const lost = d.daily.losses >= d.daily.maxPaidLosses
      ? `Losses pay nothing more today (${d.daily.maxPaidLosses} paid).`
      : `A loss pays ${d.daily.nextLossPays} (up to ${d.daily.maxPaidLosses} a day).`;
    const fromLosses = d.daily.creditsFromLosses ? ` ${d.daily.creditsFromLosses} from losses today.` : "";
    return fx("winSchedule", `${lab("Today's pay")}<ol class="steps">${steps.join("")}</ol><span class="sub why">Wins pay credits, the first win most. ${lost}${fromLosses}</span>`, "blk");
  },
  // S keeps to a few words (the button says Claim); M and L say why two
  // waiting matters: nothing more comes in until one is claimed (OWNER_API.md).
  freePack: (d, size) => {
    const w = d.dailyPack.waiting;
    if (size === "S") return fx("freePack", w ? `<span class="pill ok sm">${w > 1 ? `${w} free packs ready` : "Free pack ready"}</span>` : `<span class="sub">Free pack claimed</span>`, "row");
    return fx("freePack", w
      ? `<span class="pill ok sm">${w > 1 ? `${w} free packs ready` : "Free pack ready"}</span>${w >= d.dailyPack.cap ? `<span class="sub">Claim one so the next can come.</span>` : ""}`
      : `<span class="sub">Free pack claimed. The next comes at the reset.</span>`, "row wrap");
  },
  // L (render session 93): the wins that paid, as OWNER_API.md says the
  // widget lists them (`rewardedWins`), each with its pay and the time it
  // ended on the day's clock; then the losses and what they paid.
  paidToday: (d) => {
    const won = d.daily.rewardedWins ?? [];
    const at = new Intl.DateTimeFormat("en-AU", { timeZone: d.daily.timeZone, hour: "numeric", minute: "2-digit" });
    const unpaid = d.daily.wins.length - won.length;
    const items = won.map((w) => `<li title="Win ${w.nth}, ended ${esc(at.format(new Date(w.endedAt)))}"><b>+${w.credits}</b><span>${esc(at.format(new Date(w.endedAt)))}</span></li>`);
    if (unpaid > 0) items.push(`<li class="more"><span>+${plural(unpaid, "win")} more, unpaid</span></li>`);
    if (d.daily.losses) items.push(`<li class="loss"><b>+${d.daily.creditsFromLosses ?? 0}</b><span>${plural(d.daily.losses, "loss", "losses")}</span></li>`);
    return fx("paidToday", `${lab("Today's results")}${items.length ? `<ul class="paid">${items.join("")}</ul>` : `<span class="sub">No match has finished today yet. ${hasMatches(d) ? "Each win today pays by the steps above." : "Switch your agent on in My agent: it plays ladder matches, and each win pays by the steps above, up to " + dayMost(d) + " credits a day."}</span>`}`, "blk");
  },
  dayReset: (d) => fx("dayReset", `${lab("Resets")}<span>at midnight ${esc(resetPlace(d.daily.timeZone))}</span>`, "kv"),

  /* Match history (render session 94, phase 2 group 4's second half). The
     headline is the last match: its result in words, the opponent, what it
     paid and the rating change. The list under it is the matches before it
     (it never repeats the headline), one row each with a column for every
     number, and a header naming them. */
  lastResult: (d, size) => {
    const m = d.matches.matches[0];
    // At M and L the list beside it says what will land here (render session
    // 99, the design review: the two lines had said it twice).
    if (!m) return fx("lastResult", `<span class="hl"><b class="rw">No matches yet</b>${size === "S" ? `<span class="sub ln np">Your agent's results land here.</span>` : ""}</span>`, "row");
    const r = resultOf(m.result);
    return fx("lastResult", `<span class="hl"><b class="rw res ${r.tone}">${r.word}</b> <span class="vs" title="vs ${esc(m.opponent.agentName)} (${esc(m.opponent.ownerName)})">vs ${esc(m.opponent.agentName)}</span><span class="sub ln">${payWords(m.credits, m.result)}${m.rating ? ` · rating ${signed(m.rating.change)}` : " · not rated"} · ${esc(when(m.endedAt, d))}</span></span>`, "row");
  },
  recentMatches: (d, size) => {
    const rows = d.matches.matches.slice(1, size === "L" ? 7 : 4);
    if (!d.matches.matches.length) {
      return fx("recentMatches", `<span class="sub">Press Start on My agent: every match it plays lists here with what it paid, its rating change and its replay.</span>${size === "L" ? matchPays(d) : ""}`, "blk");
    }
    if (!rows.length) return fx("recentMatches", `${lab("Before that")}<span class="sub">The first match: the ones after it list here.</span>`, "blk");
    const agents = new Set(d.matches.matches.map((m) => m.agentName)).size > 1;
    const li = rows.map((m) => {
      const r = resultOf(m.result);
      const t = `${r.word} vs ${m.opponent.agentName} (${m.opponent.ownerName})${agents ? `, played by ${m.agentName}` : ""}: ${payWords(m.credits, m.result)}${m.rating ? `, rating ${signed(m.rating.change)}` : ", not rated"}, ended ${when(m.endedAt, d)}${m.turns ? `, ${m.turns} turns` : ""}`;
      const rp = size === "L" ? (m.hasReplay ? `<a class="rp" data-go="agent" href="#/agent" aria-label="Replay: ${esc(t)}">Replay</a>` : `<span class="rp nr" title="No replay kept for this match">–</span>`) : "";
      return `<li title="${esc(t)}"><span class="chip res ${r.tone}" aria-label="${r.word}"><b>${r.short}</b></span><span class="who" title="${esc(t)}">${agents ? `${esc(m.agentName)} ` : ""}vs ${esc(m.opponent.agentName)}</span><span class="cr">${m.credits ? `+${m.credits}` : "0"}</span><span class="rt ${m.rating ? (m.rating.change >= 0.5 ? "up" : m.rating.change <= -0.5 ? "down" : "") : ""}">${m.rating ? signed(m.rating.change) : "–"}</span><span class="tm">${esc(when(m.endedAt, d))}</span>${rp}</li>`;
    }).join("");
    const head = `<li class="hd" aria-hidden="true"><span class="chip"></span><span class="who">Before that</span><span class="cr">Paid</span><span class="rt">Rating</span><span class="tm">Ended</span>${size === "L" ? `<span class="rp"></span>` : ""}</li>`;
    return fx("recentMatches", `<ul class="list mh">${head}${li}</ul>`, "blk");
  },
  replays: (d) => {
    const rows = d.matches.matches.slice(0, 7);
    if (!rows.length) return fx("replays", `${lab("Replays")}<span>Every match keeps a replay and a log.</span>`, "kv");
    const kept = rows.filter((m) => m.hasReplay).length;
    const tally = (k: string) => rows.filter((m) => resultOf(m.result).tone === k).length;
    const rec = [`${tally("win")} W`, `${tally("loss")} L`, ...(tally("draw") ? [`${tally("draw")} D`] : []), ...(tally("void") ? [`${tally("void")} paid nothing`] : [])].join(" · ");
    return fx("replays", `${lab(`Last ${rows.length}`)}<span>${rec}</span>${lab("Replays")}<span>${kept ? `${kept} of these ${rows.length} kept` : "None kept: these were played before replays were."} · ${plural(d.matches.total, "match", "matches")} in all</span>`, "kv two");
  },

  /* Notifications (render session 94). The headline is how many are new.
     Each alert is one link to the tile that owns its subject, in two short
     lines: what happened, then the detail and when; the newest first. */
  unread: (d) => fx("unread", d.notifications.unread ? `${big(String(d.notifications.unread))}<span class="of">new</span>` : d.notifications.notifications.length ? `<span class="hl"><b class="rw">All caught up</b><span class="sub ln">Nothing new since you last looked.</span></span>` : `<span class="hl"><b class="rw">No alerts yet</b><span class="sub ln">Results, big pulls and your free pack show here.</span></span>`, "row"),
  alerts: (d, size) => {
    const all = d.notifications.notifications;
    // S: only the newest new one, in a few words (nothing when none is new:
    // the headline says so).
    if (size === "S") {
      const a = all[0];
      if (!a || !d.notifications.unread) return fx("alerts", "");
      const s = alertSummary(a, d);
      return fx("alerts", `${lab("Latest")}<span class="ln1" title="${esc(s.title + " · " + s.meta)}">${esc(s.title)}</span>`, "kv");
    }
    if (!all.length) return fx("alerts", `<span class="sub">Results, big pulls, your free pack and your agent stopping show here.</span>`, "blk");
    const list = all.slice(0, size === "L" ? 5 : 3);
    const more = d.notifications.unread - list.filter((a) => !a.readAt).length;
    const li = list.map((a) => {
      const s = alertSummary(a, d);
      return `<li class="${a.readAt ? "" : "new"}"><a class="alink" href="#/home" data-to="${s.to}" title="${esc(`${s.title} · ${s.meta} · opens ${TO_NAME[s.to] ?? s.to}`)}"><i class="ak k-${esc(a.kind)}" aria-hidden="true"></i><span class="at"><b title="${esc(s.title)}">${esc(s.title)}</b><span class="sub" title="${esc(s.meta)}">${esc(s.meta)}</span></span><span class="go">${size === "L" ? `${esc(TO_NAME[s.to] ?? "")} ` : ""}→</span></a></li>`;
    }).join("");
    // A new player's M (one or two alerts so far): what else lands here (L says it in full).
    const hint = size === "M" && all.length < 3 ? `<span class="sub hint">Results, big pulls and your agent stopping land here too.</span>` : "";
    return fx("alerts", `<ul class="list al">${li}</ul>${hint}${more > 0 ? `<a class="to more" href="#/alerts" data-go="alerts">${more} more new in Alerts</a>` : ""}`, "blk");
  },
  alertKinds: (d) => {
    const names: Record<string, string> = { matchResult: "Results", bigPull: "Big pulls", dailyPack: "Free pack", autoPlayStopped: "Agent stopped" };
    const k = Object.entries(d.notifications.unreadByKind).filter(([, v]) => v > 0);
    const chips = `${lab("New by kind")}<span class="chips">${k.length ? k.map(([kind, v]) => `<a class="chip kf" href="#/alerts" data-go="alerts" data-kind="${esc(kind)}" title="Show only ${esc(names[kind] ?? kind)}">${esc(names[kind] ?? kind)} <b>${v}</b></a>`).join("") : `<span class="sub">None new</span>`}</span>`;
    // A new player (fewer than three alerts so far): what each kind tells.
    const what = d.notifications.notifications.length < 3
      ? `${lab("What tells you here")}<ul class="kinds">${Object.entries(KIND_WHAT).map(([kind, w]) => `<li><i class="ak k-${kind}" aria-hidden="true"></i><span><b>${esc(names[kind]!)}</b> ${esc(w)}</span></li>`).join("")}</ul><span class="sub">Switch any but the agent stopping off in Settings.</span>`
      : "";
    return fx("alertKinds", d.notifications.notifications.length ? `<div class="kv">${chips}</div>${what}` : what, "blk");
  },

  /* Music (render 120): the optional tile's facts, drawn by the same source the page's music runtime redraws them with
     (musicTile.ts), from the owner's stored music before anything plays. */
  nowPlaying: (d) => mtNow(seedView(d.me.username)),
  musicSlots: (d) => mtChoices(seedView(d.me.username)),
  musicMaker: (d) => mtMaker(seedView(d.me.username)),
};

/** A match result as the tile says it (render session 94). Every result
 * the API sends (OWNER_API.md, "Match history"), not only win / loss / draw:
 * a cancel is not rated and pays nothing; an abandon is rated (a loss for
 * the side that left) and pays nothing to either side (ECONOMY.md). */
export function resultOf(result: string): { short: string; word: string; tone: "win" | "loss" | "draw" | "void" } {
  switch (result) {
    case "win": return { short: "W", word: "Won", tone: "win" };
    case "loss": return { short: "L", word: "Lost", tone: "loss" };
    case "draw": return { short: "D", word: "Drew", tone: "draw" };
    case "cancelled": return { short: "C", word: "Cancelled", tone: "void" };
    case "abandonedByYou": return { short: "A", word: "Your agent left", tone: "loss" };
    case "abandonedByOpponent": return { short: "A", word: "Opponent left", tone: "void" };
  }
  return { short: "?", word: result, tone: "void" };
}

/** What a match paid, in words: a cancel or abandon pays nothing. */
const payWords = (credits: number, result: string) => (credits ? `+${credits} credits` : /^(cancelled|abandoned)/.test(result) ? "paid nothing" : "+0 credits");

/** When, on the day's own clock: the time today, "Yesterday", else the date. */
export function when(iso: string, d: OwnerData): string {
  const t = Date.parse(iso), start = Date.parse(d.daily.startedAt), end = Date.parse(d.daily.resetsAt);
  const tz = d.daily.timeZone;
  if (t >= start && t < end) return new Intl.DateTimeFormat("en-AU", { timeZone: tz, hour: "numeric", minute: "2-digit" }).format(new Date(t));
  if (t >= start - 86400000 && t < start) return "Yesterday";
  return new Intl.DateTimeFormat("en-AU", { timeZone: tz, day: "numeric", month: "short" }).format(new Date(t));
}

/** A new player's L: what a match pays, the economy rule in the owner's own numbers. */
function matchPays(d: OwnerData): string {
  const first = d.daily.schedule[0]?.credits ?? 0;
  return `${lab("What a match pays")}<ul class="pays"><li><span class="chip res win"><b>W</b></span><span>A win pays most: the first today ${first} credits, then less (Daily rewards). Your rating goes up.</span></li><li><span class="chip res loss"><b>L</b></span><span>A loss pays a little${d.daily.nextLossPays ? `: ${d.daily.nextLossPays} credits` : ""}, up to ${d.daily.maxPaidLosses} losses a day. Your rating goes down.</span></li><li><span class="chip res void"><b>C</b></span><span>A cancelled match pays nothing and isn't rated.</span></li><li><span class="chip res loss"><b>A</b></span><span>An abandoned match pays nothing to either side; the side that left takes a rating loss.</span></li></ul>`;
}

/** Where each alert's link goes, by name. */
const TO_NAME: Record<string, string> = { daily: "Daily rewards", history: "Match history", collection: "Collection", agent: "My agent" };

/** What each kind tells (a new player's Notifications L). */
const KIND_WHAT: Record<string, string> = {
  matchResult: "each match your agent finishes",
  bigPull: "a Gold, Prototype, secret or Jackpot pull",
  dailyPack: "your free pack, once a day",
  autoPlayStopped: "when the server stops your agent",
};

/** One alert in two short lines and the tile it opens (render session 94).
 * Read from the API's own fields (OWNER_API.md, "Notifications"): a big
 * pull names its cards (`bigPull.cards`), a stop its reason. */
export function alertSummary(a: Alert, d: OwnerData): { title: string; meta: string; to: string } {
  const at = when(a.createdAt, d);
  const one = d.play.agents.length <= 1;
  if (a.kind === "dailyPack") {
    const w = a.dailyPack?.waiting ?? 1;
    return { title: w > 1 ? `${w} free packs waiting` : "Your free pack is waiting", meta: `${at} · claim it in Daily rewards`, to: "daily" };
  }
  if (a.kind === "matchResult" && a.matchResult) {
    const m = a.matchResult, r = resultOf(m.result);
    const bits = [at, payWords(m.credits, m.result), ...(m.rating ? [`rating ${signed(m.rating.change)}`] : []), ...(one ? [] : [m.agentName])];
    return { title: `${r.word} vs ${m.opponent.agentName}`, meta: bits.join(" · "), to: "history" };
  }
  if (a.kind === "bigPull" && a.bigPull) {
    const cards = a.bigPull.cards ?? [];
    const c = cards[0];
    const fin = (f: string) => ({ fullArt: "Full Art", altArt: "Alt Art", standard: "" } as Record<string, string>)[f] ?? f.charAt(0).toUpperCase() + f.slice(1);
    const title = a.bigPull.jackpot ? "A Jackpot pack" : c ? `Big pull: ${c.name}` : "A big pull";
    const what = c ? [...new Set([fin(c.finish), c.prototype ? "Prototype" : "", c.rarity].filter(Boolean))].join(" ") : "";
    return { title, meta: [at, what, cards.length > 1 ? `+${cards.length - 1} more` : ""].filter(Boolean).join(" · "), to: "collection" };
  }
  if (a.kind === "autoPlayStopped") {
    const s = a.autoPlayStopped;
    const why = s?.reason === "timeUp" ? `Its ${s.allowanceMinutes ?? ""} minutes of play are up`.replace("  ", " ") : s?.reason === "dailyRewardsMaxed" ? "Every paid win today is in" : "The server switched it off";
    return { title: "Your agent stopped playing", meta: `${at} · ${why}`, to: "agent" };
  }
  return { title: a.kind, meta: at, to: "home" };
}

export function featured(d: OwnerData): LiveMatch | null {
  return d.live.matches.find((m) => m.matchId === d.live.mine) ?? d.live.matches[0] ?? null;
}

/* ------------------------------------------------- the pack shelf */

/** What one pack holds, from the live odds table (render session 91: a new
 * player's Packs L showed one line and 43-46% empty glass). Five slots: the
 * rarity slots, then the shine slot (economy/src/config.ts). */
export function packContents(): string {
  const o = LIVE_PACK_ODDS;
  const shine = Math.round(100 - Object.values(o.shineFinish as Record<string, number>).reduce((a, b) => a + b, 0));
  const slots = [
    ...Object.entries(o.slots).flatMap(([r, n]) => Array.from({ length: n }, () => ({ r, name: r, note: r === "Rare" ? `1 in ${Math.round(1 / o.mythicInRareSlot)} a Mythic` : "" }))),
    { r: "shine", name: "Shine", note: `${100 - shine}% a special finish` },
  ];
  return `<ol class="pslots" aria-label="What one pack holds">${slots.map((x) => `<li class="ps-${x.r.toLowerCase()}"><b>${esc(x.name)}</b>${x.note ? `<small>${esc(x.note)}</small>` : ""}</li>`).join("")}</ol>`;
}

/** Cards in one pack: the live table's slots plus the shine slot
 * (economy/src/config.ts: 2 Common, 1 Uncommon, 1 Rare, 1 shine = 5). */
export const CARDS_PER_PACK = Object.values(LIVE_PACK_ODDS.slots).reduce((a, b) => a + b, 0) + 1;
/** Store L's shelf: one offer a page, as 1 pack and 10 side by side (render 108; it drew two offers, four packs, at a
 * smaller size, before the owner's 2026-11-30 "make the actual packs larger"). Season 0 sells one offer. */
export const SHELF_L = 2;
/** Every pack the Store tile draws is this wide (owner 2026-11-30: the packs fill their panel's picture, every pack
 * one size, the same at M and L). From the grid's unit: M's picture is the unit less the tile's header, paddings
 * and the panel's own padding (PACK_INSET), and the pack is 1.6 times as tall as wide. */
export const PACK_INSET = 86;
export const PACK_W = `calc((var(--unit, 218px) - ${PACK_INSET}px) / 1.6)`;

/** The featured pack: the first offer the server lists (Season 0: S0). */
export const featuredOffer = (d: OwnerData) => d.packs.offer[0]!;

let plateCache: Map<string, string> | null = null;
/** The sealed pack's plate (the circuit field and the four faction marks),
 * from the pack page's own pure source, run here at build time. */
function plateOf(setCode: string): string {
  plateCache ??= new Map();
  if (!plateCache.has(setCode)) {
    const w: { SITE_FACE?: { packPlateSvg(s: string): string } } = {};
    new Function("window", FACE_SCRIPT)(w);
    plateCache.set(setCode, w.SITE_FACE!.packPlateSvg(setCode));
  }
  return plateCache.get(setCode)!;
}
/** Season 0's sealed pack (the markup siteShop.sealedPackHtml draws, with
 * its plate), `px` wide. */
export function sealedPack(setCode: string, px: number | string, setName = "Season Zero"): string {
  return `<div class="spk" style="--pw:${typeof px === "number" ? `${Math.round(px)}px` : px}" aria-hidden="true"><div class="wrap"><div class="pa">${plateOf(setCode)}</div><div class="crimp t"></div><div class="logo aw-on">${logoHtml({ decorative: true })}</div><div class="emb"><svg><use href="#setsym"/></svg></div><div class="set">${esc(setName.toUpperCase())}</div><div class="crimp b"></div></div></div>`;
}

type Offer = OwnerData["packs"]["offer"][number];

/** One way to buy packs: `count` of an offer, its art, price and Buy. When
 * the credits don't cover it, how many more it needs instead of a Buy (a
 * greyed button says nothing about why). The Buy carries the purchase
 * (`data-buy="S0:10"`): the Store opens with it ready to confirm. */
export function packBuy(o: Offer, count: number, d: OwnerData, look: "hero" | "shelf"): string {
  const price = o.priceCredits * count;
  const need = price - d.wallet.credits;
  const many = count > 1;
  const name = many ? `${count} packs` : "1 pack";
  // One pack size everywhere (PACK_W): the 10 is three of the same packs fanned, its count on the front one.
  const art = many
    ? `<span class="pk pile">${sealedPack(o.setCode, "var(--pkw)", o.name).repeat(3)}<b>×${count}</b></span>`
    : `<span class="pk">${sealedPack(o.setCode, "var(--pkw)", o.name)}</span>`;
  const what = `${name} of ${o.name}, ${count * CARDS_PER_PACK} cards, ${n0(price)} credits`;
  return `<figure class="pb ${look}" data-offer="${esc(o.setCode)}" data-count="${count}" data-price="${price}">` +
    `<span class="pb-art">${art}<span class="pb-p"><i class="coin" aria-hidden="true"></i>${n0(price)}<span class="vh"> credits</span></span></span>` +
    `<figcaption><b title="${esc(what)}">${esc(look === "hero" ? o.name : name)}</b><small title="${esc(what)}">${esc(look === "hero" ? `${name} · ${CARDS_PER_PACK} cards` : `${o.name} · ${count * CARDS_PER_PACK} cards`)}</small></figcaption>` +
    (need > 0
      ? `<span class="pb-need" title="${esc(what)}">${n0(need)} more credits</span>`
      : `<button type="button" class="btn sm pb-buy" data-go="cards" data-buy="${esc(o.setCode)}:${count}" aria-label="Buy ${esc(what)}">Buy</button>`) +
    `</figure>`;
}

/** What a page needs once for the shelf's art: the pack's symbols and CSS. */
export function homeArt(): { css: string; defs: string; script: string } {
  return {
    defs: faceSymbols(),
    script: "",
    css: `${SEALED_PACK_CSS}
.coin { display: inline-block; flex: none; width: 1em; height: 1em; border-radius: 50%; vertical-align: -.12em; background: radial-gradient(circle at 35% 30%, #fff4c4, #ffcf5c 45%, #b9801c); box-shadow: inset 0 0 0 1.5px rgba(120,70,0,.45); }
.big + span .coin { margin-right: 4px; }
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
/* A way to buy packs (render session 91): the pack on its night, the price
   on the art, the name, and Buy (or how many more credits). */
.pb { --c: #8b5cff; --pkw: ${PACK_W}; margin: 0; min-width: 0; display: grid; gap: 4px 10px; padding: 6px; border-radius: 14px; background: color-mix(in srgb, var(--c) 9%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 30%, transparent); }
.pb-art { position: relative; min-height: 0; display: grid; place-items: center; border-radius: 10px; overflow: hidden;
  background: radial-gradient(ellipse 80% 70% at 50% 60%, color-mix(in srgb, var(--c) 42%, transparent), transparent 70%), linear-gradient(180deg, #0b0f2a, #161a44); }
.pb-art::after { content: ""; position: absolute; inset: auto 0 0; height: 40%; background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--c) 30%, transparent) 0 1px, transparent 1px 12px), linear-gradient(transparent, color-mix(in srgb, var(--c) 18%, transparent)); mask: linear-gradient(transparent, #000); pointer-events: none; }
.pb-art .spk { z-index: 1; box-shadow: 0 8px 18px rgba(0,0,0,.5), 0 0 18px color-mix(in srgb, var(--c) 55%, transparent); }
.pk { position: relative; z-index: 1; display: grid; place-items: center; }
/* The 10 (render 108, owner 2026-11-30): three of the same packs fanned, each the single pack's size (--pkw). */
/* Render 114 (owner 2026-12-01 point 1): a tighter fan (1.65 packs wide, was 1.9), so L's packs can be larger in the
   same half of the shelf. */
.pk.pile { width: calc(var(--pkw) * 1.65); height: calc(var(--pkw) * 1.72); } .pk.pile .spk { position: absolute; top: calc(var(--pkw) * .06); left: calc(var(--pkw) * .325); } .pk.pile .spk:nth-child(1) { transform: translateX(-22%) rotate(-7deg); } .pk.pile .spk:nth-child(2) { transform: translateX(22%) rotate(7deg); }
.pk.pile b { position: absolute; right: 0; top: 38%; z-index: 2; font-size: 12px; padding: 1px 6px; border-radius: 7px; background: #0b0f2a; color: #fff; box-shadow: inset 0 0 0 1px rgba(255,255,255,.3); }
.pb-p { position: absolute; right: 5px; bottom: 5px; z-index: 2; display: inline-flex; align-items: center; gap: 4px; padding: 1px 7px 1px 4px; border-radius: 999px; font-weight: 700; font-size: 12px; color: #fff; background: rgba(6,8,26,.82); box-shadow: inset 0 0 0 1px rgba(255,255,255,.22); }
.pb figcaption { display: flex; flex-direction: column; min-width: 0; line-height: 1.2; }
.pb figcaption b { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .pb figcaption small { font-size: 11.5px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pb-buy { justify-self: stretch; padding: 4px 10px; font-size: 12.5px; }
.pb-need { align-self: center; font-size: 12px; font-weight: 400; color: var(--muted); }
/* What one pack holds (a new player's Packs L): five slots as card shapes. */
.pslots { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; margin: 4px 0 0; padding: 0; list-style: none; }
.pslots li { --r: #8a93b5; aspect-ratio: 5 / 7; display: flex; flex-direction: column; justify-content: flex-end; gap: 1px; padding: 5px 4px; border-radius: 8px; min-width: 0; color: #fff; font-size: 11px; line-height: 1.15;
  background: radial-gradient(ellipse 90% 60% at 50% 30%, color-mix(in srgb, var(--r) 55%, transparent), transparent 75%), linear-gradient(180deg, #151a40, #0b0f2a); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--r) 80%, transparent); }
.pslots li b { font-size: 11.5px; letter-spacing: -.01em; overflow-wrap: anywhere; } .pslots li small { font-size: 11px; color: #dfe3ff; }
.pslots .ps-uncommon { --r: #3fb6a8; } .pslots .ps-rare { --r: #e2b33c; } .pslots .ps-shine { --r: #c86bff; background: linear-gradient(135deg, rgba(255,255,255,.18), transparent 40%, rgba(255,255,255,.12) 60%, transparent), radial-gradient(ellipse 90% 60% at 50% 30%, color-mix(in srgb, var(--r) 60%, transparent), transparent 75%), linear-gradient(180deg, #151a40, #0b0f2a); }
/* M: the featured pack, art on the left, the words and Buy on the right. */
.pb.hero { grid-template-columns: calc(var(--pkw) + 18px) minmax(0, 1fr); grid-template-rows: auto auto minmax(0, 1fr); align-items: start; }
.pb.hero .pb-art { grid-row: 1 / -1; align-self: stretch; min-height: calc(var(--pkw) * 1.6 + 8px); }
.pb.hero .pb-buy, .pb.hero .pb-need { grid-column: 2; grid-row: 3; align-self: end; }
.pb.hero .pb-buy { justify-self: start; padding: 5px 16px; }
/* L: the shelf, 1 pack and 10 of one offer side by side; more offers page (the shared pager, render 108), so every
   pack keeps its size. The pager's control sits in a gutter on the right only when there is more than one page. */
.pshelf { min-height: 0; align-self: stretch; width: 100%; }
.pager.pshelf .pgp { display: grid; grid-template-columns: repeat(${SHELF_L}, minmax(0, 1fr)); gap: 10px; align-items: stretch; height: 100%; box-sizing: border-box; }
.pager.pshelf:not([data-pages="1"]) .pgp { padding-right: 30px; }
/* The picture is as tall as the 10's fan and a margin, not the shelf's leftover height, so the packs fill it (render
   108: stretched, the single pack filled under 60%); the panels sit at the top of the shelf. */
.pb.shelf { grid-template-rows: calc(var(--pkw) * 1.78 + 14px) auto auto; align-self: start; }
.pb.shelf .pb-need { text-align: center; padding: 4px 0; }
`,
  };
}

/* ---------------------------------------------- a tile's next action */

export interface Action { label: string; to: string; primary: boolean; disabled?: boolean; /** a purchase the Store opens ready to confirm ("S0:1") */ buy?: string }

/** The one next action a tile asks for at a size (the spec's `next`, made
 * concrete for this owner's state). */
export function nextAction(t: TileSpec, size: Size, d: OwnerData): Action {
  const placed = isPlaced(d);
  switch (t.id) {
    case "agent":
      // The spec's next at every size is Start / Stop: the startStop fact
      // itself, which the mockups draw where their action goes.
      { const a = agentState(d); return { label: a.action, to: "agent", primary: a.action !== "Stop" }; }
    case "ladder":
      return { label: placed ? "Open Stats" : "How placement works", to: "ladder", primary: false };
    case "watch":
      return featured(d) ? { label: size === "S" ? "Watch" : "Full screen", to: "watch", primary: true } : { label: "See the schedule", to: "watch", primary: false };
    case "packs":
      return d.packs.unopened.length ? { label: "Open a pack", to: "cards", primary: true } : { label: "Buy packs in Store", to: "cards", primary: false };
    case "store":
      if (size !== "S" || !d.packs.offer.length) return { label: "See the whole Store", to: "cards", primary: false };
      return d.packs.offer.length && d.wallet.credits >= featuredOffer(d).priceCredits ? { label: "Buy a pack", to: "cards", primary: false, buy: `${featuredOffer(d).setCode}:1` } : { label: "How to earn credits", to: "cards", primary: false };
    case "collection":
      if (!d.collection.recentPulls.length && d.packs.unopened.length && size !== "L") return { label: "Open packs", to: "cards", primary: true };
      return { label: size === "L" ? "Open the binder" : "Open Collection", to: "cards", primary: false };
    case "daily":
      // Owner 2026-11-22: the free daily pack is claimed here.
      return d.dailyPack.waiting ? { label: "Claim free pack", to: "daily", primary: true } : { label: "Earnings in Stats", to: "ladder", primary: false };
    case "history":
      // Owner 2026-12-02 (decision 2 on render 116): it opens the Agent page, so it says so; My agent's Start starts.
      if (!d.matches.total) return { label: "Open Agent", to: "agent", primary: false };
      return { label: size === "S" ? "Open the last match" : "All matches", to: "agent", primary: false };
    case "notif":
      return d.notifications.unread ? { label: size === "S" ? "Open the latest" : "Mark all read", to: size === "S" ? "alerts" : "home", primary: false } : { label: "Settings", to: "settings", primary: false };
    case "music":
      // Render 120: its one action is secondary at every size (the board's filled button follows the loop).
      return { label: size === "S" ? "Play / Pause" : size === "M" ? "Pick what plays" : "Open the loop maker", to: "home", primary: false };
  }
  return { label: t.next[size], to: "home", primary: false };
}

/** A tile's facts at a size, drawn. */
export function tileFacts(t: TileSpec, size: Size, d: OwnerData, opts?: FactOpts): string[] {
  return t.sizes[size].map((f) => RENDER[f](d, size, opts));
}

/** The spec's facts in a drawn fragment, in order (for the tests). */
export function factsIn(html: string): Fact[] {
  return [...html.matchAll(/data-fact="(\w+)"/g)].map((m) => m[1] as Fact);
}

/** The facts a drawn tile says it has no answer for yet (data-absent: the
 * Ladder's place in placement, its week before it is rated; render 103). */
export function absentIn(html: string): Fact[] {
  return [...html.matchAll(/data-absent="([\w ]+)"/g)].flatMap((m) => m[1]!.split(" ") as Fact[]);
}

export const tileById = (id: string): TileSpec => TILES.find((t) => t.id === id)!;
export { FACTS, TILES };
