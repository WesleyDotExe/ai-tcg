// The Season 1 Results page (render session 113; the owner's 2026-12-01 order, point 7: "113 the Results page").
// Fenced off: nothing outside render/season1/ imports this.
//
// The menu's promise for Results (PLACES_C): "the ladder and your place", "your rating, form and stats", "match
// history, replays and logs", "today's earnings". Three Home tiles open it (Ladder, Match history, Earned today), and
// the tile sheet moved their deeper facts here (homeSpec.ts PAGE_FACTS: the rating chart, form, streak, standings,
// the decks' win rates, how settled the rating is, the per-match rows and the day's pay steps). The page's question,
// in an owner's words: "How is my agent doing, and what has it earned?" One job per section, one hero for the page:
//
//   1. Where it stands (the hero): the tier emblem (Ladder L's, larger) with its caption, the rating, the place, the
//      next step, this week's move and how settled the rating is; beside it the rating over 30 days. A player in
//      placement sees the placement emblem, the matches still to play and what placement does, never a made-up rating.
//   2. The ladder: the tier ladder as levels (the tile's own SVG, with the agents near it named) and the standings in
//      full: place, agent, owner, tier and step, rating, wins and losses. The owner's row is marked.
//   3. Form and stats: the season's totals, the streak, the last ten results, and the win rate with each deck faction.
//   4. Match history: every match the API has served, newest first, with what it paid, the rating change, its length,
//      when it ended, and its replay and log; a filter by result and "Show more" (the API's own paging).
//   5. Today's earnings: the ring of the day's pay (Earned today's own), the steps as a list, today's paid results,
//      what a loss pays, when the day resets; the season's credits from matches.
//
// Everything is read from the owner API's answers (server/OWNER_API.md: "The ladder and the rating", "The Stats page
// and the Rating & form widget", "Match history", "Today's earnings"). Nothing here invents a field. A request a
// control would make (a replay, a log, the next page) is named on it as data-api; this prototype only says what the
// site would send.
//
// Pure: the view (resultsPageView) is plain data, tested on its own; the HTML (resultsPageHtml) is drawn from it.

import { FACTION_HEX, esc } from "../../src/site/siteModel.js";
import { TIER_HEX } from "../../src/site/siteStanding.js";
import { avatarSvg } from "../../src/avatar.js";
import { dayMost, isPlaced, placementOf, resultOf, when, type OwnerData } from "./homeFacts.js";
import { ratingChart, ratingChartHtml, type Floor } from "./ratingChart.js";
import { emblemBadge, emblemSvg, stepWords, tierStepOf, type TierStep } from "./tierEmblem.js";
import { ladderSvg, paySteps, payRing } from "./tileSheet.js";

const n0 = (x: number) => Math.round(x).toLocaleString("en-AU");
const signed = (x: number) => (Math.round(x) > 0 ? `+${Math.round(x)}` : Math.round(x) < 0 ? `−${Math.abs(Math.round(x))}` : "0");
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** Season 0's rating is "Settled" at a deviation of 100 or under (owner 2026-11-22, render 83 call 1). */
export const SETTLED_RD = 100;
/** How many results the form strip shows (the Stats page's `recent`, newest first). */
export const FORM_N = 10;
/** The API's page size for match history (`GET /api/matches?limit=20`). */
export const PAGE_SIZE = 20;

/* ------------------------------------------------------------------ the API's extra fields */

/** The match-history and stats rows carry more than the Home's tiles read (OWNER_API.md "Match history"): the
 * rating before and after, and the deck faction each side played. */
type HistoryRow = OwnerData["matches"]["matches"][number] & {
  rating: { change: number; before?: number; after?: number } | null;
  faction?: string | null;
  opponent: OwnerData["matches"]["matches"][number]["opponent"] & { faction?: string | null };
};
type StandingRowApi = OwnerData["ladder"]["standings"][number] & { ownerKind?: string; ratedMatches?: number; draws?: number; rd?: number };

/* ------------------------------------------------------------------ the view */

export interface StandingView { rank: number | null; agent: string; owner: string; house: boolean; rating: number; tier: string; step: string; wins: number; losses: number; me: boolean; placing: { done: number; of: number } | null }
export interface FactionView { faction: string; matches: number; wins: number; pct: number | null }
export interface MatchView {
  id: string; tone: "win" | "loss" | "draw" | "void"; short: string; word: string;
  opp: string; oppOwner: string; oppFaction: string | null; faction: string | null; agent: string;
  credits: number; paid: string; rating: number | null; before: number | null; after: number | null;
  turns: number | null; ended: string; endedAt: string; replay: boolean; log: boolean;
}
export interface ResultsView {
  agent: string;
  placed: boolean;
  step: TierStep;
  rating: number;
  rank: number | null;
  ranked: number;
  week: number;
  settled: { word: "Settled" | "Settling"; rd: number } | null;
  placement: { done: number; of: number };
  standings: StandingView[];
  totals: { matches: number; wins: number; losses: number; other: number; winRate: number | null; credits: number };
  streak: { kind: "win" | "loss"; length: number } | null;
  best: number;
  form: { tone: MatchView["tone"]; short: string; word: string }[];
  factions: FactionView[];
  notRecorded: number;
  history: MatchView[];
  total: number;
  /** The API says there are older matches than the ones served (`more`), or the total is larger than what's shown. */
  more: boolean;
  /** Several agents played these matches (the agent's name goes in each row). */
  agents: boolean;
  earnings: {
    today: number; most: number; fromLosses: number; next: number; won: number; paidWins: number;
    steps: { label: string; credits: string; state: "done" | "now" | "" }[];
    paid: { nth: number; time: string; credits: number }[];
    unpaid: number; losses: number; lossLine: string; reset: string; freePack: number;
  };
}

/** A result's tone for the rating change: up, down or level (half a point either way is level). */
const moveOf = (x: number | null) => (x === null ? "" : x >= 0.5 ? "up" : x <= -0.5 ? "down" : "");

