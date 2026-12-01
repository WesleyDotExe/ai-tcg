# Render session 112: the hardening pass (the design review's Part A on the Home, the pack opening and the Agent page) and the owner's queued Ladder and Agent page changes

Every 5th render session is a hardening pass (render 107 was the last). This one runs `progress/render/design-review.md`
Part A on its default scope (the Season 1 Home: Nova and Wren, light and dark, 1440 px and a phone, plus all S / M / L;
the pack opening: pick row, picked pack, deck, a plain face, a Gold hit, the Zero-Day terminal, the summary, desktop and
phone) and adds the page render 111 built (the Agent page). It also lands the owner's changes that were queued for
"the next session that touches the Ladder (a hardening pass will do)" and "for a hardening pass" on the Agent page. All
of them change what is already built to the owner's word; nothing new was added (Part C).

- `home-before/`: main's Home at 9be474d (`render/season1/ci/design-review.mjs`); `home-after/`: this branch.
- `packs/`: the opening (`render/season1/ci/pack-review.mjs`). Its code is unchanged this session, so one run is both.
- The Agent page: `../season1-agent-page-s112/` (stills with squint and greyscale, `check.txt`, 125 PASS); before is
  render 111's `../season1-agent-page-s111/`.
- Ladder L close-ups: `../season1-ladder-tile-s112/close-L-*.png`, with main's `before-s109-placed-218-light.png`.

## The owner's queued changes, built

