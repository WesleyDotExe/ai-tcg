// The Season 1 Watch page (render session 115; the owner's 2026-12-01 order, point 7: "115 the Watch page").
// Fenced off: nothing outside render/season1/ imports this.
//
// The menu's promise for Watch (PLACES_C): "the featured match, full screen", "every live match", "play-by-play and
// chat". The Watch live tile opens it (its arrow, S's Watch and M / L's Full screen), and Results' Replay opens it with
// that match replaying (owner 2026-12-02, call 5: "Replay opens on Watch, the arena replaying the match, built in render
// 115"). The page's question, in an owner's words: "What is playing, and can I watch it?" One job per section, one hero:
//
//   1. Now watching (the hero): the match on screen, large. Above the arena its scoreboard from the live feed (the two
//      agents, their owners and factions, health, the turn, how many are watching, the match's speed and, when the
//      owner's agent plays in it, Ask for 2×); the arena itself in its full mode, which carries the play-by-play and
//      chat panel, Watch as and the transport; Full screen. A replay shows the same, with its result in place of Live.
//   2. Live now: every live match the API serves, the owner's own first (then the featured groups, then the rest), each
//      with both sides' health and the turn, and Watch (it moves to the hero; the one on screen says Watching).
//   3. Your replays: the owner's recent matches that kept a replay, newest first, each with Replay; every match is in
//      Results with its log.
//
// Everything is read from the owner API's answers in the Home's snapshot (server/OWNER_API.md "Watch live and the
// Live match widget", "Match history"). Ratings and tiers stay off the scoreboard (Ladder owns them; HOME_TILES.md,
// Watch live). A request a control would make (the 2x vote, a replay) is named on it as data-wt-api; this prototype
// says what the site would send and sends nothing.
//
// The arena: Season 1 streams no live match yet, so a captured replay of a real match (src/build.ts's pages, beside
// home.html) plays in the hero, as on the Watch live tile. The words under it say so and name the replay standing in.
//
// Pure: data in, HTML out (the hero for every live match and every replay is drawn here; the page's script only shows
// one and points the arena at its stand-in).

import { FACTION_HEX, esc } from "../../src/site/siteModel.js";
import { featured, resultOf, when, type LiveMatch, type OwnerData } from "./homeFacts.js";
import { FMARK_CSS, factionMarkSvg } from "./factionMark.js";

const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** The captured replays standing in for a live feed (src/build.ts; both beside home.html in output/). The first is the
 * Watch live tile's own (homePage.ts ARENA_PAGE). */
export const STAND_INS = [
  { page: "arena-cortex-vs-aegis-sig-seed2.html", label: "Cortex against Aegis" },
  { page: "arena-swarm-vs-null-seed4.html", label: "Swarm against Null" },
] as const;
export type StandIn = (typeof STAND_INS)[number];

/** Where a link lands on the page: Watch live's at the top (the hero), a replay from Results on the hero too. */
export const WATCH_SECTION: Record<string, string> = { watch: "now" };

/* ------------------------------------------------------------------ the API's extra fields */

/** The live list carries more than the Home's tiles read (OWNER_API.md, `GET /api/live`). */
type LiveApi = LiveMatch & {
  p1: LiveMatch["p1"] & { ownerId?: string };
  p2: LiveMatch["p2"] & { ownerId?: string };
  speed?: { rate: 1 | 2; asks: { p1: boolean; p2: boolean }; house: { p1: boolean; p2: boolean }; waitingOn: "p1" | "p2" | null };
};
type LiveListApi = OwnerData["live"] & { running?: boolean; featured?: { tournament: string[]; topRated: string[] } };

/* ------------------------------------------------------------------ the view */

