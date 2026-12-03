// The Season 1 Home, phase 2 (render session 86): mockup B, the direction the
// owner picked (2026-11-23), built on the uniform grid (homeGrid.ts) with B's
// top-bar navigation, light by default and dark as the option.
//
// What changed from mockup B (which stays as the record of what was picked):
//   - tiles no longer take their content's height (masonry). Each is a fixed
//     shape on one square unit: S 1x1, M 2x1, L 2x2; Watch live S 1x1, M 1x2
//     and L two units wide by as many as its whole 9:16 arena needs. The page
//     places every tile explicitly (row and column) from the same layout code
//     the tests run (homeGrid.ts GRID_JS), so every edge lines up;
//   - each size has its own anatomy to fill its box: S stacks (header, the
//     headline, the button); M is wide, so the headline and the button sit
//     on the left and the details on the right; L stacks with its details in
//     two columns. The question behind the "?" opens over the tile, not in
//     the flow, so it never changes a tile's size;
//   - since render session 103 (step c of the owner's 2026-11-29 tile plan),
//     Watch live and the Ladder are the approved tile sheet's (FROM_SHEET
//     below): Watch live L is 2x2 with the real 3D arena playing in it. The
//     paragraph that follows is how Watch live was drawn before.
//   - Watch live follows the owner's 2026-11-23 spec: S the two names in
//     their faction colours, health, the turn, a Live badge and Watch; M the
//     arena 9:16 with names and health bars only (no card text, no hand
//     details); L the whole arena with the scoreboard, the turn line, both
//     hands, the other matches and the play-by-play;
//   - Edit board shows the grid's empty cells, so moving and resizing reads as
//     snapping to the grid.
// Whether every tile's content fits its box is measured, not assumed: the
// browser check (season1/ci/home-grid-check.mjs) reports each tile at each
// size for both owners. Fitting the tiles that don't fit yet is the next
// sessions' work (phase 2, "the tiles in groups").
//
// Pure: data in, an HTML string out (the real Season 0 owner API's answers,
// season1/mockup/data/home-data.json). Fenced off: nothing outside
// render/season1/ imports it.

import { ICONS, esc, icon } from "../../src/site/siteModel.js";
import { TILES, type Size } from "./homeSpec.js";
import { CARDS_PER_PACK, featured, homeArt, nextAction, tileById, tileFacts, type HomeData, type OwnerData } from "./homeFacts.js";
import { B_TONE, bCss, heroArt } from "./homeMockupB.js";
import { faviconLink, logoHtml, pageTitle } from "./brand.js";
import { SHELL_SCRIPT, editControls, mockStrip, ownersPayload, payloadJson, type Board } from "./homeShell.js";
import { GRID, GRID_JS } from "./homeGrid.js";
import { AGENT_PAGE_CSS, AGENT_PAGE_JS, agentPageHtml } from "./agentPage.js";
import { RESULTS_PAGE_CSS, RESULTS_PAGE_JS, RESULTS_SECTION, resultsPageHtml } from "./resultsPage.js";
import { CARDS_PAGE_CSS, CARDS_PAGE_JS, CARDS_SECTION, cardsPageFaces, cardsPageHtml, cardsViewer, startPins } from "./cardsPage.js";
import { CARD_VIEWER_CSS, CARD_VIEWER_JS } from "./cardViewer.js";
import { WATCH_PAGE_CSS, WATCH_PAGE_JS, watchPageHtml } from "./watchPage.js";
import { COIN_SCRIPT } from "../../src/site/siteCoins.js";
import { boastGlyphSymbols } from "../../src/site/siteFaces.js";
import { AGENT_CSS, COLLECTION_CSS, DAILY_CSS, HISTORY_CSS, LADDER_CSS, PACKS_CSS, PAGER_CSS, PAGER_JS, WATCH_CSS, agentBody, STYLE_ICON, styleIconSvg, packsBody, collectionBody, collectionHead, dailyBody, faceCards, historyBody, ladderBody, showcaseCards, watchBody, type ArenaMedia, type WatchShape } from "./tileSheet.js";
import { FACE_CSS, FACE_SCRIPT } from "../../src/site/siteFaces.js";
import { ADD_MINUTES, playTimeNow, startChoices } from "./playTime.js";
import { LOOP_MAKER_CSS, LOOP_MAKER_JS, LOOP_MAKER_SOURCES, loopMakerData, loopMakerHtml } from "./loopMaker.js";
import { MUSIC_TILE_CSS, MUSIC_TILE_SOURCE, musicTileHtml } from "./musicTile.js";

/** Step (c) (owner 2026-11-29, "every tile gets serious thought"): the tiles
 * built from the approved tile sheet (tileSheet.ts), two or three a session.
 * Render 103: Watch live and the Ladder; render 104: Match history and
 * Earned today; render 105: My agent; render 106: Your agent's cards (the
 * showcase, its faces filled by the page); render 108: Packs (the Store keeps
 * render 91's layout by the owner's 2026-11-30 word, with larger packs, so it
 * is drawn from homeFacts as before). Their insides are the sheet's own
 * builders; the Home wraps them in its own header (the "?", the arrow, Edit
 * board) and its shell follows their buttons' data-go. */
export const FROM_SHEET = new Set<string>(["watch", "ladder", "history", "daily", "agent", "collection", "packs"]);
/** The real Season 1 arena the Watch live tile embeds (a page built by
 * src/build.ts, beside home.html in output/): a captured replay standing in
 * for the live feed until Season 1 streams one. */
export const ARENA_PAGE = "arena-cortex-vs-aegis-sig-seed2.html";
/** Its still (ci/arena-stills.mjs, the 2x2 box) under the arena while it
 * loads, and as the S tile's picture. Copied beside home.html by the build. */
export const ARENA_STILL = "home/arena-W.jpg";
const homeMedia: ArenaMedia = (_k, alt, shape) => shape === "S"
  ? `<img class="arena" src="${ARENA_STILL}" alt="${esc(alt)}">`
  // M and L: the arena itself, playing, in its tile mode. Under it, the still
  // (so a slow load is never an empty box). The tile's own button pauses it.
  : `<img class="arena poster" src="${ARENA_STILL}" alt="" aria-hidden="true"><iframe class="arena3d" src="${ARENA_PAGE}?mode=tile&amp;embed=home" title="${esc(alt.replace("a still of ", ""))}" loading="lazy" tabindex="-1"></iframe>`;
/** The arena's pause control (WCAG 2.2.2: it moves by itself for longer than
 * 5 s). The page keeps it in step with the arena's own messages. */
const ARENA_PAUSE = `<button type="button" class="pz" data-arena aria-pressed="false" aria-label="Pause the arena"><svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path class="i-pause" d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor"/><path class="i-play" d="M4 3l9 5-9 5z" fill="currentColor"/></svg></button>`;

/** A tile built from the sheet, in the Home's frame. */
function sheetTileHtml(tileId: string, size: Size, d: OwnerData): string {
  const t = TILES.find((x) => x.id === tileId)!;
  const opens = OPENS_C[t.id] ?? "home";
  const tone = B_TONE[t.id] ?? "#8b5cff";
  let inner = t.id === "watch" ? watchBody((size === "L" ? "Lsq" : size) as WatchShape, d, homeMedia)
    : t.id === "history" ? historyBody(size, d) : t.id === "agent" ? agentBody(size, d) : t.id === "daily" ? dailyBody(size, d)
    : t.id === "collection" ? collectionBody(size, d) : t.id === "packs" ? packsBody(size, d) : ladderBody(size, d);
  if (t.id === "watch" && size !== "S" && featured(d)) inner = inner.replace(/(<button type="button" class="btn"[^>]*>Full screen<\/button>)/, `${ARENA_PAUSE}$1`);
  // One filled button on the board, by the loop (render 99/100): a filled
  // button that is not a loop step (the sheet's Watch) is an ordinary button
  // here; a loop step (Earned today's Claim free pack, data-step="claim")
  // stays filled and the page keeps the first one waiting (ONE_PRIMARY_JS).
  inner = inner.replace(/class="btn pri"(?![^>]*data-step=)/g, 'class="btn"');
  // The sheet draws the Live badge in the header at every size.
  const live = t.id === "watch" && featured(d) ? `<span class="pill live sm" data-live>Live</span>` : "";
  return `<article class="tile sheet s-${size}" data-tile="${t.id}" data-size="${size}" style="--c:${tone}" aria-labelledby="h-${t.id}">` +
    `<header><h3 id="h-${t.id}">${esc(t.name)}</h3>${live}${t.id === "collection" ? collectionHead(size, d) : ""}` +
    `<button type="button" class="qb" aria-expanded="false" aria-controls="q-${t.id}" aria-label="What is ${esc(t.name)} for?">?</button>` +
    `<a class="open" href="#/${opens}" data-go="${opens}" aria-label="${esc(OPEN_LABEL_C[t.id] ?? "Open")}">${svg(ICONS.arrow, 16)}</a>` +
    editControls(t.name, size) + `</header>` +
    `<p class="q" id="q-${t.id}">${esc(t.question)}</p>` +
    `<div class="body tb">${inner}</div>` +
    `</article>`;
}

