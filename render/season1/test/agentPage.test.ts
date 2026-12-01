// The Agent page (render session 111): the view's numbers come from the owner API's answers and the engine's cards.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CARD_REGISTRY } from "@ai-tcg/engine";
import { agentPageHtml, agentPageView, deckView, reasonWords, COST_BUCKETS } from "../src/agentPage.js";
import { agentState, type HomeData, type OwnerData } from "../src/homeFacts.js";
import { from } from "../src/statesSheet.js";
import { homePage } from "../src/homePage.js";
import { STYLE_ICON, styleIconSvg } from "../src/tileSheet.js";

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const nova = data.owners.nova!, wren = data.owners.wren!;
type Play = OwnerData["play"] & { agentDeck: { list: { cardId: string; copies: number }[] }; decks: { deckId: string }[]; deckChoice: string; factionLock: string | null; lockable: { faction: string; buildable: boolean; cards: number; needed: number }[] };
const play = (d: OwnerData) => d.play as unknown as Play;

describe("deckView", () => {
  const dv = deckView(play(nova).agentDeck as never, nova.play.playStyles);
  it("sums the curve, the types and the rows to the deck's cards", () => {
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
    expect(sum(dv.curve)).toBe(40);
    expect(sum(dv.types)).toBe(40);
    expect(sum(dv.rows.map((r) => r.copies))).toBe(40);
    expect(dv.rows).toHaveLength(play(nova).agentDeck.list.length);
    expect(dv.unknown).toBe(0);
    expect(dv.curve).toHaveLength(COST_BUCKETS.length);
  });
  it("reads each card from the engine, sorted by cost then name", () => {
    for (const r of dv.rows) expect(CARD_REGISTRY.get(r.cardId)!.cost).toBe(r.cost);
    const keys = dv.rows.map((r) => [r.cost, r.name] as const);
    expect(keys).toEqual([...keys].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1])));
  });
  it("names the play style it was built for, and counts the neutral copies", () => {
    expect(dv.builtFor).toBe("Built for Calculator");
    expect(dv.neutral).toBe(dv.rows.filter((r) => r.faction === "Neutral").reduce((a, r) => a + r.copies, 0));
    expect(dv.neutral).toBeGreaterThan(0);
  });
  it("counts a card the engine doesn't know, never guesses it", () => {
    const v = deckView({ deckId: "x", name: "x", cards: 3, faction: "Cortex", list: [{ cardId: "NOPE-1", copies: 3 }] }, []);
    expect(v.unknown).toBe(3);
    expect(v.rows).toHaveLength(0);
  });
});

describe("agentPageView", () => {
  it("says what the tile says (one state function)", () => {
    expect(agentPageView(nova).state).toEqual(agentState(nova));
    expect(agentPageView(wren).state.label).toBe("Ready, not playing yet");
  });
  it("Nova: the agent's own deck, no rebuild due, the other saved deck to pick, two agents", () => {
    const v = agentPageView(nova);
    expect(v.choice).toBe("agent");
    expect(v.deck?.cards).toBe(40);
    expect(v.rebuild.needed).toBe(false);
    expect(v.saved.map((s) => s.name)).toEqual(["Cortex, my tweak"]);
    expect(v.agents.filter((a) => a.connected).map((a) => a.name)).toEqual(["Vector Halcyon"]);
    expect(v.agents).toHaveLength(2);
  });
  it("Wren: no deck yet, a rebuild due with the store's reason in words", () => {
    const v = agentPageView(wren);
    expect(v.deck).toBeNull();
    expect(v.rebuild.needed).toBe(true);
    expect(v.rebuild.reasons).toEqual(["It hasn't built a deck yet."]);
    expect(v.rebuild.canRun).toBe(true);
  });
  it("the faction lock: Any first, then the API's lockable factions, short ones asked about honestly", () => {
    const v = agentPageView(nova);
    expect(v.lock.map((o) => o.label)).toEqual(["Any faction", "Cortex", "Swarm", "Aegis", "Null"]);
    expect(v.lock[0]!.current).toBe(true);
    const swarm = v.lock.find((o) => o.faction === "Swarm")!;
    expect(swarm.buildable).toBe(false);
    expect(swarm.note).toBe("16 of 20 cards: 4 short");
    expect(swarm.ask).toMatch(/sits out every round/);
    const locked = agentPageView(from(nova, (d) => { play(d).factionLock = "Cortex"; }));
    expect(locked.lock.filter((o) => o.current).map((o) => o.label)).toEqual(["Cortex"]);
  });
  it("a forced deck: no rebuild, no lock, the picked deck plays", () => {
    const v = agentPageView(from(nova, (d) => { play(d).deckChoice = "forced"; play(d).rebuild.reasons = ["x"]; }));
    expect(v.choice).toBe("forced");
    expect(v.rebuild.needed).toBe(false);
    expect(v.rebuild.canRun).toBe(false);
    const html = agentPageHtml(from(nova, (d) => { play(d).deckChoice = "forced"; }));
    expect(html).not.toContain('data-group="lock"');
    expect(html).not.toContain("ap-rebuild");
  });
  it("no agent: the hero's one button connects, nothing builds", () => {
    const d = from(wren, (x) => { x.play.connectedAgent = null; });
    const v = agentPageView(d);
    expect(v.agent).toBeNull();
    expect(v.rebuild.canRun).toBe(false);
    expect(agentPageHtml(d)).toContain(">Connect an agent<");
  });
  it("reasonWords keeps an unknown reason as sent, as a sentence", () => {
    expect(reasonWords("the cards you hold changed")).toBe("The cards you hold changed.");
    expect(reasonWords("the builder's rule changed (a -> b)")).toBe("The way decks are built has changed since its last build.");
  });
  it("the page draws at most one filled button, and escapes the agent's name", () => {
    const d = from(wren, (x) => { x.play.connectedAgent = { ...x.play.connectedAgent!, name: "<b>Moth</b>" }; });
    const html = agentPageHtml(d);
    expect(html).not.toContain("<b>Moth</b>");
    expect(html.match(/class="btn pri"/g)?.length ?? 0).toBeLessThanOrEqual(1);
  });
});

describe("render 112: the owner's 2026-12-01 tidy-ups on the Agent page", () => {
  const html = homePage(data);
  it("6: the Play style cards carry My agent L's icons (one map, STYLE_ICON, for both)", () => {
    const m = html.match(/const STYLE_ICONS = (\{.*?\});\n/);
    expect(m).not.toBeNull();
    const icons = JSON.parse(m![1]!) as Record<string, string>;
    expect(Object.keys(icons).sort()).toEqual(nova.play.playStyles.map((p) => p.id).sort());
    for (const [id, svg] of Object.entries(icons)) {
      expect(svg).toBe(styleIconSvg(id));
      expect(svg).toContain(STYLE_ICON[id]!);
    }
    expect(html).toContain("<span class=\"si\">' + (STYLE_ICONS[p.id]");
  });
  it("7: the page has no width cap of its own (it spans the Home's content box)", () => {
    expect(html).toMatch(/\.ap \{ display: flex; flex-direction: column; gap: 16px; max-width: none; \}/);
    expect(html).not.toMatch(/\.ap \{[^}]*max-width: 1180px/);
  });
});