export function standingsView(d: OwnerData): StandingView[] {
  const me = d.ladder.you.ownerName;
  // The owner's own row is always on the page: the API's standings may leave out an agent still placing (Wren's).
  const list = d.ladder.standings as StandingRowApi[];
  const rows = list.some((s) => s.ownerName === me) ? list : [...list, d.ladder.you as StandingRowApi];
  return rows.map((s) => {
    const placing = s.rank === null || s.tier === "Placement";
    const done = Math.min(s.ratedMatches ?? 0, d.ladder.placementMatches);
    const step = placing ? null : tierStepOf(d.ladder.tiers, s.rating, { placed: true, done: d.ladder.placementMatches, of: d.ladder.placementMatches });
    return {
      rank: s.rank, agent: s.agent.name, owner: s.ownerName, house: s.ownerKind === "house", rating: s.rating,
      tier: placing ? "Placement" : s.tier, step: step ? (step.kind === "step" ? step.name : step.kind === "top" ? step.tier : "Placement") : "Placement",
      wins: s.wins, losses: s.losses, me: s.ownerName === me,
      placing: placing ? { done, of: d.ladder.placementMatches } : null,
    };
  });
}

export function matchView(m: HistoryRow, d: OwnerData): MatchView {
  const r = resultOf(m.result);
  const voidPay = /^(cancelled|abandoned)/.test(m.result);
  return {
    id: m.matchId ?? m.endedAt, tone: r.tone, short: r.short, word: r.word,
    opp: m.opponent.agentName, oppOwner: m.opponent.ownerName, oppFaction: m.opponent.faction ?? null, faction: m.faction ?? null, agent: m.agentName,
    credits: m.credits, paid: m.credits ? `+${m.credits}` : voidPay ? "nothing" : "0",
    rating: m.rating ? m.rating.change : null, before: m.rating?.before ?? null, after: m.rating?.after ?? null,
    turns: m.turns ?? null, ended: when(m.endedAt, d), endedAt: m.endedAt, replay: m.hasReplay, log: m.hasLog,
  };
}

const resetPlace = (tz: string) => (tz === "Australia/Sydney" ? "Sydney" : tz.split("/").pop()!.replace(/_/g, " "));

export function resultsPageView(d: OwnerData): ResultsView {
  const placed = isPlaced(d);
  const r = d.rating.rating;
  const p = placementOf(d);
  const step = tierStepOf(d.ladder.tiers, r.rating, { placed, ...p });
  const t = d.stats.totals as OwnerData["stats"]["totals"] & { draws?: number; void?: number; creditsFromMatches?: number };
  const other = Math.max(0, t.matches - t.wins - t.losses);
  const rows = d.matches.matches as HistoryRow[];
  const daily = d.daily;
  const won = daily.wins.length;
  const steps = daily.schedule.filter((s) => s.toWin !== null && s.credits > 0).map((s) => ({
    label: s.fromWin === s.toWin ? `Win ${s.fromWin}` : `Wins ${s.fromWin}–${s.toWin}`,
    credits: s.fromWin === s.toWin ? `${s.credits}` : `${s.credits} each`,
    state: (won >= s.toWin! ? "done" : won >= s.fromWin - 1 ? "now" : "") as "done" | "now" | "",
  }));
  const after = daily.schedule.find((s) => s.toWin === null);
  if (after) steps.push({ label: `Win ${after.fromWin} on`, credits: after.credits ? `${after.credits} each` : "0", state: won >= after.fromWin - 1 ? "now" : "" });
  const time = new Intl.DateTimeFormat("en-AU", { timeZone: daily.timeZone, hour: "numeric", minute: "2-digit" });
  const rw = [...(daily.rewardedWins ?? [])].sort((a, b) => a.nth - b.nth);
  return {
    agent: d.play.connectedAgent?.name ?? "Your agent",
    placed, step, rating: r.rating,
    rank: d.ladder.you.rank,
    ranked: d.ladder.standings.filter((s) => s.rank !== null).length,
    week: placed ? d.stats.rating.weekChange : 0,
    settled: placed ? { word: r.rd <= SETTLED_RD ? "Settled" : "Settling", rd: r.rd } : null,
    placement: p,
    standings: standingsView(d),
    totals: { matches: t.matches, wins: t.wins, losses: t.losses, other, winRate: t.matches ? Math.round((100 * t.wins) / t.matches) : null, credits: t.creditsFromMatches ?? 0 },
    streak: t.currentStreak && (t.currentStreak.kind === "win" || t.currentStreak.kind === "loss") ? { kind: t.currentStreak.kind, length: t.currentStreak.length } : null,
    best: t.bestWinStreak,
    form: (d.stats.recent as { result: string }[]).slice(0, FORM_N).map((x) => { const q = resultOf(x.result); return { tone: q.tone, short: q.short, word: q.word }; }),
    factions: d.stats.byFaction.map((f) => ({ faction: f.faction, matches: f.matches, wins: f.wins, pct: f.matches ? Math.round(f.winRate * 100) : null })),
    notRecorded: d.stats.factionNotRecorded.matches,
    history: rows.map((m) => matchView(m, d)),
    total: d.matches.total,
    more: (d.matches as { more?: boolean }).more ?? d.matches.total > rows.length,
    agents: new Set(rows.map((m) => m.agentName)).size > 1,
    earnings: {
      today: daily.creditsFromWins, most: dayMost(d), fromLosses: daily.creditsFromLosses ?? 0, next: daily.nextWinPays,
      won, paidWins: paySteps(d).length, steps,
      paid: rw.map((w) => ({ nth: w.nth, time: time.format(new Date(w.endedAt)), credits: w.credits })),
      unpaid: Math.max(0, won - rw.length), losses: daily.losses,
      lossLine: daily.losses >= daily.maxPaidLosses ? `Losses pay nothing more today (${daily.maxPaidLosses} paid).` : `A loss pays ${daily.nextLossPays}, up to ${daily.maxPaidLosses} losses a day.`,
      reset: `midnight ${resetPlace(daily.timeZone)}`,
      freePack: d.dailyPack.waiting,
    },
  };
}

/** The filter's buckets: a cancel, a draw or the opponent leaving is "Other" (never a loss or a win here). */
export const FILTERS = [
  { id: "all", label: "All" },
  { id: "win", label: "Won" },
  { id: "loss", label: "Lost" },
  { id: "other", label: "Other" },
] as const;
export const bucketOf = (m: { tone: MatchView["tone"] }) => (m.tone === "win" ? "win" : m.tone === "loss" ? "loss" : "other");

