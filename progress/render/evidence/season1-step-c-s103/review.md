# Render session 103: step (c), Watch live and the Ladder from the tile sheet, with the design review's Part A

The owner's 2026-11-29 entries: the tile sheet approved (all five calls as recommended, Ladder S without the tier
ladder); "next session: step (c), building the approved tile sheet into the Home two or three tiles at a time,
starting with Watch live at L 2x2 in the middle (the arena landscape) and the Ladder (S without the tier ladder),
each with the design review". The review's Part A (`progress/render/design-review.md`) was run on the Home before
(`before/`, main's page at 0779827) and after (`after/`) the two tiles were built; the same eleven screens each time
(Nova and Wren, the recommended board, light and dark, 1440 px and a phone; Nova all-S / all-M / all-L).

## What was built

- **Watch live** (`render/season1/src/homePage.ts`, `tileSheet.ts` `watchBody`): L is the grid's own 2x2 (was 2x5),
  in the middle column under Ladder and Match history, so the three columns end level at 4 / 4 / 4 rows with nothing
  empty. Its hero is **the real Season 1 arena**, not a drawing: the arena page (`output/arena-cortex-vs-aegis-sig-seed2.html`)
  in its tile mode, in an iframe, landscape across the tile's width; its still under it while it loads. M is the
  arena portrait in its 1x2 box. S is the still with the featured match's names, health and turn over it, and Watch.
  L keeps a count of the other live matches ("1 more match live"); the list and the play-by-play are on Watch.
- **The arena's pause** (WCAG 2.2.2: it moves by itself for more than 5 s): a round button beside Full screen. The
  arena tells the Home whether it is playing (a message from the frame), the button says Pause or Play to match, and
  a press tells the arena to stop or go on. Under reduced motion the arena starts still on a beat from the match's
  middle and the button offers Play. An embedded arena loops after its result holds for 6 s (`src/arenaClient.ts`).
- **The Ladder** (`tileSheet.ts` `ladderBody`): S the rating, the tier, "#1 of 2 ranked" and "26 points to Diamond"
  with no tier ladder (owner point 6; in placement "Placement", "3 of 5 matches", "2 more to place"); M the tier ladder
  across the tile with the agent on it; L the ladder down the left with the agents near it named, Next, This week and
  Open Results (in placement: how placement works). The ladder SVG now scales with its box (the sheet drew it at the
  1440 px unit only).
- **What left the tiles goes to the page behind the arrow** (the sheet's call 2): the rating chart, the form, the
  streak, the standings, the decks and the ± to Results, the play-by-play to Watch: `homeSpec.ts` `PAGE_FACTS`, tested
  so nothing is dropped silently.

## Measured (review-data.txt, before -> after)

| Screen | Weights | Families | Text under 12 px | Controls under 3:1 | Text, lowest | Filled primaries |
|---|---|---|---|---|---|---|
| Nova 1440 light | 2 -> 2 | 1 -> 1 | 17% -> 22% | 0 -> 0 | 5.02 -> 4.83 | 1 -> 1 |
| Nova phone light | 2 -> 2 | 1 -> 1 | 17% -> 18% | 0 -> 0 | 4.75 -> 4.81 | 1 -> 1 |
| Nova 1440 dark | 2 -> 2 | 1 -> 1 | 17% -> 22% | 0 -> 0 | 4.75 -> 4.75 | 1 -> 1 |
| Wren 1440 light | 2 -> 2 | 1 -> 1 | 17% -> 23% | 0 -> 0 | 5.02 -> 5.20 | 1 -> 1 |
| Wren 1440 dark | 2 -> 2 | 1 -> 1 | 17% -> 23% | 0 -> 0 | 4.81 -> 4.81 | 1 -> 1 |
| Nova all-S | 2 -> 2 | 1 -> 1 | 10% -> 7% | 0 -> 0 | 5.02 -> 4.83 | 1 -> 1 |

(The arena's own lettering inside its frame is the arena's, as the checklist allows, and is not in these counts.)

## The checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Grouping by space | pass | Each tile reads as one group in the squint still; the Ladder's band and its numbers sit together. |
| 2 | Hierarchy | pass | Squint: the arena is the heaviest mass on the board, as the sheet intends for Watch live's hero, at 2x2 now (was 2x5); the Ladder's tier band and its 1,774 read first in their tile. |
| 3 | No styling without meaning | pass | The tier colours are the tiers; the arena's night is the arena. |
| 4 | Consistency | pass (fixed) | Watch S's filled "Watch" broke the board's one-filled-button loop rule (render 99/100): now an ordinary button, as before. |
| 5 | Look-alikes behave alike | pass | The pause button is a real button (Tab, Enter, Space); the ladder's bands are a picture with a label, not buttons. |
| 6 | Purposeful colour | pass | One filled primary on every screen (the loop's step). |
| 7 | Non-text contrast | pass | 0 controls under 3:1 on all eleven screens; the pause button's edge is the secondary buttons' edge. |
| 8 | Text contrast | pass (fixed) | 4.75:1 lowest. Fixed: Watch S's health numbers were muted grey on the arena (2.5-2.8:1): white on a dark backing behind each scoreboard line. The ladder's labels first read 4.0-4.1:1 in dark: the measure's (SVG text paints with `fill`, so it stayed in the "no text" shot); `ci/contrast.mjs` now hides and reads `fill`. |
| 9 | Not colour alone | pass | Every tier band carries its name; the agent's marker carries "You"; Live carries the word. |
| 10 | One family | pass | 1. |
| 11 | Readable size | minor | Under 12 px rose from 17% to 22-23% at 1440 px: mostly because the two tiles lost their chart, lists and play-by-play (less text overall), and the ladder's tier names are 11 px. Secondary labels on a picture; listed as a minor. |
| 12 | Uppercase sparingly | pass | 0 uppercase runs. |
| 13 | Two weights | pass | 2. |
| 14 | No pure black | pass | 0. |
| 15 | Left-aligned | pass | No centred text over one line. |
| 16 | Line height | pass | Multi-line body text 1.30-1.45, as before. |

## Fixed in this pass (found by the review and the checks)

- Watch S's health numbers 2.5-2.8:1 -> white on a dark backing (a real failure: the Home's `small` rule had
  muted them).
- Watch S's filled "Watch" -> an ordinary button (one filled button on the board).
- The sheet's global `.rt` rule (the Ladder's rating) also grew Match history's own `.rt` (its rating change): Match
  history M ran 4 px past its box at 1280 px. Scoped to the Ladder.
- Ladder M at 1280 px ran 8 px past its box: the horizontal ladder now takes the height left. Ladder L for a new
  player at 1280 px ran 4 px sideways: its button may wrap.
- The arena at a narrow tile (M, and every phone) ran its zone captions past both edges and the turn line past the
  frame (the sheet's own M still showed it): under 300 px the captions go, and the turn line keeps to the frame with
  an ellipsis (`src/arenaPage.ts`).

## Minors (to `progress/render/quality-debt.md`)

- The ladder's tier names are 11 px, the neighbours' names on L 11.5 px.
- On a phone the arena's near hand is cut at both edges of the 1x2 frame (its fan is wider than the frame).

## Not assessed

- A real hand on a real phone: the arena embed was driven in headless Chromium only.
- The arena's names are the captured replay's, the S scoreboard's the live match's (the owner API has no stream yet):
  asked at the render checkpoint.
