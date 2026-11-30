# Render session 108: step (c) finishes, Packs from the tile sheet and the Store's packs larger; the design review's Part A

The owner's 2026-11-29 plan, step (c): the approved tile sheet built into the Home two or three tiles at a time, each
with the design review. Renders 103-106 built Watch live, Ladder, Match history, Earned today, My agent and the Card
showcase; this session finishes the Home's eight tiles with **Packs** (from the sheet) and **the Store** (the owner's
2026-11-30 word: keep the Store tile's layout, make the packs themselves larger). Part A
(`progress/render/design-review.md`) was run on the Home before (`before/`, main's page at 4d9f8af) and after
(`after/`), the same eleven screens each time.

## What was built

- **Packs** (`render/season1/src/tileSheet.ts` `packsBody`, `PACKS_CSS`, `packGuarantees`, `PICK_ROW`; in the Home's
  frame by `src/homePage.ts`, `FROM_SHEET` now holds seven of the eight tiles). One job: do I have packs to open. The
  hero is the stack of sealed packs (Season 0's own wrapper, up to three, fanned) with the count on it, sized from the
  grid's unit so it grows S < M < L at every unit (S 87 / M 123 / L 151 px tall at a 191 px unit, 114 / 150 / 173 at 218). A tap on the stack, or Open a
  pack, opens the pick row (`output/pack-pick.html`, render 95); Open a pack is the loop's "open" step.
  - S: the stack and Open a pack.
  - M: the stack the tile's full height, beside it "11 packs waiting", where the cards go, Open a pack.
  - L: the stack larger, the words, and the two guarantees in words with meters ("A Full Art within 3 packs", "A
    Mythic within 38 packs", from the live pity table, "in the next pack" when due).
  - None waiting: a dashed outline with 0; the button "Get packs in the Store" (S "Buy packs") goes to the Store and is
    not a loop step.
  - Last pulls moved to the binder and the opening's summary (`homeSpec.ts` `PAGE_FACTS.lastPulls`), the sheet's call.
    The old render 91 Packs CSS is out of `GRID_CSS`.
- **The Store** (`src/homeFacts.ts` `packBuy`, `buyPacks`, `homeArt().css`): the layout the owner marked is kept
  (Enough for N packs; the packs side by side in their panels with price chips; Buy or "N more credits" under each;
  See the whole Store). What changed is the packs:
  - **one pack width everywhere** (`PACK_W`, `(unit - 86) / 1.6`: 66 px at 1280, 83 at 1440, 91 at 1024), at M and L
    alike; the 10 is three of the same packs fanned (it was three 40 px packs; the single was 50 px at M, 62 at L);
  - M's pack fills 91-94% of its picture's height (the 50 px pack before filled about half of it in the stills);
  - L's picture is as tall as the 10's fan and a margin, so the packs fill it (the single 80-83%, the fan 89-92%);
    stretched to the shelf's leftover height they filled under 60% (the first try, measured);
  - L's shelf is the shared pager (`src/pager.ts`, moved out of `tileSheet.ts` so both use it): one offer a page (1 and
    10), more offers page by themselves with a pause control (the owner's showcase rule, 2026-11-29 point 2: a bigger
    tile shows more of the hero, never smaller). Before, a second offer squeezed four packs into the row at 78%.

## Measured (review-data.txt, before -> after)

| Screen | <12 px text | <14 px | weights | controls < 3:1 | text min | primaries |
|---|---|---|---|---|---|---|
| Nova 1440 light | 19% -> 19% | 75% -> 80% | 2 | 0 | 4.83 -> 4.83 | 1 |
| Wren 1440 light | 21% -> 18% | 78% -> 81% | 2 | 0 | 5.20 -> 5.20 | 1 |
| Wren phone light | 12% -> 12% | 80% -> 83% | 2 | 0 | 5.41 -> 5.41 | 1 |
| Nova all-L | 21% -> 21% | 79% -> 83% | 2 | 0 | 4.96 -> 4.96 | 1 |
| Nova all-M | 9% -> 10% | 68% -> 66% | 2 | 0 | 4.83 -> 4.83 | 1 |

The share under 14 px rose 3-5 points: Packs lost its large "11" headline and its ten mini cards' names, so its
12.5 px lines are a bigger share of fewer words; the count now sits on the stack as a 21-26 px bold badge (artwork,
`aria-hidden`; the group's accessible name says "11 packs waiting. Open one."). No control under 3:1, one filled
button per board, two weights, one family.

## Findings, and what was done

1. **The count badge's coral read 2.6:1 under white** (`#ff7a3d`, the sheet's colour). Fixed: a deep coral
   (`#c4381b` to `#b3205a`), 5.35:1 and 6.42:1; the empty state's grey 7.26:1.
2. **Packs M: the stack ran into Open a pack** (the sheet's frame differs from the Home's). Fixed: Open a pack under
   the words beside the stack (as the sheet drew M), the stack the tile's height.
3. **The turned back packs ran 2-5 px past the tile** at M (a measured spill, every unit). Fixed: the stack's box is
   1.8 packs tall (a pack is 1.6, turned 10 degrees) and M's stack sits 6 px in.
4. **"Get packs in the Store" ran to two lines at a 191 px S** and pushed the tile past its box. Fixed: S reads "Buy
   packs" (the accessible name "Buy packs in the Store").
5. **Packs L had two buttons** (the sheet's "Open 10" beside Open a pack); the Home's rule is one action a tile, and
   Part C asks first whether a thing can be absorbed: opening ten is on the Packs page behind the tile's arrow. Cut
   from the tile. **Call 2.**
6. **The `<a>` buttons were underlined** (Open a pack is a link to the pick row). Fixed: `.tile a.btn` no underline.
7. **Store L: an empty band under the shelf** (about 90 px at 1440, 50 at 1280), the cost of the packs filling their
   pictures. Not changed; **call 1**.
8. Store S's empty band (51%, OPEN in the grid check's fill measure) is unchanged from main: Store S keeps its layout by
   the owner's word.

## Part A, the checklist (Packs and the Store; the rest of the Home unchanged from render 107)

| # | Check | Result |
|---|---|---|
| 1 | Grouping by space | pass (Store L: the button sits apart from the shelf, finding 7) |
| 2 | Hierarchy | pass: the squint stills land on the stack and its count, and on the Store's packs |
| 3 | No styling without meaning | pass |
| 4 | Consistency | pass: the guarantees read as words with a bar, like Earned today's numbers with its ring |
| 5 | Look-alikes behave alike | pass: the stack is a link (pointer, hover lift), the count badge is part of it |
| 6 | Purposeful colour | pass: one filled button per board (Open a pack is the loop's open step) |
| 7 | Non-text contrast | pass: the meter's fill darkened toward the ink, 3:1 or more on the glass |
| 8 | Text contrast | pass: text min 4.83 (light), 5.00 (dark), unchanged |
| 9 | Not colour alone | pass: every guarantee in words; the count a number |
| 10 | One family | pass |
| 11 | Readable size | minor, as before: tile prose 12.5 px (the Home's tile convention, in the quality debt) |
| 12 | Uppercase sparingly | pass |
| 13 | Two weights | pass |
| 14 | No pure black | pass |
| 15 | Left-aligned | pass |
| 16 | Line height | pass (1.4) |

## Checks run (all in this session's folders)

- `ci/tile-states-check.mjs packs` -> `season1-packs-tile-s108/` 94 PASS, 0 FAIL (the stack in every state, the count,
  the pick row, the guarantees, the button, contrast from the pixels in light and dark).
- `ci/tile-states-check.mjs store` -> `season1-store-tile-s108/` 116 PASS, 0 FAIL (one pack width at M and L on every
  unit, the fill, every pack and chip whole, the shelf's pages, Buy or how many more).
- `ci/home-grid-check.mjs` -> `season1-home-grid-s108/` 182 PASS, 0 FAIL, fit 128 of 128.
- The other states sheets, the tile sheet, play style, play time and Watch live -> `season1-states-s108/`,
  `season1-tile-sheet-s108/`: all pass (agent 156, showcase 146, daily 64, history 59, ladder 82, notif 58, tile
  sheet 37, play style 21, play time 17, Watch live 24).
- Render suite: `npx vitest run` (in `render/`) 1327 of 1327; season1 238.
