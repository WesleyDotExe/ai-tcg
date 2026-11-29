# Season 1 Home: the tile sheet (design only)

Render session 101. The owner's 2026-11-29 entry "every tile gets serious thought", step (b): every board tile of
layout C drawn at S, M and L, light and dark, from the entry's proposals, for the owner to mark up. The owner approved it
on 2026-11-29; step (c) builds the approved tiles into the Home two or three at a time, **from this sheet's own
builders** (`ladderBody`, `watchBody`, ...), so the two cannot drift. Built so far (render 103): **Watch live** (L at
2x2, the real 3D arena playing in it, with a pause button; M the arena portrait; S the still with the scoreboard) and
**the Ladder** (S without the tier ladder); render 104: **Match history** (`historyBody`; M five chips, one row) and
**Earned today** (`dailyBody`; S the next win's pay inside the ring); render 105: **My agent** (`agentBody`; S puts the
portrait beside the name so the play style's name fits a 191 px unit; play time and the deck moved to Agent). The rest
are still render 100's tiles on the Home.

Open `output/tile-sheet.html` (Light / Dark at the top; `?theme=dark`). Each tile has its own section: one job, the
hero, what moves off the tile, then S, M and L for **Nova** (weeks in) and **Wren** (just signed up), on the 1440 px
grid (unit 218 px). The last section draws Watch live's four placements as whole boards. Stills of every section in
both themes: `progress/render/evidence/season1-tile-sheet-s101/`.

## The rules the sheet keeps

1. **One job, one hero** (owner point 1). Each tile's facts support its picture. What doesn't serve the job moves to
   the page behind the arrow, named under the tile, never dropped silently.
2. **The showcase rule** (owner point 2). Your agent's cards shows 1 card at S, 3 at M and 5 at L, every card 110 px
   wide at all three (`cardW(unit)`: S's box holds one card's height, so M's three and L's two rows of three fit the
   same size). More cards page through. The Store's packs follow it too: one pack size at S, M and L.
3. **Moving by itself** (owner point 3, WCAG 2.2.2). A row that pages by itself waits 4 s a page, stops while
   hovered, focused or touched, has a pause button, and never moves under reduced motion (a page change is instant
   there). Its controls sit in the gutter beside the cards, never over them. Nothing else on the sheet moves: the
   agent's "Live" ring is still, so it needs no pause.

## The tiles

| Tile | One job | The hero | What moves off the tile |
|---|---|---|---|
| My agent | Is my agent playing, and how do I steer it? | The agent's portrait (its own pixel mark, `avatarSvg`) in a ring that is its state: red with "Live" while it plays, green when ready, amber when it stopped for a reason. L: the six play styles as six small cards with an icon each, the current one checked. | Play time and the deck, to Agent. |
| Card showcase ("Your agent's cards" until render 107) | Which of my cards am I showing off? | The showcase, drawn with Season 0's own card faces (`card-face.js`): the owner's pins first (up to six), then the best finishes; 1 / 3 / 6 (render 107, owner 2026-11-30: L's sixth slot is a sixth card, no set ring); the header the total cards owned. | Rare finds and cards by faction, to the binder. |
| Ladder | Where does my agent stand? | The tier ladder, Bronze to Mythic, each band as tall as its span of rating, the agent on it. M runs it across the tile. L names the agents near it on the rail itself (labels spread so none overlap). A new player sees "You start here · 1,500" on the rail. | The 30-day rating chart and the form chips, to Results. |
| Match history | How did the last match go? | The last result as a banner in its colour (Won green, Lost red), both agents' portraits facing; the matches before as a strip of W / L chips. | The per-match rows, to Results. |
| Watch live | What is on right now? | The arena itself: stills of the real Season 1 3D arena in its tile mode (`ci/arena-stills.mjs`, a captured replay, so its names are that replay's). | Also live and the play-by-play, to Watch (the tile keeps a count of the other matches). |
| Earned today | What has my agent earned today, and what's next? | A ring made of the day's pay: one arc per paid win (30, then 10 three times, then 5 six times: 90), filled as it wins, the next arc glowing. The free pack is claimed here. | The step list (the ring is the steps). |
| Store | What can I buy? | The pack art large with its price: Season 1's Crest wrapper. L: the featured pack on top and a shelf of the other ways to buy under it, every pack one size, three a page. | Nothing new (owner 2026-11-28 already made the packs the hero). |
| Packs | Do I have packs to open? | The stack of sealed packs with the count on it; Open a pack goes to the pick row. L adds the two guarantees as meters. | Last pulls, to the binder and the opening's summary. |

## Watch live: where it goes (render 100, call 1)

The four boards at 1440 px, measured (`placements.txt`; `test/tileSheet.test.ts` holds the numbers):

| Board | Columns (rows) | Empty inside a column | Empty under the shorter columns |
|---|---|---|---|
| 1. L in the middle, the arena 9:16 (2x4 once its lists move to Watch; the built tile is 2x5) | 4 / 6 / 4 | 0 | 8 cells |
| 2. M in the middle (1x2) | 4 / 4 / 4 | 2 cells (a 1x2 hole beside it) | 0 |
| 3. L in the left column | 8 / 2 / 4 | 0 | 20 cells |
| **4. Recommended: L at 2x2 in the middle, the arena landscape** | **4 / 4 / 4** | **0** | **0** |

Why 4: the arena stills show that at 9:16 across two units (420 x 746 px) the board itself fills about the middle
half of the frame and the rest is night above and below; at 2x2, the arena across the same width (420 x 360 px) shows
the same board with its cards drawn at the same size. The 3D arena already fits its camera to its box. So the 2x2
tile loses no card size, the columns end level, and the arena stops outweighing the loop's first step. The full
9:16 arena stays one tap away (Full screen, and the Watch page).

## Build and check

    node render/season1/ci/arena-stills.mjs          # once: the real arena's stills (mockup/data/arena-stills/)
    npx tsx season1/mockup/buildTileSheet.ts         # (in render/) -> season1/output/tile-sheet.html (+ tile-sheet/)
    npx vitest run season1/test/tileSheet.test.ts    # (in render/) the rules above
    node render/season1/ci/tile-sheet-check.mjs      # headless Chromium -> progress/render/evidence/season1-tile-sheet-s101/

The browser check measures: every tile's content inside its box in both themes (80 tiles with the boards), the
showcase's 1 / 3 / 5 and its one card width, the Store's one pack size, the pager paging after its dwell and not
while hovered or paused, reduced motion, each board's column heights against the printed numbers, no page errors,
no outside requests, no sideways page scroll on a phone. Not measured on the sheet: text contrast from the pixels
(the design review runs on each tile when it is built, step (c)).

## Built into the Home (render 106)

Your agent's cards is built from `collectionBody` (the showcase on the shared pager, `PAGER_JS`). One change from the sheet: the card is `(unit - 76) / 1.4` wide (101 px at 1440, the sheet drew 110), so S holds a whole card under its two-line name (render 106, call 1).

**Render 107 (owner 2026-11-30):** the tile is "Card showcase" and shows 1 / 3 / 6 at S / M / L; the header holds the total cards owned ("49 cards"); an owner pins up to six cards, shown first. The 1 / 3 / 5 above is the sheet as approved on 2026-11-29.