1. **A caption under Ladder L's emblem names the tier and step** (owner 2026-12-01, render 109's call 1 changed):
   "Platinum 3", "Gold 2", "Mythic" at the top, in 14 px semibold ink under the emblem, above the next step ("26 to
   Diamond 1"). In placement there is no caption: the rating's own line already reads "Placement" and the emblem is
   the dashed shield with "3/5". The caption is `aria-hidden` (the emblem's accessible name already says "Platinum,
   step 3 of 3; ...").
2. **Ladder L uses its space** (the same entry, point 6): the tiers are broad glass levels, 46 of 252 drawing units
   (were 20 of 236): 34 / 44 / 46 px on screen at the 191 / 218 / 231 px units (main: 18 / 20 / 20); the small emblems keep
   their gutter on the left, the names sit beside the levels. The emblem side keeps 168 px (its button on one line at
   1280 px, where "How placement works" had wrapped onto two lines), and its parts spread from the top to the foot: the
   rating, the emblem (it grows into the height there is, up to the column's width: 109 px -> 130-150 px), its caption
   and next step, the place and the week, the button. The auto margin that had pushed one large empty band above the
   button is gone; the largest empty run on that side is 14-51 px (main: 95-190 px, measured the same way). Nothing was
   added. `render/season1/src/tileSheet.ts` (`ladderSvg`, `ladderBody`, `LADDER_CSS`), `src/homePage.ts`.
3. **The Agent page's play style cards carry My agent L's icons** (owner 2026-12-01, tidy-up 6): one map,
   `STYLE_ICON` in `tileSheet.ts`, now exported with `styleIconSvg`, drawn by both the tile and the page's Play style
   panel; the current style's icon is filled on both, as on the tile. The check compares each card's SVG with the
   tile's own markup: 6 of 6 the same.
4. **The Agent page uses the Home's width** (tidy-up 7): its own 1180 px cap removed, so it spans the same content box
   as the Home's grid: 26-1414 px at 1440 (was 26-1206), 26-1254 at 1280, 266-1654 at 1920, measured against the
   grid's own edges by the check.

## Measured (review-data.txt, before -> after)

The Home's default board shows Ladder M, so its numbers do not move; Ladder L shows on the all-L board.

| Screen | <12 px text | <14 px | weights | controls < 3:1 | text min | primaries |
|---|---|---|---|---|---|---|
| Nova 1440 light | 16% -> 16% | 80% -> 80% | 2 | 0 | 4.83 | 1 |
| Wren phone light | 12% -> 12% | 83% -> 83% | 2 | 0 | 5.41 | 1 |
| Wren phone dark | 12% -> 12% | 83% -> 83% | 2 | 0 | 7.25 | 1 |
| Nova all-L | 19% -> 19% | 83% -> 83% | 2 | 0 | 5.15 | 1 |

The Agent page (`../season1-agent-page-s112/check.txt`): text 4.69:1 lowest (Wren, dark, phone; render 111: 4.73), one
filled button at most, every control 24 px or more, a focus ring on every Tab stop, no sideways scroll.

The opening (`packs/review-data.txt`): one family, two weights, text 6.19:1 or more against the mean, no control under
3:1 except under the Zero-Day takeover (the page covered on purpose): as at render 107.

## Part A checks

| # | Check | Home | Opening | Agent page |
|---|---|---|---|---|
| 1 | Grouping by space | pass | pass | pass |
| 2 | Hierarchy | pass (Ladder L: rating, then the emblem with its name, then the next step) | pass | pass |
| 3 | No styling without meaning | pass | pass | pass |
| 4 | Consistency | **fail before** (finding 3), pass after | pass | **fail before** (finding 3), pass after |
| 5 | Look-alikes behave alike | pass | pass | pass |
| 6 | Purposeful colour, one primary | pass (1 on every board) | pass | pass (0-1) |
| 7 | Non-text contrast | pass (0 controls under 3:1; the dimmed levels' outlines 3.48:1 lowest in light) | pass (the takeover aside) | pass |
| 8 | Text contrast | pass (4.81:1 lowest) | pass | pass (4.69:1 lowest) |
| 9 | Not colour alone | pass; Ladder L's tier now in words as well as shape (finding 1) | pass | pass |
| 10 | One family | pass | pass | pass |
| 11 | Readable size | fail, known (tile text 11-14 px, the owner's C3 at render 99) | minor, known (summary chips 10-11 px on card art) | pass (16 px body on the desktop) |
| 12 | Uppercase sparingly | pass | pass (one short run, the finish chip) | pass |
| 13 | Two weights | pass | pass | pass |
| 14 | No pure black | pass | n/a (dark room) | pass |
| 15 | Left-aligned body | pass (Ladder L's emblem side is short single lines, centred) | pass | pass |
| 16 | Line height ~1.5 | pass | pass | pass |

## Findings, and what was done

| # | Finding | Evidence | Effect | Severity | Fix |
|---|---|---|---|---|---|
| 1 | Ladder L's tier was a shape only; a new player has not learnt the shapes | owner 2026-12-01 call 1; `before-s109-placed-218-light.png` | The tier must be recalled from the emblem | major (owner's call) | The caption, change 1 |
| 2 | Ladder L: a thin 20-unit rail beside a large empty band under "This week" (95-190 px of empty glass on the emblem side, main measured) | `before-s109-*.png`; the new measure in `ci/tile-states-check.mjs ladder` | The tile looks unfinished; the ladder, its hero, is the smallest thing in it | major (owner's point 6) | Change 2; checked at every unit and state, 190 PASS |
| 3 | The same six play styles drew with icons on My agent L and without on the Agent page | `../season1-agent-page-s111/nova-light-desktop.jpg` | The same thing looks different in two places (checklist 4) | major (owner's tidy-up 6) | Change 3 |
| 4 | The Agent page stopped at 1180 px, leaving a strip on the right at 1440 | as 3 | The page looks narrower than the Home it came from | minor (owner's tidy-up 7) | Change 4 |
| 5 | "How placement works" wrapped onto two lines in Ladder L at a 191 px unit (and three while the ladder was widened) | layout measure, `close-L-new-191-light.png` | A two-line button in a short column | minor | One line, the side column kept at 168 px |
| 6 | The Agent page's faction lock now lays out 4 + 1 (Null alone on a second row) at 1440, since the page is wider | `../season1-agent-page-s112/nova-light-desktop.jpg` | A lone card in a row | minor | Left; in `progress/render/quality-debt.md` |
| 7 | The opening's summary chips (NEW, GOLD) read under 4.5:1 in their worst tenth: their background is the card art | `packs/review-data.txt` | Small chips on a busy picture | minor, known (render 107) | Left, as at 107 |

Nothing rose to a blocker. The two owner items waiting for the next session that touches the Store or Packs (Store L's
empty band; no guarantee bars on the Packs tile) and the opening's two (a Season 1 Prototype takeover; Open another to
the next pack) are not part of this pass and stay queued.