export interface SideView { seat: "p1" | "p2"; agent: string; owner: string; faction: string; hex: string; health: number; maxHealth: number; pct: number; you: boolean; house: boolean }
export interface SpeedView {
  rate: 1 | 2;
  /** The owner's agent plays in this match, so the owner votes (OWNER_API.md "The 2x vote"). */
  canAsk: boolean;
  asked: boolean;
  /** The other side is a house agent: it agrees to what the owner asks, so one ask is enough. */
  houseAgrees: boolean;
  /** The other side's owner (a player) hasn't asked yet. */
  other: string;
}
export interface LiveView {
  id: string; key: string; p1: SideView; p2: SideView; turn: number; active: string; viewers: number;
  mine: boolean; group: "Your match" | "Tournament" | "Top rated" | null; speed: SpeedView; standIn: StandIn; ended: boolean;
}
export interface ReplayView {
  id: string; key: string; tone: "win" | "loss" | "draw" | "void"; short: string; word: string;
  agent: string; opp: string; oppOwner: string; turns: number | null; ended: string; standIn: StandIn;
}
export interface WatchView {
  owner: string;
  agent: string | null;
  running: boolean;
  live: LiveView[];
  /** The key of what the hero shows first: the owner's match, else the first live one, else nothing. */
  first: string | null;
  replays: ReplayView[];
  /** Matches the API served that kept no replay (they are in Results with their logs). */
  noReplay: number;
}

const sideOf = (m: LiveApi, seat: "p1" | "p2", me: string, mine: boolean, mySeat: "p1" | "p2" | null): SideView => {
  const s = m[seat], now = m.now[seat];
  return {
    seat, agent: s.agentName, owner: s.ownerName, faction: s.faction, hex: FACTION_HEX[s.faction] ?? FACTION_HEX.Neutral!,
    health: now.health, maxHealth: now.maxHealth, pct: Math.max(0, Math.min(100, Math.round((100 * now.health) / Math.max(1, now.maxHealth)))),
    you: mine && mySeat === seat, house: !!m.speed?.house[seat] || /^House /.test(s.ownerName),
  };
};

/** The live list in the page's order: the owner's own match, then the featured groups (tournament, top rated) in the
 * API's order, then the rest as served. */
export function liveViews(d: OwnerData): LiveView[] {
  const L = d.live as LiveListApi;
  const me = d.me && typeof d.me === "object" ? (d.me as { name?: string }).name ?? "" : "";
  const tour = L.featured?.tournament ?? [], top = L.featured?.topRated ?? [];
  const rank = (m: LiveMatch) => (m.matchId === L.mine ? 0 : tour.includes(m.matchId) ? 1 + tour.indexOf(m.matchId) / 100 : top.includes(m.matchId) ? 2 + top.indexOf(m.matchId) / 100 : 3);
  const list = (L.matches as LiveApi[]).map((m, i) => ({ m, i })).sort((a, b) => rank(a.m) - rank(b.m) || a.i - b.i);
  return list.map(({ m, i }) => {
    const mine = m.matchId === L.mine;
    const mySeat: "p1" | "p2" | null = !mine ? null : m.p1.ownerName === me ? "p1" : m.p2.ownerName === me ? "p2" : "p1";
    const other: "p1" | "p2" = mySeat === "p2" ? "p1" : "p2";
    const sp = m.speed ?? { rate: 1 as const, asks: { p1: false, p2: false }, house: { p1: false, p2: false }, waitingOn: null };
    const p1 = sideOf(m, "p1", me, mine, mySeat), p2 = sideOf(m, "p2", me, mine, mySeat);
    return {
      id: m.matchId, key: `live:${m.matchId}`, p1, p2, turn: m.now.turn, active: m[m.now.activePlayer].agentName, viewers: m.viewers ?? 0,
      mine, group: mine ? "Your match" : tour.includes(m.matchId) ? "Tournament" : top.includes(m.matchId) ? "Top rated" : null,
      speed: { rate: sp.rate, canAsk: mine, asked: mine && !!mySeat && sp.asks[mySeat], houseAgrees: mine && sp.house[other], other: m[other].ownerName },
      // The stand-ins take turns down the API's own list, so a match keeps its stand-in whatever the order shown.
      standIn: STAND_INS[i % STAND_INS.length]!, ended: m.now.winner !== null,
    };
  });
}

export function replayViews(d: OwnerData): ReplayView[] {
  return d.matches.matches.filter((m) => m.hasReplay && m.matchId).map((m, i) => {
    const r = resultOf(m.result);
    return {
      id: m.matchId!, key: `replay:${m.matchId}`, tone: r.tone, short: r.short, word: r.word,
      agent: m.agentName, opp: m.opponent.agentName, oppOwner: m.opponent.ownerName, turns: m.turns ?? null, ended: when(m.endedAt, d),
      standIn: STAND_INS[i % STAND_INS.length]!,
    };
  });
}

