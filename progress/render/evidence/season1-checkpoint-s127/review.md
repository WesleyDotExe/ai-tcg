# Render session 127: the checkpoint before the owner's absence (item 5)

Item 5 of the owner's 2026-12-03 list: the design review's Parts A and B over the whole Season 1 prototype, the small
fixes it finds, and one summary page for the owner's return. The summary page is the checkpoint at the top of
`progress/render/checkpoints.md`; this file holds the review itself.

**Scope:** everything in `render/season1/output/` a player sees: the Home (Nova and Wren, recommended board and all S / M
/ L, light and dark, 1440 px and a 390 px phone), the four pages behind the menu (Agent, Results, Cards & Store with
the card viewer, Watch), the pack opening (pick row, tear, reveal, summary) on S1-01's covers, the Music tile and the
LM-01 loop maker, and the identity sheet (card back, emblems, ranks). The arena was re-run by its own check.

## Evidence in this folder

- `partA-home-after/` (after the measure's fix below): `ci/design-review.mjs`, each screen's still, squint (7 px blur)
  and greyscale, and `review-data.txt`; `partA-home/` keeps the first run's `review-data.txt` only (its stills were the
  same pages). `design-review*.log` both runs.
- The regression checks' folders keep their text results only; their stills were of pages this session didn't change
  (the Agent page's are kept).
- `partA-opening/`: `ci/pack-review.mjs` over the opening's seven steps at desktop and phone, still / squint / grey.
- `partB-walk/` and `new-player-walk.log`: `ci/new-player-walk.mjs`, the new player's journey (Wren), 31 PASS, 0 FAIL.
- Every page and tile check, one folder and one `.log` each (the table at the end). `reruns/`: the two flaky checks
  re-run (see "Flaky").

## What changed this session

1. **`mockup/buildMusicSheet.ts` crashed** (`ReferenceError: Cannot access 'MUSIC_OWNERS' before initialization`), so
   the music design sheet could not be rebuilt. Cause: a load-order cycle (`musicSheet.ts` -> `homeMockupB.ts` -> ... ->
   `loopMaker.ts` -> `musicSheet.ts`) and `loopMaker.ts` checking its seed loops at load. The check now runs inside
   `musicSeed()` (`src/loopMaker.ts`). New test `test/musicSheetBuild.test.ts` imports `musicSheet.ts` first, as the
   build does; with the old `loopMaker.ts` the file fails to load, with the fix 2 PASS.
2. **`output/music-sheet.html` and `output/music-listen.html` were stale:** built before render 123, so their shared
   CSS still had the AI·TCG wordmark's styles (no visible wordmark on either page; the CSS only). Rebuilt; the diff
   is CSS only.
3. **The Agent page's first build (Part B, finding 5):** a new player with no deck read "No deck yet" and, under it,
   "A rebuild is due ... Rebuild now"; pressing it said "it keeps playing its current deck meanwhile". With no deck it
   now reads **"Its first deck is due" / "Build its deck now"**, and the status line says "it plays once the deck is
   built". The request is the same (`POST /api/play/rebuild`). `src/agentPage.ts`; `ci/agent-page-check.mjs` checks it
   at four sizes (136 PASS).
4. **Three checks brought up to date** (the page was right; the check was stale or blind):
   - `ci/card-viewer-check.mjs` still expected the pack points in the top bar at 1280 px; render 123 (approved) hides
     them at 1300 px and less so the logo fits. It now expects them only in the wallet's name there (52 PASS; it was
     51 PASS, 1 FAIL on main, unnoticed because renders 123-126 didn't run this check).
   - `ci/design-review.mjs` counted the foot logo's own lettering (Audiowide, Space Grotesk 500, added in render 123)
     as interface type, so it reported three families and three weights. The logo is now excepted like the top bar's
     `.brand` already was: one family, two weights on every screen, as render 99 left it.
   - `ci/new-player-walk.mjs` read nothing "after the pick" (it looked for `role=status`; the pick page's step line is
     an `aria-live` note) and read a tile's `.body` only (the phone's Store tile read empty). It now reads both and
     checks the step line says what to do next (31 PASS; the line reads "drag" on desktop and "swipe" on a phone).

## Part A: the UI review (Practical UI + WCAG)

Judged from the measures and by looking at every still. Compared with render 99 (the first full review) and the Part A
tables of renders 111-125.

