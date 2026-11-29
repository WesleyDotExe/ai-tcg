# Render session 100: the Season 1 Home rearranged to layout C, and the design review on it (Part A)

The owner's 2026-11-29 entries: the Home follows the player's loop (layout C, with the owner's edits, items 1-8), then
"run the design review on the result; improvements beyond this list come back as calls with stills, not silent
changes". This session built the list and ran the checklist's Part A on the result (Part B is the checkpoint's).

**Screens:** Nova (weeks in) and Wren (just signed up), the recommended board, light and dark, 1440 px and a 390 px
phone; plus Nova's board with every tile at S, M and L (light, 1440 px). Each with a screenshot, a squint still and a
greyscale still: `before/` (main at e4233ab, the render 99 Home) and `after/` (this branch). The numbers are
`render/season1/ci/design-review.mjs`'s, in `before/review-data.txt` and `after/review-data.txt`.

## What the owner's list asked, and where it is

| # | Owner's decision | Built | Evidence |
|---|---|---|---|
| 1 | Three columns in loop order, two units each: left My agent, Your agent's cards; middle Ladder, Match history, Watch live; right Earned today, Store, Packs. The mockup's placement at 1440 px | `homeGrid.ts` `placeBoard` (each tile stacks in its column, packed as the board always was); `homePage.ts` `GRID_RECOMMENDED` with each tile's lane. Below three columns' room (4 columns, a phone) the columns run on in the same order as one board | `test/homeGrid.test.ts` "places layout C" (each tile's x, y, w, h at 1440 and 1280 px); grid check "three columns in loop order, each tile in its own, no gap inside a column" (`season1-home-grid-s100/check.txt`); stills `after/*-1440-*.jpg` |
| 2 | No lane header strips, no step numbers, no tile icons | No headers or numbers were added; the tile icon is gone from every header | grid check "no tile icons, no kicker, every label in sentence case" |
| 3 | The menu: Home · Agent · Results · Cards & Store · Watch | `PLACES_C`; every tile's arrow on it (Ladder, Match history and Earned today open Results; Packs, Store and Your agent's cards open Cards & Store) | grid check "the top bar: Home · Agent · Results · Cards & Store · Watch, then Settings", "every tile's arrow opens its page" |
| 4 | Alerts and Music leave the board for the top bar, beside the credit balance (which moves there too) | The top bar on every page: the balance (a link to Cards & Store), Alerts (bell, new count; a panel of the five newest alerts as links, and All alerts), Music (a panel: waiting on the music spec), Settings, the account. The Store tile no longer draws the balance (the spec's `credits` fact has the top bar as its one home) | grid check: the balance, the count, both panels (open, focus inside, Escape returns focus, a click elsewhere closes); `nova-alerts-open.jpg`; `test/homeSpec.test.ts` |
| 5 | Daily rewards becomes "Earned today"; Collection becomes "Your agent's cards" (the agent builds its own deck from these, new cards join from its next match) | Both renamed in the spec. L says the line under the count; S and M have no room for it (measured: at M it pushed the rare finds under the button), so their "?" question carries it: "Which cards can my agent build its deck from, and what's new?" | `test/collectionDailyTiles.test.ts`; `season1-collection-tile-s100/check.txt` 46 PASS |
| 6 | The one filled button follows the loop: start the agent, then claim the free pack, then open packs, then tune the agent. Packs says "New cards go straight to your agent" | `ONE_PRIMARY_JS` ranks by loop step (`data-step`): start, claim, open, tune; a filled button that is no loop step (Watch's, Match history's "Start your agent", "Open packs" on the cards) is plained. Tune is a new button on My agent while it plays, drawn hidden and shown only when nothing earlier waits. Packs M and L say the line (S's question: "Do I have packs to open for my agent?") | `test/designReview.test.ts` (each step's order, Tune hidden and shown); grid check "one filled button, the loop's first waiting step: daily:Claim free pack" (Nova), Wren's is Start |
| 7 | Render 99's call 4: cut the "// HOME" kicker. Call 5: labels in sentence case | No kicker on any page; `.lab` and "Current" keep the words as written (no CSS capitals, no tracking) | `after/review-data.txt`: longest uppercase run 0 (was 10-21) |
| 8 | Rearrange first, Watch live on the 3D arena after; run the design review | Watch live is untouched; this review | this file |

## Summary: before → after

| | before (render 99's Home) | after (layout C) |
|---|---|---|
| Columns | none: dense packing, 4 rows at 1440 | three, in loop order; 7 rows at 1440 (the middle column is Watch live L's 5 units) |
| Tiles on the board | 9 (with Notifications) | 8 (Alerts and Music in the top bar) |
| Menu | Home · My agent · Watch · Cards · Ladder | Home · Agent · Results · Cards & Store · Watch |
| Credit balance on Home | Store tile only | top bar, every page |
| Filled primary buttons | 1 (by tile order) | 1 (by loop step) |
| Longest uppercase run (characters) | 10-21 | **0** |
| Text under 12 px (share of characters, 1440) | 18-30% | 17% |
| Weights / families | 2 / 1 | 2 / 1 |
| Lowest text contrast (pixels) | 4.53:1 | 4.75:1 |
| Every tile fits its box (grid check) | 166 of 166 renders | **128 of 128** (fewer: Notifications and Music left the board) |
| Grid check | 177 PASS | 182 PASS, 0 FAIL |

## Part A: the check table (after)

| # | Check | Result | Evidence / note |
|---|---|---|---|
| 1 | Grouping by space | pass | Each column reads as one group in `after/*-squint.jpg`; tiles keep their 16 px gap |
| 2 | Hierarchy (squint) | **pass, with a call** | The eye lands on Watch live's dark arena first (the largest dark mass, mid-page), then the one filled button (Start / Claim free pack). The loop's first step is the agent; the arena outweighs it. Call C1 |
| 3 | No styling without meaning | pass | Tile icons removed (they repeated the name); no lane strips |
| 4 | Consistency | pass | The top bar's balance and two buttons carry the secondary buttons' outline (`inset 0 0 0 1.5px var(--edge)`); the arrows and buttons now name the menu's pages (Open Results, Earnings in Results) |
| 5 | Look-alikes behave alike | pass | The balance is a link to Cards & Store; Alerts and Music are buttons with `aria-expanded` |
| 6 | Purposeful colour; one primary | pass | One filled button per screen in every screen measured (`primaries 1` on all 11) |
| 7 | Non-text contrast | **confirm from source** | The tiles' secondary edges read 3.55-3.77:1 (median) light, 6.3-6.7:1 dark, as before. The top bar's three pills read 1.9-2.5:1 from the pixels with the very same outline and fill as the tile buttons (computed styles identical); the measure samples a 1.5 px edge on a fully round 36 px pill at fractional x and 1x. Not claimed as a pass: listed in the debt for a 2x measure. Stop on a phone 2.87-2.97 (as on main) |
| 8 | Text contrast | pass | 4.75:1 lowest (pixels). Ladder's W / L chips now held against their own fill from source (7.6:1); the pixel mean had read the glass in their rounded corners (3.8:1) |
| 9 | Not colour alone | pass | The Alerts count is a number; status pills keep their words |
| 10 | One family | pass | 1 |
| 11 | Readable size (16 px body) | **fail (known, owner call C3 of render 99, not decided)** | 72-83% of characters under 14 px |
| 12 | Uppercase sparingly | pass | longest run 0 (render 99's call 5 applied) |
| 13 | Two weights | pass | 400 and 700 |
| 14 | No pure black | pass | 0 |
| 15 | Left-aligned | pass | |
| 16 | Line height | pass | prose 1.45; the new deck line 1.3 (one 12 px line pair in a full box) |

No blocker or major found that this session could fix without changing an owner decision; the two that would are the
calls below.

## Calls for the owner (with stills; nothing here was changed silently)

- **C1. Watch live L in the middle column outweighs the loop's first step and makes the middle column 7 rows to the
  sides' 4** (`after/wren-1440-light.jpg`, `-squint.jpg`): the space under the outer columns is empty from row 5 down,
  1,154 px of arena at 1440. The owner's list names Watch live with the agent's column; the mockup's placement puts it
  in the middle. Built as placed. Options: (a) as built; (b) Watch live M (1 x 2 units, the arena smaller) so the
  middle column ends with the others; (c) Watch live in the left column under the cards, as the list says. Recommended:
  (a) until the tile sheet (next session) draws Watch live; the sheet can show (b) and (c) side by side.
- **C2. Tune is a new button**: the loop's last step needs something to fill, and My agent's own action while it plays
  is Stop. Built as a second button on My agent ("Tune", opening Agent), shown only when no earlier step waits.
  Alternative: no filled button at all once the agent plays and nothing waits.
- **C3. Store S without the balance** (`fill.txt`: Store S's largest empty band 51%, OPEN): with the balance in the top
  bar, Store S is "Enough for 4 packs" and a button. The tile sheet's Store proposal (the pack art large with its price)
  would fill it.
- **C4. On a phone the balance shows the number with the coin** ("449"; the word "credits" is in its accessible name),
  so five places, the balance, Alerts, Music, Settings and the account fit at 390 px. Alternative: drop Music from the
  phone bar (it is waiting on its spec anyway).
- **C5. Your agent's cards and Packs say their new lines at L (cards) and M/L (packs) only;** S (and M for the cards)
  carry them in the "?" question. Measured: the lines ran the S and M tiles 11-50 px past their boxes at a 191 px unit.

## Fixed in this pass

- The hidden Tune button showed (`.btn`'s `display` beat `[hidden]`): `.tile footer .btn[hidden] { display: none }`.
- The phone's top bar ran Watch, Settings and the account off screen: the brand's "SEASON 1" off under 1,180 px, the
  balance's word in its accessible name only, the place names wrapping ("Cards & Store" on two lines).
- Your agent's cards L ran 12-17 px past its box at a 191 px unit with the new line: the line at 12 px, the body's rows
  4 px closer. S kept to its box with the two-line name by a smaller ring (40 px).
- Two measures made honest: `ci/contrast.mjs` holds text with an opaque fill of its own against that fill;
  `ci/design-review.mjs` counts only visible primaries and reads a round control's side edges as well as its top.