const MUSIC_ICON = '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>';
const svg = (paths: string, size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
// No hero tile: every tile on Home is the same light (or dark) glass. Watch
// live went first (owner 2026-11-25, point 11; only its arena keeps the neon
// night), then My agent (owner 2026-11-27, render session 88). Mockup B's
// record page keeps its deep indigo hero (homeMockupB.ts).
const HERO = new Set<string>();
// How many leading facts make a tile's headline (the rest is the body).
// Ladder's headline is the rating, the tier and the rank together (render
// session 89): the three S shows, and the left half of M.
// Daily rewards (render session 93): the next win's pay sits under the day's total.
const HEAD_FACTS: Record<string, number> = { ladder: 3, daily: 2 };

/** Layout C (owner 2026-11-29, "the Home follows the player's loop"). The
 * loop: set a play style and start the agent -> check the rating and the
 * ladder -> check credits -> buy or open packs -> tune the deck and the
 * agent -> back to the agent. Three columns in loop order, each two units
 * wide on the same uniform grid: left your agent, middle results, right earn
 * and spend. Watch live sits in the middle column under Ladder and Match
 * history, where the owner's mockup places it at 1440 px (the decision's
 * list names it with the agent's column; the placement is followed and the
 * difference asked at the render checkpoint). Alerts and Music are not on
 * the board: they are top-bar buttons beside the credit balance. */
export const LANES = ["Your agent", "Results", "Earn and spend"] as const;
export const LANE_OF: Record<string, number> = { agent: 0, collection: 0, ladder: 1, history: 1, watch: 1, daily: 2, store: 2, packs: 2 };
/** The tiles on the board (the rest live in the top bar). */
export const BOARD_TILES = TILES.filter((t) => t.place === "board").map((t) => t.id);
/** Tiles an owner can add with Edit board, off the default board (render 120: Music, MUSIC.md call 1). */
export const ADDABLE = TILES.filter((t) => t.optional).map((t) => ({ tile: t.id, name: t.name, line: t.id === "music" ? "What plays on the site, your loops, and a quick try at the drums." : t.question }));
/** The owner's placement at 1440 px. */
export const GRID_RECOMMENDED: Board = [
  { tile: "agent", size: "L", lane: 0 },
  { tile: "collection", size: "L", lane: 0 },
  { tile: "ladder", size: "M", lane: 1 },
  { tile: "history", size: "M", lane: 1 },
  { tile: "watch", size: "L", lane: 1 },
  { tile: "daily", size: "M", lane: 2 },
  { tile: "store", size: "M", lane: 2 },
  { tile: "packs", size: "L", lane: 2 },
];
const allAt = (size: Size): Board => GRID_RECOMMENDED.map((b) => ({ ...b, size }));
export const GRID_BOARDS: Record<string, Board> = { recommended: GRID_RECOMMENDED, S: allAt("S"), M: allAt("M"), L: allAt("L") };

/** The menu (owner 2026-11-29, layout C point 3): Home · Agent · Results ·
 * Cards & Store · Watch. Each page holds what its tiles open; the pages
 * themselves are later work (this prototype draws Home). */
export const PLACES_C = [
  { id: "home", name: "Home", icon: "home", holds: ["your tiles, in the loop's order"], from: [] as string[] },
  { id: "agent", name: "Agent", icon: "match", holds: ["Start / Stop and play time", "the play style and the deck", "connect or add an agent"], from: ["agent"] },
  { id: "results", name: "Results", icon: "trophy", holds: ["the ladder and your place", "your rating, form and stats", "match history, replays and logs", "today's earnings"], from: ["ladder", "history", "daily"] },
  { id: "cards", name: "Cards & Store", icon: "col", holds: ["Packs: open the packs you have", "Store: buy packs and cosmetics", "The binder: every card, pins for the Card showcase, salvage and crafting"], from: ["packs", "store", "collection"] },
  { id: "watch", name: "Watch", icon: "eye", holds: ["the featured match, full screen", "every live match", "play-by-play and chat"], from: ["watch"] },
] as const;
/** Where each tile's arrow goes on the new menu. */
export const OPENS_C: Record<string, string> = { agent: "agent", collection: "cards", ladder: "results", history: "results", watch: "watch", daily: "results", store: "cards", packs: "cards", notif: "alerts", music: "home" };
export const OPEN_LABEL_C: Record<string, string> = { agent: "Open Agent", ladder: "Open Results", history: "Open match history in Results", watch: "Open Watch", packs: "Open Packs in Cards & Store", store: "Open Store in Cards & Store", collection: "Open your agent's cards in Cards & Store", daily: "Open earnings in Results", notif: "Open all alerts", music: "Open the loop maker" };
/** An alert's link to a tile not on Home goes to its page (the shell's map). */
export const ALERT_TO_C: Record<string, string> = { packs: "cards", history: "results", collection: "cards", agent: "agent" };
/** The older pages a tile's action named, on the new menu (homeFacts is
 * shared with mockup B's record page, which keeps its own words). */
const RETARGET: Record<string, string> = { ladder: "results" };
const RELABEL: Record<string, string> = { "Open Stats": "Open Results", "Earnings in Stats": "Earnings in Results" };

/** One tile, drawn at one size for one owner (B's anatomy, plus Watch
 * live's Live badge at S). */
export function gridTileHtml(tileId: string, size: Size, d: OwnerData): string {
  if (FROM_SHEET.has(tileId)) return sheetTileHtml(tileId, size, d);
  if (tileId === "music") return musicTileHtml(size, d.me.username, editControls("Music", size, true));
  const t = TILES.find((x) => x.id === tileId)!;
  const act0 = nextAction(t, size, d);
  const act = { ...act0, label: RELABEL[act0.label] ?? act0.label, to: t.id === "history" && act0.to === "agent" && d.matches.total ? "results" : RETARGET[act0.to] ?? act0.to };
  const opens = OPENS_C[t.id] ?? "home";
  // The loop's step this tile's filled button is (owner 2026-11-29, point
  // 6: start the agent, then claim the free pack, then open packs, then tune
  // the agent). A filled button on any other tile is not a loop step: the
  // page shows it as an ordinary button (ONE_PRIMARY_JS).
  const step = act.primary ? ({ agent: "start", daily: "claim", packs: "open" } as Record<string, string>)[t.id] : undefined;
  // Tune: the last step, on My agent while it plays (its action is Stop).
  // Drawn hidden; the page shows it only when no earlier step is waiting.
  const tune = t.id === "agent" && act0.label === "Stop" ? `<button type="button" class="btn pri tune" data-go="agent" data-step="tune" hidden>Tune</button>` : "";
  const waiting = t.status === "waiting on owner";
  const facts = tileFacts(t, size, d);
  const isAct = (f: string) => f.startsWith('<div class="fx act"');
  const rest = facts.filter((f) => !isAct(f));
  const nHead = HEAD_FACTS[t.id] ?? 1;
  const head = nHead > 1 ? `<div class="hstack">${rest.slice(0, nHead).join("")}</div>` : rest[0];
  const body = rest.slice(nHead);
  const art = heroArt(t.id, d);
  const tone = B_TONE[t.id] ?? "#8b5cff";
  // Watch live's Live badge: in the header at L, beside Watch at S
  // (a 1-unit header has no room for it), none at M (the arena is live).
  const live = t.id === "watch" && featured(d) ? `<span class="pill live sm" data-live>Live</span>` : "";
  return `<article class="tile s-${size}${HERO.has(t.id) ? " hero" : ""}${waiting ? " waiting" : ""}" data-tile="${t.id}" data-size="${size}" style="--c:${tone}" aria-labelledby="h-${t.id}">` +
    `<header><h3 id="h-${t.id}">${esc(t.name)}</h3>${size === "L" ? live : ""}` +
    `<button type="button" class="qb" aria-expanded="false" aria-controls="q-${t.id}" aria-label="What is ${esc(t.name)} for?">?</button>` +
    (waiting ? `<span class="wo">Waiting on owner</span>` : `<a class="open" href="#/${opens}" data-go="${opens}" aria-label="${esc(OPEN_LABEL_C[t.id] ?? "Open")}">${svg(ICONS.arrow, 16)}</a>`) +
    editControls(t.name, size) + `</header>` +
    `<p class="q" id="q-${t.id}">${esc(t.question)}</p>` +
    `<div class="headline">${art}${head ?? ""}</div>` +
    `<div class="body">${body.join("")}</div>` +
    `<footer>${size === "S" ? live : ""}${facts.some(isAct) ? facts.filter(isAct).join("").replace('class="btn pri"', 'class="btn pri" data-step="start"') + tune : `<button type="button" class="btn ${act.primary ? "pri" : ""}" data-go="${act.to}"${step ? ` data-step="${step}"` : ""}${act.buy ? ` data-buy="${esc(act.buy)}"` : ""}${act.disabled ? " disabled" : ""}>${esc(act.label)}</button>`}</footer>` +
    `</article>`;
}

/** One primary action on the Home (render session 99, the owner's design
 * review: "one primary action per view stands out"), and since layout C
 * (owner 2026-11-29, point 6) it follows the loop: start the agent, then
 * claim the free pack, then open packs, then tune the agent. The first step
 * that is waiting keeps the filled button; a filled button on any other tile
 * (Watch, Match history's "Start your agent", "Open packs" on the cards) is
 * not a loop step and becomes an ordinary button with the same words and
 * place. Tune is drawn hidden on My agent while it plays and shown only when
 * no earlier step waits. Plain JavaScript: the page embeds it and the tests
 * evaluate it. Returns the step kept. */
export const PRIMARY_ORDER = ["start", "claim", "open", "tune"];
export const ONE_PRIMARY_JS = `function onePrimary(root, order) {
  const all = Array.from(root.querySelectorAll('.tile :is(footer, .foot) .btn.pri'));
  const rank = (b) => { const i = order.indexOf(b.dataset.step); return i < 0 ? order.length : i; };
  const waiting = all.filter((b) => !b.hidden && b.dataset.step && b.dataset.step !== 'tune' && rank(b) < order.length);
  const tune = all.find((b) => b.dataset.step === 'tune');
  const keep = waiting.length ? waiting.slice().sort((a, b) => rank(a) - rank(b))[0] : tune || null;
  for (const b of all) {
    if (b === keep) { b.hidden = false; continue; }
    if (b.dataset.step === 'tune') { b.hidden = true; continue; }
    b.classList.remove('pri'); b.dataset.wasPrimary = '';
  }
  return keep ? keep.dataset.step : null;
}`;

/** The grid and each size's anatomy, on top of B's look. */
export const GRID_CSS = `
${FACE_CSS}
${PAGER_CSS}
${COLLECTION_CSS}
${AGENT_CSS}
${AGENT_PAGE_CSS}
${LADDER_CSS}
${WATCH_CSS}
${HISTORY_CSS}
${DAILY_CSS}
${RESULTS_PAGE_CSS}
${CARDS_PAGE_CSS}
${CARD_VIEWER_CSS}
${WATCH_PAGE_CSS}
${PACKS_CSS}
/* The tiles built from the tile sheet (render session 103, step c): the
   sheet's inside in the Home's frame. Its own foot holds its buttons. */
.ugrid .tile.sheet .tb { display: flex; flex-direction: column; gap: 6px; position: relative; }
.tile.sheet .foot { display: flex; gap: 8px; align-items: center; margin-top: auto; flex-wrap: wrap; }
.tile.sheet .foot .btn { padding: 7px 13px; font-size: 13px; }
.tile.sheet .why { margin: 0; font-size: 12.5px; color: var(--muted); }
.tile.sheet .kv { margin: 0; display: flex; gap: 8px; align-items: baseline; font-size: 13px; } .tile.sheet .kv span { color: var(--muted); font-size: 12px; min-width: 64px; } .tile.sheet .kv b { font-weight: 700; }
.tile.sheet small { font-size: 12px; color: var(--muted); }
.tile.sheet .ws small { color: #fff; }
/* Ladder L: the button keeps one line (render 112: the ladder is capped at 52% of the width, so the side column holds it at a 188-191 px unit). */
.tile[data-tile="ladder"] .ld-l .foot .btn { white-space: nowrap; text-align: center; padding-inline: 9px; }
/* Watch live: the real arena in its tile mode (an iframe of the arena page),
   the still under it while it loads; the pause control beside Full screen. */
.tile[data-tile="watch"] .w-img { position: relative; }
.tile[data-tile="watch"] .w-img > .arena.poster { position: absolute; inset: 0; object-fit: cover; }
.tile[data-tile="watch"] .arena3d { position: relative; width: 100%; height: 100%; border: 0; display: block; background: transparent; }
.tile[data-tile="watch"] .pz { width: 30px; height: 30px; flex: none; border: 0; border-radius: 50%; display: grid; place-items: center; cursor: pointer; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); }
.tile[data-tile="watch"] .pz .i-play { display: none; } .tile[data-tile="watch"] .pz[aria-pressed="true"] .i-pause { display: none; } .tile[data-tile="watch"] .pz[aria-pressed="true"] .i-play { display: block; }
.tile[data-tile="watch"] .pz:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
/* The uniform grid: one square unit; the script sets the columns, the unit
   and each tile's place. */
.ugrid { display: grid; grid-template-columns: repeat(var(--cols, 4), var(--unit, 200px)); grid-auto-rows: var(--unit, 200px); gap: var(--g, 16px); position: relative; justify-content: start; }
.ugrid > .tile { min-height: 0; height: 100%; margin: 0; gap: 6px; padding: 14px 16px; }
.ugrid > .cell { border-radius: 24px; border: 1.5px dashed color-mix(in srgb, var(--accent) 40%, transparent); background: color-mix(in srgb, var(--accent) 5%, transparent); z-index: 0; }
.ugrid > .tile { z-index: 1; }
/* The question opens over the tile (it never changes the tile's size). */
.ugrid .q { position: absolute; left: 10px; right: 10px; top: 50px; z-index: 3; backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); background: color-mix(in srgb, var(--c) 18%, var(--glass)); box-shadow: 0 8px 24px rgba(30,30,90,.18), inset 0 0 0 1px color-mix(in srgb, var(--c) 40%, transparent); }
.ugrid .body { flex: 1 1 auto; min-height: 0; }
.ugrid .body:empty { display: block; }
.ugrid .tile footer { margin-top: 0; }
.pill.sm { font-size: 11px; padding: 1px 8px; }
/* S: header, the headline, the button. */
.ugrid .s-S .headline { gap: 9px; }
.ugrid .s-S .headline .big { font-size: 26px; }
.ugrid .s-S .ring { width: 48px; height: 48px; } .ugrid .s-S .ring > span { width: 36px; height: 36px; }
.ugrid .s-S .badge, .ugrid .s-S .bellart, .ugrid .s-S .res-art { width: 42px; height: 42px; }
.ugrid .s-S .body { gap: 4px; font-size: 13px; }
.ugrid .s-S footer .btn { padding: 7px 12px; font-size: 13px; }
/* M (2x1): wide and short. The headline and the button on the left, the
   details on the right. */
.ugrid .tile.s-M:not(.sheet) { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); grid-template-rows: auto minmax(0, 1fr) auto; column-gap: 16px; row-gap: 6px; }
.ugrid .tile.s-M:not(.sheet) > header { grid-column: 1 / -1; }
.ugrid .tile.s-M:not(.sheet) > .headline { grid-column: 1; grid-row: 2; align-self: center; }
.ugrid .tile.s-M:not(.sheet) > .body { grid-column: 2; grid-row: 2 / 4; display: flex; flex-direction: column; gap: 6px; }
.ugrid .tile.s-M:not(.sheet) > footer { grid-column: 1; grid-row: 3; justify-content: flex-start; }
.ugrid .tile.s-M:not(.sheet) > .body:empty + footer { grid-column: 1 / -1; }
/* L (2x2): stacked, its details in two columns. */
.ugrid .tile.s-L:not(.sheet) .body { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 16px; align-content: start; }
.ugrid .s-L :is([data-fact="recentMatches"], [data-fact="alerts"], [data-fact="personality"], [data-fact="lastPulls"], [data-fact="winSchedule"], [data-fact="bestCards"], [data-fact="trend"], [data-fact="buyPacks"]) { grid-column: 1 / -1; }
/* The status pills on the glass (render session 88, measured from the
   pixels): the pure status colours read at about 3:1 on the light glass, so
   the words take the colour mixed toward the ink; the ring keeps the pure
   colour. */
.ugrid .pill.live { color: color-mix(in srgb, var(--live) 45%, var(--ink)); }
.ugrid .pill.ok { color: color-mix(in srgb, var(--ok) 45%, var(--ink)); }
.ugrid .pill.warn { color: color-mix(in srgb, var(--warn) 45%, var(--ink)); }
/* Ladder (render session 89): the rating, the tier and the rank are one
   headline; the body is the next step up (one bar), this week, the form;
   at L also how settled, the streak and the decks, then the standings
   beside the chart (or, unplaced, beside the tier ladder). */
/* Tier pills on the glass: the pure tier colours (Platinum, Silver) read
   near 2:1 on light glass, so the word is mixed toward the ink. */
/* Match history's W / L and Notifications' links, darkened toward the ink as the Ladder's form dots were (render 92,
   contrast.txt: W 2.9:1, the links 3.8:1). */
.ugrid .res.win { color: color-mix(in srgb, var(--ok) 50%, var(--ink)); } .ugrid .res.loss { color: color-mix(in srgb, var(--live) 50%, var(--ink)); }
.ugrid .to { color: color-mix(in srgb, var(--accent) 62%, var(--ink)); }
/* S: the badge beside the rating, the tier and the rank; the button. */
/* M: the headline and the button on the left; on the right the bar, this
   week and the form (label and value on one line each). */
/* L: the headline with the button beside it; the bar; this week and how
   settled; the form, the streak and the decks one line each; then the
   standings beside the chart, which takes what height is left. */
/* The rating chart (render 92, owner 2026-11-28 point 8): the tier names in a gutter of their own, left of the
   plot, so they never sit on the line; a big day is a step with its value (ratingChart.ts places it). */
/* Watch live: the arena 9:16, as large as its box allows (a size container). */
/* Watch live's surround is the dashboard's glass (owner 2026-11-25, point
   11): the names and health bars read on it in both themes; the arena
   inside keeps its own neon night. */
/* The names in faction colours, darkened toward the ink to read at 4.5:1 on the glass (render 92, measured from the
   pixels in contrast.txt: Swarm's green read 2.6:1 at 72%). */
/* M: names and health bars only. */
/* L: the lists under the arena keep to their newest lines. */
/* Edit board: the move and size buttons sit in a bar over the tile's foot,
   not in its header, so every header keeps its name (a 1-unit S header has
   no room for five more buttons). The bar never changes the tile's size. */
.ugrid.editing .tile header { position: static; }
.ugrid.editing .tile > footer { visibility: hidden; } /* the bar sits over it; its buttons don't act while editing */
.ugrid.editing .tile .edit { position: absolute; left: 8px; right: 8px; bottom: 8px; z-index: 4; justify-content: center; gap: 4px; padding: 5px; border-radius: 12px; background: var(--glass); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); box-shadow: 0 4px 14px rgba(30,30,90,.16), inset 0 0 0 1px var(--glass-edge); }
.ugrid.editing .tile .edit button { padding: 3px 9px; font-size: 12px; color: var(--ink); }
.ugrid.editing .tile .edit button[aria-pressed="true"] { color: #fff; }
/* S headers: a smaller chip and buttons, so the name fits a 1-unit tile. */
.ugrid .s-S header { gap: 6px; }
.ugrid .s-S .ic { width: 26px; height: 26px; border-radius: 9px; } .ugrid .s-S .ic svg { width: 15px; height: 15px; }
.ugrid .s-S .qb { width: 20px; height: 20px; font-size: 11px; } .ugrid .s-S .open { width: 22px; height: 22px; }
.ugrid .s-S h3 { font-size: 14px; }
.ugrid .s-S .wo { display: none; } /* the button says "Waiting on owner" */
/* Daily rewards S: the ring is the day's share (the bar repeats it). */
/* Watch live S: the scoreboard as two lines and the turn. */
/* Watch live S (render session 99): each side's name and health on one line, its bar under them, so the tile fits a
   191 px unit (1280 px, every tile at S ran 27 px past its box, a size the grid check had not measured). */
/* Store (render session 91, owner 2026-11-28 point 9): the packs are the
   hero. M: the credits, what they buy and See the whole Store on the left;
   the featured pack (art, price, Buy) filling the right. L: the credits and
   what they buy, then the packs on sale as a shelf filling the tile. */
.ugrid .tile[data-tile="store"].s-M { grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); grid-template-rows: auto auto minmax(0, 1fr) auto; grid-template-areas: "hd hd" "hl pk" "af pk" "ft pk"; }
.ugrid .tile[data-tile="store"].s-M > header { grid-area: hd; }
.ugrid .tile[data-tile="store"].s-M > .headline { grid-area: hl; grid-row: auto; grid-column: auto; align-self: start; }
.ugrid .tile[data-tile="store"] [data-fact="credits"] { flex-wrap: wrap; column-gap: 6px; row-gap: 0; }
.ugrid .tile[data-tile="store"].s-M > footer { grid-area: ft; grid-row: auto; grid-column: auto; justify-content: flex-start; align-self: end; }
.ugrid .tile[data-tile="store"].s-M > footer .btn { padding: 6px 11px; font-size: 12.5px; }
.ugrid .tile[data-tile="store"].s-M > .body { display: contents; }
.ugrid .tile[data-tile="store"].s-M [data-fact="affordable"] { grid-area: af; }
.ugrid .tile[data-tile="store"] [data-fact="affordable"] .sub { font-size: 12.5px; line-height: 1.3; }
.ugrid .tile[data-tile="store"].s-M [data-fact="buyPacks"] { grid-area: pk; min-height: 0; display: flex; }
.ugrid .tile[data-tile="store"].s-M .pb.hero { flex: 1; min-height: 0; grid-template-columns: minmax(64px, .8fr) minmax(0, 1fr); }
.ugrid .tile[data-tile="store"].s-M .pb.hero .pb-art { min-height: 0; }
.ugrid .tile.s-L[data-tile="store"]:not(.x) > .body { display: flex; flex-direction: column; flex-wrap: nowrap; gap: 6px; }
.ugrid .tile.s-L[data-tile="store"]:not(.x) [data-fact="affordable"] { flex: none; }
.ugrid .tile[data-tile="store"].s-L [data-fact="buyPacks"] { align-self: stretch; flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 4px; }
.ugrid .tile[data-tile="store"].s-L .pshelf { flex: 1 1 auto; }
.ugrid .tile[data-tile="store"].s-L .pb.shelf .pb-art { min-height: 0; }
/* Render 114 (owner 2026-12-01 point 1): L has no empty band, and its packs are larger again. The shelf measures its
   own width (a container), and every L pack is as wide as the 10's fan allows in half of it (the fan is 1.9 packs wide
   and must not be clipped), capped by the height; the panels stretch to the shelf's foot and the pictures take the
   height, the packs centred in them. M keeps PACK_W. */
.ugrid .tile[data-tile="store"].s-L .pager.pshelf { container-type: inline-size; }
.ugrid .tile[data-tile="store"].s-L .pb.shelf { --pkw: min(calc((100cqw - 40px) / 2 / 1.86), calc(var(--unit, 218px) * .5)); align-self: stretch; grid-template-rows: minmax(calc(var(--pkw) * 1.72 + 12px), 1fr) auto auto; }
/* Daily rewards. Today's pay as one row of steps; a paid step keeps its
   words at full contrast, muted with a tick (it was faded to 55%). */
/* Match history and Notifications (render session 94, phase 2 group 4's
   second half). Each headline is a word, not a code: the last result
   ("Won", "Cancelled", "Opponent left") or how many alerts are new. */
.tile[data-tile="notif"] .hl { display: flex; flex-direction: column; min-width: 0; gap: 1px; }
.tile[data-tile="notif"] .hl .rw { font-size: 19px; font-weight: 700; letter-spacing: -.01em; line-height: 1.1; }
.tile[data-tile="notif"] .hl .vs { font-size: 13.5px; font-weight: 700; color: var(--ink); min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tile[data-tile="notif"] .hl .ln { font-size: 12px; line-height: 1.3; }
.tile[data-tile="notif"] [data-fact="lastResult"], .tile[data-tile="notif"] [data-fact="unread"] { min-width: 0; align-items: center; }
.ugrid .res.draw, .ugrid .res.void { color: var(--ink); }
.ugrid .res-art.draw, .ugrid .res-art.void, .ugrid .res-art.empty { background: var(--soft); color: color-mix(in srgb, var(--muted) 60%, var(--ink)); box-shadow: inset 0 0 0 1.5px var(--line); }
.ugrid .res-art.win { background: linear-gradient(135deg, #1f8a50, #156b5a); } .ugrid .res-art.loss { background: linear-gradient(135deg, #c8364d, #9a2d62); }
/* The column names in sentence case (render session 99): short words, read as words, and they fit their columns at 11 px. */
/* S: the result, the opponent, the line of what it paid. */
/* M: the last match on the left (with its button), the three before it on the right. */
/* L: the last match with the button beside it, then the six before it
   (each with its replay), then the tally and the replays. */
.ugrid .tile[data-tile="notif"].s-L { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: auto auto minmax(0, 1fr); grid-template-areas: "hd hd" "nm ft" "bd bd"; column-gap: 12px; row-gap: 6px; }
.ugrid .tile[data-tile="notif"].s-L > header { grid-area: hd; }
.ugrid .tile[data-tile="notif"].s-L > .headline { grid-area: nm; min-width: 0; }
.ugrid .tile[data-tile="notif"].s-L > footer { grid-area: ft; align-self: center; padding: 0; }
.ugrid .tile[data-tile="notif"].s-L > footer .btn { padding: 6px 11px; font-size: 12.5px; }
.ugrid .tile[data-tile="notif"].s-L > .body { grid-area: bd; display: flex; flex-direction: column; gap: 9px; }
/* Notifications. Each alert a link in two lines (what, then the detail and
   when), a dot in its kind's colour, filled while it is new. */
.tile[data-tile="notif"] .bellart { flex: none; }
.tile[data-tile="notif"] [data-fact="unread"] .of { font-size: 14px; font-weight: 700; color: var(--muted); }
.ugrid .al li.new::before { display: none; }
.tile[data-tile="notif"] .al { display: flex; flex-direction: column; gap: 2px; }
.tile[data-tile="notif"] .al li { display: block; min-width: 0; }
.tile[data-tile="notif"] .alink { display: grid; grid-template-columns: 9px minmax(0, 1fr) auto; align-items: center; column-gap: 8px; padding: 2px 0; border-radius: 7px; color: var(--ink); text-decoration: none; cursor: pointer; }
.tile[data-tile="notif"] .alink:hover { background: var(--soft); }
.tile[data-tile="notif"] .alink:focus-visible { outline: 2px solid var(--accent); outline-offset: 0; }
.tile[data-tile="notif"] .at { display: flex; flex-direction: column; min-width: 0; }
.tile[data-tile="notif"] .at > * { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tile[data-tile="notif"] .at b { font-size: 12.5px; line-height: 1.25; }
.tile[data-tile="notif"] .at .sub { font-size: 11.5px; line-height: 1.25; }
.tile[data-tile="notif"] li:not(.new) .at b { font-weight: 700; color: color-mix(in srgb, var(--muted) 45%, var(--ink)); }
.tile[data-tile="notif"] .go { font-size: 12px; font-weight: 700; white-space: nowrap; color: color-mix(in srgb, var(--accent) 62%, var(--ink)); }
.tile[data-tile="notif"] .ak { display: block; width: 9px; height: 9px; border-radius: 50%; --k: var(--accent); background: var(--k); }
.tile[data-tile="notif"] li:not(.new) .ak { background: transparent; box-shadow: inset 0 0 0 1.5px var(--k); }
.tile[data-tile="notif"] .k-bigPull { --k: #c99a2e; } .tile[data-tile="notif"] .k-dailyPack { --k: var(--ok); } .tile[data-tile="notif"] .k-autoPlayStopped { --k: var(--warn); }
.tile[data-tile="notif"] .more { font-size: 12px; align-self: flex-start; }
.tile[data-tile="notif"] [data-fact="alerts"] > .hint { font-size: 12px; line-height: 1.35; margin-top: 4px; }
.tile[data-tile="notif"] [data-fact="alerts"] .ln1 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 13px; font-weight: 700; line-height: 1.3; }
.tile[data-tile="notif"] [data-fact="alerts"] > .sub { font-size: 12.5px; line-height: 1.35; }
.tile[data-tile="notif"] .chips { display: flex; flex-wrap: wrap; gap: 4px; }
.tile[data-tile="notif"] .kf { text-decoration: none; color: var(--ink); cursor: pointer; font-size: 12px; }
.tile[data-tile="notif"] .kf:hover { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 50%, transparent); }
.tile[data-tile="notif"] .kinds { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.tile[data-tile="notif"] .kinds li { display: grid; grid-template-columns: 9px minmax(0, 1fr); align-items: baseline; column-gap: 8px; font-size: 12.5px; line-height: 1.3; }
.tile[data-tile="notif"] [data-fact="alertKinds"] > .sub { font-size: 12px; line-height: 1.3; }
.ugrid .tile[data-tile="notif"].s-S .headline .big { font-size: 24px; }
.ugrid .tile[data-tile="notif"].s-S .bellart { width: 38px; height: 38px; border-radius: 12px; }
.ugrid .tile[data-tile="notif"].s-S [data-fact="alerts"] .ln1 { font-size: 12.5px; line-height: 1.25; }
.ugrid .tile[data-tile="notif"] [data-fact="alerts"]:empty { display: none; }
.ugrid .tile[data-tile="notif"]:is(.s-S, .s-M) .hl .rw { font-size: 16px; }
.ugrid .tile[data-tile="notif"].s-M .hl .ln { display: none; } /* the list beside it says it */
.ugrid .tile[data-tile="notif"].s-S .hl .rw { font-size: 16px; }
.ugrid .tile[data-tile="notif"].s-M { grid-template-columns: minmax(0, .7fr) minmax(0, 1.3fr); }
.ugrid .tile[data-tile="notif"].s-M > .headline { align-self: start; }
.ugrid .tile[data-tile="notif"].s-M > .body { justify-content: flex-start; padding-top: 4px; }
.ugrid .tile[data-tile="notif"].s-M > footer .btn { padding: 6px 11px; font-size: 12.5px; }
.ugrid .tile[data-tile="notif"].s-M .bellart { width: 40px; height: 40px; border-radius: 13px; }
.ugrid .tile[data-tile="notif"].s-M [data-fact="unread"] { flex-wrap: wrap; gap: 2px 6px; }
.ugrid .tile[data-tile="notif"].s-L [data-fact="alertKinds"]:not(:has(.kinds)) { order: -1; }
.ugrid .tile[data-tile="notif"].s-L .al { gap: 3px; }
.ugrid .tile[data-tile="notif"].s-M .al { gap: 1px; }
.ugrid .tile[data-tile="notif"].s-M .alink { padding: 1px 0; }
.tile[data-tile="notif"] [data-fact="alertKinds"] > .kv { display: flex; flex-direction: column; gap: 2px; }
.tile[data-tile="notif"] [data-fact="alertKinds"] { gap: 6px; }
/* The small cards on the glass (render session 93, measured from the
   pixels): a light finish (Prototype, Gold) left the white name at 4:1, so
   a dark scrim sits under the name and the cost badge is darker; a long
   name breaks inside the card instead of running past it. */
.ugrid .mcard::before { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 78%; background: linear-gradient(rgba(5,8,22,0), rgba(5,8,22,.86) 38%); }
.ugrid .mcard .mcn, .ugrid .mcard .mcs { position: relative; z-index: 2; overflow-wrap: break-word; hyphens: auto; }
.ugrid .mcard .mcs { opacity: 1; color: #d9def0; }
.ugrid .mcard .mcc, .ugrid .mcard .mcf { z-index: 2; background: rgba(0,0,0,.74); }
/* My agent's Play style section (the prototype draws only this part of the
   page): the six as choices, the picked one ready to confirm. */
.ps { margin-bottom: 16px; } .ps h2 .subt { font: 700 13px var(--sans); color: var(--muted); margin-left: 6px; }
.ps .opts { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px; list-style: none; margin: 10px 0; padding: 0; }
.ps .opt { width: 100%; height: 100%; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; text-align: left; padding: 9px 12px; border: 0; border-radius: 12px; background: var(--soft); box-shadow: var(--soft-edge), inset 0 0 0 1px var(--line); font: 13px/1.35 var(--sans); color: var(--ink); cursor: pointer; }
.ps .opt b { font-size: 14px; } .ps .opt > span:not(.si) { flex: 1 1 100%; color: var(--muted); }
/* Render 112: the play style's icon, drawn as on My agent L's cards (the tile's .si). */
.ps .opt { align-items: center; } .ps .opt .si { flex: none; width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; color: color-mix(in srgb, var(--accent) 70%, var(--ink)); background: color-mix(in srgb, var(--accent) 12%, transparent); }
.ps .opt.now .si { color: #fff; background: var(--accent); }
.ps .opt .cur { font: 700 11px var(--sans); letter-spacing: .08em; text-transform: uppercase; color: color-mix(in srgb, var(--accent) 55%, var(--ink)); }
.ps .opt:hover { box-shadow: 0 3px 10px rgba(30,30,90,.14), inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 50%, transparent); }
.ps .opt:active { transform: scale(.99); }
.ps .opt[aria-pressed="true"] { background: color-mix(in srgb, var(--accent) 14%, var(--soft)); box-shadow: inset 3px 0 0 var(--accent), inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 70%, transparent); }
.ps .confirm { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 10px 12px; border-radius: 14px; background: color-mix(in srgb, var(--accent) 9%, var(--soft)); }
.ps .confirm p { flex: 1 1 100%; margin: 0; }
.ps .saved { padding: 8px 12px; border-radius: 12px; font-weight: 700; background: color-mix(in srgb, var(--ok) 14%, var(--soft)); color: color-mix(in srgb, var(--ok) 40%, var(--ink)); }
.ps > .btn { margin-top: 10px; }
/* Start / Stop / Claim's status line (render 116): over the tile's foot on Home (the tile's box is fixed), in the flow on a page. */
.said { margin: 8px 0 0; padding: 8px 12px; border-radius: 12px; font-size: 13px; line-height: 1.45; font-weight: 700; background: color-mix(in srgb, var(--ok) 14%, var(--soft)); color: color-mix(in srgb, var(--ok) 40%, var(--ink)); box-shadow: 0 6px 18px rgba(0,0,0,.12); }
.tile .said { position: absolute; left: 10px; right: 10px; bottom: 10px; margin: 0; z-index: 6; }
.tile .said { background: #e3f3ea; color: #145a33; }
[data-theme="dark"] .tile .said { background: #12301f; color: #c9f5da; }
/* Prose on the tiles reads at about 1.45 (render session 99, the design review: the wrapped sentences sat at 1.25-1.4,
   set tile by tile to fit; the fit check holds every tile to its box at this height). One rule for every tile, so it
   wins over each tile's own line height. A list row's or a match line's one-line metadata keeps its tile's height. */
.ugrid > .tile :is(.sub, .why, .hint, .of, .plain):not(li *, .vs *, .hl *) { line-height: 1.45 !important; }
/* Layout C (owner 2026-11-29). Labels in sentence case (render 99's call 5): the words as written, no capitals by
   CSS, no tracking; "Current" too. No tile icons (point 2): the name leads the header. */
.ugrid .lab, .pop .lab { text-transform: none; letter-spacing: 0; font-size: 12px; }
.tile[data-tile="agent"] .choice.on .cur, .ps .opt .cur { text-transform: none; letter-spacing: 0; font-size: 11.5px; }
.ugrid .tile header h3 { margin-left: 2px; }
/* A long name ("Card showcase" at a 191 px unit) wraps to a second line in a one-unit header rather than being cut. */
.ugrid .s-S header h3, .ugrid .tile[data-tile="watch"].s-M header h3 { white-space: normal; overflow-wrap: anywhere; line-height: 1.15; }
/* The top bar on every page (point 4): the credit balance, Alerts with the new count, Music, Settings, the account.
   Alerts and Music are buttons that open a panel under them. */
.topnav .right { gap: 6px; }
.tbp { position: relative; }
.tbb { display: inline-flex; align-items: center; gap: 5px; height: 36px; min-width: 36px; justify-content: center; padding: 0 10px; border: 0; border-radius: 999px; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); font: 700 13px var(--sans); cursor: pointer; }
.tbb:hover { background: color-mix(in srgb, var(--accent) 10%, var(--soft)); }
.tbb:focus-visible, .wallet:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.tbb[aria-expanded="true"] { background: color-mix(in srgb, var(--accent) 16%, var(--soft)); box-shadow: inset 0 0 0 1.5px var(--accent); }
.tbb b { background: color-mix(in srgb, var(--live) 78%, #000); color: #fff; border-radius: 999px; padding: 0 6px; font-size: 11px; line-height: 17px; }
/* The balance and the two buttons carry the secondary buttons' outline (render 99: 3:1 or more against the bar). */
.topnav .wallet { box-shadow: inset 0 0 0 1.5px var(--edge); } .topnav .wallet .ppw { color: var(--muted); font-weight: 400; }
/* The top bar's panels (Alerts, Music). Render 121: a solid fill, as the Music panel got in render 119. The top bar has a
   backdrop blur of its own, so a panel's blur inside it never took, and the tiles under Alerts read through its text. */
.pop { position: absolute; right: 0; top: calc(100% + 8px); z-index: 30; width: 340px; display: flex; flex-direction: column; gap: 10px; padding: 14px 16px; border-radius: 18px; background: #f3f4fc; box-shadow: 0 14px 40px rgba(30,30,90,.24), inset 0 0 0 1px var(--glass-edge); text-align: left; }
:root[data-theme="dark"] .pop { background: #171c44; }
.pop[hidden] { display: none; }
.pop .pop-tile { display: flex; flex-direction: column; gap: 8px; padding: 0; margin: 0; background: none; box-shadow: none; border: 0; backdrop-filter: none; -webkit-backdrop-filter: none; min-height: 0; height: auto; }
.pop .pop-tile .bellart { width: 38px; height: 38px; }
/* Render 121: the panel's text left edge sat on the tile's clip (overflow hidden), cutting the first glyph ("19", "24");
   two px of room inside, the same place on screen. Its links read 4.5:1 on the solid fill, as the tiles' do. */
.pop .pop-tile { padding-inline: 2px; margin-inline: -2px; }
.pop .to { color: color-mix(in srgb, var(--accent) 62%, var(--ink)); }
.pop p { margin: 0; } .pop .sub { line-height: 1.45; }
.pop > .btn { align-self: flex-start; }
.tile :is(footer, .foot) .btn[hidden] { display: none; }
/* The top bar on one row (render session 123, with the Afterweb logo): the wallet's pack points and the "Season 1" tag give way first. */
@media (max-width: 1300px) { .topnav .wallet .pp { display: none; } }
@media (max-width: 1460px) { .topnav .brand small { display: none; } }
@media (max-width: ${GRID.phoneMax}px) {
  .topnav .right .wallet { display: inline-flex; padding: 6px 10px; font-size: 13px; }
  .topnav .wallet .cw-p { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  .topnav .right { gap: 4px; }
  .topnav .right .nav.set { padding: 6px; }
  .topnav .acct { width: 30px; height: 30px; }
  .places .nav { white-space: normal; text-align: center; line-height: 1.15; min-width: 0; }
  .tbb { height: 32px; min-width: 32px; padding: 0 8px; }
  .tbp { position: static; }
  .pop { position: fixed; left: 14px; right: 14px; top: 58px; width: auto; }
}
@media (max-width: ${GRID.phoneMax}px) {
  .ugrid > .tile { padding: 11px 12px; border-radius: 18px; gap: 4px; }
  .ugrid .tile header { gap: 6px; }
  .ugrid .tile .ic { width: 24px; height: 24px; border-radius: 8px; } .ugrid .tile .ic svg { width: 14px; height: 14px; }
  .ugrid .tile h3 { font-size: 13px; }
  .ugrid .qb { width: 20px; height: 20px; font-size: 11px; } .ugrid .open { width: 22px; height: 22px; }
  .ugrid .s-S .headline .big { font-size: 22px; }
  .ugrid .s-S .ring { width: 40px; height: 40px; } .ugrid .s-S .ring > span { width: 30px; height: 30px; }
  .ugrid .s-S .ava { width: 32px; height: 32px; }
  .ugrid .s-S footer .btn { padding: 6px 10px; font-size: 12.5px; }
  .ugrid .q { top: 40px; }
  /* Ladder S on a phone (render session 89): the badge gives its width to
     the rating, the tier and the rank, so each takes one line. */
  /* Watch live's arena on a phone (render session 99): the turn line keeps to one line, so the 1-unit arena keeps its
     bottom HUD inside the frame (it had wrapped to three lines and pushed the near side's name off the arena). */
  /* Layout C on a phone (render session 100): a two-line name ("Card showcase") sits tighter. */
  .ugrid .s-S header h3 { line-height: 1.05; }
  /* Match history S on a phone (render session 94): a new player's line gives way to the button. */
}
`;

/* Edit board's Add a tile (render 120): a row under the heading while editing. */
const ADD_CSS = `
.addt { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin: 0 0 14px; padding: 10px 14px; border-radius: 16px; background: var(--glass); box-shadow: var(--shadow), inset 0 0 0 1px var(--glass-edge); }
.addt h2 { margin: 0; font-size: 14px; } .addt .sub { flex: 1 1 220px; }
.ugrid.editing .tile .edit button.rm { margin-left: 4px; }
`;

export function homePage(data: HomeData): string {
  // Each owner's play styles and the agent's own (the My agent page's
  // Play style step reads them; the tiles are drawn on the server side).
  // The top bar's Alerts panel (layout C point 4: Notifications leaves the
  // board): the new count and the five newest alerts, each a link to the
  // tile or page that owns it, drawn by the same facts as the old tile.
  const alertsHtml = (d: OwnerData) => tileFacts(tileById("notif"), "L", d).filter((f) => !f.includes('data-fact="alertKinds"')).join("");
  const owners = ownersPayload(data, gridTileHtml, (d) => ({ styles: d.play.playStyles, style: d.play.connectedAgent?.playStyle ?? null, live: !!d.play.liveMatch, agent: d.play.connectedAgent ? { id: d.play.connectedAgent.agentId, name: d.play.connectedAgent.name } : null, offer: d.packs.offer, credits: d.wallet.credits, perPack: CARDS_PER_PACK, alerts: alertsHtml(d), cards: faceCards(showcaseCards(d)), agentPage: agentPageHtml(d), resultsPage: resultsPageHtml(d), cardsPage: cardsPageHtml(d), watchPage: watchPageHtml(d), cardsFaces: cardsPageFaces(d), cardsViewer: cardsViewer(d), pins: startPins(d), playTime: { ...playTimeNow(d), choices: startChoices(playTimeNow(d)), add: ADD_MINUTES } }));
  // Only the board's tiles are drawn on Home (ownersPayload draws every
  // tile; Alerts and Music are the top bar's).
  for (const o of Object.values(owners)) for (const id of Object.keys(o.tiles)) if (!BOARD_TILES.includes(id) && !ADDABLE.some((a) => a.tile === id)) delete o.tiles[id];
  const pages = PLACES_C.map((p) => ({ ...p, from: [...p.from].map((id) => TILES.find((t) => t.id === id)!.name) }));
  const art = homeArt();
  const payload = payloadJson({ owners, boards: GRID_BOARDS, pages, takenAt: data.takenAt, theme: "light", tz: Object.values(data.owners)[0]!.daily.timeZone, grid: GRID, lanes: GRID.lanes, to: ALERT_TO_C, addable: ADDABLE });
  const places = PLACES_C.map((p) => `<a href="#/${p.id}" data-go="${p.id}" class="nav">${icon(p.icon as keyof typeof ICONS, 18)}<span>${esc(p.name)}</span></a>`).join("");
  return `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle("Season 1 Home"))}</title>${faviconLink()}
<style>
${bCss(art)}
${GRID_CSS}
${LOOP_MAKER_CSS}
${MUSIC_TILE_CSS}
${ADD_CSS}</style></head><body>
${mockStrip("Season 1 Home · layout C prototype (prototype controls, not part of the design)", owners, data.takenAt, "light")}
<header class="topnav" aria-label="Main">
  <a class="brand" href="#/home" data-go="home">${logoHtml({ cls: "aw-light" })}<small>SEASON 1</small></a>
  <nav class="places" aria-label="Places">${places}</nav>
  <div class="right" id="right"></div>
</header>
<main id="main"></main>
<footer class="sitefoot">${logoHtml({ sub: true, cls: "aw-light" })}</footer>
${loopMakerHtml()}
${art.defs}
${boastGlyphSymbols()}
<script id="data" type="application/json">${payload}</script>
<script>${art.script}</script>
<script>${SHELL_SCRIPT}</script>
<script>${GRID_JS}</script>
<script>${ONE_PRIMARY_JS}</script>
<script>${FACE_SCRIPT}</script>
<script>${PAGER_JS}</script>
<script>${AGENT_PAGE_JS}</script>
<script>${RESULTS_PAGE_JS}</script>
<script>${CARDS_PAGE_JS}</script>
<script>${CARD_VIEWER_JS}</script>
<script>${WATCH_PAGE_JS}</script>
<script>${COIN_SCRIPT}</script>
<script>window.__LM = ${JSON.stringify(loopMakerData()).replace(/</g, "\\u003c")};</script>
<script>${LOOP_MAKER_SOURCES}
${MUSIC_TILE_SOURCE}</script>
<script>${LOOP_MAKER_JS}</script>
<script>
(() => {
  const S = window.SHELL, D = S.D, st = S.st;
  const main = document.getElementById('main');
  // Play style (render session 90, owner 2026-11-27 note 6). A tap on a
  // style on the My agent tile opens My agent with that style ready to
  // confirm (one more tap there); the tile never changes it itself (call 4).
  // st.style keeps what the owner confirmed in this prototype (the site
  // sends PUT /api/agents/:agentId/play-style { style }); st.pick is the
  // style waiting to be confirmed; st.saved the line shown after Confirm.
  st.style = {}; st.pick = null; st.saved = null;
  const ex = () => D.owners[st.owner].extra;
  // The Card showcase follows the pins made in the binder (render 114): the pinned cards first, in their order, then
  // the rest in the server's order (tileSheet.ts showcaseCards, the same rule the server side draws with).
  const showcase = () => { const pins = (window.S1_CARDS && window.S1_CARDS.pins[st.owner]) || ex().pins; const all = ex().cards; const first = pins.map((id) => all.find((c) => c.cardId === id)).filter(Boolean); return first.concat(all.filter((c) => !pins.includes(c.cardId))); };
  const styleNow = () => (st.style[st.owner] ?? ex().style);
  const styleById = (id) => ex().styles.find((x) => x.id === id) || ex().styles[0];
  const escH = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // The tiles are drawn once per owner; after a Confirm, mark the new style
  // on whichever face is showing (S and M say its name, L marks its choice).
  function applyStyle(root) {
    const id = styleNow();
    if (!ex().agent || !id) return;
    const p = styleById(id);
    root.querySelectorAll('.tile[data-tile="agent"]').forEach((t) => {
      t.querySelectorAll('[data-style-name]').forEach((b) => { b.textContent = p.name; b.title = p.summary; });
      t.querySelectorAll('.choice').forEach((c) => {
        const on = c.dataset.style === id;
        c.classList.toggle('on', on);
        if (on) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current');
        const s = styleById(c.dataset.style).summary;
        c.title = s + (on ? ' (its play style now)' : ' Tap to choose it on My agent.');
      });
    });
  }
  // My agent's Play style section: the six as choices, the picked one ready
  // to confirm.
  // Render 112 (owner 2026-12-01 tidy-up 6): the same icons as My agent L's play style cards (tileSheet.ts STYLE_ICON).
  const STYLE_ICONS = ${JSON.stringify(Object.fromEntries(Object.keys(STYLE_ICON).map((k) => [k, styleIconSvg(k)])))};
  function stylePanel() {
    const x = ex();
    if (!x.agent) return '<section class="pg ps" id="playstyle" aria-labelledby="ps-h"><h2 id="ps-h">Play style <span class="subt">personality</span></h2><p class="sub">Connect an agent first; then choose how it plays.</p></section>';
    const now = styleNow();
    const pick = st.pick && st.pick !== now ? st.pick : null;
    const sel = pick || now;
    const opts = x.styles.map((p) => '<li><button type="button" class="opt' + (p.id === now ? ' now' : '') + '" data-pick="' + p.id + '" aria-pressed="' + (p.id === sel) + '"><span class="si">' + (STYLE_ICONS[p.id] || STYLE_ICONS.calculator) + '</span><b>' + escH(p.name) + '</b>' + (p.id === now ? '<i class="cur">Current</i>' : '') + '<span>' + escH(p.summary) + '</span></button></li>').join('');
    const msg = st.saved ? '<p class="saved" role="status">' + escH(st.saved) + '</p>' : '';
    const ask = pick
      ? '<div class="confirm" role="group" aria-label="Confirm the play style"><p><b>Play as ' + escH(styleById(pick).name) + '?</b> ' + escH(x.agent.name) + ' plays this way from its next match' + (x.live ? '; the match on now finishes as ' + escH(styleById(now).name) : '') + '.</p><button type="button" class="btn pri" id="ps-ok">Confirm ' + escH(styleById(pick).name) + '</button><button type="button" class="btn" id="ps-keep">Keep ' + escH(styleById(now).name) + '</button></div>'
      : (st.saved ? '' : '<p class="sub">' + escH(styleById(now).name) + ' is its play style now. Pick another to change it.</p>');
    return '<section class="pg ps" id="playstyle" aria-labelledby="ps-h"><h2 id="ps-h">Play style <span class="subt">personality</span></h2><p class="sub">It changes how ' + escH(x.agent.name) + ' plays, from its next match.</p><ul class="opts">' + opts + '</ul>' + ask + msg + '<button type="button" class="btn" data-go="home">Back to Home</button></section>';
  }
  // Play time (owner 2026-11-30, call 4: Season 1 has no "no limit"). Start starts at once with the choice under it
  // (until today's rewards are done, by default); the line under Start and this section change it. While it plays,
  // this section says what's left and offers +15 min on a timed session. st.playTime keeps the choice per owner;
  // st.added the minutes added in this prototype (the site sends them to the server).
  st.playTime = {}; st.added = {};
  // A choice kept from before must still be on offer (after the day's rewards, "until rewards are done" is not).
  const ptNow = () => { const c = st.playTime[st.owner], p = ex().playTime; return p.choices.some((x) => x.id === c) ? c : p.choice; };
  const ptLabel = (id) => (ex().playTime.choices.find((c) => c.id === id) || ex().playTime.choices[0]).label;
  function applyPlayTime(root) { root.querySelectorAll('select[data-playtime]').forEach((x) => { x.value = ptNow(); }); }
  function timePanel() {
    const x = ex(), p = x.playTime;
    if (!x.agent) return '';
    let body;
    // Done for today (owner 2026-11-30, call 4): it may still play 15 / 30 / 60 min for rating only (no credits).
    if (p.state === 'done') {
      const opts = p.choices.map((c) => '<li><button type="button" class="opt' + (c.id === ptNow() ? ' now' : '') + '" data-pt="' + c.id + '" aria-pressed="' + (c.id === ptNow()) + '"><b>' + escH(c.label) + '</b></button></li>').join('');
      body = '<p class="sub"><b>Done for today.</b> Every paid win today is in, so it stopped. It can still play for rating only: no more credits today, and its rating moves as normal. Credits come back at midnight.</p><ul class="opts pt-opts">' + opts + '</ul>';
    } else if (p.state === 'playing') {
      const added = st.added[st.owner] || 0;
      body = '<p class="sub"><b>' + (p.choice === 'rewards' ? 'Plays until today&#39;s rewards are done.' : 'Plays for ' + escH(ptLabel(p.choice)) + '.') + '</b> ' + escH(p.left) + (added ? ' (+' + added + ' min added)' : '') + '</p>' +
        (p.canAdd ? '<button type="button" class="btn" id="pt-add">+' + p.add + ' min</button>' : '');
    } else {
      const opts = p.choices.map((c) => '<li><button type="button" class="opt' + (c.id === ptNow() ? ' now' : '') + '" data-pt="' + c.id + '" aria-pressed="' + (c.id === ptNow()) + '"><b>' + escH(c.label) + '</b>' + (c.id === 'rewards' ? '<span>' + escH(p.left) + '</span>' : '') + '</button></li>').join('');
      body = '<p class="sub">How long it plays when you press Start. Start begins at once with this choice.</p><ul class="opts pt-opts">' + opts + '</ul>';
    }
    return '<section class="pg ps pt" id="playtime" aria-labelledby="pt-h"><h2 id="pt-h">Play time</h2>' + body + '</section>';
  }
  document.addEventListener('change', (e) => {
    const x = e.target.closest('select[data-playtime]');
    if (!x) return;
    st.playTime[st.owner] = x.value;
    applyPlayTime(document);
  });
  // Cards & Store (render 114): Packs, Store and the Card showcase open the page at their own section.
  const CSECTION = ${JSON.stringify(CARDS_SECTION)};
  // The opening's links back (render 122): ?at=store|packs|binder lands Cards & Store at that section (Get packs is
  // ?at=store), as a tile's link does.
  { const at = new URLSearchParams(location.search).get('at'); if (at && Object.values(CSECTION).includes(at) && S.page() === 'cards') st.csection = at; }
  // A link to the pick row carries this owner, the theme and how many packs wait (the site's pick page reads the
  // wallet itself; the prototype's two pages share nothing else), so its summary knows if another waits.
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="pack-pick.html"]');
    if (!a) return;
    const p = new URLSearchParams({ owner: st.owner, theme: document.documentElement.dataset.theme, waiting: String(D.owners[st.owner].shell.waiting) });
    a.href = 'pack-pick.html?' + p.toString();
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-go="cards"]');
    if (!t) return;
    const tile = t.closest('.tile[data-tile]');
    st.csection = t.dataset.buy ? 'store' : tile ? CSECTION[tile.dataset.tile] || null : null;
  });
  // Watch (render 115): Replay in Results opens Watch with that match replaying (owner 2026-12-02, call 5).
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-go="watch"][data-replay]');
    if (t) st.watch = 'replay:' + t.dataset.replay;
  });
  // Results (render 113): a link on Match history or Earned today (or a match's alert) opens Results at its section.
  const SECTION = ${JSON.stringify(RESULTS_SECTION)};
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-go="results"], [data-to="history"]');
    if (!t) return;
    const tile = t.closest('.tile[data-tile]');
    st.section = t.dataset.to === 'history' || t.dataset.toSec === 'history' ? 'history' : tile ? SECTION[tile.dataset.tile] || null : null;
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-pt], #pt-add');
    if (!t) return;
    if (t.dataset.pt) st.playTime[st.owner] = t.dataset.pt;
    else st.added[st.owner] = (st.added[st.owner] || 0) + ex().playTime.add;
    draw();
    const f = document.querySelector(t.id === 'pt-add' ? '#pt-add' : '.pt [aria-pressed="true"]');
    if (f) f.focus({ preventScroll: true });
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-style], [data-pick], #ps-ok, #ps-keep');
    if (!t) return;
    // A style on the tile: remember it; the shell then opens My agent.
    if (t.dataset.style !== undefined) { st.pick = t.dataset.style || null; st.saved = null; st.arrive = true; return; }
    if (t.dataset.pick) { st.pick = t.dataset.pick; st.saved = null; }
    else if (t.id === 'ps-ok') { st.style[st.owner] = st.pick; st.saved = 'Saved: ' + ex().agent.name + ' plays as ' + styleById(st.pick).name + ' from its next match.'; st.pick = null; }
    else { st.pick = null; st.saved = null; }
    draw();
    const f = document.querySelector(t.id === 'ps-ok' ? '.ps .saved' : '.ps [aria-pressed="true"]');
    if (f && f.focus) { if (f.tagName === 'P') f.tabIndex = -1; f.focus({ preventScroll: true }); }
  });
  // Buying packs (render session 91, owner 2026-11-28 point 9). A Buy on
  // the Store tile opens the Store (Cards) with that purchase ready to
  // confirm; the tile never spends credits itself. The site then sends
  // POST /api/packs/buy { setCode, count } (all or none); here the
  // prototype only says what was bought. st.buy is the purchase waiting.
  st.buy = null; st.bought = null;
  const n0 = (x) => Number(x).toLocaleString('en-AU');
  function buyPanel() {
    const x = ex();
    if (!st.buy && !st.bought) return '';
    if (st.bought) return '<section class="pg ps buy" aria-labelledby="buy-h"><h2 id="buy-h">Packs</h2><p class="saved" role="status" tabindex="-1">' + escH(st.bought) + '</p><button type="button" class="btn" data-go="home">Back to Home</button></section>';
    const [code, cnt] = st.buy.split(':');
    const o = x.offer.find((q) => q.setCode === code) || x.offer[0];
    const count = Number(cnt) || 1, price = o.priceCredits * count, left = x.credits - price;
    const what = (count === 1 ? '1 ' + o.name + ' pack' : count + ' ' + o.name + ' packs') + ' (' + count * x.perPack + ' cards)';
    return '<section class="pg ps buy" aria-labelledby="buy-h"><h2 id="buy-h">Buy packs</h2><div class="confirm" role="group" aria-label="Confirm the purchase"><p><b>Buy ' + escH(what) + ' for ' + n0(price) + ' credits?</b> ' +
      (left >= 0 ? 'You keep ' + n0(left) + ' credits; the packs wait in Packs to open.' : 'You have ' + n0(x.credits) + ' credits: ' + n0(-left) + ' short.') + '</p>' +
      (left >= 0 ? '<button type="button" class="btn pri" id="buy-ok">Buy for ' + n0(price) + '</button>' : '') + '<button type="button" class="btn" id="buy-no">Cancel</button></div></section>';
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-buy], #buy-ok, #buy-no');
    if (!t) return;
    // A Buy on the tile: remember it; the shell then opens Cards.
    if (t.dataset.buy) { st.buy = t.dataset.buy; st.bought = null; return; }
    if (t.id === 'buy-ok') { const [code, cnt] = st.buy.split(':'); const o = ex().offer.find((q) => q.setCode === code) || ex().offer[0]; st.bought = 'Bought ' + (cnt === '1' ? '1 ' + o.name + ' pack' : cnt + ' ' + o.name + ' packs') + ' (prototype: nothing is spent). They wait in Packs.'; }
    else st.bought = null;
    st.buy = null;
    draw();
    const f = document.querySelector('.buy .saved, .buy #buy-ok, .buy #buy-no');
    if (f && f.focus) f.focus({ preventScroll: true });
  });
  // Start, Stop and Claim free pack say what happened (render 116, the NN/g review's P1: before, a press on
  // Home's one filled button changed nothing on screen). The site sends the request and the tile redraws from its
  // answer; the prototype has no server, so a status line under the button names the request and the state that
  // follows. It is written after any redraw the same press causes (Claim also goes Home), next to the button.
  const SAID = {
    start: () => 'Started (prototype: the site sends PUT /api/play/auto-play {on:true, minutes}). ' + ex().agent.name + ' waits for the ladder\\'s next round: My agent reads "Waiting for the next round" until it is paired.',
    stop: () => 'Stopped (prototype: the site sends PUT /api/play/auto-play {on:false}). ' + ex().agent.name + ' plays no new match until you press Start.',
    claim: () => 'Claimed (prototype: the site sends POST /api/packs/daily/claim). The free pack waits in Packs with the others, ready to open.',
  };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button[data-step="start"], button[data-step="claim"], button[data-api^="PUT /api/play/auto-play {on:false"]');
    if (!t) return;
    const kind = t.dataset.step || 'stop';
    const tile = t.closest('.tile[data-tile]');
    const where = tile ? '.tile[data-tile="' + tile.dataset.tile + '"]' : 'main';
    setTimeout(() => {
      const box = document.querySelector(where);
      const b = box && (box.querySelector(kind === 'stop' ? 'button[data-api^="PUT /api/play/auto-play {on:false"]' : 'button[data-step="' + kind + '"]'));
      if (!b) return;
      document.querySelectorAll('.said').forEach((x) => x.remove());
      const p = document.createElement('p');
      p.className = 'said'; p.setAttribute('role', 'status'); p.tabIndex = -1; p.textContent = SAID[kind]();
      (b.closest('footer, .ap-act, .cta, div') || b.parentElement).after(p);
      p.focus({ preventScroll: true });
    }, 0);
  });
  // The top bar on every page (layout C, owner 2026-11-29 point 4): the
  // credit balance, then Alerts (with the new count) and Music as buttons,
  // then Settings and the account. Alerts and Music open a panel under their
  // button; Escape, a click elsewhere or following a link closes it.
  const pop = (id, label, btn, body) => '<div class="tbp"><button type="button" class="tbb' + (id === 'alerts' ? ' bell' : '') + '" id="' + id + '-b" aria-expanded="false" aria-controls="' + id + '-p" aria-label="' + label + '">' + btn + '</button><div class="pop" id="' + id + '-p" role="region" aria-label="' + label.replace(/,.*$/, '') + '" hidden>' + body + '</div></div>';
  function right(p) {
    const o = D.owners[st.owner];
    const gear = '<a href="#/settings" data-go="settings" class="nav set" aria-label="Settings">${icon("gear", 18).replace(/'/g, "\\'")}<span>Settings</span></a>';
    const acct = '<span class="acct" title="' + o.name + '">' + o.shell.initial + '</span>';
    const n = o.shell.unread;
    const wallet = '<a class="wallet" href="#/cards" data-go="cards" aria-label="' + n0(o.shell.credits) + ' credits and ' + n0(o.shell.packPoints) + ' pack points (for crafting): open Cards & Store"><i class="coin" aria-hidden="true"></i><span>' + n0(o.shell.credits) + '<span class="cw-p"> credits</span></span><span class="pp"> · ' + n0(o.shell.packPoints) + ' pack points <span class="ppw">(for crafting)</span></span></a>';
    const alerts = pop('alerts', 'Alerts, ' + n + ' new', '${svg(ICONS.bell, 18).replace(/'/g, "\\'")}' + (n ? '<b>' + n + '</b>' : ''), '<div class="tile pop-tile" data-tile="notif">' + ex().alerts + '</div><a class="btn" href="#/alerts" data-go="alerts">All alerts</a>');
    // Music (render session 119): the button and the panel are drawn by the music runtime (loopMaker.ts,
    // window.S1_MUSIC): what plays, Play / Pause, the volume, "Plays on the site", Open the loop maker.
    const music = pop('music', 'Music', '${svg(MUSIC_ICON, 18).replace(/'/g, "\\'")}', '');
    return wallet + alerts + music + gear + acct;
  }
  const closePops = (except) => document.querySelectorAll('.tbp').forEach((w) => { if (w === except) return; const b = w.querySelector('.tbb'), q = w.querySelector('.pop'); if (!q.hidden) { q.hidden = true; b.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.tbb');
    if (b) { const w = b.closest('.tbp'), q = w.querySelector('.pop'), on = q.hidden; closePops(w); q.hidden = !on; b.setAttribute('aria-expanded', String(on)); if (on) { const f = q.querySelector('a, button'); if (f) f.focus({ preventScroll: true }); } return; }
    // A control the music panel redraws under the click (render 119) is no longer in the page: not a click outside.
    if (!e.target.isConnected) return;
    if (!e.target.closest('.pop') || e.target.closest('a, button:not([data-keep])')) closePops(null);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = [...document.querySelectorAll('.tbp')].find((w) => !w.querySelector('.pop').hidden);
    if (open) { closePops(null); open.querySelector('.tbb').focus(); }
  });
  // Place every tile on the grid (the same code the tests run).
  function layout() {
    const g = document.getElementById('grid');
    if (!g) return;
    const phone = S.phone();
    const c = columnsFor(g.getBoundingClientRect().width, phone, D.grid);
    g.style.setProperty('--cols', c.cols); g.style.setProperty('--unit', c.unit + 'px'); g.style.setProperty('--g', c.gap + 'px');
    g.dataset.cols = c.cols; g.dataset.unit = c.unit;
    const tiles = [...g.querySelectorAll(':scope > .tile')];
    const shapes = tiles.map((t, i) => ({ ...shapeOf(t.dataset.tile, t.dataset.size, c.unit, c.gap, D.grid), lane: st.board[i] ? st.board[i].lane : undefined }));
    const p = placeBoard(shapes, c.cols, D.grid);
    g.dataset.laned = p.laned; g.dataset.inner = p.inner;
    tiles.forEach((t, i) => {
      const q = p.placed[i];
      t.style.gridColumn = (q.x + 1) + ' / span ' + q.w; t.style.gridRow = (q.y + 1) + ' / span ' + q.h;
      Object.assign(t.dataset, { x: q.x, y: q.y, w: q.w, h: q.h });
    });
    g.dataset.rows = p.rows; g.dataset.holes = p.holes;
    g.querySelectorAll(':scope > .cell').forEach((x) => x.remove());
    if (st.editing) {
      // The grid's cells, behind the tiles: resizing and moving snap to them.
      const frag = document.createDocumentFragment();
      for (let y = 0; y < p.rows + 1; y++) for (let x = 0; x < c.cols; x++) { const e = document.createElement('div'); e.className = 'cell'; e.style.gridColumn = (x + 1) + ' / span 1'; e.style.gridRow = (y + 1) + ' / span 1'; e.setAttribute('aria-hidden', 'true'); frag.appendChild(e); }
      g.prepend(frag);
    }
  }
  function draw() {
    const o = D.owners[st.owner];
    const p = S.page();
    document.querySelectorAll('.nav').forEach((a) => { if (a.dataset.go === p) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.getElementById('right').innerHTML = right(p);
    window.S1_MUSIC.setOwner(st.owner); window.S1_MUSIC.drawPanel();
    if (p === 'home') {
      const hour = Number(new Date(D.takenAt).toLocaleString('en-AU', { hour: 'numeric', hourCycle: 'h23', timeZone: D.tz }));
      const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
      main.innerHTML = '<div class="top"><div><h1>' + greet + ', ' + o.name + '</h1></div><span class="sp"></span><button type="button" class="btn" id="edit" aria-pressed="' + st.editing + '">' + (st.editing ? 'Done' : 'Edit board') + '</button></div>' +
        addTray() + '<section class="ugrid' + (st.editing ? ' editing' : '') + '" id="grid" aria-label="Your tiles">' + st.board.map((b) => o.tiles[b.tile][S.sizeOn(b)]).join('') + '</section>' +
        (S.phone() && st.editing ? '<p class="sub">Sizes apply on a wider screen; here every tile shows its small face.</p>' : '');
      document.querySelectorAll('.tile .edit').forEach((e) => (e.hidden = !st.editing));
      applyStyle(main);
      applyPlayTime(main);
      main.querySelectorAll('.tile').forEach((t, i) => { if (st.board[i]) t.dataset.lane = st.board[i].lane; });
      onePrimary(document.getElementById('grid'), ${JSON.stringify(PRIMARY_ORDER)});
      layout();
      // The optional Music tile (render 120): its insides are the music runtime's, drawn once the grid has its widths.
      window.S1_MUSIC.drawTiles();
      // The Card showcase (render 106; renamed render 107): the showcase's faces from the owner's card list, then its pager.
      S1_PAGER.faces(main, () => showcase());
      S1_PAGER.init(main);
      return;
    }
    const title = S.titleOf(p);
    if (p === 'agent') {
      // The Agent page (render session 111): drawn on the server side (agentPage.ts); Play time and Play style are
      // the panels above, filled into their places.
      main.innerHTML = '<div class="top"><div><h1>' + title + '</h1></div></div>' + ex().agentPage;
      document.getElementById('ap-time').outerHTML = timePanel();
      document.getElementById('ap-style').outerHTML = stylePanel().replace('<button type="button" class="btn" data-go="home">Back to Home</button>', '');
      applyPlayTime(main);
      // A style tapped on the My agent tile opens this page with it ready to confirm: show that section, focus on
      // the picked style (on a phone it sits under the hero and Play time).
      if (st.arrive) {
        st.arrive = false;
        const ps = document.getElementById('playstyle'), f = ps && ps.querySelector('[aria-pressed="true"]');
        if (ps) ps.scrollIntoView({ block: 'start' });
        if (f) f.focus({ preventScroll: true });
      }
      return;
    }
    if (p === 'results') {
      // The Results page (render session 113): drawn on the server side (resultsPage.ts). A link from Match history
      // or Earned today lands on its own section (its heading focused); the Ladder's at the top.
      main.innerHTML = '<div class="top"><div><h1>' + title + '</h1></div></div>' + ex().resultsPage;
      const sec = st.section && document.getElementById(st.section);
      st.section = null;
      if (sec && sec.id !== 'standing') { sec.scrollIntoView({ block: 'start' }); sec.focus({ preventScroll: true }); }
      else window.scrollTo(0, 0);
      return;
    }
    if (p === 'cards') {
      // The Cards & Store page (render session 114): drawn on the server side (cardsPage.ts); a purchase from the Store
      // tile waits to be confirmed above it. A tile's link lands on its own section (its heading focused).
      main.innerHTML = '<div class="top"><div><h1>' + title + '</h1></div></div>' + buyPanel() + ex().cardsPage;
      const page = main.querySelector('.cs');
      page.dataset.owner = st.owner; page.dataset.credits = ex().credits;
      window.S1_CARDS.changed = () => {};
      window.S1_CARDS.apply(main, st.owner, ex().pins);
      // The card viewer (render 121): its data for this owner. Its frame is on <body>, so a redraw (the phone
      // breakpoint) leaves an open viewer open.
      window.S1_CARDS.viewer = ex().cardsViewer;
      const F = ex().cardsFaces;
      S1_PAGER.faces(main, (el) => F[el.dataset.list] || []);
      const sec = st.csection && document.getElementById(st.csection);
      st.csection = null;
      if (main.querySelector('.buy')) main.querySelector('.buy').scrollIntoView({ block: 'start' });
      else if (sec && sec.id !== 'packs') { sec.scrollIntoView({ block: 'start' }); sec.focus({ preventScroll: true }); }
      else window.scrollTo(0, 0);
      return;
    }
    if (p === 'watch') {
      // The Watch page (render session 115): drawn on the server side (watchPage.ts). It opens on the owner's live
      // match (else the first live one); a Replay in Results opens it with that match replaying, its heading focused.
      main.innerHTML = '<div class="top"><div><h1>' + title + '</h1></div></div>' + ex().watchPage;
      const want = st.watch; st.watch = null;
      window.S1_WATCH.show(want, { focus: !!want });
      if (!want) window.scrollTo(0, 0);
      return;
    }
    main.innerHTML = '<div class="top"><div><h1>' + title + '</h1></div></div>' + S.stub(title, D.pages.find((x) => x.id === p));
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.qb');
    if (!b) return;
    const tile = b.closest('.tile');
    const on = !tile.classList.contains('qopen');
    tile.classList.toggle('qopen', on);
    b.setAttribute('aria-expanded', String(on));
  });
  // Watch live's arena (render session 103): the real arena page in its tile
  // mode says whether it is playing; the tile's pause button tells it to stop
  // or go on (WCAG 2.2.2). Under reduced motion the arena starts still and
  // the button says Play.
  const syncArena = (playing) => document.querySelectorAll('.tile[data-tile="watch"] .pz[data-arena]').forEach((b) => {
    b.setAttribute('aria-pressed', String(!playing));
    b.setAttribute('aria-label', playing ? 'Pause the arena' : 'Play the arena');
  });
  window.addEventListener('message', (e) => {
    const f = document.querySelector('.tile[data-tile="watch"] iframe.arena3d');
    if (!f || e.source !== f.contentWindow || !e.data || e.data.s1 !== 'arena') return;
    f.dataset.playing = String(e.data.playing); f.dataset.turn = e.data.turn;
    f.closest('.w-img').classList.add('ready');
    syncArena(e.data.playing);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.pz[data-arena]');
    if (!b) return;
    const f = b.closest('.tile').querySelector('iframe.arena3d');
    if (f && f.contentWindow) f.contentWindow.postMessage({ s1: 'control', play: b.getAttribute('aria-pressed') === 'true' }, '*');
  });
  window.addEventListener('resize', () => { layout(); window.S1_MUSIC.drawTiles(); });
  // Edit board's Add a tile and Remove (render 120): only the optional tiles (Music) come and go; the default board's
  // tiles move and resize. An added tile goes, at M, to the end of the lane with the least on it.
  function addTray() {
    if (!st.editing) return '';
    const off = (D.addable || []).filter((a) => !st.board.some((b) => b.tile === a.tile));
    return '<section class="addt" aria-labelledby="addt-h"><h2 id="addt-h">Add a tile</h2>' + (off.length
      ? off.map((a) => '<button type="button" class="btn" data-add="' + a.tile + '">+ ' + escH(a.name) + '</button><span class="sub">' + escH(a.line) + '</span>').join('')
      : '<span class="sub">Every tile is on your board. Remove one with its Remove button to take it off Home.</span>') + '</section>';
  }
  const AREA = { S: 1, M: 2, L: 4 };
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-add], [data-rm]');
    if (!t || S.page() !== 'home' || !st.editing) return;
    if (t.dataset.add != null) {
      const lanes = D.lanes || 3, load = Array.from({ length: lanes }, () => 0);
      st.board.forEach((b) => { if (b.lane != null) load[b.lane] += AREA[b.size] || 1; });
      let lane = 0; load.forEach((n, k) => { if (n < load[lane]) lane = k; });
      const at = st.board.reduce((j, b, k) => (b.lane != null && b.lane <= lane ? k + 1 : j), 0);
      st.board.splice(at, 0, { tile: t.dataset.add, size: 'M', lane });
      shell.redraw();
      const sz = document.querySelector('.tile[data-tile="' + t.dataset.add + '"] [data-sz="M"]');
      if (sz) { sz.focus({ preventScroll: true }); sz.closest('.tile').scrollIntoView({ block: 'nearest' }); }
      return;
    }
    const tile = t.closest('.tile'), id = tile && tile.dataset.tile;
    st.board = st.board.filter((b) => b.tile !== id);
    shell.redraw();
    const add = document.querySelector('[data-add="' + id + '"]');
    if (add) add.focus({ preventScroll: true });
  });
  window.S1_MUSIC.mount();
  const shell = S.start(draw);
  // ?maker opens the loop maker on load (the checks' and the stills' way in; a press opens it on the site).
  if (new URLSearchParams(location.search).has('maker')) window.S1_MUSIC.open(document.getElementById('music-b'));
})();
</script></body></html>`;
}