| # | Check | Verdict | Evidence |
|---|---|---|---|
| 1 | Grouping by space | Pass | Squint stills: each tile reads as one block; the pages' panels as separate groups. |
| 2 | Hierarchy | Pass | Squint: the eye lands on the headline number or art, then the one filled button (Nova: Claim free pack; Wren: Start). The opening: the centre pack, then the card. |
| 3 | No styling without meaning | Pass | Nothing new since render 125; the logo's glow is the brand's own. |
| 4 | Consistency | Pass, one finding fixed | "Rebuild now" with no deck (above, 3). Home's Store and Packs draw Season Zero's pack while the opening draws S1-01's (Part B, 4): data, not style. |
| 5 | Look-alikes behave alike | Pass (one known) | The pick page's "Probability" is a text-link button at 1.00:1 edge, as since render 114 (render 124's table). |
| 6 | Purposeful colour, one primary | Pass | 1 filled primary on every Home screen (11 of 11). |
| 7 | Non-text contrast | Pass | Home: 26 controls a screen, 0 under 3:1 (secondary edges 3.30-6.90:1). Opening: cover links 3.93-5.37:1. Ladder's dimmed levels 3.48:1 lowest. |
| 8 | Text contrast | Pass | Home lowest 4.81:1 (Ladder's "Platinum" pill on a phone, light); every tile's line 4.5:1 or more from the pixels; the opening 6.40:1 lowest; every page check's own contrast lines PASS. |
| 9 | Not colour alone | Pass | Greyscale stills: W / L / C chips carry letters, tiers names, factions their emblem's shape, the ring a number. |
| 10 | One sans-serif family | Pass | `-apple-system` 100% after the measure's fix; the logo, the pack print (VT323, Space Grotesk) and the cards keep their own lettering, as the checklist allows. |
| 11 | Readable size (16 px body) | Fail, known (a call since render 99) | Home's tiles: 77-84% of text under 14 px, floor 11 px; the pages' prose 14.5-16 px; the opening 16 px. Unchanged since the owner kept render 99's call 3. |
| 12 | Uppercase sparingly | Pass | 0 uppercase runs (the logo excepted). |
| 13 | At most two weights | Pass | 400 and 700 on every Home screen; the opening 400 / 700. |
| 14 | No pure black | Pass | 0 runs. |
| 15 | Left-aligned body | Pass (minor) | The phone's top bar centres "Cards & Store" on two lines under its icon (a nav label, 11 px); nothing else centred over one line. |
| 16 | Line height ~1.5 | Pass | Prose 1.45-1.5; the phone's multi-line runs at 1.05-1.15 are tile names and nav labels (render 109: a long name wraps rather than being cut). |

Blockers: none. Majors: none. Minors to the debt list: the phone's two-line nav label (15) and two-line tile names
(16), both as designed.

## Part B: the usability review (NN/g's 10 heuristics)

Walked as Wren (just signed up: Moth Lantern, 20 starter cards, 3 packs, a free daily pack, 0 credits), light at
1440 px and a phone, Home also dark: land on Home, read each tile and its "?", press the one filled button, open each
page, open a first pack (pick, tear, reveal, summary), find the Store. Also looked at as Nova (weeks in). Severity 0-4,
priority P0-P3. Findings 1-15 of render 116 were re-checked: 1, 2, 6, 7, 8 and 12 stay fixed; the rest are as listed
there.

| # | Heuristic | Step | Finding | Sev | Pri | Fix |
|---|---|---|---|---|---|---|
| 1 | Status | Home, the presses | Start, Stop and Claim each say what happened in a focused status line (render 116's fix holds, checked at both sizes). | 0 | — | — |
| 2 | Status | The opening | Each step says what's next ("Your pack. Hold it, then drag across the top to tear it open."; "swipe" on a phone); the summary counts what's new and how many packs still wait. | 0 | — | — |
| 3 | Real-world match | Home, Agent, Results | Plain words throughout since renders 116-121 ("pack points (for crafting)", Placement's plain line). | 0 | — | — |
| 4 | Consistency | Home's Store and Packs -> the opening | **The Home's tiles show a Season Zero pack; tapping Open a pack shows four "Hello, World" S1-01 packs.** The tiles read the Season 0 server (it sells only Season Zero); the opening shows the owner's Season 1 covers (render 124, as directed). On the real Season 1 site both come from the same server and agree. | 2 | P2 | For January: when Season 1's server serves packs, the tiles draw S1-01 from it (the tile sheet already draws S1-01). Nothing to change in the prototype. |
| 5 | Real-world match / Status | Agent page, a new player | **"No deck yet" then "A rebuild is due ... Rebuild now"**, and the press said it "keeps playing its current deck meanwhile". | 2 | P1 | **Fixed** (above, 3). |
| 6 | Control and freedom | The opening | A back link at the top; Open another / Get packs / Done after the summary (render 122). A pick is final by the owner's rule. | 0 | — | — |
| 7 | Error prevention | Cards & Store, Store tile | Buy confirms; "100 more credits" in place of a Buy; Open 10 says why it's off. | 0 | — | — |
| 8 | Recognition | Home | Every tile has its "?" with its question; the Store says how many packs the credits buy. | 0 | — | — |
| 9 | Efficiency | Cards & Store on a phone | **The page is 12,118 px tall on a phone** (all 202 binder places, the Season Zero set and the starter cards, in one column under Packs and the Store). The section links at the top and the set / faction filters help; the places themselves can't be skipped past without scrolling. | 2 | P2 | For the site build: on a phone, the binder starts collapsed to the owned cards with "Show all", or opens as its own view from the section link. Not built here: it changes a page the owner approved (render 114). |
| 10 | Minimalist | Home on a phone | A phone's board leaves one empty unit beside Packs at the end (eight tiles on a two-column grid, Watch live two units tall). | 1 | P3 | Listed; the board's order is the owner's (Edit board). |
| 11 | Error recovery | everywhere | Not assessed, as in renders 99 and 116: the prototype draws no failure, loading or offline state. | — | P1 | For the site build (render 116's finding 13). |
| 12 | Help | Home, Results, Agent | Empty states teach (Match history's "Start your agent: its first match lands here.", Results' "How placement works" and the W / L / C pay rule, Form and stats' "No match yet..."). | 0 | — | — |
| 13 | Finding the Store | Home -> Store | Five ways in (menu, wallet, Store tile's arrow, "See the whole Store", Packs); "See the whole Store" lands on the Store section's top. | 0 | — | — |

Fixed this session: 5. For January: 4 (follows the server), 9 and 11 (the site build). Listed: 10.

## Flaky (not a page problem)

- `ci/music-listen-check.mjs`'s "every sound makes sound" failed once: the shaker's peak was -40.6 dBFS against a
  -40 dBFS floor. It is noise, different every render: -38.1 (render 118), -40.6, -38.9, -38.5, -39.9 dBFS this
  session. The check needs a fixed noise seed or a lower floor for the shaker; listed in the debt.
- `ci/loop-maker-check.mjs`'s "the screen's position bar lights the same step" failed once (a timing comparison while
  playing); 114 PASS on both re-runs (`reruns/`).

## Every check this session (one folder and log each)

| Check | Result |
|---|---|
| new-player-walk (Part B) | 31 PASS, 0 FAIL (after the walk's fix; 29 PASS before) |
| home-grid | 182 PASS, 0 FAIL, 1 OPEN (Music L, waiting on the owner as before) |
| afterweb-name | 41 PASS |
| identity | 17 PASS |
| agent-page | 136 PASS (with the first build's four new lines) |
| results-page | 153 PASS |
| cards-page | 161 PASS |
| card-viewer | 52 PASS (51 PASS, 1 FAIL before the check's fix) |
| watch-page | 175 PASS |
| watch-arena | 24 PASS |
| arena | 33 PASS |
| css-leak | 24 PASS |
| edge-dpr | all PASS (17 lines) |
| play-style / play-time | 21 / 17 PASS |
| ladder-levels contrast | 2 PASS |
| tile states: agent, ladder, store, packs, collection, daily, notif, history | 156, 190, 116, 94, 146, 64, 58, 59 PASS |
| tile-sheet | 37 PASS |
| pack-wrapper / pack-tear / pack-reveal / opening-exits | 94 / 75 / 37 / 22 PASS |
| music-tile | 97 PASS |
| loop-maker | 113 PASS, 1 FAIL; re-runs 114 PASS twice (flaky, above) |
| music-listen | 37 PASS, 1 FAIL; re-runs 38 PASS three times (flaky, above) |
| music-sheet | 66 PASS (it could be rebuilt again: fix 1) |
| home-mockup (B) | 68 PASS |
| render unit suite | 1,495 of 1,495 (1,493 + the 2 new); typecheck clean |
