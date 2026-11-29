# Render session 102: the hardening pass's design review (Part A)

The owner's checklist (`progress/render/design-review.md`), Part A, on its default scope: the Season 1 Home and,
for the first time, the pack opening. Part B is for the checkpoint before a long owner absence; not run here.

## What was measured

- **The Home** (`home/`): `render/season1/ci/design-review.mjs` as render 99 / 100 ran it: Nova and Wren, the
  recommended board, light and dark, 1440 px and a phone, plus Nova at all-S / all-M / all-L; stills, squint and
  greyscale for each; `review-data.txt`. Nothing on the Home changed this session (the page is render 100's; step (c)
  replaces its tiles), so its stills are the record of the page as it stands.
- **The top bar's pills at 2x and 3x** (`edge-dpr.txt`, new `ci/edge-dpr-check.mjs`): the edge of every pill and every
  tile button, at device scale 1, 2 and 3, light and dark, 1440 px and a phone.
- **The pack opening** (`packs-before/`, `packs-after/`, new `ci/pack-review.mjs`): seven screens (the pick row, the
  picked pack, the deck after the tear, a plain card face up, a Gold hit after its build, the Zero-Day terminal, the
  summary) on a desktop (1280 x 900) and a phone (390 x 844); stills, squint and greyscale; the computed type outside
  the cards' and the pack's own lettering; text contrast from the pixels (against the mean of each line's box and
  against its worst tenth); the controls' edges along the middle scanline. The room is dark in both site themes
  (render 97's call 1), so one theme. `packs-before/` keeps the before-run's data and three stills.

## The Home: the top bar's pills settled, no new findings

| Check | Result |
|---|---|
| 7 Non-text contrast | **pass.** The pills (balance, Alerts, Music) measured 1.9-2.5:1 in render 99-101's review data. Read along a scanline at 1x, 2x and 3x they are 3.89 / 4.44 / 4.44 (light, 1440), 3.97-4.46 / 4.19-4.68 (light, phone), 4.81-5.37 / 5.28-5.69 (dark): every control on the Home is 3.9:1 or more at 2x (`edge-dpr.txt`: 40 of 40 PASS). The low figures were the measure's: it averaged a 1 px column over half the pill's height at a fractional x, which blends the 1.5 px outline with the glass. Agent "Stop" (2.87 / 2.97 on a phone) was the same artefact (4.09-4.19 on the scanline). `design-review.mjs` now reads the scanline too (the best of its readings, as before): 0 controls under 3:1 on all 11 screens (was 2-4 on every light screen). |
| 8 Text contrast | pass: lowest 4.75:1 (Nova phone light / 1440 dark), as render 100. |
| 10, 13, 14 | pass: one family, two weights, no pure black, on every screen. |
| 11 Readable size | **fail (known, owner's call C3):** 72-83% of the board's characters under 14 px. Unchanged; step (c)'s tiles are where it moves. |
| 1-6, 9, 12, 15, 16 | as render 100's review (`season1-layout-c-s100/review.md`); the page hasn't changed. |

## The pack opening: findings and fixes

| # | Finding (where) | Evidence | Effect | Severity | Fix |
|---|---|---|---|---|---|
| 1 | The status line (what to do next: "Your pack. Hold it, then drag across the top to tear it open.", "Tap for the next card.") sat under the stage; on a phone and a 720 px-tall window it was just below the fold for the whole opening (note at 848-892 px on an 844 px phone; 724-747 on a 720 px window) | `packs-before/phone-2-picked.jpg`, the layout probe | A first-time player on a phone never sees how to tear the pack or turn the cards (heuristic 1, status; checklist 2, hierarchy) | **blocker** (the main action can't be found) | The line is the stage's caption: inside its bottom edge (`.stagewrap > .picked-note`), under the room's dim as before, shadowed for the glow behind it. Visually hidden at the summary, which says the same in its bar (it stays in the page for screen readers, `aria-live`). `packs-after/phone-4-plain-face.jpg`: "Tap for the next card." on screen |
| 2 | "Done" on the summary: a dark pill on the dark room, edge 1.58:1 | `packs-before` summary: `button "Done" 1.58` | The second way out of the summary barely reads as a button (checklist 5, 7) | major | Every button's edge is `--ctl-edge` (rgba(190,205,255,.62), 1.5 px): 5.15:1 from source on #0b1030; measured 4.80-4.81:1 |
| 3 | The design links (A · Crest, B · Window, C · Full bleed, All three designs): pill-shaped, edge 1.33-1.95:1 | `packs-before`: every screen | Controls that look like faint labels (checklist 5, 7). Prototype controls, but on the page | major (repeats on every screen) | The same `--ctl-edge`: 4.20-5.37:1 |
| 4 | Six weights on the summary (400, 500, 600, 700, 800, 900) | `packs-before` summary: weights 6 | Noise in the one place the eye rests (checklist 13) | minor, repeats on the main path: major | Two: 400 and 700 (the finish chip 800 -> 700, NEW 900 -> 700, the summary's small line 500 -> 400, buttons 600 -> 700, the light readout 600 -> 400). After: 2 on every screen |
| 5 | The kicker: monospace, letter-spaced capitals, 42 characters ("SEASON 1 · THE OPENING · RENDER SESSION 98"), naming an old session | `packs-before`: families 2, caps run 42 | A second family and a long capitals run (checklist 10, 12); stale words | minor | "Season 1 · the opening" in the page's family, sentence case, 13 px bold. After: one family on every screen, no capitals run but the cards' own chips |
| 6 | Body text 15 px / 1.45 on the desktop | computed type | Checklist 11 and 16 | minor | 16 px / 1.5 on the desktop; a phone keeps 15 px / 1.45 (the checklist's 16 px is the desktop's; at 16 px the paragraph pushed the pick row's middle pack under a phone's fold: `pack-wrapper-check` caught it) |

**Checked and passing (after):** text contrast every screen 6.2:1 or more against the mean (the room's own copy; the
"worst tenth" readings under 4.5 are NEW and the finish chip, each on its own opaque fill: NEW #0b1030 on #eef3ff
16.7:1, the chip #fff3cf on rgba(8,10,30,.92) from source); every control 3:1 or more (4.2-13.3:1) except under the
Zero-Day black, where the page's controls are covered on purpose (1.04:1: the takeover); one family; two weights; no
pure black (dark room); left-aligned body, centred only single lines (the status line, the summary's bar); "Open
another" is the one filled button and takes the focus.

**Not colour alone (9):** a hit's tell before the reveal is a colour (the seam's glow), deliberately: the anticipation is
the colour, and nothing is lost without it (the card then shows its finish, and the summary names it in words: "GOLD").
Pass. **Grouping / hierarchy (1, 2):** in every squint still the eye lands on the pack or the card, then the status
line (after the fix, on a phone too), then on the summary the fan, then "Open another". Pass.

**Not assessed:** the pack's printed lettering (render 96's check holds it at 5.2:1); the terminal's green type on black
(display lettering, aria-hidden; the measure leaves it out); a real phone's screen.

## Left for the debt list (minor or the owner's)

- The long instructions paragraph above the stage is prototype copy; on a phone it pushes the stage half a screen down.
  On the site the status line is the teaching; the paragraph goes.
- The summary's small line is 12.5 px; the fan's chips 10-11 px (labels on card art).
- The Zero-Day terminal is placed over the page's heading on a short desktop window (it sits above the card); fine in
  the dark, unmeasured against the heading's ghost.