/* ------------------------------------------------------------------ the HTML */

const facDot = (f: string | null) => (f ? `<i class="fdot" style="--fc:${FACTION_HEX[f] ?? FACTION_HEX.Neutral}" aria-hidden="true"></i>` : "");

/** The hero: where the agent stands. Ladder L's emblem (larger), the numbers beside it, the chart on the right. */
function heroHtml(v: ResultsView, d: OwnerData): string {
  const s = v.step;
  const cap = s.kind === "placement" ? "" : `<b class="rs-cap" aria-hidden="true">${esc(s.kind === "step" ? s.name : s.tier)}</b>`;
  const emb = `<div class="rs-emb">${emblemBadge(s)}${cap}</div>`;
  let nums: string;
  let right: string;
  if (v.placed) {
    const wk = Math.round(v.week);
    const settle = v.settled!;
    nums = `<p class="rs-k">Rating</p><b class="rs-rt" data-fact="rating">${n0(v.rating)}</b>` +
      `<p class="rs-tier" data-fact="tier">${esc(s.kind === "step" ? s.name : s.kind === "top" ? `${s.tier}, the top tier` : "")}</p>` +
      `<ul class="rs-facts">` +
      (v.rank ? `<li data-fact="rank"><span>Place</span><b>#${v.rank}</b><small>of ${v.ranked} ranked</small></li>` : "") +
      `<li data-fact="climb"><span>Next</span><b>${esc(stepWords(s))}</b></li>` +
      `<li data-fact="weekChange"><span>This week</span><b class="${wk > 0 ? "up" : wk < 0 ? "down" : ""}">${wk === 0 ? "No change" : `${signed(wk)} points`}</b></li>` +
      `<li data-fact="ratingSettled"><span>Rating</span><b>${settle.word}</b><details class="rs-why"><summary aria-label="What does ${settle.word} mean?">?</summary><p>${settle.word === "Settled" ? "Settled: a match moves the rating a little now." : "Settling: a match can still move it a lot."} The rating is a guess at ${esc(v.agent)}'s strength, give or take ${Math.round(settle.rd)} points; the more it plays, the smaller that gets.</p></details></li>` +
      `</ul>`;
    const c = ratingChart(d.stats.rating.chart, d.ladder.tiers.filter((t) => t.from !== null) as Floor[], v.rating);
    right = c
      ? `<figure class="rs-chart" data-fact="trend"><figcaption><b>Rating, 30 days</b><small>${n0(c.first)} to ${n0(v.rating)}, the tier floors dashed</small></figcaption>${ratingChartHtml(c, TIER_HEX, esc)}</figure>`
      : `<div class="rs-chart" data-fact="trend"><p class="why">No rated match in the last 30 days.</p></div>`;
  } else {
    const p = v.placement;
    nums = `<p class="rs-k">Placement</p><b class="rs-rt sm" data-fact="rating">${p.done} of ${p.of}</b>` +
      `<p class="rs-tier" data-fact="tier">matches played</p>` +
      `<ul class="rs-facts"><li data-fact="climb"><span>Next</span><b>${esc(stepWords(s))}</b></li></ul>`;
    const pips = Array.from({ length: p.of }, (_, i) => `<li class="${i < p.done ? "done" : i === p.done ? "now" : ""}"><b>${i + 1}</b></li>`).join("");
    right = `<div class="rs-place" data-fact="trend"><p class="rs-k">How placement works</p><ol class="pips" aria-label="${p.done} of ${p.of} placement matches played">${pips}</ol>` +
      `<p class="why">${esc(v.agent)}'s first ${p.of} matches place it. Its rating starts at 1,500 and moves with every result; after the ${p.of === 5 ? "fifth" : `${p.of}th`} it gets a tier and a place on the ladder, and its rating chart starts here.</p>` +
      (p.done === 0 ? `<a class="btn pri" href="#/agent" data-go="agent" data-step="start">Start your agent</a>` : "") + `</div>`;
  }
  return `<section class="rs-hero" aria-labelledby="rs-h" id="standing"><h2 id="rs-h" class="vh">Where ${esc(v.agent)} stands</h2>${emb}<div class="rs-nums">${nums}</div>${right}</section>`;
}

/** The ladder: the levels (the tile's own SVG, with names) beside the standings in full. */
function ladderHtml(v: ResultsView, d: OwnerData): string {
  const rows = v.standings.map((s) => {
    const tc = TIER_HEX[s.tier] ?? TIER_HEX.Placement ?? "#7b84a8";
    const tier = s.placing
      ? `<span class="tr placing"><span class="tw">Placing · </span>${s.placing.done} of ${s.placing.of}</span>`
      : `<span class="tr" style="--tc:${tc}">${emblemSvg(s.tier, { px: 22, cls: "mini" })}<span class="tw">${esc(s.step)}</span></span>`;
    return `<tr class="${s.me ? "me" : ""}"${s.me ? ' aria-current="true"' : ""}>` +
      `<td class="rk">${s.rank ? `#${s.rank}` : `<span title="Not ranked until placed">–</span>`}</td>` +
      `<th scope="row" class="ag"><span class="av" aria-hidden="true">${avatarSvg(s.agent)}</span><span class="an"><b>${esc(s.agent)}</b><small>${esc(s.owner)}${s.house ? " · house" : ""}${s.me ? " · you" : ""}</small></span></th>` +
      `<td class="ti">${tier}</td><td class="num">${s.placing ? `<span class="mut">${n0(s.rating)}</span>` : n0(s.rating)}</td><td class="num wl">${s.wins}–${s.losses}</td></tr>`;
  }).join("");
  const placing = v.standings.filter((s) => s.placing).length;
  const note = placing ? `<p class="why">${plural(placing, "agent")} still placing: ${placing === 1 ? "it is" : "they are"} ranked after ${d.ladder.placementMatches} rated matches. ${placing === 1 ? "Its rating so far is" : "Their ratings so far are"} shown grey.</p>` : "";
  return `<section class="pg rs-sec" id="ladder" aria-labelledby="ld-h" tabindex="-1"><h2 id="ld-h">The ladder</h2>` +
    `<div class="rs-lad"><div class="ld-svg v" data-fact="tierLadder">${ladderSvg(d, 252, 400, "v", "names")}</div>` +
    `<div class="rs-st" data-fact="standings"><table class="rs-tab"><caption class="vh">Standings: place, agent and owner, tier, rating, wins and losses</caption><thead><tr><th scope="col">Place</th><th scope="col">Agent</th><th scope="col">Tier</th><th scope="col" class="num">Rating</th><th scope="col" class="num">W–L</th></tr></thead><tbody>${rows}</tbody></table>${note}</div></div></section>`;
}

