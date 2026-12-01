# The Agent page: design review, Part A (render session 111)

The checklist in `progress/render/design-review.md`, Part A, run on the new page (`render/season1/output/home.html#/agent`),
Nova (weeks in, playing, two agents, two decks) and Wren (just signed up, no deck yet), light and dark, 1440 px and a
390 px phone. Measured by `render/season1/ci/agent-page-check.mjs` (`check.txt`, 113 PASS) plus a typography pass in
the browser (below). Stills: `<owner>-<theme>-<desktop|phone>.jpg`, with `-squint` (7 px blur) and `-grey` for light;
`flow-connect.jpg`, `flow-list-open.jpg`.

## Found and fixed in this session (before -> after)

| # | Finding | Severity | Fix |
|---|---|---|---|
| 1 | "Built for Calculator 26 units, ..." read as one run-on phrase | minor | a full stop after the build line |
| 2 | The cost curve's numbers sat at the top of the plot, far above a 1-copy bar | major (misreads the chart) | each number sits on its own bar (flex column, bar height in px) |
| 3 | "Up to date" said twice ("Up to date / Up to date with ...") | minor | "Its deck matches your cards and its play style." |
| 4 | A buildable faction read "40 of 20 cards: enough" | major (confusing number) | "Enough cards for a deck"; short ones keep "16 of 20 cards: 4 short" |
| 5 | Wren: "No deck yet. Press Rebuild now..." repeated the rebuild box under it | minor | the card says "No deck yet." and what it builds from; the box asks |
| 6 | The play-time select under Start was the browser's unstyled box on this page | major (inconsistent with the tile) | the tile's `.ptl` styling shared with the page, 15 px, 32 px tall |
| 7 | A neutral card in the list told apart by a pale dot only | blocker (colour alone) | the Type column says "Neutral" in words |
| 8 | A style tapped on the Home tile opened the page at the top: the confirm sat under the hero and Play time, off screen on a phone; Tab went to Stop | blocker (main action not findable) | arriving from the tile scrolls to Play style and focuses the picked style (render 90's check, 21 PASS) |
| 9 | Explanations at 15 px, option text 13 px / 1.35 | minor, repeated (counts as major) | 16 px body on desktop (15 on a phone), options 14 px / 1.45 |

## The checks

| Check | Result | Evidence |
|---|---|---|
| 1 Grouping by space | pass | five glass sections; inside the deck: who picks, what it plays, the rebuild, the faction, each its own group (squint still) |
| 2 Hierarchy | pass | the squint still lands on the portrait and name, then Start (the one filled button) |
| 3 No styling without meaning | pass | tints carry state only: green up to date, amber a rebuild due, accent the current choice |
| 4 Consistency | pass | the choices are the Play style section's own `.opt` cards, "Now" / "Current" with the tick; the pill is the tile's |
| 5 Look-alikes behave alike | pass | every option card is a button with a confirm; the disabled "A deck you picked" (Wren, no saved deck) is flat with no edge and says why |
| 6 Purposeful colour | pass | at most one filled button on the page (checked, every view); OK in a confirm is the only other, shown while asking |
| 7 Non-text contrast | pass | controls' outlines as the Home's (render 99); the focus ring on every one of 40 Tab stops (checked) |
| 8 Text contrast | pass | from the pixels over 80-120 lines a view; lowest 4.73:1 ("10 paid wins left today: 90 credits", Wren light) |
| 9 Not colour alone | pass after fix 7 | short factions: the word "short" and the ! mark (checked); the state: the pill's word; neutral cards: the word |
| 10 One family | pass | system sans only (measured) |
| 11 Readable size | pass after fix 9 | desktop: 16 px body; 13-14 px only in the card table, option notes and labels |
| 12 Uppercase sparingly | pass | none (measured) |
| 13 Two weights | pass | 400 and 700 only (measured) |
| 14 No pure black | pass | none (measured) |
| 15 Left-aligned | pass | the curve's numbers centred over their bars (single numbers) |
| 16 Line height | pass after fix 9 | no run over 60 characters under 1.4 (measured) |
| Target size (WCAG 2.5.8) | pass | every control 24 px or more, every view (checked) |
| Phone | pass | no sideways scroll at 390 px; one column; the hero stacks |

## Not assessed

- Part B (the NN/g walk) belongs to render 116's checkpoint; the new-player path through this page (Wren) is covered
  by the stills and the checks above, not by a full heuristic walk.
