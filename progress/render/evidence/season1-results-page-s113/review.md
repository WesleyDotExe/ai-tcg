# Design review, Part A: the Season 1 Results page (render session 113)

The checklist in `progress/render/design-review.md`, Part A, run on `render/season1/output/home.html#/results` for Nova
(ranked, 23 matches) and Wren (just signed up, in placement), light and dark, 1440 px and a 390 px phone. Stills,
squint and greyscale: this folder. Measures: `check.txt` (`ci/results-page-check.mjs`, 117 PASS) and a computed-type
sweep over every text element on the page (below).

| # | Rule | Result |
|---|------|--------|
| 1 | Grouping by space | Five sections, each one glass card with one heading; the ladder's levels sit beside its table, the day's pay beside today's results. Squint: hero, two cards, history, earnings read as five blocks. |
| 2 | Hierarchy | The hero's rating (56 px) is the page's first thing; the emblem beside it. Each section's heading leads it. Wren's first thing is "0 of 5 matches played". |
| 3 | No styling without meaning | Colour only on results (W / L chips, up / down numbers), factions (dots, bars) and tiers (emblems, levels). The owner's standings row has one accent edge. |
| 4 | Consistency | The emblem, the ladder SVG, the pay ring and the W / L chips are the Home tiles' own builders, not redrawn. Buttons and links as on the Agent page. |
| 5 | Look-alikes behave alike | The filter chips are buttons (pressed state); Replay and Log are underlined link-buttons; a match with no replay shows a dash, never a dead link. "Other 0" is disabled, not hidden. |
| 6 | Purposeful colour; one primary | Nova: no filled button (nothing on Results is a loop step). Wren: one, "Start your agent" (the loop's first step). Checked in every view. |
| 7 | Non-text contrast | Filter chips and the outlined button use the theme's `--edge` (as the Home's measured 3.6-3.9:1); the ladder's dimmed levels keep render 109's 3.5:1 outline. Focus ring 2 px on every stop (40 tabbed). |
| 8 | Text contrast | Measured from the pixels in every view: 0 lines under 4.5:1 (3:1 large). Before the fix the phone's hidden table head (1 px, clipped) was read: 3.85:1; it is now `display: none` on a phone, each number carrying its own label. |
| 9 | Not colour alone | Results: a letter in each chip and the word beside it; rating changes signed (+ / −); factions named; tiers named next to each emblem (and in its title on a phone). |
| 10 | One family | One (the system sans). |
| 11 | Readable size | Prose 16 px on desktop (15 on a phone); table rows and labels 15 px, metadata 13-14 px. 12 px only on the ladder SVG's names (as the tile). |
| 12 | Uppercase sparingly | None. |
| 13 | Two weights | 400 and 700 only. |
| 14 | No pure black | None (0 elements with rgb(0,0,0)). |
| 15 | Left-aligned | Prose and lists left; numbers right-aligned in their columns; only the emblem's caption and the ring's line centred. |
| 16 | Line height ~1.5 | Every prose line 1.5. |

Findings fixed during the session (before -> after):
- **Major:** on a phone the standings table ran 38 px past the screen (agent names broken letter by letter). Now no
  portraits there, the tier as its emblem (its name in the title), names whole: 0 px sideways scroll.
- **Major:** a new player (Wren) was missing from the page's standings: the API's list leaves out an agent still
  placing below the shown rows. The owner's own row is now always added (marked, "Placing · 0 of 5").
- **Minor:** the history's empty-filter line ("No match of that kind among these.") showed under the full list (the
  `hidden` attribute lost to a display rule).
- **Minor:** on a phone the result chip overlapped "vs"; the match rows now wrap the same way every time (name line,
  numbers line, links line), and a row with no replay or log draws no empty line.
- **Minor:** the totals on a phone wrapped 3 + 1; now four across.
- **Minor:** "2 agents still placing ... Its rating so far is shown grey" (number agreement).

Open (not fixed, listed for the next hardening pass):
- The ladder's level SVG keeps its tile size (252 x 400): at 1440 px there is ~40 px of glass between it and the
  standings table. Fine with four agents; worth looking at with a full ladder.
- The demo data's 30-day chart ends at 1,724 while the rating is 1,774 (the snapshot's, noted since render 92); the
  chart's end dot is drawn at the rating, as on the tile.