/** Form and stats: the totals, the streak, the last ten, the decks. */
function statsHtml(v: ResultsView): string {
  const t = v.totals;
  if (!t.matches) {
    return `<section class="pg rs-sec" id="stats" aria-labelledby="st-h" tabindex="-1"><h2 id="st-h">Form and stats</h2>` +
      `<p class="why" data-fact="form">No match yet. Once ${esc(v.agent)} plays, its record, streak, last ten results and how it does with each deck show here.</p></section>`;
  }
  const big = (k: string, val: string, cls = "") => `<li class="${cls}"><b>${val}</b><span>${k}</span></li>`;
  const totals = `<ul class="rs-tot" data-fact="totals">${big("matches", n0(t.matches))}${big("won", n0(t.wins), "win")}${big("lost", n0(t.losses), "loss")}${t.other ? big("other", n0(t.other)) : ""}${big("win rate", `${t.winRate}%`)}</ul>`;
  const streak = `<p class="kv" data-fact="streak"><span>Streak</span><b>${v.streak ? `${plural(v.streak.length, v.streak.kind, v.streak.kind === "win" ? "wins" : "losses")} in a row` : "None now"}</b>${v.best ? `<small>best ${plural(v.best, "win")} in a row</small>` : ""}</p>`;
  const form = v.form.length
    ? `<div class="kv" data-fact="form"><span>Last ${v.form.length}</span><span class="chips" role="img" aria-label="${esc(`The last ${v.form.length} results, newest first: ${v.form.map((f) => f.word).join(", ")}`)}">${v.form.map((f) => `<i class="${f.tone}" title="${esc(f.word)}">${f.short}</i>`).join("")}</span><small>newest first</small></div>`
    : "";
  const played = v.factions.filter((f) => f.matches > 0);
  const rows = [...v.factions].sort((a, b) => b.matches - a.matches || a.faction.localeCompare(b.faction)).map((f) =>
    `<li style="--fc:${FACTION_HEX[f.faction] ?? FACTION_HEX.Neutral}"${f.matches ? "" : ' class="none"'}><span class="fn">${facDot(f.faction)}${esc(f.faction)}</span>` +
    (f.matches ? `<span class="bar" role="img" aria-label="${esc(`${f.faction}: won ${f.wins} of ${f.matches}, ${f.pct}%`)}"><i style="width:${f.pct}%"></i></span><b>${f.pct}%</b><small>${f.wins} of ${f.matches}</small>` : `<span class="bar" aria-hidden="true"></span><span class="mut np">Not played</span>`) + `</li>`).join("");
  const old = v.notRecorded ? `<p class="why">${plural(v.notRecorded, "older match", "older matches")} recorded no deck, so ${v.notRecorded === 1 ? "it isn't" : "they aren't"} counted here.</p>` : "";
  const decks = `<div data-fact="factionWinRate"><p class="lbl">Win rate by deck faction${played.length ? "" : ": no deck recorded yet"}</p><ul class="rs-fac">${rows}</ul>${old}</div>`;
  return `<section class="pg rs-sec" id="stats" aria-labelledby="st-h" tabindex="-1"><h2 id="st-h">Form and stats</h2><p class="sub">This season, every rated and unrated match.</p>${totals}${streak}${form}${decks}</section>`;
}