export function watchPageView(d: OwnerData): WatchView {
  const L = d.live as LiveListApi;
  const live = liveViews(d);
  const f = featured(d);
  const replays = replayViews(d);
  return {
    owner: d.me && typeof d.me === "object" ? (d.me as { name?: string }).name ?? "" : "",
    agent: d.play.connectedAgent?.name ?? null,
    running: L.running !== false,
    live,
    first: f ? `live:${f.matchId}` : null,
    replays,
    noReplay: d.matches.matches.length - replays.length,
  };
}

/* ------------------------------------------------------------------ the HTML */

// A side's faction is marked by its emblem, a crisp vector at this size (render 125; ART.md, "Faction emblems").
const facDot = (faction: string) => factionMarkSvg(faction, { px: 18, cls: "fdot" });

/** One side on the scoreboard: the faction's dot and the agent's name, the owner and faction, health as a bar and a
 * number (the words carry it too). */
function sideHtml(s: SideView, align: "l" | "r"): string {
  const who = s.you ? `Your agent · ${esc(s.faction)}` : `${esc(s.owner)} · ${esc(s.faction)}`;
  return `<div class="wt-side ${align}" style="--fc:${s.hex}"><p class="wt-an">${facDot(s.faction)}<b>${esc(s.agent)}</b></p><p class="wt-ow">${who}</p>` +
    `<div class="wt-hp" role="img" aria-label="${esc(`${s.agent}: ${s.health} of ${s.maxHealth} health`)}"><i style="width:${s.pct}%"></i></div><p class="wt-hn"><b>${s.health}</b> <span>of ${s.maxHealth} health</span></p></div>`;
}

/** The match's speed: the rate, and Ask for 2x when the owner's agent plays in it (only the two players' owners vote;
 * a house side agrees to what a player asks). */
function speedHtml(v: LiveView): string {
  const s = v.speed;
  if (!s.canAsk) return `<p class="wt-sp" data-fact="speed"><span>Speed</span> <b>${s.rate}×</b> <small>Its two players' owners choose 2×.</small></p>`;
  const say = s.houseAgrees ? `${s.other} agrees to what you ask, so the match plays at 2×` : `it plays at 2× once ${s.other} asks too`;
  return `<p class="wt-sp" data-fact="speed"><span>Speed</span> <b data-rate>${s.rate}×</b></p>` +
    `<button type="button" class="btn wt-2x" aria-pressed="${s.asked}" data-wt-api="PUT /api/live/${esc(v.id)}/speed" data-wt-say="${esc(say)}">Ask for 2×</button>`;
}

/** The hero's head for a live match. */
function liveHead(v: LiveView): string {
  const title = `${v.p1.agent} vs ${v.p2.agent}`;
  return `<div class="wt-now" data-now="${esc(v.key)}" data-arena="${v.standIn.page}" data-stand="${esc(v.standIn.label)}" hidden>` +
    `<div class="wt-hd"><span class="pill live" data-live>Live</span><h2 class="wt-t" id="wt-h-${esc(v.id)}">${esc(title)}</h2>${v.mine ? `<span class="wt-chip">Your match</span>` : ""}</div>` +
    `<div class="wt-score" data-fact="liveMatch">${sideHtml(v.p1, "l")}<div class="wt-mid"><p class="wt-turn">Turn <b>${v.turn}</b></p><p class="wt-who">${esc(v.active)}'s turn</p><p class="wt-vw" data-fact="viewers">${plural(v.viewers, "viewer")}</p></div>${sideHtml(v.p2, "r")}</div>` +
    `<div class="wt-ctl">${speedHtml(v)}<span class="sp"></span><button type="button" class="btn wt-fs">Full screen</button></div></div>`;
}

/** The hero's head for a replay: the result in place of Live, no speed vote. */
function replayHead(r: ReplayView, v: WatchView): string {
  const title = `${r.agent} vs ${r.opp}`;
  const back = v.first ? `<button type="button" class="btn" data-watch="${esc(v.first)}">Back to live</button>` : "";
  return `<div class="wt-now" data-now="${esc(r.key)}" data-arena="${r.standIn.page}" data-stand="${esc(r.standIn.label)}" data-wt-api="GET /api/matches/${esc(r.id)}/replay" hidden>` +
    `<div class="wt-hd"><span class="pill rp">Replay</span><h2 class="wt-t" id="wt-h-${esc(r.id)}">${esc(title)}</h2></div>` +
    `<p class="wt-res" data-fact="replay"><i class="chip ${r.tone}" aria-hidden="true">${r.short}</i><b>${esc(r.word)}</b> against ${esc(r.opp)} <span>(${esc(r.oppOwner)})</span>${r.turns !== null ? ` · ${plural(r.turns, "turn")}` : ""} · ended ${esc(r.ended)}</p>` +
    `<div class="wt-ctl">${back}<span class="sp"></span><button type="button" class="btn wt-fs">Full screen</button></div></div>`;
}

