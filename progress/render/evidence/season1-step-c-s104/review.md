# Render session 104: step (c) continues, Match history and Earned today from the tile sheet, with the design review's Part A

The owner's 2026-11-29 plan, step (c): the approved tile sheet built into the Home two or three tiles at a time,
each with the design review. Render 103 built Watch live and the Ladder; this session builds **Match history** and
**Earned today**. Part A (`progress/render/design-review.md`) was run on the Home before (`before/`, main's page at
11f6ca1) and after (`after/`); the same eleven screens each time (Nova and Wren, the recommended board, light and
dark, 1440 px and a phone; Nova all-S / all-M / all-L). My agent, the third tile the plan named, is left for the next
session: it carries the most behaviour (thirteen states, the play-style choices, play time and +15 min) and moving
play time and the deck to Agent is its own slice.

## What was built

- **Match history** (`render/season1/src/tileSheet.ts` `historyBody`, in the Home's frame by `src/homePage.ts`): one
  job, how did the last match go. The hero is the last result as a banner in its colour (Won green, Lost red, a
  cancel or an opponent leaving grey, a draw violet), both agents' portraits facing at M and L. S: the result, the
  opponent, the rating change and when, and Open the last match. M: the banner with what it paid, and beside it the
  matches before it as W / L chips (five, one row) with their tally; All matches. L: the banner large with both
  names, the pay, the rating and the turns; up to twenty chips; All matches, and Replay only when the last match's
  replay was kept. A new player: a dashed banner ("No match yet. Start your agent: its first match lands here."), an
  empty strip, Start your agent (an ordinary button: it is not a loop step), and at L what a match pays (the economy
  rule: a win most, a loss a little, a cancel or abandon nothing). The chips are drawn from the same API list as the
  banner, so they never disagree; the tally keeps what paid nothing apart ("2 W · 1 L · 3 other"), so a cancel is
  never counted a loss.
- **Earned today** (`tileSheet.ts` `dailyBody`): one job, what has my agent earned today and what's next. The hero is
  the ring of the day's pay: one arc per paid win (30, then 10 three times, then 5 six times: 90), its length that
  win's pay, the earned arcs filled, the next one lit (still: it never pulses), the day's credits in the middle. S:
  the ring with "next +5" inside it and Claim free pack (or "Free pack claimed"). M: the ring, Next win, Free pack
  and Claim. L: those, Resets at midnight Sydney, then today's results (each paid win's time and pay, the unpaid wins
  as one line, the losses as one) and what a loss pays ("Losses pay nothing more today" once ten are paid). The ring
  is one image with the whole day in words for a screen reader. **Claim free pack is still the loop's claim step**:
  the one filled button on the board (the one-primary script now also reads the sheet tiles' buttons).
- **What left the tiles goes to Results** (`homeSpec.ts` `PAGE_FACTS`): Match history's per-match rows
  (`recentMatches`) and Earned today's step list (`winSchedule`: the ring is drawn from it). One new fact,
  `matchStrip` (the chips). Nothing dropped silently; the spec test lists them.
- **Old CSS removed:** 76 lines of the old Match history and Daily rewards tiles out of `GRID_CSS`; the shared
  Collection and Notifications rules kept (checked: their states sheets pass).

## Measured (review-data.txt, before -> after)

| Screen | Weights | Families | Text under 12 px | Controls under 3:1 | Text, lowest | Filled primaries |
|---|---|---|---|---|---|---|
| Nova 1440 light | 2 -> 2 | 1 -> 1 | 22% -> 20% | 0 -> 0 | 4.83 -> 4.83 | 1 -> 1 |
| Nova phone light | 2 -> 2 | 1 -> 1 | 18% -> 14% | 0 -> 0 | 4.81 -> 4.81 | 1 -> 1 |
| Nova 1440 dark | 2 -> 2 | 1 -> 1 | 22% -> 20% | 0 -> 0 | 4.75 -> 4.75 | 1 -> 1 |
| Nova phone dark | 2 -> 2 | 1 -> 1 | 18% -> 14% | 0 -> 0 | 6.87 -> 6.32 | 1 -> 1 |
| Wren 1440 light | 2 -> 2 | 1 -> 1 | 23% -> 22% | 0 -> 0 | 5.20 -> 5.20 | 1 -> 1 |
| Wren phone light | 2 -> 2 | 1 -> 1 | 21% -> 16% | 0 -> 0 | 5.55 -> 5.63 | 1 -> 1 |
| Wren 1440 dark | 2 -> 2 | 1 -> 1 | 23% -> 22% | 0 -> 0 | 4.81 -> 4.81 | 1 -> 1 |
| Nova all-S | 2 -> 2 | 1 -> 1 | 7% -> 4% | 0 -> 0 | 4.83 -> 4.83 | 1 -> 1 |
| Nova all-M | 2 -> 2 | 1 -> 1 | 13% -> 8% | 0 -> 0 | 4.83 -> 4.83 | 1 -> 1 |
| Nova all-L | 2 -> 2 | 1 -> 1 | 22% -> 21% | 0 -> 0 | 4.96 -> 4.96 | 1 -> 1 |

The share of small text fell (the old tiles' 11.5 px step chips and row columns are gone). Lowest text contrast held
on every screen at 4.5:1 or more.

## Found and fixed during the review (the first "after" run)

- **The banner's small lines read 1.0:1 in light** (3.1:1 in dark): the Home's `.tile.sheet small` (muted grey)
  outranked the sheet's `.banner small` (white) on equal specificity, later in the sheet. Scoped the banner's rule
  (`.tile .tb .banner small`); now white on the banner, measured from the pixels.
- **No filled primary on Nova's board** (was 1): the loop's Claim free pack was in the tile's own `.foot`, and the
  one-primary script, the grid check and this review read only `footer`. All three read both now; the grid check's
  "one filled button: daily:Claim free pack" passes.
- **Match history M ran 10 px past a 191 px unit** (1280 px) once the tally wrapped ("1 W · 1 L · 3 other"): M keeps
  one row of five chips (the sheet drew two).
- **A new player's Match history M clipped its line** (the banner shrank under the empty strip): M is now the played
  tile's two columns (the banner left, the empty strip and Start beside it); 14 px over at 191 px before, inside now.
- **Two new empty bands over 40%** (a new player's Match history L, Earned today L at 1024 px): the banner grows, the
  day's column is centred; fill.txt back to main's two (Store S, already open).

## Part A, the checklist, on the two tiles

- One job, one hero: yes, the banner and the ring; each size adds detail, never a second hero.
- Hierarchy in greyscale and squint (`after/*-grey.jpg`, `*-squint.jpg`): the banner and the ring are the first
  things read in the middle and right columns at every size.
- Type: one family, two weights; the smallest text on the two tiles is the ring's 11.5 px "of 90" / "next +5" at S
  (a label inside the picture, as the ladder's tier names).
- Colour is never the only signal: the banner says Won / Lost / Cancelled in words; the chips carry W / L / D / C / A
  letters and a title; the ring's filled arcs have the number in the middle and the words for a screen reader.
- Controls: every button outlined at 3:1 or more; one filled (Claim, the loop's step); Replay only when it can work.
- Motion: none added (the lit arc is still).

## Not done here

- Not tried by a real hand on a real phone (headless Chromium, desktop and phone sizes, both themes).
- Results, where the per-match rows and the step list now live, is still a stub page in the prototype.