/** Match history: a table of what the API served, a filter, the next page. */
function historyHtml(v: ResultsView): string {
  if (!v.history.length) {
    return `<section class="pg rs-sec" id="history" aria-labelledby="mh-h" tabindex="-1"><h2 id="mh-h">Match history</h2>` +
      `<p class="why" data-fact="recentMatches">No match yet. Every match ${esc(v.agent)} plays lists here, newest first, with what it paid, its rating change, its replay and its log.</p>` +
      `<ul class="rs-pays"><li><i class="chip win">W</i><span>A win pays most: the day's first ${v.earnings.steps[0]?.credits ?? ""} credits, then less. The rating goes up.</span></li><li><i class="chip loss">L</i><span>A loss pays a little. The rating goes down.</span></li><li><i class="chip void">C</i><span>A cancelled or abandoned match pays nothing.</span></li></ul></section>`;
  }
  const counts: Record<string, number> = { all: v.history.length, win: 0, loss: 0, other: 0 };
  for (const m of v.history) counts[bucketOf(m)]!++;
  const filter = `<div class="rs-flt" role="group" aria-label="Show matches">${FILTERS.map((f) => `<button type="button" class="chipbtn" data-filter="${f.id}" aria-pressed="${f.id === "all"}"${f.id !== "all" && !counts[f.id] ? " disabled" : ""}>${f.label} <small>${counts[f.id]}</small></button>`).join("")}</div>`;
  const rows = v.history.map((m) => {
    const said = `${m.word} vs ${m.opp} (${m.oppOwner})${v.agents ? `, played by ${m.agent}` : ""}, ended ${m.ended}`;
    const rt = m.rating === null ? `<span class="mut">not rated</span>` : `<span class="${moveOf(m.rating)}"${m.before !== null && m.after !== null ? ` title="${n0(m.before)} to ${n0(m.after)}"` : ""}>${signed(m.rating)}</span>`;
    const replay = m.replay
      ? `<a class="lnk" href="#/watch" data-go="watch" data-replay="${esc(m.id)}" aria-label="${esc(`Replay on Watch: ${said}`)}">Replay</a>`
      : `<span class="mut" title="No replay kept for this match">–</span>`;
    const log = m.log
      ? `<button type="button" class="lnk" data-rs-api="GET /api/matches/${esc(m.id)}/log" data-rs-say="opens the match log as text" aria-label="${esc(`Log: ${said}`)}">Log</button>`
      : `<span class="mut" title="No log kept for this match">–</span>`;
    return `<tr data-b="${bucketOf(m)}"><td class="res"><i class="chip ${m.tone}" aria-hidden="true">${m.short}</i><span class="rw">${esc(m.word)}</span></td>` +
      `<th scope="row" class="opp"><span class="on">${facDot(m.oppFaction)}vs ${esc(m.opp)}</span><small>${esc(m.oppOwner)}${v.agents ? ` · played by ${esc(m.agent)}` : ""}${m.faction ? ` · your deck ${esc(m.faction)}` : ""}</small></th>` +
      `<td class="num" data-l="Paid">${m.paid}</td><td class="num" data-l="Rating">${rt}</td><td class="num" data-l="Turns">${m.turns ?? `<span class="mut">–</span>`}</td><td class="tm" data-l="Ended">${esc(m.ended)}</td>` +
      `<td class="act">${replay}${log}</td></tr>`;
  }).join("");
  const last = v.history[v.history.length - 1]!;
  const moreBtn = v.more ? `<button type="button" class="btn" id="rs-more" data-rs-api="GET /api/matches?limit=${PAGE_SIZE}&before=${esc(last.id)}" data-rs-say="adds the next ${PAGE_SIZE} matches under these">Show ${Math.min(PAGE_SIZE, v.total - v.history.length)} more</button>` : "";
  const shown = `<p class="sub" id="mh-n">${v.history.length === v.total ? `All ${plural(v.total, "match", "matches")}` : `The newest ${v.history.length} of ${plural(v.total, "match", "matches")}`}</p>`;
  return `<section class="pg rs-sec" id="history" aria-labelledby="mh-h" tabindex="-1"><div class="rs-hd"><h2 id="mh-h">Match history</h2>${filter}</div>${shown}` +
    `<div data-fact="recentMatches"><table class="rs-tab mh"><caption class="vh">Matches, newest first: result, opponent, credits paid, rating change, turns, when it ended, replay and log</caption>` +
    `<thead><tr><th scope="col">Result</th><th scope="col">Opponent</th><th scope="col" class="num">Paid</th><th scope="col" class="num">Rating</th><th scope="col" class="num">Turns</th><th scope="col">Ended</th><th scope="col"><span class="vh">Replay and log</span></th></tr></thead><tbody>${rows}</tbody></table>` +
    `<p class="why rs-none" hidden>No match of that kind among these.</p></div>` +
    `<div class="rs-foot" data-fact="replays">${moreBtn}<p class="why" role="status" id="rs-st"></p></div></section>`;
}

/** Today's earnings: Earned today's ring, the steps, the paid results. */
function earningsHtml(v: ResultsView, d: OwnerData): string {
  const e = v.earnings;
  const steps = `<ol class="rs-steps" data-fact="winSchedule" aria-label="Today's pay, win by win">${e.steps.map((s) => `<li class="${s.state}"><span>${esc(s.label)}</span><b>${esc(s.credits)}</b>${s.state === "done" ? `<small>paid</small>` : s.state === "now" ? `<small>next</small>` : ""}</li>`).join("")}</ol>`;
  const items = [
    ...e.paid.map((w) => `<li><span>Win ${w.nth} · ${esc(w.time)}</span><b>+${w.credits}</b></li>`),
    ...(e.unpaid ? [`<li class="mut"><span>${plural(e.unpaid, "win")} more, past the day's paid wins</span><b>+0</b></li>`] : []),
    ...(e.losses ? [`<li><span>${plural(e.losses, "loss", "losses")}</span><b>+${e.fromLosses}</b></li>`] : []),
  ];
  const paid = items.length
    ? `<ul class="rs-paid">${items.join("")}<li class="tot"><span>Today</span><b>+${e.today + e.fromLosses}</b></li></ul>`
    : `<p class="why">No match has finished today yet. Each win today pays the next step.</p>`;
  const free = e.freePack
    ? `<p class="kv" data-fact="freePack"><span>Free pack</span><b>${e.freePack > 1 ? `${e.freePack} waiting` : "Waiting"}</b><a href="#/home" data-go="home" class="lnk">Claim it on Home</a></p>`
    : `<p class="kv" data-fact="freePack"><span>Free pack</span><b class="mut">Claimed; the next comes at the reset</b></p>`;
  return `<section class="pg rs-sec" id="earnings" aria-labelledby="er-h" tabindex="-1"><h2 id="er-h">Today's earnings</h2>` +
    `<div class="rs-earn"><div class="rs-ring">${payRing(d, 168, 16)}<p class="why">${e.next ? `${e.won ? "Next" : "First"} win pays <b>+${e.next}</b>` : "Every paid win today is in"}</p></div>` +
    `<div class="rs-ecol"><p class="lbl">The day's pay</p>${steps}<p class="why">${esc(e.lossLine)} Cancelled or abandoned matches pay nothing.</p></div>` +
    `<div class="rs-ecol" data-fact="paidToday"><p class="lbl">Today's results</p>${paid}<p class="kv" data-fact="dayReset"><span>Resets</span><b>at ${esc(e.reset)}</b></p>${free}<p class="kv" data-fact="seasonCredits"><span>This season</span><b>${n0(v.totals.credits)} credits from matches</b></p></div></div></section>`;
}

/** The page's body: the hero; the ladder beside form and stats; match history; today's earnings. */
export function resultsPageHtml(d: OwnerData): string {
  const v = resultsPageView(d);
  return `<div class="rs">${heroHtml(v, d)}<div class="rs-cols">${ladderHtml(v, d)}${statsHtml(v)}</div>${historyHtml(v)}${earningsHtml(v, d)}</div>`;
}

/** Where a tile's link lands on the page (owner 2026-11-29 layout C: Ladder, Match history and Earned today open
 * Results): Match history's at the history, Earned today's at the earnings, the Ladder's at the top. */
export const RESULTS_SECTION: Record<string, string> = { ladder: "standing", history: "history", daily: "earnings" };