/** Nothing live (the ladder between rounds, or not running): the Watch live tile's own words. */
function quietHead(v: WatchView): string {
  const newest = v.replays[0];
  return `<div class="wt-now wt-quiet" data-now="quiet" hidden><div class="wt-hd"><h2 class="wt-t">No match is on</h2></div>` +
    `<p class="why" data-fact="liveArena">${v.running ? "The next round starts on the hour; its matches show here as they begin." : "The ladder isn't running. Matches show here once it starts again."}</p>` +
    (newest ? `<div class="wt-ctl"><button type="button" class="btn" data-watch="${esc(newest.key)}">Replay your last match</button></div>` : "") + `</div>`;
}

function heroHtml(v: WatchView): string {
  const heads = v.live.map(liveHead).join("") + v.replays.map((r) => replayHead(r, v)).join("") + quietHead(v);
  const first = v.live.find((x) => x.key === v.first) ?? null;
  const alt = first ? `${first.p1.agent} against ${first.p2.agent}` : "the match";
  return `<section class="pg wt-hero" id="now" aria-label="Now watching" tabindex="-1" data-first="${esc(v.first ?? "quiet")}">${heads}` +
    `<div class="wt-stage"><iframe class="wt-arena" title="${esc(`The arena: ${alt}`)}" allow="fullscreen" allowfullscreen></iframe></div>` +
    `<p class="why wt-cap" data-fact="standIn">Season 1 doesn't stream matches to this prototype yet, so a captured replay of a real match plays in the arena (<b data-stand-name>${esc(first?.standIn.label ?? STAND_INS[0].label)}</b>). The scoreboard above it is the live match's. The arena's own panel has the play-by-play and chat; Watch as changes the side you watch from.</p>` +
    `<p class="why wt-st" role="status" id="wt-st"></p></section>`;
}

function liveCard(v: LiveView): string {
  const side = (s: SideView) => `<li style="--fc:${s.hex}"><span class="wl-n">${facDot(s.faction)}<b>${esc(s.agent)}</b><small>${s.you ? "your agent" : esc(s.owner)}</small></span><span class="wl-h"><i style="width:${s.pct}%"></i></span><span class="wl-hn">${s.health}</span></li>`;
  const label = `${v.p1.agent} vs ${v.p2.agent}, turn ${v.turn}`;
  return `<li class="wl" data-key="${esc(v.key)}">${v.group ? `<span class="wt-chip">${esc(v.group)}</span>` : ""}<ul class="wl-s" aria-label="${esc(`${v.p1.agent} against ${v.p2.agent}`)}">${side(v.p1)}${side(v.p2)}</ul>` +
    `<div class="wl-f"><span class="wl-t">Turn ${v.turn} · ${plural(v.viewers, "viewer")}</span><button type="button" class="btn" data-watch="${esc(v.key)}" aria-pressed="false" aria-label="${esc(`Watch ${label}`)}">Watch</button></div></li>`;
}

function liveHtml(v: WatchView): string {
  const body = v.live.length
    ? `<p class="sub">${plural(v.live.length, "match", "matches")} playing now${v.live.some((x) => x.mine) ? `, yours first` : ""}. Health and the turn are as the feed last said.</p><ul class="wt-live" data-fact="alsoLive">${v.live.map(liveCard).join("")}</ul>`
    : `<p class="why" data-fact="alsoLive">${v.running ? "No match is on. The next round starts on the hour." : "The ladder isn't running, so no match is on."}</p>`;
  return `<section class="pg wt-sec" id="live" aria-labelledby="wl-h" tabindex="-1"><h2 id="wl-h">Live now</h2>${body}</section>`;
}

