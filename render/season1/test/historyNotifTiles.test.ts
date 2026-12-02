// The Match history and Notifications tiles (render session 94, phase 2
// "the tiles in groups", group 4's second half).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { absentIn, alertSummary, factsIn, resultOf, tileById, tileFacts, when, type HomeData } from "../src/homeFacts.js";
import { gridTileHtml } from "../src/homePage.js";
import { historyExpect, historyStateCases } from "../src/historyStates.js";
import { notifExpect, notifStateCases } from "../src/notifStates.js";
import type { Size } from "../src/homeSpec.js";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const nova = data.owners.nova!, wren = data.owners.wren!;
const SIZES: Size[] = ["S", "M", "L"];
const text = (html: string) => html.replace(/&#39;|&#x27;/g, "'").replace(/<[^>]+>/g, " ").replace(/&[#a-z0-9]+;/g, " ").replace(/\s+/g, " ").replace(/ ([.,:])/g, "$1").trim();
const fact = (tile: string, size: Size, d: typeof nova, f: string) => text(tileFacts(tileById(tile), size, d).find((h) => h.includes(`data-fact="${f}"`)) ?? "");
const hist = (id: string) => historyStateCases(data).find((c) => c.id === id)!.data;
const notif = (id: string) => notifStateCases(data).find((c) => c.id === id)!.data;

describe("a match result in words", () => {
  it("names every result the API sends; a cancel or an abandon is never \"Drew\"", () => {
    expect(["win", "loss", "draw", "cancelled", "abandonedByYou", "abandonedByOpponent"].map((r) => resultOf(r).word)).toEqual(["Won", "Lost", "Drew", "Cancelled", "Your agent left", "Opponent left"]);
    expect(fact("history", "S", hist("every-result"), "lastResult")).toBe("Cancelled vs Static Widow paid nothing · not rated · 1:20 pm");
  });
  it("says when on the day's own clock: the time today, Yesterday, else the date", () => {
    expect(when("2026-11-22T02:22:49.425Z", nova)).toBe("1:22 pm");
    expect(when("2026-11-21T05:00:00.000Z", nova)).toBe("Yesterday");
    expect(when("2026-10-17T10:00:00.000Z", nova)).toBe("17 Oct");
  });
});

describe("the Match history tile (render 104, from the approved tile sheet)", () => {
  it("shows exactly the spec's facts at each size, in every state (a replay not kept named absent)", () => {
    const t = tileById("history");
    for (const c of historyStateCases(data)) for (const s of SIZES) {
      const html = gridTileHtml("history", s, c.data);
      expect([...factsIn(html), ...absentIn(html)].sort(), `${c.id} ${s}`).toEqual([...t.sizes[s]].sort());
      for (const f of absentIn(html)) expect(f === "replays" && !c.data.matches.matches[0]?.hasReplay, `${c.id} ${s} ${f}`).toBe(true);
    }
  });
  it("leads with the last match as a banner in its colour: the result, the opponent, what it paid and the rating change", () => {
    expect(text(gridTileHtml("history", "S", nova))).toContain("Won vs Rook's agent +19 rating · 1:22 pm");
    expect(text(gridTileHtml("history", "M", nova))).toContain("Won vs Rook's agent · 1:22 pm +10 credits · +19 rating");
    expect(text(gridTileHtml("history", "L", nova))).toContain("Vector Halcyon vs Rook's agent · 1:22 pm +10 credits · +19 rating");
    for (const c of historyStateCases(data)) for (const s of SIZES) expect(gridTileHtml("history", s, c.data), `${c.id} ${s}`).toMatch(new RegExp(`class="banner (big )?${historyExpect(c.data).tone}" data-fact="lastResult"`));
    // A cancel is grey and pays nothing; it is never "Drew".
    expect(text(gridTileHtml("history", "M", hist("every-result")))).toContain("Cancelled vs Static Widow · 1:20 pm paid nothing · not rated");
  });
  it("the matches before it as chips, newest first: none at S, M five at most, L twenty; never the last match again", () => {
    for (const c of historyStateCases(data)) {
      const e = historyExpect(c.data);
      const chips = (s: Size) => [...gridTileHtml("history", s, c.data).matchAll(/<i class="(win|loss|draw|void)" title="[^"]*">(\w)<\/i>/g)].map((m) => m[2]);
      expect([chips("S").length, chips("M").length, chips("L").length], c.id).toEqual([0, e.m, e.l]);
      expect(chips("L"), c.id).toEqual(e.shorts.slice(0, e.l));
    }
    // The tally keeps what paid nothing apart: a cancel or an abandon is not a loss.
    expect(text(gridTileHtml("history", "L", hist("every-result")))).toContain("Before that 2 W · 1 L · 3 other");
    expect(text(gridTileHtml("history", "M", hist("every-result")))).toContain("Before that 1 W · 1 L · 3 other A D A L W");
    expect(text(gridTileHtml("history", "M", hist("first")))).toContain("Its first match: the ones after it line up here.");
  });
  it("L has Replay only when the last match's replay was kept; every button opens Results", () => {
    for (const c of historyStateCases(data)) {
      const l = gridTileHtml("history", "L", c.data);
      expect(l.includes(">Replay</button>"), c.id).toBe(historyExpect(c.data).replay === 1);
      for (const b of l.match(/<button type="button" class="btn"[^>]*>(All matches|Replay)</g) ?? []) expect(b).toContain('data-go="results"');
    }
  });
  it("a new player: a dashed banner, no made-up result, Open Agent (owner 2026-12-02, decision 2 on render 116); L says what a match pays (the economy rule)", () => {
    for (const s of SIZES) {
      const h = gridTileHtml("history", s, wren);
      expect(h, s).toContain('class="banner none"');
      expect(h, s).toMatch(/data-go="agent">Open Agent</);
      expect(h, s).not.toContain("btn pri");
    }
    const pays = text(gridTileHtml("history", "L", wren));
    expect(pays).toContain("A win pays most (the first today 30 credits), a loss a little (2, up to 10 losses a day), a cancelled or abandoned match nothing.");
    expect(text(gridTileHtml("history", "M", wren))).not.toContain("A win pays most");
  });
  it("the per-match rows moved to Results: no list of rows on the tile", () => {
    for (const c of historyStateCases(data)) for (const s of SIZES) {
      const h = gridTileHtml("history", s, c.data);
      expect(h, `${c.id} ${s}`).not.toContain('data-fact="recentMatches"');
      expect(h, `${c.id} ${s}`).not.toContain('class="mh');
    }
  });
});

describe("the Notifications tile", () => {
  it("the new count is the headline at every size; S names the newest", () => {
    for (const s of SIZES) expect(fact("notif", s, nova, "unread")).toBe("24 new");
    expect(fact("notif", "S", nova, "alerts")).toBe("Latest Your free pack is waiting");
    expect(fact("notif", "S", notif("read"), "alerts")).toBe("");
    expect(fact("notif", "S", notif("read"), "unread")).toBe("All caught up Nothing new since you last looked.");
    expect(fact("notif", "S", notif("empty"), "unread")).toBe("No alerts yet Results, big pulls and your free pack show here.");
  });
  it("M lists the newest three, L five, each one link to the tile that owns it, and counts the new ones not shown", () => {
    for (const c of notifStateCases(data)) {
      const e = notifExpect(c.data);
      const links = (s: Size) => [...gridTileHtml("notif", s, c.data).matchAll(/class="alink" href="#\/home" data-to="(\w+)"/g)].map((m) => m[1]!);
      expect([links("S").length, links("M").length, links("L").length], c.id).toEqual([0, e.m, e.l]);
      expect(links("L").every((t) => ["daily", "history", "collection", "agent"].includes(t)), c.id).toBe(true);
    }
    expect(fact("notif", "M", nova, "alerts")).toContain("21 more new in Alerts");
    expect(fact("notif", "L", nova, "alerts")).toContain("19 more new in Alerts");
  });
  it("reads each kind from the API's own fields: a big pull's cards, a stop's reason, a cancel", () => {
    const d = notif("every-kind");
    const s = d.notifications.notifications.map((a) => alertSummary(a, d));
    expect(s.map((x) => x.title)).toEqual(["Your agent stopped playing", "Big pull: Patient Zero", "Cancelled vs Static Widow", "A Jackpot pack", "Opponent left vs Hive Courier", "2 free packs waiting", "Your agent stopped playing"]);
    expect(s[0]!.meta).toContain("Its 45 minutes of play are up");
    expect(s[1]!.meta).toBe("1:11 pm · Prototype Mythic · +1 more");
    expect(s[2]!.meta).toContain("paid nothing");
    expect(s[6]!.meta).toContain("Every paid win today is in");
    expect(s.map((x) => x.to)).toEqual(["agent", "collection", "history", "collection", "history", "daily", "agent"]);
  });
  it("names the agent only when the owner has two", () => {
    expect(alertSummary(nova.notifications.notifications[1]!, nova).meta).toContain("Vector Halcyon");
    expect(alertSummary(notif("every-kind").notifications.notifications[2]!, notif("every-kind")).meta).not.toContain("Wren's agent");
  });
  it("a new player's L says what each kind tells; L's kinds are links that filter the Alerts page", () => {
    expect(fact("notif", "L", wren, "alertKinds")).toContain("What tells you here Results each match your agent finishes");
    expect(gridTileHtml("notif", "L", nova)).toMatch(/class="chip kf" href="#\/alerts" data-go="alerts" data-kind="matchResult"/);
    expect(fact("notif", "L", nova, "alertKinds")).not.toContain("What tells you here");
  });
});