/** The page's script: the result filter, and what Log and Show more would send (the prototype sends nothing). Replay opens
 * Watch with that match replaying (render 115). */
export const RESULTS_PAGE_JS = `(() => {
  document.addEventListener('click', (e) => {
    const f = e.target.closest('.rs [data-filter]');
    if (f) {
      const sec = f.closest('section');
      sec.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === f)));
      let n = 0;
      sec.querySelectorAll('tbody tr[data-b]').forEach((r) => { const on = f.dataset.filter === 'all' || r.dataset.b === f.dataset.filter; r.hidden = !on; if (on) n++; });
      const none = sec.querySelector('.rs-none'); if (none) none.hidden = n > 0;
      return;
    }
    const a = e.target.closest('.rs [data-rs-api]');
    if (a) {
      const s = document.getElementById('rs-st');
      if (s) s.textContent = 'Prototype: the site sends ' + a.dataset.rsApi + ' and ' + a.dataset.rsSay + '.';
    }
  });
})();`;

export const RESULTS_PAGE_CSS = `
/* The Results page (render session 113). The Home's width, as the Agent page (render 112). */
.rs { display: flex; flex-direction: column; gap: 16px; }
.rs .pg { max-width: none; margin: 0; }
.rs [hidden] { display: none !important; }
.rs .vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.rs .sub, .rs .why { font-size: 16px; line-height: 1.5; color: var(--muted); margin: 0; }
.rs .why b { color: var(--ink); }
.rs .lbl { margin: 14px 0 6px; font-size: 15px; font-weight: 700; color: var(--muted); }
.rs .mut { color: var(--muted); font-weight: 400; }
.rs .up { color: color-mix(in srgb, var(--ok) 50%, var(--ink)); } .rs .down { color: color-mix(in srgb, var(--live) 50%, var(--ink)); }
.rs .btn { min-height: 44px; padding: 0 20px; font-size: 16px; display: inline-flex; align-items: center; text-decoration: none; }
.rs .btn:focus-visible, .rs .lnk:focus-visible, .rs .chipbtn:focus-visible, .rs summary:focus-visible, .rs .rs-sec:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.rs .rs-sec:focus:not(:focus-visible) { outline: none; }
.rs .lnk { border: 0; background: none; padding: 4px 2px; min-height: 24px; font: 700 15px var(--sans); color: color-mix(in srgb, var(--accent) 62%, var(--ink)); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.rs .fdot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: var(--fc); box-shadow: 0 0 0 1px color-mix(in srgb, var(--ink) 35%, transparent); margin-right: 6px; vertical-align: 1px; flex: none; }
.rs .kv { margin: 10px 0 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; font-size: 16px; }
.rs .kv > span:first-child { color: var(--muted); min-width: 92px; } .rs .kv small { color: var(--muted); font-size: 14px; }
/* The hero: the emblem, the numbers, the chart. */
.rs-hero { position: relative; display: grid; grid-template-columns: auto minmax(220px, 300px) minmax(0, 1fr); gap: 28px; align-items: center; padding: 24px 28px; border-radius: 24px; background: var(--glass); border: 1px solid var(--glass-edge); box-shadow: var(--shadow); backdrop-filter: blur(28px); -webkit-backdrop-filter: blur(28px); }
.rs-emb { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.rs-emb .temb { --px: 176px; }
.rs-cap { font: 700 17px/1.2 var(--sans); }
.rs-nums { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.rs-k { margin: 0; font-size: 15px; font-weight: 700; color: var(--muted); }
.rs-rt { font: 700 56px/1 var(--sans); letter-spacing: -.02em; font-variant-numeric: tabular-nums; } .rs-rt.sm { font-size: 44px; }
.rs-tier { margin: 2px 0 8px; font-size: 17px; font-weight: 700; }
.rs-facts { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.rs-facts li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; font-size: 16px; }
.rs-facts li > span { color: var(--muted); min-width: 84px; } .rs-facts small { color: var(--muted); font-size: 14px; }
.rs-why { display: inline-block; position: relative; }
.rs-why summary { list-style: none; cursor: pointer; display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; font: 700 13px var(--sans); color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--edge); }
.rs-why summary::-webkit-details-marker { display: none; }
.rs-why p { position: absolute; z-index: 5; left: 0; top: 30px; width: 280px; margin: 0; padding: 10px 12px; border-radius: 12px; font-size: 14px; line-height: 1.45; background: var(--glass); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); box-shadow: var(--shadow), inset 0 0 0 1px var(--glass-edge); }
.rs-chart { margin: 0; min-width: 0; align-self: stretch; display: flex; flex-direction: column; gap: 8px; }
.rs-chart figcaption { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; font-size: 15px; } .rs-chart figcaption small { color: var(--muted); font-size: 14px; }
/* The rating chart (ratingChart.ts, render 92): the tier names in a gutter of their own, left of the plot, so they
   never sit on the line; a big day is a step with its value. The Ladder tile's rules (render 92-102), at the page's size. */
.rs .chartbox { position: relative; display: block; flex: 1 1 auto; min-height: 200px; }
.rs .floors { position: absolute; left: 0; top: 0; bottom: 0; width: 64px; }
.rs .floors > span { position: absolute; right: 8px; transform: translateY(-50%); font-size: 13px; font-weight: 700; line-height: 1; white-space: nowrap; color: color-mix(in srgb, var(--tc) 40%, var(--ink)); }
.rs .plot { position: absolute; left: 64px; right: 6px; top: 6px; bottom: 6px; }
.rs .chart { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.rs .enddot { position: absolute; width: 9px; height: 9px; margin: -4.5px 0 0 -4.5px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 2px var(--glass); }
.rs .stepv { position: absolute; font-size: 13px; font-weight: 700; line-height: 16px; padding: 0 2px; white-space: nowrap; font-variant-numeric: tabular-nums; --tx: 0; --ty: 0; transform: translate(var(--tx), var(--ty)); }
.rs .stepv.down { color: color-mix(in srgb, var(--live) 50%, var(--ink)); } .rs .stepv.up { color: color-mix(in srgb, var(--ok) 50%, var(--ink)); }
.rs .stepv[data-ax="r"] { --tx: -100%; } .rs .stepv[data-ax="c"] { --tx: -50%; }
.rs .stepv[data-ay="b"] { --ty: -100%; } .rs .stepv[data-ay="c"] { --ty: -50%; }
/* Placement: the matches as five steps, what placement does. */
.rs-place { display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
.pips { list-style: none; margin: 0; padding: 0; display: flex; gap: 8px; }
.pips li { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; font: 700 16px var(--sans); color: var(--muted); box-shadow: inset 0 0 0 1.5px var(--edge); border: 0; }
.pips li.done { background: var(--accent); color: #fff; box-shadow: none; } .pips li.now { box-shadow: inset 0 0 0 2.5px var(--accent); color: var(--ink); }
/* Two columns: the ladder, form and stats. */
.rs-cols { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 16px; align-items: stretch; }
/* The pair ends level (owner 2026-12-02, point 7: nothing added): both panels take the row's height, and Form and
   stats gives its spare height to the faction rows, which spread over it, so no band of empty glass sits under it. */
.rs-cols > #stats { display: flex; flex-direction: column; }
.rs-cols > #stats > [data-fact="factionWinRate"] { flex: 1; display: flex; flex-direction: column; }
.rs-cols > #stats .rs-fac { flex: 1; justify-content: space-evenly; }
/* A player with no match yet: the one line that says what will show here sits in the middle of the level panel. */
.rs-cols > #stats > p.why[data-fact="form"] { margin-block: auto; max-width: 34em; }
.rs-sec h2 { margin: 0 0 4px; }
.rs-lad { display: flex; gap: 20px; align-items: flex-start; margin-top: 8px; }
.rs-lad .ld-svg { flex: none; } .rs-lad .ld-svg svg { width: 252px; height: auto; max-width: 100%; max-height: none; }
.rs-st { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.rs-tab { width: 100%; border-collapse: collapse; font-size: 15px; }
.rs-tab thead th { text-align: left; font-weight: 400; color: var(--muted); font-size: 14px; padding: 6px 8px; border-bottom: 1px solid var(--line); white-space: nowrap; }
.rs-tab td, .rs-tab tbody th { text-align: left; font-weight: 400; padding: 8px; border-bottom: 1px solid var(--line); vertical-align: middle; }
.rs-tab .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
.rs-tab tr.me { background: color-mix(in srgb, var(--accent) 11%, transparent); box-shadow: inset 3px 0 0 var(--accent); }
.rs-tab .rk { font-weight: 700; width: 1%; white-space: nowrap; }
.rs-tab .ag { display: flex; align-items: center; gap: 10px; min-width: 0; }
.rs-tab .av { width: 34px; height: 34px; border-radius: 50%; overflow: hidden; flex: none; display: grid; place-items: center; background: radial-gradient(circle at 50% 35%, #2a2f6e, #0b0e26); }
.rs-tab .av svg { width: 74%; height: 74%; }
.rs-tab .an { display: flex; flex-direction: column; min-width: 0; } .rs-tab .an b { font-weight: 700; overflow-wrap: break-word; } .rs-tab .an small { color: var(--muted); font-size: 13.5px; }
.rs-tab .tr { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; font-weight: 700; }
.rs-tab .tr .emblem, .rs-tab .tr svg { width: 22px; height: 22px; flex: none; }
.rs-tab .tr.placing { font-weight: 400; color: var(--muted); }
/* Form and stats. */
.rs-tot { list-style: none; margin: 12px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 8px; }
.rs-tot li { display: flex; flex-direction: column; padding: 10px 12px; border-radius: 14px; background: var(--soft); box-shadow: var(--soft-edge), inset 0 0 0 1px var(--line); }
.rs-tot b { font: 700 28px/1.1 var(--sans); font-variant-numeric: tabular-nums; } .rs-tot span { font-size: 14px; color: var(--muted); }
.rs-tot li.win b { color: color-mix(in srgb, var(--ok) 50%, var(--ink)); } .rs-tot li.loss b { color: color-mix(in srgb, var(--live) 50%, var(--ink)); }
.rs .chips { display: inline-flex; flex-wrap: wrap; gap: 4px; }
.rs .chip, .rs .chips i { display: inline-grid; place-items: center; width: 26px; height: 26px; border-radius: 8px; font: 700 13px var(--sans); font-style: normal; color: #fff; flex: none; }
.rs .win:is(.chip, i) { background: #1b8a4e; } .rs .loss:is(.chip, i) { background: #c42848; } .rs .draw:is(.chip, i) { background: #6b7393; } .rs .void:is(.chip, i) { background: transparent; color: var(--ink); box-shadow: inset 0 0 0 1.5px var(--edge); }
.rs-fac { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.rs-fac li { display: grid; grid-template-columns: 96px minmax(60px, 1fr) 46px minmax(56px, auto); align-items: center; gap: 10px; font-size: 15px; }
.rs-fac .fn { display: inline-flex; align-items: center; font-weight: 700; }
.rs-fac .bar { height: 10px; border-radius: 999px; background: color-mix(in srgb, var(--ink) 10%, transparent); overflow: hidden; }
.rs-fac .bar i { display: block; height: 100%; border-radius: inherit; background: color-mix(in srgb, var(--fc) 75%, var(--ink)); }
:root[data-theme="dark"] .rs-fac .bar i { background: var(--fc); }
.rs-fac b { text-align: right; font-variant-numeric: tabular-nums; } .rs-fac small { color: var(--muted); font-size: 14px; white-space: nowrap; }
.rs-fac li.none .fn { color: var(--muted); } .rs-fac .np { grid-column: span 2; font-size: 14px; }
/* Match history. */
.rs-hd { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; justify-content: space-between; }
.rs-flt { display: flex; flex-wrap: wrap; gap: 6px; }
.chipbtn { min-height: 36px; padding: 0 14px; border: 0; border-radius: 999px; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); font: 700 14px var(--sans); color: var(--ink); cursor: pointer; }
.chipbtn small { font-weight: 400; color: var(--muted); margin-left: 2px; }
.chipbtn[aria-pressed="true"] { background: var(--ink); color: var(--glass-solid, #fff); box-shadow: none; } .chipbtn[aria-pressed="true"] small { color: inherit; opacity: .8; }
:root[data-theme="dark"] .chipbtn[aria-pressed="true"] { color: #10142e; }
.chipbtn:disabled { cursor: not-allowed; color: var(--muted); box-shadow: inset 0 0 0 1px var(--line); }
.rs-tab.mh { margin-top: 8px; }
.rs-tab.mh .res { white-space: nowrap; width: 1%; } .rs-tab.mh .res .rw { margin-left: 8px; font-weight: 700; }
.rs-tab.mh .on { display: block; font-weight: 700; } .rs-tab.mh .opp small { color: var(--muted); font-size: 13.5px; }
.rs-tab.mh .tm { white-space: nowrap; color: var(--muted); }
.rs-tab.mh .act { white-space: nowrap; text-align: right; } .rs-tab.mh .act > * + * { margin-left: 12px; }
.rs-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin-top: 12px; }
.rs-foot .why:empty { display: none; }
.rs-pays { list-style: none; margin: 12px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; font-size: 15px; line-height: 1.45; }
.rs-pays li { display: flex; gap: 10px; align-items: center; }
/* Today's earnings. */
.rs-earn { display: grid; grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr); gap: 28px; align-items: start; margin-top: 8px; }
.rs-ring { display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.rs-ring .pr-in small { font-size: 14px; color: var(--muted); }
.rs-ecol .lbl:first-child { margin-top: 0; }
.rs-steps { list-style: none; margin: 0 0 10px; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.rs-steps li { display: grid; grid-template-columns: 1fr auto 52px; gap: 10px; align-items: baseline; padding: 6px 10px; border-radius: 10px; font-size: 15px; box-shadow: inset 0 0 0 1px var(--line); }
.rs-steps li b { font-variant-numeric: tabular-nums; } .rs-steps li small { font-size: 13px; color: var(--muted); text-align: right; }
.rs-steps li.done { background: color-mix(in srgb, var(--ok) 12%, transparent); } .rs-steps li.done small { color: color-mix(in srgb, var(--ok) 50%, var(--ink)); font-weight: 700; }
.rs-steps li.now { box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--ok) 60%, transparent); } .rs-steps li.now small { color: var(--ink); font-weight: 700; }
.rs-paid { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; font-size: 15px; }
.rs-paid li { display: flex; justify-content: space-between; gap: 10px; padding: 5px 0; border-bottom: 1px solid var(--line); }
.rs-paid li b { font-variant-numeric: tabular-nums; color: color-mix(in srgb, var(--ok) 50%, var(--ink)); }
.rs-paid li.mut b { color: var(--muted); }
.rs-paid li.tot { border-bottom: 0; font-weight: 700; } .rs-paid li.tot b { color: var(--ink); }
/* Below 1360 px the ladder's column can't hold the levels and the standings side by side without squeezing the
   agents' names onto two or three lines (and at 1200-1260 px the table ran past its panel): the pair stacks. */
@media (max-width: 1360px) {
  .rs-cols { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 1180px) {
  .rs-hero { grid-template-columns: auto minmax(0, 1fr); } .rs-hero .rs-chart, .rs-hero .rs-place { grid-column: 1 / -1; }
  .rs-earn { grid-template-columns: auto minmax(0, 1fr); } .rs-earn > :last-child { grid-column: 1 / -1; }
}
@media (max-width: 720px) {
  .rs-hero { grid-template-columns: minmax(0, 1fr); gap: 16px; padding: 18px; }
  .rs-emb { flex-direction: row; gap: 14px; } .rs-emb .temb { --px: 112px; }
  .rs-rt { font-size: 44px; } .rs-rt.sm { font-size: 36px; }
  .rs .chartbox { min-height: 180px; } .rs .floors { width: 56px; } .rs .plot { left: 56px; }
  .rs .sub, .rs .why { font-size: 15px; }
  .rs-why p { width: min(280px, calc(100vw - 72px)); }
  .rs-lad { flex-direction: column; align-items: stretch; } .rs-lad .ld-svg { align-self: center; } .rs-lad .ld-svg svg { width: 220px; }
  .rs-fac li { grid-template-columns: 84px minmax(40px, 1fr) 42px; } .rs-fac small, .rs-fac .np { grid-column: 2 / -1; }
  /* The standings fit a phone: the tier as its emblem (its name in the title), no portraits, the numbers kept. */
  .rs-tab:not(.mh) .av { display: none; } .rs-tab:not(.mh) .tr:not(.placing) .tw { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .rs-tab:not(.mh) .tr.placing .tw { display: none; } .rs-tab:not(.mh) td, .rs-tab:not(.mh) tbody th, .rs-tab:not(.mh) thead th { padding: 8px 4px; }
  .rs-tab .an b { overflow-wrap: normal; word-break: normal; }
  .rs-earn { grid-template-columns: minmax(0, 1fr); } .rs-earn > :last-child { grid-column: auto; }
  /* Match history as cards: each row a block, its numbers labelled. */
  .rs-tab.mh thead { display: none; } /* each number carries its own label (data-l) on a phone */
  .rs-tab.mh, .rs-tab.mh tbody { display: block; }
  .rs-tab.mh tr { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; padding: 10px 0; border-bottom: 1px solid var(--line); }
  .rs-tab.mh tr[hidden] { display: none; }
  .rs-tab.mh td, .rs-tab.mh tbody th { display: block; padding: 0; border: 0; }
  .rs-tab.mh .res { width: auto; flex: none; } .rs-tab.mh .res .rw { display: none; } .rs-tab.mh .opp { flex: 1 1 calc(100% - 60px); min-width: 0; } .rs-tab.mh tr { column-gap: 12px; }
  .rs-tab.mh .act:not(:has(.lnk)) { display: none; }
  .rs-tot { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; } .rs-tot li { padding: 8px; } .rs-tot b { font-size: 24px; }
  .rs-tab.mh td.num, .rs-tab.mh td.tm { flex: none; text-align: left; }
  .rs-tab.mh td[data-l]::before { content: attr(data-l) " "; color: var(--muted); font-weight: 400; }
  .rs-tab.mh .act { flex: 1 1 100%; text-align: left; }
}
`;