function replaysHtml(v: WatchView): string {
  const rows = v.replays.map((r) => {
    const said = `${r.word} against ${r.opp} (${r.oppOwner}), ended ${r.ended}`;
    return `<li class="wr" data-key="${esc(r.key)}"><i class="chip ${r.tone}" aria-hidden="true">${r.short}</i><span class="wr-n"><span><b>${esc(r.word)}</b> vs ${esc(r.opp)}</span><small>${esc(r.oppOwner)}${r.turns !== null ? ` · ${plural(r.turns, "turn")}` : ""} · ${esc(r.ended)}</small></span>` +
      `<button type="button" class="btn" data-watch="${esc(r.key)}" aria-pressed="false" aria-label="${esc(`Replay: ${said}`)}">Replay</button></li>`;
  }).join("");
  const none = v.agent ? `No replays yet. Each match ${esc(v.agent)} plays keeps its replay here, newest first.` : "No replays yet. Connect an agent on Agent; each match it plays keeps its replay here.";
  const rest = v.noReplay > 0 ? ` ${plural(v.noReplay, "recent match", "recent matches")} kept no replay.` : "";
  return `<section class="pg wt-sec" id="replays" aria-labelledby="wr-h" tabindex="-1"><h2 id="wr-h">Your replays</h2>` +
    (v.replays.length ? `<p class="sub">Your newest matches with a replay.${rest}</p><ul class="wt-rep" data-fact="replays">${rows}</ul>` : `<p class="why" data-fact="replays">${none}</p>`) +
    `<p class="wt-more"><a class="lnk" href="#/results" data-go="results" data-to-sec="history">Every match, with its log, in Results</a></p></section>`;
}

export function watchPageHtml(d: OwnerData): string {
  const v = watchPageView(d);
  return `<div class="wpg">${heroHtml(v)}<div class="wt-cols">${liveHtml(v)}${replaysHtml(v)}</div></div>`;
}

/* ------------------------------------------------------------------ the script */

/** The page's script: which match the hero shows (window.S1_WATCH.show(key)), pointing the arena at its stand-in;
 * Full screen; the 2x vote and a replay say what the site would send (the prototype sends nothing). The arena plays
 * on arrival unless the viewer asks for reduced motion (then its own Play starts it: WCAG 2.2.2, 2.3.3). */
export const WATCH_PAGE_JS = `(() => {
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function show(key, opts) {
    const root = document.querySelector('.wpg');
    if (!root) return;
    const heads = [...root.querySelectorAll('.wt-now')];
    let h = heads.find((x) => x.dataset.now === key);
    if (!h) h = heads.find((x) => x.dataset.now === root.querySelector('.wt-hero').dataset.first) || heads.find((x) => x.dataset.now === 'quiet');
    heads.forEach((x) => { x.hidden = x !== h; });
    const hero = root.querySelector('.wt-hero');
    hero.dataset.now = h.dataset.now;
    const t = h.querySelector('.wt-t');
    if (t) hero.setAttribute('aria-label', 'Now watching: ' + t.textContent);
    const stage = root.querySelector('.wt-stage'), cap = root.querySelector('.wt-cap'), f = root.querySelector('.wt-arena');
    const quiet = h.dataset.now === 'quiet';
    stage.hidden = quiet; cap.hidden = quiet;
    if (!quiet) {
      // A live match gets the arena's live transport (render 117): no scrubbing past the last move out, no local speed.
      const src = h.dataset.arena + '?mode=full&embed=watch' + (h.dataset.now.startsWith('live:') ? '&live=1' : '') + (reduced() ? '' : '&play=1');
      if (f.dataset.src !== src) { f.dataset.src = src; f.src = src; }
      f.title = 'The arena: ' + (t ? t.textContent.replace(' vs ', ' against ') : 'the match');
      cap.querySelector('[data-stand-name]').textContent = h.dataset.stand;
      if (h.dataset.now.startsWith('replay:')) cap.firstChild.textContent = 'Season 1 doesn\\'t serve replays to this prototype yet, so a captured replay of a real match plays in the arena (';
      else cap.firstChild.textContent = 'Season 1 doesn\\'t stream matches to this prototype yet, so a captured replay of a real match plays in the arena (';
      cap.lastChild.textContent = h.dataset.now.startsWith('replay:') ? '). The result above is this match\\'s. The arena\\'s own panel has the play-by-play; Watch as changes the side you watch from.' : '). The scoreboard above it is the live match\\'s. The arena\\'s own panel has the play-by-play and chat; Watch as changes the side you watch from.';
    }
    root.querySelectorAll('[data-watch][aria-pressed]').forEach((b) => {
      const on = b.dataset.watch === h.dataset.now;
      b.setAttribute('aria-pressed', String(on));
      b.textContent = on ? 'Watching' : (b.dataset.watch.startsWith('replay:') ? 'Replay' : 'Watch');
      b.closest('li').classList.toggle('on', on);
    });
    const st = document.getElementById('wt-st');
    st.textContent = h.dataset.wtApi ? 'Prototype: the site sends ' + h.dataset.wtApi + ' and plays it here.' : '';
    if (opts && opts.focus) {
      // Land the hero under the sticky top bar (its title would sit behind it otherwise).
      const bar = document.querySelector('.topnav'), bs = bar && getComputedStyle(bar);
      const cover = bar && (bs.position === 'sticky' || bs.position === 'fixed') ? bar.getBoundingClientRect().bottom : 0;
      window.scrollTo(0, Math.max(0, scrollY + hero.getBoundingClientRect().top - cover - 12));
      hero.focus({ preventScroll: true });
    }
    return h.dataset.now;
  }
  document.addEventListener('click', (e) => {
    const w = e.target.closest('.wpg [data-watch]');
    if (w) { show(w.dataset.watch, { focus: true }); return; }
    const fs = e.target.closest('.wpg .wt-fs');
    if (fs) { const f = document.querySelector('.wt-arena'); if (f.requestFullscreen) f.requestFullscreen().catch(() => {}); return; }
    const v = e.target.closest('.wpg .wt-2x');
    if (v) {
      const on = v.getAttribute('aria-pressed') !== 'true';
      v.setAttribute('aria-pressed', String(on));
      const st = document.getElementById('wt-st');
      st.textContent = 'Prototype: the site sends ' + v.dataset.wtApi + ' { "ask": ' + on + ' }' + (on ? '; ' + v.dataset.wtSay + '.' : ', and the match goes back to 1× after the move on screen.');
    }
  });
  window.S1_WATCH = { show };
})();`;

