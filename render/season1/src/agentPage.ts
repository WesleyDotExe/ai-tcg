// The Season 1 Agent page (render session 111; the owner's 2026-12-01 order, point 7: "111 the Agent page").
// Fenced off: nothing outside render/season1/ imports this.
//
// The menu's promise for Agent (PLACES_C): "Start / Stop and play time", "the play style and the deck", "connect or
// add an agent". The Home's My agent tile answers "is my agent playing, and how do I steer it?" at a glance; this
// page is where the steering lives. One job per section, one hero for the page:
//
//   1. The agent (the hero): its portrait in the state ring, the name, the state in words, Start / Stop (the loop's
//      one filled button) with the play-time line, today's record. The same state function as the tile
//      (homeFacts.agentState), so the two never disagree.
//   2. Play time and 3. Play style: the panels the Home prototype already drew (render 90 and 106), kept as built;
//      the page script fills them (homePage.ts timePanel / stylePanel).
//   4. The deck: who picks it (the agent builds it, or a deck you picked), the deck it plays now with its faction,
//      its cost curve and its card types drawn from the engine's own card data, the full list behind a disclosure,
//      whether it needs a rebuild and why (Rebuild now), and the faction lock with each faction marked buildable or
//      not ("16 of 20 cards").
//   5. Your agents: the connected one and the others (Connect), and adding one.
//
// Everything is read from the owner API's answers (server/OWNER_API.md, "The play settings", "Rebuild now",
// "Auto-play"): `GET /api/play` already carries the deck choice, the lock, `lockable`, the decks, the agents and the
// rebuild reasons. Nothing here invents a field. The changes a person makes are the API's own requests (named on
// each control as data-api), confirmed first; this prototype only says what would be sent.
//
// Pure: the view (agentPageView) is plain data, tested on its own; the HTML (agentPageHtml) is drawn from it.

import { CARD_REGISTRY } from "@ai-tcg/engine";
import { FACTION_HEX, esc } from "../../src/site/siteModel.js";
import { FMARK_CSS, factionMarkSvg } from "./factionMark.js";
import { avatarSvg } from "../../src/avatar.js";
import { agentState, styleTag, TICK, type OwnerData } from "./homeFacts.js";
import { playTimeNow, startChoiceHtml } from "./playTime.js";

/* ------------------------------------------------------------------ the API's extra fields */

/** `DeckStatus` (OWNER_API.md "The play settings"): the fields this page reads. */
export interface DeckStatus {
  deckId: string;
  name: string;
  active?: boolean;
  complete?: boolean;
  missing?: unknown[];
  cards: number;
  faction: string | null;
  list?: { cardId: string; copies: number }[];
  builtFrom?: { style: string; factionLock?: string | null; rule?: string } | null;
}
export interface Lockable { faction: string; buildable: boolean; cards: number; needed: number }
export interface RebuildJob { state: "running" | "done" | "failed"; error?: string | null; result?: { faction: string; cards: number } | null }
/** `GET /api/play` beyond what the Home's tiles read (OwnerData["play"] keeps the tiles' subset). */
export interface PlaySettings {
  deckChoice: string;
  factionLock?: string | null;
  lockable?: Lockable[];
  activeDeck: DeckStatus | null;
  agentDeck: DeckStatus | null;
  decks?: DeckStatus[];
  rebuild: { reasons: string[]; job?: RebuildJob | null };
}
const settings = (d: OwnerData) => d.play as unknown as OwnerData["play"] & PlaySettings;

/* ------------------------------------------------------------------ the view */

export const COST_BUCKETS = ["0–1", "2", "3", "4", "5", "6", "7+"] as const;
const bucketOf = (cost: number) => (cost <= 1 ? 0 : cost >= 7 ? 6 : cost - 1);
export const TYPE_ORDER = ["Unit", "Command", "Directive", "Tool"] as const;
const TYPE_WORD: Record<string, [string, string]> = { Unit: ["unit", "units"], Command: ["command", "commands"], Directive: ["directive", "directives"], Tool: ["tool", "tools"] };

