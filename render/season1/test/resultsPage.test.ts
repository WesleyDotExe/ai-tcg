// The Results page (render session 113): the view's numbers come from the owner API's answers, never made up.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { bucketOf, matchView, resultsPageHtml, resultsPageView, standingsView } from "../src/resultsPage.js";
import type { HomeData, OwnerData } from "../src/homeFacts.js";
import { from } from "../src/statesSheet.js";
import { homePage } from "../src/homePage.js";

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const nova = data.owners.nova!, wren = data.owners.wren!;

describe("resultsPageView", () => {
  const v = resultsPageView(nova);
  it("reads the hero from the rating and the ladder", () => {
    expect(v.placed).toBe(true);
    expect(Math.round(v.rating)).toBe(1774);
    expect(v.rank).toBe(1);
    expect(v.step.kind).toBe("step");
    expect(v.settled?.word).toBe("Settling"); // rd 150 > 100
  });
  it("keeps the totals, form and factions as served", () => {
    expect(v.totals).toMatchObject({ matches: 23, wins: 21, losses: 2, other: 0, winRate: 91, credits: 549 });
    expect(v.form).toHaveLength(10);
    expect(v.factions.map((f) => f.faction)).toEqual(nova.stats.byFaction.map((f) => f.faction));
    expect(v.factions.find((f) => f.faction === "Swarm")!.pct).toBeNull(); // not played: no 0% made up
  });
  it("lists every match served and knows there are more", () => {
    expect(v.history).toHaveLength(nova.matches.matches.length);
    expect(v.total).toBe(23);
    expect(v.more).toBe(true);
    expect(v.history[1]).toMatchObject({ tone: "loss", paid: "+2" });
  });
  it("sums today's paid results to today's credits", () => {
    const e = v.earnings;
    expect(e.paid.reduce((a, w) => a + w.credits, 0)).toBe(nova.daily.creditsFromWins);
    expect(e.steps[0]).toMatchObject({ label: "Win 1", state: "done" });
    expect(e.steps.find((s) => s.state === "now")!.label).toBe("Wins 5–10");
  });
});

describe("a player in placement", () => {
  const v = resultsPageView(wren);
  it("has no rating, place or week made up", () => {
    expect(v.placed).toBe(false);
    expect(v.settled).toBeNull();
    expect(v.rank).toBeNull();
    expect(v.week).toBe(0);
    expect(v.placement).toEqual({ done: 0, of: 5 });
  });
  it("still finds its own row on the ladder, added after the API's list", () => {
    const rows = standingsView(wren);
    expect(rows).toHaveLength(wren.ladder.standings.length + 1);
    expect(rows.at(-1)).toMatchObject({ me: true, placing: { done: 0, of: 5 } });
    expect(rows.filter((r) => r.me)).toHaveLength(1);
  });
  it("draws no chart, totals or match rows", () => {
    const html = resultsPageHtml(wren);
    expect(html).not.toContain("chartbox");
    expect(html).not.toContain("rs-tot");
    expect(html).not.toContain("<tbody><tr data-b");
    expect(html).toContain(">Open Agent</a>"); // owner 2026-12-02, decision 2 on render 116
    expect(html).not.toContain("Start your agent");
  });
});

describe("match results", () => {
  const base = nova.matches.matches[0]!;
  it("never files a cancel or the opponent leaving as a win or a loss", () => {
    for (const [result, bucket, paid] of [["cancelled", "other", "nothing"], ["abandonedByOpponent", "other", "nothing"], ["abandonedByYou", "loss", "nothing"], ["draw", "other", "0"]] as const) {
      const m = matchView({ ...base, result, credits: 0, rating: null } as never, nova);
      expect(bucketOf(m)).toBe(bucket);
      expect(m.paid).toBe(paid);
      expect(m.rating).toBeNull();
    }
  });
  it("says when every paid win is in and losses stop paying", () => {
    const d = from(nova, (x: OwnerData) => { x.daily.losses = x.daily.maxPaidLosses; x.daily.nextWinPays = 0; });
    expect(resultsPageView(d).earnings.lossLine).toMatch(/Losses pay nothing more today/);
    expect(resultsPageHtml(d)).toContain("Every paid win today is in");
  });
});

describe("the Home", () => {
  it("draws the Results page for each owner and routes to it", () => {
    const html = homePage(data);
    expect(html).toContain("resultsPage");
    expect(html).toContain("p === 'results'");
  });
});
