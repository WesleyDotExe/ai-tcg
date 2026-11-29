# Render session 106: step (c) continues, Your agent's cards from the tile sheet; Start's play time (owner call 4); the design review's Part A

The owner's 2026-11-29 plan, step (c): the approved tile sheet built into the Home two or three tiles at a time, each
with the design review. Renders 103-105 built Watch live, Ladder, Match history, Earned today and My agent; this
session builds **Your agent's cards** (the showcase) and, from the owner's 2026-11-30 entry (render 105's call 4),
**Start's play time** for Season 1. Part A (`progress/render/design-review.md`) was run on the Home before (`before/`,
main's page at 2b6b654) and after (`after/`), the same eleven screens each time.

## What was built

- **Your agent's cards** (`render/season1/src/tileSheet.ts` `collectionBody` and `collectionHead`, in the Home's frame
  by `src/homePage.ts`; the sheet's own tile wraps the same builder). One job: what does my agent have to build from.
  The hero is the showcase: Season 0's own printed card faces (the site's face bundle, `FACE_SCRIPT`, inlined; the
  slots are named `role="img"` and the faces are pictures, `aria-hidden`), 1 at S, 3 at M, 5 at L, **one card width
  at every size**, from the grid's unit. More page through by themselves every 4 s, with a pause button, stopping on
  hover, focus and touch, still under reduced motion (WCAG 2.2.2); pages not shown are `aria-hidden` and `inert`. The
  order is the sheet's fallback (the best finish, then rarity, then newest) until the site has the owner's pins.
  - S: one card, the pause and the page count beside it.
  - M: the count in the header ("49/124"), three cards centred in the room left of the pager's controls.
  - L: the count, five cards and a sixth cell: the set's ring (its percentage), "49 of 124", and Open the binder (Open
    packs for a new player with packs waiting); the line under it ("Your agent builds its deck from these..." /
    "Starter cards. The 3 packs waiting add more.").
- **Rare finds and cards by faction moved to the binder** (`homeSpec.ts` `PAGE_FACTS`: `chase` and `binder` to
  "cards"), the sheet's call. 42 lines of render 93-100's collection CSS out of `GRID_CSS`.
- **The pager is shared code now** (`PAGER_CSS`, `PAGER_JS` `window.S1_PAGER.faces / .init`): the sheet, the Home and
  the states sheets run the same one; the Store's shelf uses it next.
- **Start's play time (owner 2026-11-30, call 4)**, `render/season1/src/playTime.ts`: no "no limit". The choices are
  until today's rewards are done (the default), 15, 30 or 60 min. Start starts at once with the choice; a small line
  by Start (a native select: "Until rewards are done ▾") shows it and changes it: under Start at S, beside it at M and
  L. The Agent page has a Play time section: ready, the four choices (the default's line says the paid wins and credits
  left today); playing, what's left ("5 paid wins left today: 25 credits", or a timed session's minutes) and +15 min on
  a timed session; done for today, "Done for today", no choice. The line under Start and the Agent page keep the same
  choice. My agent's ready line now reads "it plays until today's rewards are done, or the time you choose".

## Measured (review-data.txt, before -> after)

| Screen | <12 px text | <14 px | weights | controls < 3:1 | text min | primaries |
|---|---|---|---|---|---|---|
| Nova 1440 light | 17% -> 19% | 77% -> 75% | 2 | 0 | 4.83 -> 4.83 | 1 |
| Wren 1440 light | 19% -> 21% | 80% -> 78% | 2 | 0 | 5.20 -> 5.20 | 1 |
| Wren phone light | 11% -> 13% | 80% -> 78% | 2 | 0 | 5.63 -> 5.41 | 1 |
| Nova all-L | 18% -> 20% | 81% -> 79% | 2 | 0 | 4.96 -> 4.96 | 1 |

The 2-point rise in text under 12 px is the printed card faces' own words (the measure reads every visible text node;
the faces are pictures, `aria-hidden`, and were tiny "mini cards" on the old tile too). No control under 3:1; one
filled button per board; two weights; one family.

## Findings, and what was done

1. **S cut the card's foot at a 191 px unit** (the sheet assumed a one-line header; the Home wraps "Your agent's
   cards" to two lines, by layout C's rule). Fixed: the one card width is now `(unit - 76) / 1.4` at every size (was
   `- 64`): 101 px at 1440 (the sheet's 110), 82 px at 1280, 110 px at 1024. **Call 1.**
2. **M and L hugged the left with an empty band on the right.** Fixed: the cards centred in the room left of the
   pager's control gutter; L's sixth cell follows the grid's third column.
3. **L's sixth cell overflowed at 191 px** (the ring pushed out of the top). Fixed: the ring scales with the card,
   the line under it is "49 of 124" (the whole sentence in its title).
4. **The play-time line cut L's play-style tags and ran S past its box at 191 px.** Fixed: beside Start at M and L,
   under it at S with the S portrait a little smaller; the select's words shortened to "Until rewards are done" (the
   Agent page keeps "Until today's rewards are done"). **Call 2.**
5. **The check counted the pager's own clip and the faces' inner layers as spills, and a card's flavour text (a real
   dash) as a placeholder.** The checks now measure a card by its slot and skip the pages not shown; they hold the
   pagers still (reduced motion) while measuring.

## Evidence

- Your agent's cards states: `season1-collection-tile-s106/check.txt` 100 PASS, 0 FAIL (six states, three units, light
  and dark: 1 / 3 / 5 a page, one card width per unit, every shown card drawn and inside, the pause wherever it pages,
  the count in the header at M and L, the sixth cell whole, no filled button, contrast from the pixels).
- My agent states: `season1-agent-tile-s106/check.txt` 156 PASS (the line by Start included).
- Play time: `season1-play-time-s106/check.txt` 15 PASS (1440 px and a phone), stills of the Agent page.
- Grid: `season1-home-grid-s106/` 182 PASS, 0 FAIL, fit 128 of 128 (the same one OPEN note as session 105).
- Play-style flow `season1-play-style-s106/` 21 PASS; tile sheet `season1-tile-sheet-s106/` 37 PASS; the other six
  states sheets in `check-other-tiles/` (ladder 82, store 74, packs 52, daily 64, notif 58, history 59 PASS).
- Tests: render suite 1322 of 1322 (season1 233), typecheck clean.
