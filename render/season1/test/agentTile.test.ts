// The My agent tile (render session 88, phase 2 "the tiles in groups"): one
// glass tile like the rest (owner 2026-11-27), its state read from the owner
// API's auto-play answer in the API's own shape (server/OWNER_API.md, "The
// play-time allowance"), each size's copy written for its box.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gridTileHtml } from "../src/homePage.js";
import { RENDER, agentState, factsIn, nextAction, styleTag, tileById, type HomeData } from "../src/homeFacts.js";
import { agentStateCases, agentStatesPage } from "../src/agentStates.js";
import { PAGE_FACTS, TILES, type Size } from "../src/homeSpec.js";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const cases = agentStateCases(data);
const byId = Object.fromEntries(cases.map((c) => [c.id, c.data]));
const SIZES: Size[] = ["S", "M", "L"];
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/'/g, "&#39;");

describe("My agent's state", () => {
  it("reads every auto-play state the API serves, with one button that matches", () => {
    const got = Object.fromEntries(cases.map((c) => { const s = agentState(c.data); return [c.id, `${s.label} / ${s.action}`]; }));
    expect(got).toEqual({
      playing: "Playing now / Stop",
      new: "Ready, not playing yet / Start",
      waiting: "Waiting for a round / Stop",
      running: "Playing now / Stop",
      "running-reset": "Ready / Stop",
      finishing: "Finishing match / Stop",
      timeup: "Time's up / Start",
      maxed: "Done for today / Start",
      stopped: "Stopped / Start",
      picked: "Playing now / Stop",
      "long-name": "Ready, not playing yet / Start",
      "no-agent": "No agent / Connect an agent",
      choosing: "Playing now / Stop",
    });
  });
  // Render 105 (the approved tile sheet's call 2): play time and the deck are on Agent, behind the arrow. Their
  // facts keep their words for that page; the tile no longer draws them.
  it("play time and the deck moved to Agent: the tile draws neither, at any size", () => {
    expect(PAGE_FACTS.playTime).toBe("agent");
    expect(PAGE_FACTS.deck).toBe("agent");
    for (const c of cases) for (const s of SIZES) {
      const h = gridTileHtml("agent", s, c.data);
      expect(h).not.toContain('data-fact="playTime"');
      expect(h).not.toContain('data-fact="deck"');
      expect(h).not.toContain("+15 min");
    }
  });
  it("a running allowance shows its minutes left on Agent (the old code read a field the API never serves and said No time limit)", () => {
    const run = byId.running!;
    expect(text(RENDER.playTime(run, "M"))).toContain("12 min left");
    expect(text(RENDER.playTime(run, "L"))).toContain("12 min left of 30");
    expect(text(RENDER.playTime(run, "L"))).not.toContain("No limit");
    expect(RENDER.playTime(run, "M")).toContain("+15 min");
  });
  it("offers +15 min only when the API says time can be added", () => {
    expect(RENDER.playTime(byId["running-reset"]!, "L")).not.toContain("+15 min");
    expect(text(RENDER.playTime(byId["running-reset"]!, "L"))).toContain("to midnight");
    expect(RENDER.playTime(byId.timeup!, "L")).not.toContain("+15 min");
    expect(RENDER.playTime(byId.playing!, "L")).not.toContain("+15 min");
  });
  it("the pill, the footer's button and the next action agree at every size", () => {
    for (const c of cases) for (const s of SIZES) {
      const html = gridTileHtml("agent", s, c.data);
      const st = agentState(c.data);
      expect(html).toContain(`>${esc(st.label)}</span>`);
      // The sheet's foot holds the button (render 105); Stop has Tune beside it, drawn hidden (the loop's last step).
      expect(html).toMatch(new RegExp(`data-fact="startStop"><button[^>]*>${st.action}</button>`));
      expect((html.match(/data-step="tune" hidden>Tune</g) ?? []).length).toBe(st.action === "Stop" ? 1 : 0);
      expect(html.includes('data-step="start"')).toBe(st.action !== "Stop");
      expect(nextAction(tileById("agent"), s, c.data).label).toBe(st.action);
    }
  });
  it("shows exactly the spec's facts at each size, in every state", () => {
    const spec = TILES.find((t) => t.id === "agent")!;
    for (const c of cases) for (const s of SIZES) expect(factsIn(gridTileHtml("agent", s, c.data)).sort()).toEqual([...spec.sizes[s]].sort());
  });
});

