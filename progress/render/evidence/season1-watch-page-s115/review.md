# Design review, Part A: the Season 1 Watch page (render session 115)

The checklist in `progress/render/design-review.md`, Part A, run on `render/season1/output/home.html#/watch` for Nova
(her agent in a live match, three replays kept) and Wren (just signed up, no match), light and dark, 1440 px and a
390 px phone. Stills, squint and greyscale: this folder. Measures: `check.txt` (`ci/watch-page-check.mjs`, 165 PASS)
and a computed-type sweep over every visible text element on the page (58 for Nova, 41 for Wren).

| # | Rule | Result |
|---|------|--------|
| 1 | Grouping by space | Pass. Three glass sections: the hero (the match on screen), Live now, Your replays. Squint: the arena is the one dark block, the scoreboard above it, the two lists side by side under it. |
| 2 | Hierarchy | Pass. The arena is the hero (1338 x 680 px at 1440; 332 x 724 on a phone); above it the match's title (24 px) and the two sides' names (19 px) and health (18 px). |
| 3 | No styling without meaning | Pass. Colour on faction (the dot and the health bar), result (the W / L chip) and state (the pressed card or row is outlined in the accent). |
| 4 | Consistency | Pass. Live is the Home's Live pill; the result chips are Results'; the arena is the Watch live tile's own page in its full mode; buttons are the pages' outlined buttons; the pressed state is the Agent page's. |
| 5 | Look-alikes behave alike | Pass. Every Watch / Replay moves that match to the hero; the one on screen reads "Watching", pressed. Nothing that looks like a control does nothing. |
| 6 | Purposeful colour; one primary | Pass. No filled button on the page: watching is the page's job, nothing on it is a loop step. |
| 7 | Non-text contrast | Pass. The outlined buttons on the theme's `--edge` (the Home's measured 3.6-3.9:1); every one of the tabbed stops shows a 2 px ring. |
| 8 | Text contrast | Pass. From the pixels in all 8 views: 0 lines under 4.5:1 (lowest 5.37:1, a replay row's small line on a light phone). The arena (WebGL with its own HUD) is not measured here; its own check (`ci/arena-check.mjs`) covers it. |
| 9 | Not colour alone | Pass. Health is a number beside every bar ("22 of 24 health"); a result is a word ("Won") beside its chip; the pressed card says "Watching". |
| 10 | One family | Pass. One (the system sans). |
| 11 | Readable size | Pass. Prose 16 px; labels 14-15 px; the Live pill 12.5 px (the Home's own). |
| 12 | Uppercase sparingly | Pass. None on the page (the arena's own HUD keeps its tracked capitals). |
| 13 | Two weights | Pass. 400 and 700 only. |
| 14 | No pure black | Pass. 0 elements. |
| 15 | Left-aligned | Pass. Everything left but the scoreboard: the far side right-aligned (it faces the near side) and the turn centred between them, one line each. |
| 16 | Line height ~1.5 | Pass. Prose 1.5. |

Findings fixed during the session (before -> after):
- **Critical:** the page's root class `.wt` was already the Watch live tile's turn pill (a dark fill), so every
  section sat on a dark disc in light theme and the muted text measured 2.2:1. Renamed `.wpg`; now 5.37:1 or more.
- **Major:** arriving from Results' Replay scrolled the hero under the sticky top bar, hiding the replay's title.
  The page now lands the hero below the bar (checked: title at 96 px, the bar ends at 63 px).
- **Major:** the live cards cut both names ("Vector Halcy…", "your ag…") at 1440 px and on a phone. Each side's
  name and owner now wrap on their own line over its health bar.
- **Minor:** a replay row read "Won" on one line and "vs Static Widow" on the next; one line now.
- **Minor:** Wren's "Every match… in Results" link ran on from the paragraph with no gap; its own line now.

Open (for the hardening pass, render 117, or the owner):
- The arena is a stand-in (a captured replay), not the live match the scoreboard describes, so the arena's turn and
  the scoreboard's turn differ; the words under it say so. The arena's transport (scrub, 1x/2x) is the replay's own
  and would not exist on a live feed (a live view can't scrub past the last released move).
- Chat is the arena panel's "coming soon" tab; nothing more is built.
- The quiet state (nothing live) is checked by showing its head on the page, not with a snapshot of a quiet server.
