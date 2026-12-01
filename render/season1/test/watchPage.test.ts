// The Watch page (render session 115): every number on it is the live feed's or the match history's, never made up;
// the arena is a named stand-in; nothing live and no replay yet each have words.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { STAND_INS, liveViews, replayViews, watchPageHtml, watchPageView } from "../src/watchPage.js";
import type { HomeData, OwnerData } from "../src/homeFacts.js";
import { homePage } from "../src/homePage.js";
import { resultsPageHtml } from "../src/resultsPage.js";

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const nova = data.owners.nova!, wren = data.owners.wren!;
const clone = (d: OwnerData) => JSON.parse(JSON.stringify(d)) as OwnerData;

describe("liveViews", () => {
  it("puts the owner's own match first, marked, with the feed's health and turn", () => {
    const v = liveViews(nova);
    expect(v.map((x) => x.id)).toEqual(["demo-live-009", "demo-live-010"]);
    expect(v[0]!.mine).toBe(true);
    expect(v[0]!.group).toBe("Your match");
    expect(v[0]!.p1).toMatchObject({ agent: "Vector Halcyon", faction: "Cortex", health: 20, maxHealth: 20, pct: 100, you: true });
    expect(v[0]!.p2).toMatchObject({ agent: "Hive Courier", health: 22, maxHealth: 24, pct: 92, you: false, house: true });
    expect(v[0]!.turn).toBe(5);
    expect(v[1]!.mine).toBe(false);
  });
  it("offers the 2x vote only in the owner's match, and knows a house side agrees", () => {
    const [mine, other] = liveViews(nova);
    expect(mine!.speed).toMatchObject({ rate: 1, canAsk: true, asked: false, houseAgrees: true, other: "House Swarm" });
    expect(other!.speed.canAsk).toBe(false);
    expect(liveViews(wren).every((x) => !x.speed.canAsk && !x.mine)).toBe(true);
  });
  it("orders the featured groups after the owner's match and keeps each match's stand-in", () => {
    const d = clone(wren);
    (d.live as unknown as { featured: { tournament: string[]; topRated: string[] } }).featured = { tournament: [], topRated: ["demo-live-010"] };
    const v = liveViews(d);
    expect(v.map((x) => x.id)).toEqual(["demo-live-010", "demo-live-009"]);
    expect(v[0]!.group).toBe("Top rated");
    // The stand-in follows the API's own order, not the order shown.
    expect(v[0]!.standIn).toBe(STAND_INS[1]);
    expect(v[1]!.standIn).toBe(STAND_INS[0]);
  });
});

describe("replayViews", () => {
  it("lists only the matches served with a replay, newest first", () => {
    const r = replayViews(nova);
    expect(r.map((x) => x.id)).toEqual(nova.matches.matches.filter((m) => m.hasReplay).map((m) => m.matchId));
    expect(r[0]).toMatchObject({ word: "Won", opp: "Static Widow", oppOwner: "House Null", turns: 17 });
    expect(watchPageView(nova).noReplay).toBe(3);
  });
});

describe("watchPageHtml", () => {
  it("draws a head for every live match and replay, opening on the owner's match", () => {
    const h = watchPageHtml(nova);
    expect(h).toContain('data-first="live:demo-live-009"');
    expect(h.match(/class="wt-now/g)).toHaveLength(2 + 3 + 1); // two live, three replays, the quiet head
    expect(h).toContain('data-wt-api="PUT /api/live/demo-live-009/speed"');
    expect(h).toContain('data-wt-api="GET /api/matches/demo-live-007/replay"');
    expect(h).toContain("captured replay");
  });
  it("leaves ratings and tiers off the scoreboard (Ladder owns them)", () => {
    const h = watchPageHtml(nova);
    expect(h).not.toMatch(/Platinum|Bronze|Placement|1,774|1,711/);
  });
  it("tells a new player where replays will be", () => {
    const h = watchPageHtml(wren);
    expect(h).toContain("No replays yet. Each match Moth Lantern plays keeps its replay here");
    expect(h).not.toContain("Ask for 2×");
    expect(h).toContain('data-first="live:demo-live-009"');
  });
  it("says when the next round is when nothing is live, with no arena to show", () => {
    const d = clone(nova);
    d.live.matches = []; d.live.mine = null;
    const v = watchPageView(d);
    expect(v.first).toBeNull();
    const h = watchPageHtml(d);
    expect(h).toContain('data-first="quiet"');
    expect(h).toContain("The next round starts on the hour");
    expect(h).toContain('data-watch="replay:demo-live-007">Replay your last match');
    expect(h).not.toContain("Back to live");
    (d.live as unknown as { running: boolean }).running = false;
    expect(watchPageHtml(d)).toContain("The ladder isn't running");
  });
});

describe("the Home wires it in", () => {
  it("puts the page in each owner's payload and Results' Replay opens it", () => {
    const page = homePage(data);
    expect(page).toContain("S1_WATCH");
    expect(page).toContain("wt-hero");
    const r = resultsPageHtml(nova);
    expect(r).toContain('data-go="watch" data-replay="demo-live-007"');
    expect(r).not.toContain("/replay\"");
  });
});
