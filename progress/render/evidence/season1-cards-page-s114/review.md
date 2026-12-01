# Design review, Part A: the Season 1 Cards & Store page (render session 114)

The checklist in `progress/render/design-review.md`, Part A, run on `render/season1/output/home.html#/cards` for Nova
(11 packs waiting, 49 of 124 cards, 449 credits) and Wren (3 starter packs, 20 cards, 0 credits), light and dark,
1440 px and a 390 px phone; and on the pick page's new Probability line (`output/pack-pick.html`). Stills, squint and
greyscale: this folder. Measures: `check.txt` (`ci/cards-page-check.mjs`) and a computed-type sweep over every text
element on the page (below).

| # | Rule | Result |
|---|------|--------|
| 1 | Grouping by space | Pass. Three sections, each one glass card with one heading (Packs, Store, The binder), with "On this page" links above. Squint: three blocks; inside the binder the held cards (faces) and the empty places (dashed outlines) read apart at a glance. |
| 2 | Hierarchy | Pass. Packs leads with the stack and "11 packs waiting" (26 px); the binder's count ("Season Zero · 49 of 124", 19 px) sits on its heading line, as the owner asked. |
| 3 | No styling without meaning | Pass. Colour on faction (a missing place's dashed edge and a cosmetic's tint), rarity (the dot in an empty place) and state (pressed filters, pinned pins). |
| 4 | Consistency | Pass. The sealed pack, the stack with its count, the 1 / 10 buy panels and the card faces are the Home tiles' and the site's own builders; the coin previews are the game's coin code (`COIN_SCRIPT`). Filters are the Results page's pressed-button pattern. |
| 5 | Look-alikes behave alike | Pass. Only controls look like controls: a card slot is a picture (no viewer yet, so it is not a button), the pin under it is the control. A Buy the credits don't cover is replaced by "300 more credits", never greyed. |
| 6 | Purposeful colour; one primary | Pass. One filled button in every view: "Open a pack" (the loop's open step). The Store's Buys are outlined. |
| 7 | Non-text contrast | Pass. Filters and outlined buttons on the theme's `--edge` (the Home's measured 3.6-3.9:1); every one of 60 tabbed stops shows a 2 px ring. |
| 8 | Text contrast | Pass. From the pixels in all 8 views: 0 lines under 4.5:1 (lowest 5.10:1, a missing place's name in light). |
| 9 | Not colour alone | Pass. A missing place says its number and name; a held card's count and finish are words under it ("×3 · Foil"); a pinned card's pin carries its order number and its accessible name says "pinned 1 of 6". |
| 10 | One family | Pass. One (the system sans), 334 text elements. |
| 11 | Readable size | Pass, with one note. Prose 16 px; labels 13-15 px; a missing place's name 12.5 px (75 of them; it repeats what the number already identifies); the pile's "×10" 12 px. |
| 12 | Uppercase sparingly | Pass. None. |
| 13 | Two weights | Pass. 400 and 700 only (the first build used 600 on filters and pins: the Home's design test caught it; now 700). |
| 14 | No pure black | Pass. 0 elements. |
| 15 | Left-aligned | Pass. Everything left but a missing place's number (centred in its card shape) and the odds table's chances (right, a number column). |
| 16 | Line height ~1.5 | Pass. Prose 1.5 (the cosmetics' descriptions 1.45). |

Findings fixed during the session (before -> after):
- **Major:** the pin sat over each card's cost and the finish chip over its name (the faces are dense). Count, finish and
  pin moved to a row under the card.
- **Major:** the odds table opened upward 240 px off a phone's screen and covered the whole row on a desktop. Rows are
  one line each (the table is 470 px tall, was 705), and on a phone it is a sheet along the screen's foot.
- **Major (Store tile, owner point 1):** Store L's 10-pack fan touched its picture's edges (4 px) once the packs grew;
  the fan is tighter (1.65 packs wide), the packs larger (87 px at the 191 px unit, were 66) and 12 px clear.
- **Minor:** Escape on the odds table re-opened it (focus returning to the line opened it again); fixed and checked.
- **Minor:** a new player's "Your openings show here" ran on from the free-pack line with no gap.
- **Minor:** the last openings stacked three rows of five on a 1440 px screen; now side by side.

Open (for the hardening pass, render 117):
- The card viewer (copies, salvage, crafting) isn't built: the page says so in its binder line.
- The binder draws 124 places at once; with several sets, paging or a lazier face fill may be wanted.
- Pins are kept per session in the prototype; saving them needs a Season 1 request (game lane).
