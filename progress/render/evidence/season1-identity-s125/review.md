# Render session 125: the card back, the emblems and the rank emblem fixes — the design review, Part A

Scope: what this session touched: the card back in the opening (the tear's stack, the dealt cards) and the arena;
the faction marks on the Agent page, Results and Watch; the S1-01 pack's emblem at every size; the placement badge and
Mythic on the Ladder tile, Results and the identity sheet (`render/season1/output/identity.html`). Measured with
`ci/identity-check.mjs` (`check.txt`), the opening's review script (`review/review-data.txt`, each screen's still,
squint and greyscale), the page checks in this folder, and by looking.

Stills: `identity-sheet.png` (light and dark), `faction-emblems-light.png` / `-dark.png`, `placing-95.png`,
`placing-176-dark.png`, `mythic-light.png` / `-dark.png`, `card-backs.png`, `review/desktop-3-deck.jpg` (and its
`-squint` and `-grey`), `arena.png`, `arena-held-hand.png`.

| # | Item | Verdict | Evidence |
|---|---|---|---|
| 1 | Grouping by space | Pass | A mark sits 5-7 px from the name it marks, closer than to anything else (chips, rows, the scoreboard). |
| 2 | Hierarchy | Pass | The deck still: the card is the first thing in the squint (`review/desktop-3-deck-squint.jpg`); the room's text steps down as before. The badge: the count over "placed". |
| 3 | No styling without meaning | Pass | The vector's dark disc is the art's own ground and keeps the mark readable on the light theme; the back's veil exists for the flash rule only and only during a build. |
| 4 | Consistency | Pass, one change | The same mark for a faction everywhere it is small (Agent, Results, Watch, small packs); before, the Agent page's chip and its rows drew two different dots. The loop maker's voice lights stay lights (call 8). |
| 5 | Look-alikes behave alike | Pass | Marks are `aria-hidden` pictures beside names; none looks like a control. The backs are not tappable outside the opening's own deck (unchanged). |
| 6 | Purposeful colour | Pass | Faction colours mark factions; Mythic's prism marks the top rank as no faction's. |
| 7 | Non-text contrast | Pass | The marks are decorative beside their names, but each has its dark disc and a faint ring: reads on both themes (`faction-emblems-*.png`). The dimmed Ladder levels' outlines 3.48:1 lowest (light), 8.13:1 (dark) (`ladder-levels-contrast/`). |
| 8 | Text contrast | Pass | The Mythic pill's text is the ink on a 26% prism (the Ladder tile check measures every text line from the pixels: 190 PASS). The badge's count and caption unchanged in colour. |
| 9 | Not colour alone | Pass | Each faction's vector is its own shape (the check: 4 distinct shapes); Mythic is told by its crowned gem and its name, not only by the prism. |
| 10 | One sans-serif family | Pass | No new type; the opening's pages measure one family (`review/review-data.txt`). |
| 11 | Readable size | Pass | "placed" is 10.5 units: 8.8 px at the smallest badge (95 px, a secondary caption), 16.5 px at 176. |
| 12 | Uppercase sparingly | Pass | Nothing new. |
| 13 | At most two weights | Pass | Unchanged (`review/review-data.txt`). |
| 14 | No pure black | Pass | The veil is #05050f; the vector ground #0b0e26. |
| 15 | Left-aligned body | Pass | Unchanged. |
| 16 | Line height | Pass | Unchanged. |

Motion and flashes: the opening's flash sampler (`flash/`): plain 1, gold 1.5, Zero-Day 2, gold with Reduce flashing 1,
the tear 1, idle 0.5, sweep 1 flashes a second, no red: all PASS. Found in this session: with the bright Horizon back
the gold and Zero-Day builds reached 5.5 and 6 a second (both over 15.2-18.5 s, the build's tremble and the slow turn;
the failing runs' files were overwritten by the re-run after the fix; `open-0-gold-lessflash.txt` is the gold run
with Reduce flashing on); fixed by the back's veil during a build.

Found and fixed in this session: the flash failure above; Mythic's wings muddy olive where a smooth prism blended orange
into green (banded); the placement caption through the shield's dashes on the tile sheet's font.
