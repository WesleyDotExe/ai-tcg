# Render session 117: the hardening pass (Part A on the Home, the opening and the Results page; the owner's queued Results tidy-up; the Watch page's live transport; a CSS leak check)

Every 5th render session is a hardening pass (render 112 was the last). This one runs `progress/render/design-review.md`
Part A on its default scope (the Season 1 Home: Nova and Wren, light and dark, 1440 px and a phone, plus all S / M / L;
the pack opening: pick row, picked pack, deck, a plain face, a Gold hit, the Zero-Day terminal, the summary, desktop and
phone), adds the pages this session changed (Results, Agent, Watch), and works down the items queued for it in
`progress/current.md`: the owner's 2026-12-02 point 7 (Results' "Form and stats" evened with "The ladder") and render
114's and 115's open debt. Nothing new was added (Part C): every change fixes or finishes what is built.

- `home/`: the Home (`render/season1/ci/design-review.mjs`). This session changed no Home markup or CSS (only the
  shell's breakpoint listener, which redraws Home exactly as before), so one run stands for before and after.
- `packs/`: the opening (`ci/pack-review.mjs`). Its code is unchanged, so one run is both.
- `results/`: the Results page check (`ci/results-page-check.mjs`, now 153 checks) with stills, squint and greyscale;
  `results/main-fails.txt` is the same check run against main's page (12 FAIL: the new assertions).
- `agent/`: the Agent page check (132 PASS). `watch/`: the Watch page check (175 PASS) with `live-transport.jpg`.
- `css-leak.txt`: the new CSS leak check (24 PASS; main's page: 4 FAIL, the `.wl` leak below).
- `grid/`: the Home grid check.

## Found and fixed

1. **Watch's live-card style landed on the Results table's W–L cells** (blocker: look-alikes; something that looks
   tappable but isn't). Every Season 1 page shares one stylesheet; Watch's `.wl` (a live match card: padding, 16 px
   corners, an outline) matched Results' `<td class="num wl">`, so each "21–2" was drawn as a rounded, outlined box,
   like a button, and the padding widened the table. The second leak of its kind (render 115's `.wt`). Fixed by
   scoping Watch's `.wl` / `.wr` rules under the page's root (`.wpg`), and guarded for good by a new check,
   **`ci/css-leak-check.mjs`**: on Home and every page, for Nova and Wren at 1440 px and a phone, it lists every rule
   from another page's own CSS block that matches an element on screen (hover, focus and every @media branch counted as
   on, so a leak at another width or on hover is caught too). Main: 4 FAIL (`watch :: .wl` on Results, 4-5 cells); this
   branch: 24 PASS.
2. **Results at 1180-1420 px broke the agents' names inside words** (major: "Vecto / r Halcy / on" at 1280 px). The
   names were set `overflow-wrap: anywhere`, so the squeezed table broke them anywhere; at 1200-1260 px the table also
   ran past its panel. Now names break only between words (`break-word`), and **below 1360 px the ladder and Form and
   stats stack** (the layout the page already used below 1180 px), so the standings always have the width they need.
   Checked at 1280 / 1360 / 1380 / 1440 / 1920 px for both owners: no word split, no spill.
3. **"Form and stats" ended short of "The ladder"** (the owner's 2026-12-02 point 7): 48 px of empty glass under it at
   1440 px for Nova (and 222 px at 1280). Side by side the two panels now take the row's height and Form and stats gives
   its spare height to the faction rows, which spread over it (nothing added): both end at 940 px (were 940 / 892), the
   last line 21 px above the panel's foot (its padding). A new player (Wren) has one line there ("No match yet. Once
   ... plays, ..."); the panel is level with the ladder and the line sits in its middle (call 1).
4. **The Agent page's faction lock laid out 4 + 1 at 1440 / 1920 px** (Null alone on a row; 3 + 2 at 1024 / 1280).
   "Any faction", the default, now takes the whole first row and the four factions share the row under it at every
   width from 721 px up (two by two on a phone): checked at six widths.
5. **An open confirm on the Agent page was wiped by a full-page capture or by a window crossing 720 px** (render 111's
   debt): the shell redrew the whole page at the phone breakpoint. Only Home's tiles change there (each shows its S
   face), so only Home redraws now; the pages lay out by CSS. Checked: the confirm survives a full-page capture and 1440
   -> 600 -> 1440 px.
6. **Watch's arena had a replay's transport under a live match** (render 115's debt): scrub to the end, step forward
   past the present, a local 1x / 2x. A live head now gives the arena `live=1`: the stand-in feed releases moves on its
   own clock whatever the viewer does; Back and the scrubber reach only the released moves, Forward stops at the last
   one, the local speed button is gone (the page's "Ask for 2×" is the match's speed), "Go live" jumps back to the
   newest move and "● Live" (a dot and the word) shows when you're on it; the position line drops the match's length
   ("Turn 4 · move 7"; behind: "Turn 3 · move 5 · 5 moves behind"). A replay keeps the replay's transport. 8 checks in
   `watch/check.txt` ("the live transport").

## Measured (review-data.txt)

The Home's numbers match render 112's (no Home markup or CSS changed):

| Screen | <12 px text | <14 px | weights | controls < 3:1 | text min | primaries |
|---|---|---|---|---|---|---|
| Nova 1440 light | 17% | 78% | 2 | 0 | 4.83 | 1 |
| Nova phone dark | 13% | 84% | 2 | 0 | 6.32 | 1 |
| Wren phone light | 12% | 83% | 2 | 0 | 5.41 | 1 |
| Nova all-L | 20% | 82% | 2 | 0 | 5.23 | 1 |

The opening (`packs/review-data.txt`): one family, at most two weights, text 6.18:1 or more against the mean. One
control under 3:1 on each desktop screen that render 112 didn't have: the pick page's **"Probability"** (render 114),
an underlined text button with no edge by design; its affordance is its text and underline at 6.9:1, so the edge
measure's 1.00 is the measure meeting a link pattern, not a defect (judged pass, check 7). The Zero-Day takeover's
controls stay under 3:1 on purpose (the page covered), as at render 107 and 112.

Results (`results/check.txt`): text 5.32:1 lowest (light) and 5.56:1 (dark); no filled button; every control 24 px or
more; a 2 px focus ring on every stop.

## Part A checks

| # | Check | Home | Opening | Results | Agent | Watch |
|---|---|---|---|---|---|---|
| 1 | Grouping by space | pass | pass | pass (the pair now one row of two level panels) | pass | pass |
| 2 | Hierarchy | pass | pass | pass | pass | pass |
| 3 | No styling without meaning | pass | pass | **fixed** (the leaked outline on W–L) | pass | pass |
| 4 | Consistency | pass | pass | pass | **fixed** (the faction lock's rows) | **fixed** (a live match's transport) |
| 5 | Look-alikes behave alike | pass | pass | **fixed** (W–L looked like buttons) | pass | pass |
| 6 | Purposeful colour | pass | pass | pass | pass | pass ("● Live" red with the word) |
| 7 | Non-text contrast | pass | pass (Probability: a text button, see above) | pass | pass | pass |
| 8 | Text contrast | pass (4.83) | pass (6.18) | pass (5.32) | pass | pass |
| 9 | Not colour alone | pass | pass | pass | pass | pass (Live has its word) |
| 10 | One family | pass | pass | pass | pass | pass |
| 11 | Readable size | pass (small print is metadata) | pass | pass | pass | pass |
| 12 | Uppercase sparingly | pass | pass (NEW) | pass | pass | pass |
| 13 | Two weights | pass | pass | pass | pass | pass |
| 14 | No pure black | pass | pass | pass | pass | pass |
| 15 | Left-aligned | pass | pass | pass (Wren's one centred line: call 1) | pass | pass |
| 16 | Line height | pass | pass | pass | pass | pass |

Blockers and majors: three found (1, 2, 5), all fixed. Minors listed in `progress/render/quality-debt.md`: the live
transport's position line counts moves, not beats (a step can jump several moves); a stacked Results page at 1180-1360
px draws the faction bars very long.

## Calls for the owner (recommendation in brackets)

1. **A new player's Form and stats is a level panel with one line in the middle** [keep: the pair lines up, and the
   line says what will show there; the alternative is a short panel and a band of page under it].
2. **Results stacks the ladder and Form and stats below 1360 px** (was below 1180) [keep: side by side at 1280 px the
   names broke into two or three lines; stacked, the standings read in one line each].
3. **A live match's transport**: Back and the scrubber over the released moves, Go live, no local speed [keep; the
   speed stays the page's 2× vote].