export interface DeckRow { cardId: string; name: string; cost: number; type: string; faction: string; copies: number; stats: string | null }
export interface DeckView {
  deckId: string;
  name: string;
  faction: string | null;
  cards: number;
  /** Copies at each cost, COST_BUCKETS' order. */
  curve: number[];
  /** Copies of each card type, TYPE_ORDER's order (a type with none is 0). */
  types: number[];
  neutral: number;
  /** The mean cost of a copy, one decimal. */
  meanCost: number;
  rows: DeckRow[];
  /** "Built for Calculator" (the agent's deck) or null (a deck you saved). */
  builtFor: string | null;
  /** Cards the list names that the registry doesn't know (never expected; counted, never guessed). */
  unknown: number;
}

/** A deck's numbers from its list and the engine's own cards (CARD_REGISTRY): the cost curve, the types, the rows
 * sorted by cost then name. */
export function deckView(deck: DeckStatus, styles: { id: string; name: string }[]): DeckView {
  const curve = COST_BUCKETS.map(() => 0), types = TYPE_ORDER.map(() => 0);
  const rows: DeckRow[] = [];
  let neutral = 0, costSum = 0, copies = 0, unknown = 0;
  for (const e of deck.list ?? []) {
    const c = CARD_REGISTRY.get(e.cardId);
    if (!c) { unknown += e.copies; continue; }
    curve[bucketOf(c.cost)]! += e.copies;
    const ti = TYPE_ORDER.indexOf(c.type as (typeof TYPE_ORDER)[number]);
    if (ti >= 0) types[ti]! += e.copies;
    if (c.faction === "Neutral") neutral += e.copies;
    costSum += c.cost * e.copies; copies += e.copies;
    rows.push({ cardId: c.id, name: c.name, cost: c.cost, type: c.type, faction: c.faction, copies: e.copies, stats: c.type === "Unit" ? `${c.attack}/${c.health}` : null });
  }
  rows.sort((a, b) => a.cost - b.cost || a.name.localeCompare(b.name));
  const style = deck.builtFrom ? styles.find((s) => s.id === deck.builtFrom!.style) : undefined;
  return {
    deckId: deck.deckId, name: deck.name, faction: deck.faction, cards: deck.cards, curve, types, neutral,
    meanCost: copies ? Math.round((costSum / copies) * 10) / 10 : 0, rows,
    builtFor: deck.builtFrom ? `Built for ${style?.name ?? deck.builtFrom.style}${deck.builtFrom.factionLock ? `, locked to ${deck.builtFrom.factionLock}` : ""}` : null,
    unknown,
  };
}

export interface LockOption { faction: string | null; label: string; current: boolean; buildable: boolean; note: string; ask: string }
export interface AgentPageView {
  agent: { name: string; id: string } | null;
  state: ReturnType<typeof agentState>;
  today: string;
  /** "agent": the agent builds its deck; "forced": it plays a deck the owner picked. */
  choice: "agent" | "forced";
  /** The deck it plays now (the forced deck, or the agent's own), or null before the agent's first build. */
  deck: DeckView | null;
  /** The decks the owner has saved, other than the agent's own (the ones a person can pick). */
  saved: { deckId: string; name: string; faction: string | null; cards: number; active: boolean; complete: boolean }[];
  rebuild: { needed: boolean; reasons: string[]; running: boolean; failed: string | null; canRun: boolean; why: string };
  lock: LockOption[];
  agents: { id: string; name: string; style: string; connected: boolean }[];
  live: boolean;
}

/** The reasons the store gives (`agentDeckRebuildReasons`), in a person's words where the wording is the store's own
 * shorthand; anything else is shown as sent. */
