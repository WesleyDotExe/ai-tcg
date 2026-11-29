// Season 1's agent play time (owner 2026-11-30, render 105's call 4; render 106): no "no limit"; until today's
// rewards are done by default, or 15, 30 or 60 minutes; Start starts at once, the line under it changes the choice.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gridTileHtml, homePage } from "../src/homePage.js";
import { agentState, type HomeData } from "../src/homeFacts.js";
import { agentStateCases } from "../src/agentStates.js";
import { DEFAULT_PLAY_TIME, PLAY_TIME_CHOICES, playTimeNow, rewardsLeft, startChoices } from "../src/playTime.js";
import type { Size } from "../src/homeSpec.js";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const cases = Object.fromEntries(agentStateCases(data).map((c) => [c.id, c.data]));
const SIZES: Size[] = ["S", "M", "L"];
const selects = (h: string) => [...h.matchAll(/<select data-playtime[^>]*>([\s\S]*?)<\/select>/g)].map((m) => [...m[1]!.matchAll(/<option value="(\w+)"( selected)?>([^<]*)<\/option>/g)].map((o) => ({ id: o[1], on: !!o[2], text: o[3] })));

describe("Season 1's play time", () => {
  it("offers until today's rewards are done (the default), 15, 30 and 60 min; never no limit", () => {
    expect(PLAY_TIME_CHOICES.map((c) => c.id)).toEqual(["rewards", "15", "30", "60"]);
    expect(DEFAULT_PLAY_TIME).toBe("rewards");
    expect(JSON.stringify(PLAY_TIME_CHOICES)).not.toMatch(/no limit|unlimited/i);
    expect(PLAY_TIME_CHOICES[0]!.label).toBe("Until today's rewards are done");
  });
  it("counts the paid wins and credits left today from the day's schedule (30, 10 x3, 5 x6)", () => {
    const fresh = JSON.parse(JSON.stringify(data.owners.wren)) as NonNullable<typeof data.owners.wren>;
    fresh.daily.wins = [];
    expect(rewardsLeft(fresh)).toEqual({ wins: 10, credits: 90 });
    fresh.daily.wins = [{}, {}, {}, {}, {}];
    expect(rewardsLeft(fresh)).toEqual({ wins: 5, credits: 25 });
    fresh.daily.wins = Array.from({ length: 12 }, () => ({}));
    expect(rewardsLeft(fresh)).toEqual({ wins: 0, credits: 0 });
  });
  it("Start starts at once: one button, and under it a line with the choice (the default selected) wherever Start shows", () => {
    for (const [id, d] of Object.entries(cases)) for (const s of SIZES) {
      const h = gridTileHtml("agent", s, d), st = agentState(d), now = playTimeNow(d);
      const sel = selects(h);
      const wantLine = st.action === "Start" && !!d.play.connectedAgent && (now.state === "ready" || (now.state === "done" && !d.play.autoPlay.on));
      expect(sel.length, `${id} ${s}`).toBe(wantLine ? 1 : 0);
      if (wantLine && now.state === "ready") {
        expect(sel[0]!.map((o) => o.id), `${id} ${s}`).toEqual(["rewards", "15", "30", "60"]);
        expect(sel[0]!.filter((o) => o.on).map((o) => o.id), `${id} ${s}`).toEqual(["rewards"]);
        expect(h, `${id} ${s}`).toMatch(/data-step="start"[^>]*>Start<\/button><label class="ptl"/);
      }
    }
  });
  it("done for today: Start offers 15 / 30 / 60 min for rating only, 15 chosen, no \"until rewards are done\" (owner 2026-11-30, call 4)", () => {
    const now = playTimeNow(cases.maxed!);
    expect(now.state).toBe("done");
    expect(now.ratingOnly).toBe(true);
    expect(startChoices(now).map((c) => c.id)).toEqual(["15", "30", "60"]);
    for (const c of startChoices(now)) expect(c.label).toMatch(/for rating only$/);
    for (const s of SIZES) {
      const sel = selects(gridTileHtml("agent", s, cases.maxed!));
      expect(sel.length, s).toBe(1);
      expect(sel[0]!.map((o) => o.id), s).toEqual(["15", "30", "60"]);
      expect(sel[0]!.filter((o) => o.on).map((o) => o.id), s).toEqual(["15"]);
    }
    expect(agentState(cases.maxed!).why).toMatch(/rating only/);
    // Before the day's rewards are done nothing is rating only.
    expect(playTimeNow(data.owners.wren!).ratingOnly).toBe(false);
    expect(startChoices(playTimeNow(data.owners.wren!)).map((c) => c.id)).toEqual(["rewards", "15", "30", "60"]);
  });
  it("while it plays, says what's left: the minutes of a timed session (with +15 min), or the paid wins left today", () => {
    const running = playTimeNow(cases.running!);
    expect(running.state).toBe("playing");
    expect(running.left).toMatch(/^\d+ min left of \d+$/);
    expect(running.canAdd).toBe(true);
    const playing = playTimeNow(cases.playing!);
    expect(playing.state).toBe("playing");
    expect(playing.choice).toBe("rewards");
    expect(playing.left).toMatch(/^\d+ paid wins? left today: \d+ credits$|^Every paid win today is in$/);
    expect(playing.canAdd).toBe(false);
  });
  it("the Home carries each owner's play time for the Agent page, and the page keeps the choice in step", () => {
    const html = homePage(data);
    expect(html).toContain('"playTime":{"choice":');
    expect(html).toContain("function timePanel()");
    expect(html).toContain("applyPlayTime(main)");
    expect(agentState(data.owners.wren!).why).toContain("until today's rewards are done");
    expect(html.replace(/\/\/.*$/gm, ""), "no \"no limit\" anywhere a reader sees").not.toMatch(/no limit/i);
  });
});