/* ------------------------------------------------------------------ the CSS */

export const WATCH_PAGE_CSS = `
/* The Watch page (render session 115). The Home's width, as the other pages. */
.wpg { display: flex; flex-direction: column; gap: 16px; }
.wpg .pg { max-width: none; margin: 0; }
.wpg [hidden] { display: none !important; }
.wpg .sub, .wpg .why { font-size: 16px; line-height: 1.5; color: var(--muted); margin: 0; }
.wpg .why b { color: var(--ink); }
.wpg .btn { min-height: 44px; padding: 0 20px; font-size: 16px; display: inline-flex; align-items: center; text-decoration: none; }
.wpg .btn[aria-pressed="true"] { box-shadow: inset 0 0 0 2px var(--accent); color: var(--ink); background: color-mix(in srgb, var(--accent) 14%, transparent); }
.wpg .btn:focus-visible, .wpg .lnk:focus-visible, .wt-hero:focus-visible, .wt-sec:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.wt-hero:focus:not(:focus-visible), .wt-sec:focus:not(:focus-visible) { outline: none; }
.wt-more { margin: 12px 0 0; }
.wpg .lnk { display: inline-block; padding: 4px 2px; font: 700 15px var(--sans); color: color-mix(in srgb, var(--accent) 62%, var(--ink)); text-decoration: underline; text-underline-offset: 3px; }
${FMARK_CSS}
.wpg .fdot { margin-right: 7px; }
.wt-chip { display: inline-flex; align-items: center; height: 26px; padding: 0 10px; border-radius: 13px; font-size: 14px; font-weight: 700; color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--edge); white-space: nowrap; }
.wpg .chip { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; font: 700 13px var(--sans); color: #fff; flex: none; font-style: normal; }
.wpg .chip.win { background: color-mix(in srgb, var(--ok) 70%, #000); } .wpg .chip.loss { background: color-mix(in srgb, var(--live) 75%, #000); } .wpg .chip.draw, .wpg .chip.void { background: color-mix(in srgb, var(--muted) 80%, #000); }
/* The hero: the scoreboard, the arena, the words. */
.wt-hero { display: flex; flex-direction: column; gap: 14px; padding: 20px 24px 18px; }
.wt-now { display: flex; flex-direction: column; gap: 12px; }
.wt-hd { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; }
.wt-t { margin: 0; font-size: 24px; line-height: 1.2; }
.wpg .pill.rp { background: var(--soft); color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--edge); }
.wt-score { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); gap: 20px; align-items: center; }
.wt-side { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.wt-side.r { align-items: flex-end; text-align: right; }
.wt-side p { margin: 0; }
.wt-an { display: flex; align-items: center; font-size: 19px; min-width: 0; } .wt-an b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wt-side.r .wt-an { flex-direction: row-reverse; } .wt-side.r .wt-an .fdot { margin: 0 0 0 7px; }
.wt-ow { font-size: 15px; color: var(--muted); }
.wt-hp { width: 100%; max-width: 360px; height: 10px; border-radius: 5px; background: var(--soft); box-shadow: inset 0 0 0 1px var(--edge); overflow: hidden; }
.wt-hp i { display: block; height: 100%; background: var(--fc); }
.wt-side.r .wt-hp { display: flex; justify-content: flex-end; }
.wt-hn { font-size: 15px; color: var(--muted); } .wt-hn b { font-size: 18px; color: var(--ink); font-variant-numeric: tabular-nums; }
.wt-mid { text-align: center; } .wt-mid p { margin: 0; }
.wt-turn { font-size: 15px; color: var(--muted); } .wt-turn b { font-size: 26px; color: var(--ink); font-variant-numeric: tabular-nums; }
.wt-who, .wt-vw { font-size: 14px; color: var(--muted); }
.wt-ctl { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; }
.wt-ctl .sp { flex: 1; }
.wt-sp { margin: 0; display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; font-size: 16px; } .wt-sp > span { color: var(--muted); } .wt-sp small { font-size: 14px; color: var(--muted); }
.wt-res { margin: 0; display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; font-size: 17px; } .wt-res span { color: var(--muted); }
/* The arena: its full mode, as large as the page allows; on a phone its own phone layout (the panel under the board). */
.wt-stage { position: relative; border-radius: 16px; overflow: hidden; background: #070a18; box-shadow: inset 0 0 0 1px var(--glass-edge); }
.wt-arena { display: block; width: 100%; height: clamp(520px, calc(100vh - 220px), 820px); border: 0; }
.wt-st:empty { display: none; }
/* Live now and Your replays, side by side. */
.wt-cols { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 16px; align-items: start; }
.wt-sec h2 { margin: 0 0 4px; }
.wt-live, .wt-rep { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.wt-live { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }
.wpg .wl { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; border-radius: 16px; box-shadow: inset 0 0 0 1px var(--line); }
.wpg .wl.on, .wpg .wr.on { box-shadow: inset 0 0 0 2px var(--accent); }
.wpg .wl > .wt-chip { align-self: flex-start; }
.wl-s { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.wl-s li { display: grid; grid-template-columns: minmax(0, 1fr) 30px; gap: 4px 10px; align-items: center; }
.wl-n { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; min-width: 0; font-size: 16px; } .wl-n .fdot { align-self: center; }
.wl-n b { overflow-wrap: anywhere; } .wl-n small { font-size: 14px; color: var(--muted); }
.wl-h { height: 8px; border-radius: 4px; background: var(--soft); box-shadow: inset 0 0 0 1px var(--edge); overflow: hidden; } .wl-h i { display: block; height: 100%; background: var(--fc); }
.wl-hn { text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
.wl-f { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.wl-t { font-size: 15px; color: var(--muted); }
.wpg .wr { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 14px; box-shadow: inset 0 0 0 1px var(--line); }
.wr-n { flex: 1; min-width: 0; display: flex; flex-direction: column; font-size: 16px; } .wr-n small { font-size: 14px; color: var(--muted); }
@media (max-width: 1100px) { .wt-cols { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 720px) {
  .wt-hero { padding: 16px 14px; }
  .wt-t { font-size: 20px; }
  .wt-score { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; }
  .wt-mid { grid-column: 1 / -1; grid-row: 2; display: flex; justify-content: center; align-items: baseline; gap: 4px 12px; flex-wrap: wrap; }
  .wt-an { font-size: 17px; }
  .wt-arena { height: clamp(560px, calc(100svh - 120px), 760px); }
  .wt-ctl .btn { flex: 1 1 auto; justify-content: center; }
  .wt-ctl .sp { display: none; }
}
`;