export function reasonWords(r: string): string {
  if (/hasn't built a deck yet/.test(r)) return "It hasn't built a deck yet.";
  if (/builder's rule changed/.test(r)) return "The way decks are built has changed since its last build.";
  return r.charAt(0).toUpperCase() + r.slice(1) + (/[.!?]$/.test(r) ? "" : ".");
}

export function agentPageView(d: OwnerData): AgentPageView {
  const p = settings(d);
  const ag = d.play.connectedAgent;
  const w = d.daily.wins.length, l = d.daily.losses;
  const choice = p.deckChoice === "forced" ? "forced" : "agent";
  const plays = choice === "forced" ? p.activeDeck : p.agentDeck ?? null;
  const job = p.rebuild.job ?? null;
  const running = job?.state === "running";
  const reasons = choice === "forced" ? [] : p.rebuild.reasons.map(reasonWords);
  const lockNow = p.factionLock ?? null;
  const lockable = p.lockable ?? [];
  const anyAsk = "Let it choose its faction? It builds from every faction you hold cards for, at its next build.";
  const lock: LockOption[] = [
    { faction: null, label: "Any faction", current: lockNow === null, buildable: true, note: "It picks the faction that plays best", ask: anyAsk },
    ...lockable.map((x) => ({
      faction: x.faction, label: x.faction, current: lockNow === x.faction, buildable: x.buildable,
      note: x.buildable ? `Enough cards for a deck` : `${x.cards} of ${x.needed} cards: ${x.needed - x.cards} short`,
      ask: x.buildable
        ? `Lock it to ${x.faction}? Its next build plays ${x.faction} only.`
        : `Lock it to ${x.faction}? You hold ${x.cards} of the ${x.needed} cards a deck needs, so until you have ${x.needed - x.cards} more it sits out every round.`,
    })),
  ];
  const savedDecks = (p.decks ?? []).filter((x) => x.deckId !== p.agentDeck?.deckId);
  return {
    agent: ag ? { name: ag.name, id: ag.agentId } : null,
    state: agentState(d),
    today: w + l ? `${w} won · ${l} lost` : "No matches yet",
    choice,
    deck: plays ? deckView(plays, d.play.playStyles) : null,
    saved: savedDecks.map((x) => ({ deckId: x.deckId, name: x.name, faction: x.faction, cards: x.cards, active: !!x.active && choice === "forced", complete: x.complete !== false })),
    rebuild: {
      needed: reasons.length > 0, reasons, running, failed: job?.state === "failed" ? job.error ?? "The build failed." : null,
      canRun: choice === "agent" && !running && !!ag,
      why: choice === "forced" ? "It plays the deck you picked, so it doesn't build one." : running ? "Building now: it plays practice games to pick its best list. It takes a few minutes." : reasons.length ? "" : "Its deck matches your cards and its play style.",
    },
    lock,
    agents: d.play.agents.map((a) => ({ id: a.agentId, name: a.name, style: d.play.playStyles.find((s) => s.id === (a as { playStyle?: string }).playStyle)?.name ?? "", connected: a.agentId === ag?.agentId })),
    live: !!d.play.liveMatch,
  };
}

/* ------------------------------------------------------------------ the HTML */

const plural = (n: number, w: [string, string]) => `${n} ${n === 1 ? w[0] : w[1]}`;
// A faction is marked by its emblem, drawn as a crisp vector at these sizes (render 125; ART.md, "Faction emblems").
const facChip = (f: string | null) => f ? `<span class="fchip" style="--fc:${FACTION_HEX[f] ?? FACTION_HEX.Neutral}">${factionMarkSvg(f, { px: 15 })}${esc(f)}</span>` : "";
const facMark = (f: string) => factionMarkSvg(f, { px: 16, cls: "fdot" });

/** The hero: the agent itself. The portrait is the tile's (AGENT_CSS .port), larger. */
function heroHtml(v: AgentPageView, d: OwnerData): string {
  const a = v.state;
  const name = v.agent?.name ?? "No agent yet";
  const port = `<span class="port ${a.tone}" aria-hidden="true"><span class="pring"></span><span class="pimg">${avatarSvg(v.agent?.name ?? "No agent")}</span>${a.tone === "live" ? `<span class="plive">Live</span>` : ""}</span>`;
  const btn = !v.agent
    ? `<a class="btn pri" href="#agents" data-step="start">Connect an agent</a>`
    : a.action === "Stop"
      ? `<button type="button" class="btn" data-api="PUT /api/play/auto-play {on:false}">Stop</button>`
      : `<button type="button" class="btn pri" data-step="start" data-api="PUT /api/play/auto-play {on:true, minutes}">${esc(a.action)}</button>${startChoiceHtml(d, esc)}`;
  const watch = v.live ? `<a class="btn" href="#/watch" data-go="watch">Watch its match</a>` : "";
  return `<section class="ap-hero" aria-labelledby="ap-name">${port}<div class="ap-id">` +
    `<h2 id="ap-name" class="ap-nm">${esc(name)}</h2>` +
    `<p class="ap-st"><span class="pill2 ${a.tone}">${esc(a.label)}</span><span class="why">${esc(a.why)}</span></p>` +
    `<div class="ap-act">${btn}${watch}</div>` +
    (v.agent ? `<p class="kv"><span>Today</span><b>${esc(v.today)}</b></p>` : "") +
    `</div></section>`;
}

/** The cost curve: one bar per cost, the copies on it (and in the table's words for a screen reader). */
function curveHtml(dv: DeckView): string {
  const max = Math.max(1, ...dv.curve);
  const bars = dv.curve.map((n, i) => `<li style="--h:${(n / max).toFixed(3)}"><b>${n || ""}</b><i aria-hidden="true"></i><span>${COST_BUCKETS[i]}</span></li>`).join("");
  const words = dv.curve.map((n, i) => `${n} at cost ${COST_BUCKETS[i]}`).join(", ");
  return `<figure class="curve"><figcaption><b>Cost curve</b><small>average ${dv.meanCost.toFixed(1)} energy</small></figcaption><ol aria-label="Cards by energy cost: ${esc(words)}">${bars}</ol></figure>`;
}

function deckHtml(v: AgentPageView): string {
  const dv = v.deck;
  const who = [
    { id: "agent", label: "Your agent builds it", note: "From the cards you hold, for its play style. It rebuilds when they change.", ask: "Let your agent build its own deck again? It plays its own build from its next match." },
    { id: "forced", label: "A deck you picked", note: v.saved.length ? "It plays the saved deck you choose, as it is." : "Save a deck in the binder to pick it here.", ask: v.saved.length ? `Play a deck you picked? Choose which below.` : "" },
  ].map((o) => {
    const on = v.choice === o.id;
    const dis = !on && o.id === "forced" && !v.saved.length;
    return `<li><button type="button" class="opt${on ? " now" : ""}" data-ask="${esc(o.ask)}" data-ok="${o.id === "agent" ? "Let it build" : "Pick a deck"}" data-api="PUT /api/play/deck-choice {choice:${o.id}}" aria-pressed="${on}"${dis ? " disabled" : ""}><b>${esc(o.label)}</b>${on ? `<i class="cur"><i class="tick" aria-hidden="true">${TICK}</i>Now</i>` : ""}<span>${esc(o.note)}</span></button></li>`;
  }).join("");
  const plays = dv
    ? `<div class="deckcard" style="--fc:${FACTION_HEX[dv.faction ?? "Neutral"] ?? FACTION_HEX.Neutral}"><div class="dc-h"><h4>${esc(dv.name)}</h4>${facChip(dv.faction)}<span class="dc-n">${dv.cards} cards</span></div>` +
      `<p class="why">${esc(dv.builtFor ? dv.builtFor + "." : "A deck you saved.")} ${esc(TYPE_ORDER.map((t, i) => dv.types[i] ? plural(dv.types[i]!, TYPE_WORD[t]!) : "").filter(Boolean).join(", "))}${dv.neutral ? `; ${dv.neutral} of them neutral` : ""}.</p>` +
      curveHtml(dv) +
      `<details class="dlist"><summary>All ${dv.rows.length} different cards</summary><table><thead><tr><th scope="col">Cost</th><th scope="col">Card</th><th scope="col">Type</th><th scope="col"><span class="vh">Copies</span>×</th></tr></thead><tbody>` +
      dv.rows.map((r) => `<tr><td class="c">${r.cost}</td><td>${facMark(r.faction)}${esc(r.name)}</td><td class="t">${esc(r.type)}${r.stats ? ` · ${r.stats}` : ""}${r.faction === "Neutral" ? " · Neutral" : ""}</td><td class="x">${r.copies}</td></tr>`).join("") +
      `</tbody></table></details></div>`
    : `<div class="deckcard empty"><p><b>No deck yet.</b> ${v.agent ? "It builds one from the cards you hold." : "Connect an agent first."}</p></div>`;
  const rb = v.rebuild;
  const rebuild = v.choice === "agent"
    // An agent with no deck yet is due its first build, not a rebuild (render 127, the checkpoint's walk): the same
    // request (the API's "Rebuild now"), in the words a new player reads.
    ? `<div class="rebuild${rb.needed ? " due" : ""}" role="group" aria-labelledby="rb-h"><p id="rb-h"><b>${rb.running ? "Building…" : rb.needed ? (dv ? "A rebuild is due" : "Its first deck is due") : "Up to date"}</b></p>` +
      (rb.needed ? `<ul class="reasons">${rb.reasons.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>` : rb.why ? `<p class="why">${esc(rb.why)}</p>` : "") +
      (rb.failed ? `<p class="why err">The last build failed: ${esc(rb.failed)}</p>` : "") +
      (rb.canRun ? `<button type="button" class="btn" id="ap-rebuild" data-api="POST /api/play/rebuild"${dv ? "" : " data-first"}>${dv ? "Rebuild now" : "Build its deck now"}</button><p class="why" role="status" id="ap-rb-st"></p>` : "") + `</div>`
    : "";
  const picks = v.choice === "forced" || v.saved.length
    ? `<div class="picks"${v.choice === "forced" ? "" : " hidden"} id="ap-picks"><p><b>Your saved decks</b></p><ul class="opts">${v.saved.map((s) => `<li><button type="button" class="opt${s.active ? " now" : ""}" data-ask="${esc(`Play ${s.name}? Your agent plays it as it is from its next match.`)}" data-ok="Play this deck" data-api="PUT /api/play/active-deck {deckId}" aria-pressed="${s.active}"${s.complete ? "" : " disabled"}><b>${esc(s.name)}</b>${s.active ? `<i class="cur"><i class="tick" aria-hidden="true">${TICK}</i>Now</i>` : ""}<span>${facChip(s.faction)} ${s.cards} cards${s.complete ? "" : ": missing cards"}</span></button></li>`).join("")}</ul></div>`
    : "";
  const lock = v.choice === "agent"
    ? `<div class="lock"><p><b>Faction</b> <small>which faction it builds for</small></p><ul class="opts lk">${v.lock.map((o) => `<li><button type="button" class="opt${o.current ? " now" : ""}${o.buildable ? "" : " short"}" data-ask="${esc(o.ask)}" data-ok="${o.faction ? `Lock to ${esc(o.faction)}` : "Any faction"}" data-api="PUT /api/play/faction-lock {faction:${o.faction ?? "null"}}" aria-pressed="${o.current}"${o.faction ? ` style="--fc:${FACTION_HEX[o.faction]}"` : ""}><b>${o.faction ? facMark(o.faction) : ""}${esc(o.label)}</b>${o.current ? `<i class="cur"><i class="tick" aria-hidden="true">${TICK}</i>Now</i>` : ""}<span>${o.buildable ? "" : `<i class="warnmark" aria-hidden="true">!</i>`}${esc(o.note)}</span></button></li>`).join("")}</ul></div>`
    : "";
  return `<section class="pg ps ap-deck" id="deck" aria-labelledby="dk-h"><h2 id="dk-h">Deck</h2>` +
    `<div class="ap-choice" data-group="deck"><p class="sub">Who picks the deck it plays</p><ul class="opts two">${who}</ul></div>${picks}` +
    `<p class="lbl">It plays now</p>${plays}${rebuild}${lock ? `<div class="ap-choice" data-group="lock">${lock}</div>` : ""}</section>`;
}

function agentsHtml(v: AgentPageView): string {
  const rows = v.agents.map((a) => `<li class="agrow${a.connected ? " on" : ""}"><span class="av" aria-hidden="true">${avatarSvg(a.name)}</span><span class="an"><b>${esc(a.name)}</b><small>${esc(a.style)}${a.connected ? " · plays on the ladder" : " · not playing"}</small></span>` +
    (a.connected ? `<i class="cur"><i class="tick" aria-hidden="true">${TICK}</i>Connected</i>` : `<button type="button" class="btn" data-ask="${esc(`Connect ${a.name}? It takes over on the ladder from the next round${v.live ? ", after the match on now" : ""}; your cards, credits and rating stay with you.`)}" data-ok="Connect ${esc(a.name)}" data-api="a connect request (not in the owner API yet)">Connect</button>`) + `</li>`).join("");
  return `<section class="pg ps ap-agents ap-choice" data-group="agents" id="agents" aria-labelledby="ag-h"><h2 id="ag-h">Your agents</h2>` +
    `<p class="sub">${v.agents.length ? "One plays at a time: the connected one." : "You have no agent yet."}</p>` +
    (rows ? `<ul class="agents">${rows}</ul>` : "") +
    `<div class="addag"><p><b>Add an agent</b></p><p class="why">Run your own (it speaks the game's open protocol) or let the house make one for you. Adding comes with Season 1's sign-up.</p></div></section>`;
}

/** The page's body: the hero, then two columns (Play time and Play style on the left, filled by the page script into
 * #ap-time / #ap-style; the deck on the right), then your agents. */
export function agentPageHtml(d: OwnerData): string {
  const v = agentPageView(d);
  return `<div class="ap">${heroHtml(v, d)}<div class="ap-cols"><div class="ap-col"><div id="ap-time"></div><div id="ap-style"></div></div><div class="ap-col">${deckHtml(v)}</div></div>${agentsHtml(v)}</div>`;
}

/** The time the page's Play time line reads (for the check: the hero's line agrees with the section). */
export const heroPlayTime = (d: OwnerData) => playTimeNow(d);

/** One generic confirm for every choice on the page (deck choice, saved deck, faction, connect): a press marks the
 * option and asks, in the option's own words (data-ask); OK says what was sent, Keep puts it back. Nothing is sent
 * by the prototype. */
export const AGENT_PAGE_JS = `(() => {
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const box = (g) => { let b = g.querySelector(':scope > .confirm, :scope > .saved'); return b; };
  const clear = (g) => { g.querySelectorAll(':scope > .confirm, :scope > .saved').forEach((x) => x.remove()); };
  document.addEventListener('click', (e) => {
    const main = document.querySelector('.ap');
    if (!main) return;
    const ok = e.target.closest('.ap-ok'), keep = e.target.closest('.ap-keep');
    if (ok || keep) {
      const g = (ok || keep).closest('.ap-choice');
      const pend = g.querySelector('[data-pending]');
      if (ok && pend) {
        g.querySelectorAll('[aria-pressed]').forEach((o) => { const on = o === pend; o.setAttribute('aria-pressed', String(on)); o.classList.toggle('now', on); });
        if (g.dataset.group === 'deck') { const p = document.getElementById('ap-picks'); if (p) p.hidden = pend.dataset.api.indexOf('forced') < 0; }
      } else g.querySelectorAll('[aria-pressed]').forEach((o) => o.setAttribute('aria-pressed', String(o.classList.contains('now'))));
      const sent = ok && pend ? pend.dataset.api : '';
      if (pend) delete pend.dataset.pending;
      clear(g);
      if (ok) { const s = document.createElement('p'); s.className = 'saved'; s.setAttribute('role', 'status'); s.tabIndex = -1; s.textContent = 'Saved (prototype: the site sends ' + sent + ').'; g.appendChild(s); s.focus({ preventScroll: true }); }
      else if (pend) pend.focus({ preventScroll: true });
      return;
    }
    const o = e.target.closest('.ap-choice [data-ask]');
    if (o && !o.disabled) {
      const g = o.closest('.ap-choice');
      if (o.classList.contains('now')) { clear(g); return; }
      g.querySelectorAll('[data-pending]').forEach((x) => delete x.dataset.pending);
      o.dataset.pending = '1';
      g.querySelectorAll('[aria-pressed]').forEach((x) => x.setAttribute('aria-pressed', String(x === o)));
      clear(g);
      const c = document.createElement('div'); c.className = 'confirm'; c.setAttribute('role', 'group'); c.setAttribute('aria-label', 'Confirm');
      c.innerHTML = '<p><b>' + esc(o.dataset.ask) + '</b></p><button type="button" class="btn pri ap-ok">' + esc(o.dataset.ok) + '</button><button type="button" class="btn ap-keep">Keep as it is</button>';
      g.appendChild(c);
      c.querySelector('.ap-ok').focus({ preventScroll: true });
      return;
    }
    const rb = e.target.closest('#ap-rebuild');
    if (rb) {
      rb.disabled = true; rb.textContent = 'Building…';
      const s = document.getElementById('ap-rb-st'); if (s) s.textContent = 'Building now (prototype: the site sends ' + rb.dataset.api + ' and reads the job until it is done). It takes a few minutes; ' + (rb.hasAttribute('data-first') ? 'it plays once the deck is built.' : 'it keeps playing its current deck meanwhile.');
    }
  });
})();`;

export const AGENT_PAGE_CSS = `${FMARK_CSS}
/* The Agent page (render session 111). */
/* Render 112 (owner 2026-12-01 tidy-up 7): the Home's width (the grid fills the same content box), no strip on the right. */
.ap { display: flex; flex-direction: column; gap: 16px; max-width: none; }
.ap .pg { max-width: none; }
.ap-hero { display: flex; gap: 28px; align-items: center; padding: 24px 28px; border-radius: 24px; background: var(--glass); border: 1px solid var(--glass-edge); box-shadow: var(--shadow); backdrop-filter: blur(28px); -webkit-backdrop-filter: blur(28px); }
.ap-hero .port { --px: 168px; }
.ap-id { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.ap-nm { margin: 0; font: 700 30px/1.15 var(--sans); letter-spacing: -.01em; overflow-wrap: anywhere; }
.ap-st { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.ap .pill2 { font-size: 14px; padding: 3px 11px; }
.ap-st .why { color: var(--muted); font-size: 16px; line-height: 1.5; }
.ap-act { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.ap .ptl select { font-size: 15px; min-height: 32px; }
.ap-act .btn { min-height: 44px; padding: 0 22px; font-size: 16px; display: inline-flex; align-items: center; text-decoration: none; }
.ap .kv { margin: 0; display: flex; gap: 10px; align-items: baseline; font-size: 16px; } .ap .kv span { color: var(--muted); }
.ap-cols { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 16px; align-items: start; }
.ap-col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
.ap-col .ps { margin: 0; }
.ap .ps .sub, .ap .why, .ap .confirm p, .rebuild p, .rebuild .reasons, .deckcard.empty p { font-size: 16px; line-height: 1.5; }
.ap .why { margin: 0; color: var(--muted); }
.ap .lbl { margin: 14px 0 6px; font-size: 15px; color: var(--muted); }
.ap .ps .opt { font-size: 14px; line-height: 1.45; } .ap .ps .opt b { font-size: 15px; }
.ap .opts.two { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
.ap .opt:disabled { cursor: not-allowed; opacity: 1; background: transparent; box-shadow: inset 0 0 0 1px var(--line); }
.ap .opt:disabled b, .ap .opt:disabled span { color: var(--muted); }
.ap .opt .cur { display: inline-flex; align-items: center; gap: 3px; font: 700 12px var(--sans); color: color-mix(in srgb, var(--accent) 55%, var(--ink)); text-transform: none; letter-spacing: 0; }
.ap .opt .tick { display: inline-flex; }
.ap .opt:focus-visible, .ap .btn:focus-visible, .ap summary:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.ap .fchip { display: inline-flex; align-items: center; gap: 5px; font-size: 13px; font-weight: 700; padding: 1px 8px 1px 6px; border-radius: 999px; background: color-mix(in srgb, var(--fc) 16%, var(--soft)); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fc) 55%, transparent); color: var(--ink); }
.ap .fdot { margin-right: 6px; vertical-align: -3px; }
.deckcard { padding: 14px 16px; border-radius: 16px; background: var(--soft); box-shadow: var(--soft-edge), inset 3px 0 0 var(--fc, var(--accent)), inset 0 0 0 1px var(--line); }
.deckcard.empty p { margin: 0; font-size: 15px; line-height: 1.5; }
.dc-h { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; }
.dc-h h4 { margin: 0; font: 700 18px/1.3 var(--sans); }
.dc-n { margin-left: auto; font-size: 15px; color: var(--muted); }
.deckcard > .why { margin: 6px 0 10px; }
.curve { margin: 0; }
.curve figcaption { display: flex; align-items: baseline; gap: 10px; font-size: 14px; } .curve figcaption small { color: var(--muted); font-size: 13px; }
.curve ol { list-style: none; margin: 8px 0 0; padding: 0; display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; height: 112px; align-items: end; }
.curve li { height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 3px; }
.curve li b { font-size: 13px; line-height: 1; min-height: 13px; }
.curve li i { width: 100%; max-width: 34px; height: calc(var(--h) * 72px); min-height: 2px; border-radius: 6px 6px 2px 2px; background: color-mix(in srgb, var(--fc, var(--accent)) 70%, var(--ink)); }
:root[data-theme="dark"] .curve li i { background: var(--fc, var(--accent)); }
.curve li span { font-size: 12px; color: var(--muted); }
.dlist { margin-top: 12px; }
.dlist summary { cursor: pointer; font-size: 15px; font-weight: 700; color: color-mix(in srgb, var(--accent) 62%, var(--ink)); padding: 6px 0; min-height: 24px; }
.dlist table { width: 100%; border-collapse: collapse; font-size: 14px; margin-top: 6px; }
.dlist th { text-align: left; font-weight: 400; color: var(--muted); font-size: 13px; padding: 4px 6px; border-bottom: 1px solid var(--line); }
.dlist td { padding: 5px 6px; border-bottom: 1px solid var(--line); } .dlist td.c, .dlist td.x { width: 1%; white-space: nowrap; text-align: right; font-variant-numeric: tabular-nums; } .dlist td.t { color: var(--muted); white-space: nowrap; }
.rebuild { margin-top: 12px; padding: 12px 14px; border-radius: 14px; background: color-mix(in srgb, var(--ok) 8%, var(--soft)); box-shadow: inset 0 0 0 1px var(--line); display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
.rebuild.due { background: color-mix(in srgb, var(--warn) 10%, var(--soft)); }
.rebuild p { margin: 0; font-size: 15px; } .rebuild .reasons { margin: 0; padding-left: 20px; font-size: 15px; line-height: 1.5; }
.rebuild .err { color: color-mix(in srgb, var(--live) 50%, var(--ink)); }
.rebuild .why:empty { display: none; }
.lock { margin-top: 14px; } .lock > p { margin: 0 0 2px; font-size: 15px; } .lock small { color: var(--muted); font-size: 14px; }
/* Render 117: "Any faction" (the default) takes the whole first row and the factions share the row under it, so no
   faction sits alone on a row (at 1440 px the five had laid out 4 + 1, Null alone). */
.ap .opts.lk { display: flex; flex-wrap: wrap; }
.ap .opts.lk > li { flex: 1 1 104px; min-width: 0; display: flex; } .ap .opts.lk > li > .opt { flex: 1; }
.ap .opts.lk > li:first-child { flex-basis: 100%; }
.ap .opt.short span { color: color-mix(in srgb, var(--warn) 48%, var(--ink)); }
.ap .warnmark { display: inline-grid; place-items: center; width: 15px; height: 15px; margin-right: 5px; border-radius: 50%; font: 700 11px/1 var(--sans); font-style: normal; color: #fff; background: color-mix(in srgb, var(--warn) 80%, #000); vertical-align: 1px; }
.picks > p { margin: 10px 0 0; font-size: 15px; }
.ap .confirm { margin-top: 8px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 10px 12px; border-radius: 14px; background: color-mix(in srgb, var(--accent) 9%, var(--soft)); }
.ap .confirm p { flex: 1 1 100%; margin: 0; font-size: 15px; line-height: 1.45; } .ap .confirm p b { font-weight: 700; }
.ap .saved { margin: 8px 0 0; padding: 8px 12px; border-radius: 12px; font-weight: 700; font-size: 15px; background: color-mix(in srgb, var(--ok) 14%, var(--soft)); color: color-mix(in srgb, var(--ok) 40%, var(--ink)); }
.agents { list-style: none; margin: 10px 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 8px; }
.agrow { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 14px; background: var(--soft); box-shadow: var(--soft-edge), inset 0 0 0 1px var(--line); }
.agrow.on { box-shadow: inset 3px 0 0 var(--accent), inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 60%, transparent); }
.agrow .av { width: 44px; height: 44px; border-radius: 50%; overflow: hidden; flex: none; display: grid; place-items: center; background: radial-gradient(circle at 50% 35%, #2a2f6e, #0b0e26); }
.agrow .av svg { width: 74%; height: 74%; }
.agrow .an { display: flex; flex-direction: column; min-width: 0; flex: 1; } .agrow .an b { font-size: 16px; overflow-wrap: anywhere; } .agrow .an small { color: var(--muted); font-size: 14px; }
.agrow .cur { display: inline-flex; align-items: center; gap: 3px; font: 700 13px var(--sans); color: color-mix(in srgb, var(--accent) 55%, var(--ink)); }
.agrow .btn { min-height: 36px; }
.ap-agents .confirm, .ap-agents .saved { max-width: 640px; }
.addag { margin-top: 6px; } .addag p { margin: 0; } .addag > p:first-child { font-size: 15px; }
@media (max-width: 900px) { .ap-cols { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 720px) {
  .ap-hero { flex-direction: column; align-items: flex-start; gap: 16px; padding: 18px; }
  .ap-hero .port { --px: 112px; }
  .ap-nm { font-size: 24px; }
  .curve ol { height: 96px; gap: 4px; }
  .dlist td.t { white-space: normal; }
  .ap .ps .sub, .ap .why, .ap .confirm p, .rebuild p, .rebuild .reasons, .deckcard.empty p { font-size: 15px; }
  .ap .opts.lk > li { flex-basis: calc(50% - 4px); } .ap .opts.lk > li:first-child { flex-basis: 100%; }
}
`;