describe("My agent's copy for each box", () => {
  it("S gives the pill alone; M the short reason; L the full sentence", () => {
    const w = data.owners.wren!;
    const st = agentState(w);
    expect(gridTileHtml("agent", "S", w)).not.toContain('class="why"');
    expect(text(gridTileHtml("agent", "M", w))).toContain(st.short);
    expect(text(gridTileHtml("agent", "L", w))).toContain(st.why);
    for (const c of cases) expect(agentState(c.data).short.length).toBeLessThanOrEqual(45);
  });
  it("L draws the six play styles as six icon cards, explained in a few words each, the agent's own marked current", () => {
    const html = gridTileHtml("agent", "L", byId.picked!);
    expect(html).toContain('<b>Play style</b><span class="subt">personality</span>');
    expect(text(html)).toContain("It changes how your agent plays, from its next match.");
    expect((html.match(/<span class="si"><svg/g) ?? []).length).toBe(6);
    for (const p of data.owners.nova!.play.playStyles) {
      expect(html).toContain(`Current</i><b>${p.name}</b><small class="ct">${styleTag(p)}</small>`);
      // Each a link to My agent carrying its style (the page confirms it).
      expect(html).toMatch(new RegExp(`<a class="choice( on)?" href="#/agent" data-go="agent" data-style="${p.id}"`));
    }
    expect((html.match(/class="choice on"/g) ?? []).length).toBe(1);
    expect(html).toMatch(/<a class="choice on"[^>]*data-style="rusher"[^>]*aria-current="true">/);
    for (const p of data.owners.nova!.play.playStyles) expect(styleTag(p).length).toBeLessThanOrEqual(30);
  });
  it("S names the current style; M names it with Change (owner 2026-11-27, note 6)", () => {
    for (const c of cases.filter((x) => x.id !== "no-agent")) {
      const name = c.data.play.playStyles.find((p) => p.id === c.data.play.connectedAgent!.playStyle)!.name;
      expect(text(gridTileHtml("agent", "S", c.data))).toContain(`Play style ${name}`);
      expect(text(gridTileHtml("agent", "M", c.data))).toContain(`Play style ${name} Change`);
    }
    expect(gridTileHtml("agent", "M", byId.playing!)).toMatch(/data-fact="personality".*<a class="chg" href="#\/agent" data-go="agent" data-style=""/);
  });
  it("with no agent, no style is marked current and the line says to connect one first", () => {
    const html = gridTileHtml("agent", "L", byId["no-agent"]!);
    expect(html).not.toContain('class="choice on"');
    expect(text(html)).toContain("Connect an agent, then choose how it plays.");
    expect(text(gridTileHtml("agent", "S", byId["no-agent"]!))).toContain("Play style None yet");
  });
  it("the sheet poses one choice under the pointer and one pressed", () => {
    const sheet = agentStatesPage(data);
    expect(sheet).toContain('class="choice hov" href="#/agent" data-go="agent" data-style="tempo"');
    expect(sheet).toContain('class="choice prs" href="#/agent" data-go="agent" data-style="fortress"');
  });
  it("an unknown personality falls back to its summary's first clause", () => {
    expect(styleTag({ id: "new-one", summary: "Plays slow and careful, then strikes." })).toBe("Plays slow and careful");
  });
  it("on Agent, a picked deck says so and offers Change; the agent's own offers Pick one", () => {
    expect(text(RENDER.deck(byId.picked!, "L"))).toMatch(/Redline Swarm, tuned · Swarm · 40 cards · your pick/);
    expect(RENDER.deck(byId.picked!, "L")).toMatch(/data-fact="deck".*>Change</);
    expect(RENDER.deck(byId.playing!, "L")).toMatch(/data-fact="deck".*>Pick one</);
  });
  it("long names take the smaller size", () => {
    expect(gridTileHtml("agent", "S", byId["long-name"]!)).toContain('class="big nm long"');
    expect(gridTileHtml("agent", "S", byId.playing!)).not.toContain('class="big nm long"');
  });
  it("the portrait in its state ring is the hero at every size, Live on it only while it plays (the approved sheet)", () => {
    for (const c of cases) for (const s of SIZES) {
      const h = gridTileHtml("agent", s, c.data);
      const st = agentState(c.data);
      expect((h.match(/<span class="port /g) ?? []).length).toBe(1);
      expect(h).toContain(`<span class="port ${st.tone}"`);
      expect(h.includes('class="plive">Live<')).toBe(st.tone === "live");
    }
  });
});

describe("the states sheet", () => {
  it("draws every state at S, M and L on each of the grid's three units, none of them the hero panel", () => {
    const html = agentStatesPage(data);
    expect((html.match(/<article /g) ?? []).length).toBe(cases.length * 3 * 3);
    expect(html).not.toMatch(/class="tile [^"]*\bhero\b/);
    expect(html).not.toMatch(/<article style="[^"]*"[^>]* style=/);
  });
});
