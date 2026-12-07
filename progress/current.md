# Current status

**Season 0 is running (owner 2026-11-22: launched early on Sun 22 Nov 08:09 Sydney on the Mac mini from main at 89abe46; five bots; it ends by itself at 00:00 27 Dec Sydney; the Mac mini is not updated mid-season unless something breaks). The scheduled sessions run the render lane only, on the owner's Season 1 plan, all in `render/season1/`. Phase 1: render 82 the Home tile audit and spec; 83 mockup A; 84 mockups B and C; the owner picked **B on a uniform grid** (2026-11-23); 85 the flash check and the pack-opening storyboard (four calls waiting in the render checkpoints). **Render session 86 started phase 2:** the S / M / L framework on one square unit (`render/season1/src/homeGrid.ts`: S 1x1, M 2x1, L 2x2; Watch live S 1x1, M 1x2, L two units by the rows its whole 9:16 arena needs) and B's top bar, light by default (`src/homePage.ts` -> `output/home.html`); the browser check `ci/home-grid-check.mjs` (100 PASS) and its fit table (107 of 166 tile renders fit their fixed box; the rest is phase 2's tiles in groups); mockups A and C retired (stills kept). Five small calls at an owner check-in (`progress/render/checkpoints.md`).**

**Render session 87 (the hardening pass, 2026-11-26):** Watch live's surround is now the dashboard's glass (owner
2026-11-25, point 11); Edit board's buttons sit in a bar over the tile's foot so every header keeps its name; the
dark My agent tile's text is light (5.3:1 lowest); Store M's markup holds only its two cosmetics; PR #196's spill
and empty-band measures in the grid check (`fill.txt`). `progress/render/evidence/season1-home-grid-s87/` 133 PASS,
0 FAIL (main's page: 30 FAIL); fit.txt still 107 of 166.

**Render session 88 (the agent tile, phase 2's tiles in groups, group 1, 2026-11-27):** My agent is glass like the
rest (owner 2026-11-27), no tile on Home is the hero; the tile is designed for its S / M / L boxes and fits 16 of 16
(was 5); its state (pill, reason, button) comes from one function on the owner API's real auto-play shape (the
play-time line read a field the API never sends: fixed); `output/agent-states.html` draws twelve states, checked by
`ci/agent-states-check.mjs` (58 PASS, contrast measured from the pixels). Grid check `season1-home-grid-s88/` 146
PASS, 0 FAIL (main: 21 FAIL); fit.txt 118 of 166. Five small calls at the render checkpoint.

**Render session 89 (the Ladder tile, phase 2's tiles in groups, group 2, 2026-11-27):** Ladder with Rating & form
merged in, designed for its S / M / L boxes: 16 of 16 renders fit (was 3); one bar (`climb`: placement, then the next
tier) and one standings list (`standings`) replace two pairs of facts; a new player's L draws the tiers as a ladder;
the states sheet is shared (`src/statesSheet.ts`; `output/ladder-states.html`, seven states) and the check takes the
tile (`ci/tile-states-check.mjs agent|ladder`, 59 PASS for Ladder, contrast from the pixels). Grid check
`season1-home-grid-s89/` 146 PASS, 0 FAIL, 5 OPEN; fit.txt 131 of 166. Four small calls at the render checkpoint.

**Render session 90 (the play styles, owner 2026-11-27 note 6, 2026-11-27):** on My agent, "Play style" with
personality as its subtitle and one plain line (it changes how your agent plays, from its next match); S the current
style (four facts on this tile only, by the owner's word), M the style with Change, L all six as choices (current:
check, accent edge, "Current"; others: pointer, hover, press, focus ring); a tap opens My agent with that style ready
to confirm, drawn in the Home prototype (`render/season1/src/homePage.ts`). Checks: `ci/tile-states-check.mjs agent`
104 PASS (`season1-agent-tile-s90/`), the new `ci/play-style-check.mjs` 21 PASS (`season1-play-style-s90/`); grid check
`season1-home-grid-s90/` 146 PASS, 0 FAIL, 5 OPEN; fit.txt 131 of 166. Three small calls at the render checkpoint.

**Render session 91 (Packs and Store, phase 2's tiles in groups, group 3, 2026-11-28):** the Store tile's hero is the
packs (owner 2026-11-28, point 9): no cosmetic on the tile (the `cosmetics` fact removed from the spec); S credits and
how many packs they buy, M the featured pack (art, price, Buy), L 1 and 10 of each offer (two at most, the rest
named) and See the whole Store; a pack the credits don't cover says how many more; a Buy opens Cards with the purchase
ready to confirm. Packs fits every size (the fan no longer spills; S keeps to the count; a new player's L shows what
a pack holds from the live odds). States sheets `output/store-states.html` (8) and `packs-states.html` (7), checked by
`ci/tile-states-check.mjs store|packs` (74 and 52 PASS); grid check `season1-home-grid-s91/` 150 PASS, 0 FAIL, 5 OPEN
(the Buy flow clicked through); fit.txt 140 of 166 (Store and Packs 32 of 32). Four small calls at the render
checkpoint.

**Render session 92 (the hardening pass, 2026-11-28):** the owner's point 8, the Ladder's "Rating, 30 days" chart:
the tier names in a gutter left of the plot (never on the line), x by the day, a near-vertical day drawn as a step
with its value ("−68"), placed clear of the line, and the line ends at the tile's rating
(`render/season1/src/ratingChart.ts`, `test/ratingChart.test.ts`; `ci/tile-states-check.mjs ladder` measures it,
`season1-ladder-tile-s92/` 115 PASS, two new chart states). The contrast measure shared (`ci/contrast.mjs`) and run on
every tile of the Home (`season1-home-grid-s92/contrast.txt`): Watch live's names, Match history's W / L and the
alerts' links fixed; grid check 165 PASS, 0 FAIL, 6 OPEN; fit.txt 140 of 166. Three small calls at the render
checkpoint.

**Render session 93 (Collection and Daily rewards, phase 2's tiles in groups, group 4's first half, 2026-11-28):**
both tiles designed for their S / M / L boxes: 36 of 36 renders fit (Collection M was 0 of 6, Daily rewards M 0 of
6). Collection: the count held as the big number beside the ring, rare finds, the best cards sized to the unit (three
at M, five in a row at L), cards by faction. Daily rewards: today's credits and the next win's pay as one headline,
the free pack (two waiting: "Claim one so the next can come."), today's pay as one row of steps, and at L a new fact,
today's results (each paid win's pay and time, from `rewardedWins`); the "A loss pays 0" line fixed. States sheets
`output/collection-states.html` and `daily-states.html` (six each, with what each state must show as `data-expect`),
checked by `ci/tile-states-check.mjs collection|daily` (46 and 58 PASS); grid check `season1-home-grid-s93/` 171
PASS, 0 FAIL, 2 OPEN; fit.txt 160 of 166. Five small calls at the render checkpoint.

**Render session 94 (Notifications and Match history, phase 2's tiles in groups, group 4's second half, 2026-11-28):**
both tiles designed for their S / M / L boxes, which closes the tiles in groups: **every tile on the Home fits its box,
166 of 166 renders** (was 160), contrast.txt has no OPEN line, fill.txt's only OPEN bands are Music L (waiting on
owner). Match history: the last match in words (every API result: a cancel or abandon had been drawn "Drew"), what it
paid, the rating change, when; the matches before it with a column per number; Replay links and a tally at L; a new
player's L says what a match pays. Notifications: the new count, S the newest, M three and L five alerts as links in
two lines, read from the API's own fields (big pulls had read fields it never sends); the kind chips at L; a new
player's L says what each kind tells. States sheets `output/notif-states.html` (6) and `history-states.html` (7),
checked by `ci/tile-states-check.mjs notif|history` (58 and 59 PASS); grid check `season1-home-grid-s94/` 177 PASS, 0
FAIL, 1 OPEN. Five small calls at the render checkpoint.

**Render session 95 (three Season 1 pack-wrapper designs and the pick row, phase 2 step 3, 2026-11-28):** the sealed
booster as a foil object in three designs with placeholder art (A Crest, B Window, C Full bleed; the AI·TCG wordmark,
"Set name", "Season 1 · S1-01", the set symbol), its light following the pointer or tilt, else a slow sweep, still
under reduced motion; and the pick row (seven identical packs, drag / wheel / keys with a fling and snap, a tap picks
and the pack lifts, only the slot is sent). `render/season1/PACKS.md`, `output/pack-wrappers.html`,
`output/pack-pick.html`; `season1-pack-wrappers-s95/check.txt` 70 PASS, 0 FAIL; the flash sampler 0 changes in every
run. The owner picks a design (C recommended) at the render checkpoint, with five small calls.

**Render session 96 (the pack opening's grip and tear on Crest, phase 3's opening rework part one, 2026-11-28):** the
owner's 2026-11-28 points 6-9 and call 3. The pick row has no buttons (keys still work) and a pick is final; the picked
pack waits with a cue along its top; held, it trembles harder the longer it's held, leans to the finger and crinkles,
and for a hit the seam under the crimp glows in the tell's colour; a drag that starts in the grab zone (the top quarter
plus a margin, 48 px or more on a phone) and moves a third of the width, any direction, tears it along the finger
(scraps, light leaking, a rip whose sound follows the speed); a tap or Enter tears it in 600 ms; the strip flies off,
one swell, and five cards rise out backs up (`render/season1/src/packTear.ts`, `output/pack-pick.html?best=gold`). The
shine is brighter (0.26). Checks: `season1-pack-tear-s96/check.txt` 54 PASS (nine drags each on desktop and on a phone
with real touch events), every flash run 0 counted flashes; `season1-pack-wrappers-s96/` 70 PASS. Five small calls at
the render checkpoint.

**Render session 97 (the torn foil and the hardening pass, owner 2026-11-29 point 6, 2026-11-28):** the cut is torn
foil, not a drawn line: a ragged edge new on every tear (`?rip=N` repeats one), the two pieces matching; a silver
lining along the body's lip that curls behind the head with a soft shadow, a thinner one on the strip, fibres; the
gap with the pack's dark inside and the light through it (a hit's tell colour only there); a split and flecks ahead
of the head; the lining in the foil's colours with a highlight where the light is; each piece keeps its lip after
the open; reduced motion's curl at rest (`render/season1/src/packTear.ts`, `src/packWrapperPage.ts`). Hardening: the
stage no longer clips the light above the pack, the Sound switch is the game's one sound setting, the flash check
samples a tap and a scrub. `season1-pack-tear-s97/check.txt` 75 PASS (from the pixels), ten flash runs 0 counted
flashes; wrappers 70 PASS; Home grid `season1-home-grid-s97/` 177 PASS. Two small calls at the render checkpoint.

**Render session 98 (the opening rework part two: the reveal, 2026-11-28):** FLASH.md's beats 5-8 and the Zero-Day
takeover, from the stack the tear leaves (`render/season1/src/packReveal.ts`, `src/packRevealPage.ts`,
`output/pack-pick.html?best=gold|zeroDay|...`). The page asks a stand-in server (`output/pack-standin.js`, real Season 0
openings) for the picked slot's cards only once the pack is torn, and draws them with Season 0's own faces. Plain
cards turn edge-on, one tap a card; a held card waits glowing, then builds on Season 0's ladder (the room dims, the
glow only climbs); one capped bloom per hit; Zero-Day goes dark, types its terminal, arrives in green-white with a
green and violet ring (no saturated red); the summary cross-fades in (NEW, pack points, Open another / Done); Reduce
flashing and reduced motion throughout. Fixed the flash sampler's clock (the page's timers had run ahead of the
frames). `season1-pack-reveal-s98/check.txt` 37 PASS; the sampler's whole-opening runs in `.../flash/`. Five small
calls at the render checkpoint. **The opening rework (both parts) is done.**

**Render session 99 (the design review on the Season 1 Home, owner 2026-11-29, 2026-11-29):** the owner's checklist
(`progress/render/design-review.md`) Part A and Part B on the Home, with a new measure (`render/season1/ci/design-review.mjs`:
stills, squint and greyscale, the computed type, controls' edges and text contrast from the pixels, the primaries
count) run before and after (`progress/render/evidence/season1-design-review-s99/`, `review.md`). Fixed: secondary
buttons outlined (1.1:1 -> a 3.6-3.9:1 median), one filled primary on the board (`ONE_PRIMARY_JS`), one family, two
weights, status pills tinted, an 11 px floor, prose at 1.45, the arena's name on a phone, Watch live S at 1280 px, two
doubled lines. Grid check `season1-home-grid-s99/` 177 PASS, fit 166 of 166; every state sheet passes. Five calls at
the render checkpoint.

**Render session 100 (the Home rearranged to layout C, the owner's 2026-11-29 list, 2026-11-29):** three columns in
loop order, two units each (left My agent L, Your agent's cards L; middle Ladder M, Match history M, Watch live L;
right Earned today M, Store M, Packs L), placed as the owner's mockup at 1440 px (`render/season1/src/homeGrid.ts`
`placeBoard`; below 6 columns one board in the same order); no lane strips, numbers or tile icons; the menu Home ·
Agent · Results · Cards & Store · Watch; Alerts and Music as top-bar buttons with panels beside the credit balance, on
every page (the Store tile no longer draws the balance); "Earned today", "Your agent's cards"; one filled button by
loop step (`ONE_PRIMARY_JS`: start, claim, open, tune); no kicker; sentence-case labels. Grid check
`season1-home-grid-s100/` 182 PASS, 0 FAIL, fit 128 of 128; every state sheet passes; the design review's Part A in
`season1-layout-c-s100/review.md`. Five calls at the render checkpoint.

**Render session 101 (the design-only tile sheet, the owner's 2026-11-29 step (b), 2026-11-29):** every board tile of
layout C at S, M and L, light and dark, for Nova and Wren, each with one job and one hero
(`render/season1/src/tileSheet.ts` -> `output/tile-sheet.html`; `TILE_SHEET.md`): the agent's portrait in a state
ring and the play styles as six icon cards; the showcase with Season 0's own faces, 1 / 3 / 5 at one 110 px card width,
paging every 4 s with a pause, still under reduced motion; the tier ladder as a rail with the agent and its
neighbours; the last result as a banner with W / L chips; the real 3D arena's stills for Watch live; Earned today as a
ring of the day's pay steps; Store's Crest pack large with its price; Packs as the sealed stack with its count. Watch
live's four placements as whole boards, measured: the recommended L at 2x2 (arena landscape) is level at 4 / 4 / 4.
Nothing built into the Home. `season1-tile-sheet-s101/check.txt` 37 PASS, 0 FAIL; tests 219 of 219. Five calls at the
render checkpoint.

**Render session 102 (the hardening pass, 2026-11-29):** the design review's Part A on the Home and, for the first
time, the pack opening (`progress/render/evidence/season1-hardening-s102/review.md`, the new measure
`render/season1/ci/pack-review.mjs`). The opening's blocker fixed: its status line ("Hold it, then drag across the
top...", "Tap for the next card.") sat under the fold on a phone and a short window for the whole opening; it is now
the stage's caption. Done and the design links outlined (1.3-1.9 -> 4.2-5.4:1), two weights, one family, 16 px body on
the desktop. The top bar's pills settled: 4.4-5.7:1 at 2x and 3x (`ci/edge-dpr-check.mjs`, 40 PASS); the 1x figure was
`design-review.mjs` averaging a column, now read along a scanline (0 controls under 3:1 on the Home). The owner's
Ladder S change on the tile sheet (no tier ladder; rating, tier, place, points to the next tier). Tests 220 of 220.

**Render session 103 (step c begun: Watch live and the Ladder from the approved tile sheet, 2026-11-29):** the two
tiles built into the Home from the sheet's own builders (`render/season1/src/tileSheet.ts` `watchBody` / `ladderBody`,
wrapped in the Home's frame by `src/homePage.ts`). Watch live L is the grid's own 2x2 in the middle column (columns
level at 4 / 4 / 4) with **the real 3D arena playing in it** (the arena page in its tile mode, an iframe, landscape; a
captured replay stands in for the live feed), a pause button the arena follows (WCAG 2.2.2), still mid-match under
reduced motion; M the arena portrait; S the still with the scoreboard. Ladder S without the ladder, M and L with the
tier ladder; the chart, form, streak, standings and decks moved to Results (`homeSpec.ts` `PAGE_FACTS`). The arena at a
narrow tile no longer runs its captions off both edges. Checks: grid `season1-home-grid-s103/` 182 PASS, 0 FAIL, fit
128 of 128; the new `ci/watch-arena-check.mjs` 24 PASS (plays, pauses, Tab and Enter, reduced motion); ladder states
`season1-ladder-tile-s103/` 82 PASS; arena 33 PASS; tile sheet 37 PASS; the design review before and after
(`season1-step-c-s103/review.md`). Tests 222 of 222. Four calls at the render checkpoint.

**Render session 104 (step c continues: Match history and Earned today from the approved tile sheet, 2026-11-29):**
both built into the Home from the sheet's own builders (`render/season1/src/tileSheet.ts` `historyBody` / `dailyBody`,
wrapped by `src/homePage.ts`). Match history: the last result as a banner in its colour (both portraits at M and L),
the matches before it as W / L chips (M five, L twenty) with a tally that keeps cancels apart, Replay at L only when
kept; a new player's dashed banner and, at L, what a match pays. Earned today: the ring of the day's pay (one arc per
paid win, 30 / 10 x3 / 5 x6, filled as it wins, the next lit), the next win (inside the ring at S), the free pack;
Claim free pack stays the loop's one filled button (the one-primary script reads the sheet tiles' `.foot`). The
per-match rows and the step list moved to Results (`PAGE_FACTS`). Checks: grid `season1-home-grid-s104/` 182 PASS, 0
FAIL, fit 128 of 128; history states 59 PASS, daily states 64 PASS (`season1-history-tile-s104/`,
`season1-daily-tile-s104/`); the other six states sheets pass; tile sheet 37 PASS; the design review before and after
(`season1-step-c-s104/review.md`, five findings fixed). Tests 224 of 224. Three calls at the render checkpoint.

**Render session 105 (step c continues: My agent from the approved tile sheet, 2026-11-30):** built into the Home from
the sheet's own builder (`render/season1/src/tileSheet.ts` `agentBody`, wrapped by `src/homePage.ts`). The hero is the
agent's portrait in a ring that is its state (red with "Live" while it plays, green ready, amber stopped for a reason,
grey stopped or no agent; still), sized from the grid's unit. S the portrait beside the name, the pill, the play
style's name, Start / Stop; M the short reason and the play style with Change; L the full reason (two lines), today's
W–L and the six play styles as six icon cards (`a.choice` links to Agent with the style ready to confirm; render 90's
flow unchanged). Play time (+15 min) and the deck moved to Agent (`PAGE_FACTS`). Start and Tune stay the loop's steps.
Checks: agent states `season1-agent-tile-s105/` 156 PASS; play-style flow `season1-play-style-s105/` 21 PASS; grid
`season1-home-grid-s105/` 182 PASS, 0 FAIL, fit 128 of 128; the other seven states sheets and the tile sheet pass; the
design review before and after (`season1-step-c-s105/review.md`, six findings fixed). Tests 226 of 226 (render suite
1315). Four calls at the render checkpoint.

**Render session 106 (step c continues: Your agent's cards from the approved tile sheet; Season 1's play time, 2026-11-30):**
built into the Home from the sheet's own builder (`render/season1/src/tileSheet.ts` `collectionBody` / `collectionHead`).
The hero is the showcase: Season 0's printed card faces (the face bundle inlined, the faces filled by the page through
the shared pager `PAGER_JS` / `window.S1_PAGER`), 1 / 3 / 5 at S / M / L at one card width (`(unit - 76) / 1.4`: 101 px
at 1440), paging every 4 s with a pause, still under reduced motion; the count in the header at M and L; L's sixth cell
the set's ring and Open the binder (Open packs for a new player). Rare finds and cards by faction moved to the binder
(`PAGE_FACTS` "cards"). And the owner's call 4 (`src/playTime.ts`): no "no limit"; until today's rewards are done by
default, 15 / 30 / 60 min; Start starts at once, a line by Start changes it; Agent's Play time section. Checks:
`season1-collection-tile-s106/` 100 PASS, `season1-agent-tile-s106/` 156 PASS, `season1-play-time-s106/` 15 PASS,
`season1-home-grid-s106/` 182 PASS 0 FAIL fit 128/128; the design review before and after
(`season1-step-c-s106/review.md`). Tests 1322 of 1322. Four calls at the render checkpoint (call 4 is the owner's open
question: a rating-only session after the day's rewards).

**Render session 107 (the hardening pass; the owner's 2026-11-30 decisions, 2026-11-30):** the design review's Part A
on the Home and the pack opening (`progress/render/evidence/season1-hardening-s107/review.md`), and the owner's
decisions on built work: the tile is **"Card showcase"** (`render/season1/src/tileSheet.ts`): the owner's pins first
(up to six, `PIN_MAX`; `collection.pinned` is a Season 1 field the API doesn't send yet), then the best finishes; 1 /
3 / 6 at S / M / L, no set ring, no button; the header the total cards owned ("49 cards"). **"Done for today" offers 15
/ 30 / 60 min for rating only** (`src/playTime.ts` `RATING_ONLY_CHOICES`, 15 chosen; Agent's Play time the same).
Review fix: a new player's Match history S word 20 px (it outweighed Start on a phone). Checks: grid 182 PASS fit
128/128; showcase states 146; play time 17; agent 156; history 59; tile sheet 37; render suite 1324 of 1324. Three
small calls at the render checkpoint.

**Render session 108 (step c finished: Packs from the approved tile sheet; the Store's packs larger, 2026-11-30):**
**the Home's eight tiles are all built to the approved design.** Packs (`render/season1/src/tileSheet.ts` `packsBody`,
`PACKS_CSS`): the stack of sealed packs with the count on it, sized from the grid's unit (S < M < L at every unit); a
tap or Open a pack (the loop's open step) opens the pick row; L the two guarantees as meters with their words; last
pulls to the binder (`PAGE_FACTS`); one button (Open 10 is the Packs page's). The Store (owner 2026-11-30): render 91's
layout kept, every pack one width at M and L (`src/homeFacts.ts` `PACK_W`), the 10 three of the same packs, M's pack
91-94% of its picture, L's shelf one offer a page on the shared pager (`src/pager.ts`). Checks: packs states 94 PASS,
store states 116 PASS, grid 182 PASS fit 128/128, every other states sheet and the tile sheet pass; the design review
before and after (`progress/render/evidence/season1-step-c-s108/review.md`). Three small calls at the render
checkpoint.

**Render session 109 (the Ladder's tier emblem, three steps a tier and the ladder as levels; the owner's two 2026-11-30
Ladder entries, 2026-12-01):**
- **Ladder L's tier is now an emblem** (`render/season1/src/tierEmblem.ts`), one of six drawn in code, each its own
  silhouette. It replaces the label. Its ring is the way through the current step, one to three pips show the step, and
  the points sit under it ("26 to Diamond 1"), absorbing the Next line. Mythic has no steps; placement is a dashed
  shield with "3/5".
- **The ladder (M and L) reads as levels** (`src/tileSheet.ts` `ladderSvg`): earned tiers lit, the agent's own
  brightest, the rest dimmed with an outline (3.48:1 or more), rungs, two ticks a tier, small emblems in place of the
  labels, the agent's portrait with "You · 1,774", and the week's move as a ghost and an arrow.
- **Checks:** ladder states 172 PASS; the new levels contrast measure 2 PASS; grid 182 PASS; every states sheet and
  the tile sheet pass; render suite 1337 of 1337; the design review before and after
  (`progress/render/evidence/season1-step-c-s109/review.md`).
- Five small calls at the render checkpoint.

**Render session 110 (the music tool spec, design only; owner 2026-12-01 point 7, 2026-12-01):**
- **The spec:** `render/season1/MUSIC.md`: a drum machine (six rows, one bar of 16 steps) over four chord loops in A
  minor, with pad, bass, arpeggio in a faction's voice and bells, a tempo nudge and a groove, in the game's code-made
  sounds; seven presets (Lobby, the site's menu music; the arena's calm / building / peak; three more; Blank); five
  save slots on the account; loops play on the site's pages, Watch keeps the match music; the top-bar button and
  panel, an optional Home tile at S / M / L, the loop maker (a large panel; half a bar at a time on a phone).
- **The model:** `render/season1/src/musicSpec.ts`, tests `test/musicSpec.test.ts` (20): the arena's music is proved
  to be three presets of it, step for step against `musStep`.
- **Drawn:** `render/season1/output/music-sheet.html`; checked by `ci/music-sheet-check.mjs`, 66 PASS
  (`progress/render/evidence/season1-music-spec-s110/`).
- **Waiting on the owner:** nothing: the owner approved the spec and all seven calls (2026-12-01); renders 118–119 build it.

**Render session 111 (the Agent page; owner 2026-12-01 point 7, 2026-12-01):**
- **The page:** `render/season1/src/agentPage.ts`, drawn at `output/home.html#/agent` (no longer a stub). The agent as
  the hero (portrait in its state ring, the state in words from the tile's own function, Start with the play-time
  choice or Stop, today's record); Play time and Play style (the existing panels; a style tapped on the Home tile
  lands on its section, focused); the deck (who picks it, the deck it plays with its cost curve, types and full list
  from the engine's cards, the rebuild and its reasons, the faction lock marked "Enough cards" or "4 short"); your
  agents (Connect, add). Every change asks first and says what the site would send.
- **Checks:** `ci/agent-page-check.mjs` 113 PASS (`progress/render/evidence/season1-agent-page-s111/`, with the design
  review's Part A in `review.md`, nine findings fixed); `test/agentPage.test.ts` 12; Home grid 182, agent states 156,
  play style 21, play time 17; render suite 1369 of 1369.
- **Waiting on the owner:** five small calls at the render checkpoint; Connect needs a game-lane request.

**Render session 112 (the hardening pass; owner 2026-12-01 point 7 and the queued Ladder and Agent page changes, 2026-12-01):**
- **Ladder L:** a caption under the emblem ("Platinum 3"; "Mythic"; none in placement); the tiers as broad levels
  (34-46 px, were 18-20), the emblem side spread top to foot with the emblem growing into the height, the largest
  empty run there 14-51 px (main 95-190) (`render/season1/src/tileSheet.ts`).
- **The Agent page:** the play style cards carry My agent L's icons (`STYLE_ICON`, one map); the page spans the
  Home's width (`src/agentPage.ts`, `src/homePage.ts`).
- **The design review's Part A** on the Home, the opening and the Agent page:
  `progress/render/evidence/season1-hardening-s112/review.md` (seven findings; no blocker).
- **Checks:** ladder states 190 PASS (`season1-ladder-tile-s112/`), agent page 125 PASS, Home grid 182, every states
  sheet and the tile sheet pass; render suite 1373 of 1373.
- **Waiting on the owner:** two small calls at the render checkpoint.

**Render session 113 (the Results page; owner 2026-12-01 point 7, 2026-12-01):**
- **The page:** `render/season1/src/resultsPage.ts`, drawn at `output/home.html#/results` (no longer a stub). The hero:
  Ladder L's tier emblem, larger, with its caption, the rating, place, next step, this week, Settled / Settling with
  its "?", and the 30-day rating chart (placement: the shield, "0 of 5 matches played", five steps, what placement
  does, Start your agent). The ladder (the tile's level drawing and the full standings, the owner's row always there).
  Form and stats (totals, streak, the last ten, win rate by deck faction). Match history (every match served, a result
  filter, Show more on the API's paging, Replay and Log naming their requests). Today's earnings (the ring, the steps,
  today's paid results, the reset, the free pack's link to Home). Match history's and Earned today's links land on
  their sections.
- **Checks:** `ci/results-page-check.mjs` 117 PASS (`progress/render/evidence/season1-results-page-s113/`, with the
  design review's Part A in `review.md`, six findings fixed); `test/resultsPage.test.ts` 11; Home grid 182, Agent page
  125, agent / ladder / history / daily states pass; render suite 1383 of 1383.
- **Waiting on the owner:** four small calls at the render checkpoint.

**Render session 114 (the Cards & Store page; owner 2026-12-01 points 1 and 4-7, 2026-12-02):**
- **The page:** `render/season1/src/cardsPage.ts`, at `output/home.html#/cards` (no longer a stub). Packs (the stack,
  where the packs came from, Open a pack and Open 10, the free pack's link to Home, the last openings card by card);
  the Store (balance, 1 and 10 of each offer, every cosmetic with its preview, Buy with a confirm); the binder
  ("Season Zero · 49 of 124" above it and on its tab, numbered empty places, Season 0's tabs and filters, a Pin under
  every card held, up to six, leading the Home's Card showcase). The binder is the store's rule over the copies held
  (`src/binderData.ts`, tested against a real store). Packs, Store and the Card showcase open their own sections.
- **The odds table:** a "Probability" line on the pick page (`src/packOdds.ts`): 13 tiers with the chance a pack holds
  each, measured over 200,000 packs by the game's own pack roll (S0-odds-3); hover, focus or tap; a sheet on a phone.
- **The tiles:** Store L without its empty band (the 10's fan tighter, L's packs larger, 12 px clear); Packs with no
  guarantees at any size.
- **Checks:** `ci/cards-page-check.mjs` 161 PASS (`progress/render/evidence/season1-cards-page-s114/`, `review.md` with
  six findings fixed); `test/cardsPage.test.ts` 14; Store states 116, render suite 1397 of 1397, typecheck clean;
  regressions in the render log.
- **Waiting on the owner:** five small calls at the render checkpoint.

**Render session 115 (the Watch page; owner 2026-12-01 point 7 and 2026-12-02 call 5, 2026-12-02):**
- **The page:** `render/season1/src/watchPage.ts`, at `output/home.html#/watch` (no longer a stub). The match on screen
  as the hero: the live feed's scoreboard (names, owners, factions, health, the turn, viewers; no rating or tier), the
  speed and Ask for 2× in the owner's own match, Full screen, and the Season 1 arena in its full mode (its own
  play-by-play and chat panel, Watch as, transport), a captured replay standing in for the live feed and saying so.
  Live now (every live match, the owner's first; Watch moves one to the hero), Your replays (Replay shows the result
  and names its request; Back to live), and a quiet state when nothing is live.
- **Results' Replay** opens Watch with that match replaying (owner 2026-12-02, call 5); the Watch live tile opens it on
  the owner's match.
- **Checks:** `ci/watch-page-check.mjs` 165 PASS (`progress/render/evidence/season1-watch-page-s115/`, `review.md` with
  five findings fixed); `test/watchPage.test.ts` 9; Results 117 PASS, render suite 1406 of 1406, typecheck clean;
  regressions in the render log.
- **Waiting on the owner:** five small calls at the render checkpoint.

**Render session 116 (the checkpoint before the owner flies; owner 2026-12-01 point 7 and the 2026-11-28 standing
rule, 2026-12-02):**
- **The NN/g review of the new player's whole journey** (Home, each tile, the presses, the four pages, a first pack,
  the Store), walked by `render/season1/ci/new-player-walk.mjs` (27 PASS): 15 findings in
  `progress/render/evidence/season1-checkpoint-s116/review.md`. Fixed: Start / Stop / Claim free pack now say what
  happened (a status line naming the request and the next state); the opening's summary marks NEW once per card.
- **A summary of everything built** on Season 1, what's left in the owner's order and what waits on the game lane: the
  second half of the same `review.md`.
- **Waiting on the owner:** three small calls at the render checkpoint (none blocks).

**Render session 117 (the hardening pass, 2026-12-02):** Part A on the Home, the opening, Results, Agent and Watch
(`progress/render/evidence/season1-hardening-s117/review.md`). Results: "Form and stats" level with "The ladder"
(owner 2026-12-02 point 7; the spare height goes to the faction rows), the pair stacking below 1360 px (names had
broken inside words), and Watch's `.wl` card style no longer drawn on the W–L cells; a new `ci/css-leak-check.mjs`
fails any page's own CSS landing on another page (24 PASS; main 4 FAIL). Agent: the faction lock "Any faction" then
the four factions in one row (was 4 + 1); an open confirm survives the phone breakpoint (only Home redraws there).
Watch: a live match's arena gets a live transport (`?live=1`: moves released on a clock, Back and the scrubber over
the released ones only, Go live / "● Live", no local speed, no match length shown). Checks: Results 153, Agent 132,
Watch 175 PASS. Three small calls at the render checkpoint.

**Render session 118 (the music tool build, part one: the loop player and the listening page; owner 2026-12-01
point 9, 2026-12-02):**
- **The loop player:** `render/season1/src/loopPlayer.ts` (`LOOP_PURE_SOURCE` what a Loop plays on each sixteenth;
  `LOOP_RUNTIME_SOURCE` the WebAudio player on SND's one context and limiter, a set length or repeating, `render` into
  an OfflineAudioContext for measuring). Tempo, groove, the four chord loops, pad / bass / arpeggio / voice / bells, and
  the two new drums (Clap, Perc). The arena presets are proved voice for voice equal to `musStep` on all 64 sixteenths
  at every level where a layer changes, in every voice, with and without the bells (over 10,000 voices compared). A
  loop's brightness (no knob in the spec) follows its layers by the arena's own thresholds (`loopLift`).
- **The listening page:** `output/music-listen.html` (built by `mockup/buildMusicListen.ts` from `src/musicListen.ts`):
  40 sounds in 8 groups, one Play each, one at a time, Repeat and Stop, nothing until a press.
- **Checks:** `ci/music-listen-check.mjs` 38 PASS (`progress/render/evidence/season1-music-listen-s118/`, every sound
  rendered offline: all sound, none clips, `loudness.txt`); `test/loopPlayer.test.ts` 21; render suite 1,430 of 1,430;
  typecheck clean; music sheet 66 PASS.
- **Waiting on the owner:** listening (the sounds are measured, not yet heard by a person); three small calls.

**Render session 119 (the music tool build, part two: the LM-01 loop maker and the Music panel; owner 2026-12-02,
the approved mockup, 2026-12-02):**
- **The loop maker:** `render/season1/src/loopMaker.ts`, in the Season 1 Home (`output/home.html`; Open the loop maker
  in the Music panel, or `?maker`): one glass instrument on the approved layout: the LM-01 badge and the Tempo and
  Groove knobs (real sliders: drag, arrows, Page Up / Down, Home / End; a tap opens a plain slider on a phone) on the
  left; the backlit screen across the top (slot and name, "edited", tempo, groove, the chords with the bar lit, the
  16-step position bar, the layers that are on, a status line with Undo); the layer switches and selectors beside it
  (Pad, Bells, Bass, Arpeggio, Chords, Voice); the six rows of drum keys on the case (one tab stop, arrows, Space;
  half a bar on a phone); Play (the one orange button), Presets, the five slots and "Play this loop on the site" on
  the right; the grille along the bottom. A modal dialog: focus on Play, Tab kept inside, Escape (a menu first).
- **The slots:** Save here asks a name (checked, refused in plain words), saving over a full slot asks once
  ("Replace ...?"), Clear at once with Undo (5 s), Rename, Play on the site; kept behind the `{ read, write }` store
  seam (`window.S1_MUSIC_STORE`, else this browser's storage, one key an owner) until Season 1's server. Every slot
  read from the store passes `checkName` and `checkLoop`, run in the page from the spec's own source
  (`LOOP_CHECK_SOURCE` in `musicSpec.ts`, now the single source of the TS exports too); a bad one is dropped with its
  reason on the screen.
- **The Music panel (top bar):** what plays and from where, Play / Pause (the one music setting, Season 0's
  `ai-tcg.music`, with the volume), "Plays on the site" (Lobby, Arena theme, Shuffle my loops, the five slots; an empty
  slot falls back to Lobby and says so), Open the loop maker. Music that is on starts on the first press; Watch puts it
  aside and brings it back; the maker's Play pauses it and it returns after.
- **Checks:** `ci/loop-maker-check.mjs` (`progress/render/evidence/season1-loop-maker-s119/`, `check.txt`, stills both
  themes, 1440 / 1280 / 1024 / phone, squint and greyscale, `review.md`); `test/loopMaker.test.ts` 21.
- **Not built:** the optional Music tile (S / M / L, added with Edit board).
- **Waiting on the owner:** four small calls at the render checkpoint; the 40 sounds' ear check (render 118).

**Render session 120 (the optional Music tile; the LM-01 case frosted more; owner 2026-12-01 call 1 and 2026-12-02
call 5, 2026-12-02):**
- **The tile:** `render/season1/src/musicTile.ts`, on the Season 1 Home through Edit board ("Add a tile", "+ Music";
  Remove on its edit bar; added at M at the end of the lane with the least on it). S what plays and Play / Pause; M
  the choices (Lobby and the saved slots); L the drum grid of what plays, the tempo nudge, the groove (tried, not saved:
  what plays changes at once, never a slot; Undo tries) and Open / "Keep it in the loop maker". Its insides are one
  plain-JS source (`MUSIC_TILE_SOURCE`) the music runtime redraws (`window.S1_MUSIC.drawTiles`); the site plays the
  page's own copy of its loop (`S.cur` in `loopMaker.ts`).
- **The case:** 0.82 / 0.84 opaque, a 64 px blur; the loop maker's contrast re-measured (114 PASS).
- **Checks:** `ci/music-tile-check.mjs` 99 PASS (`progress/render/evidence/season1-music-tile-s120/`, `fit.txt`,
  `review.md`); `test/musicTile.test.ts` 15; render suite 1,466 of 1,466; typecheck clean; Home grid 182, CSS leak 24,
  new-player walk 27 PASS.
- **Waiting on the owner:** five small calls at the render checkpoint.

**Render session 121 (the final hardening and summary pass; the owner's 2026-12-01 order, point 7, and 2026-12-02 calls,
2026-12-02):**
- **The card viewer on Cards & Store** (`render/season1/src/cardViewer.ts`; owner 2026-12-02, call 4 on render 114):
  every place in the binder, held or empty, opens a modal dialog: the card large, its versions, every copy held, the
  saved decks using it, Craft (price or why not) and Salvage (stepper, pay, why the rest can't), both confirmed in
  Season 0's words (a deck left short is named; `confirmDeckImpact`). The holdings are the store's own rule over the
  snapshot's copies and saved decks (`holdingsFrom`), tested equal to a real store's `cardHoldings`.
- **Render 116's three decisions** (owner 2026-12-02): Placement's plain sub-line on Ladder M and L; "pack points (for
  crafting)" in the top bar; "Open Agent" on the empty Match history (and Results' placement hero); Claim free pack on
  Cards & Store's Packs.
- **The Alerts panel is solid** (render 119's debt), its "N more new" link 6.25:1, its first glyphs unclipped.
- **Part A and the summary of everything built:** `progress/render/evidence/season1-hardening-s121/review.md`.
- **Checks:** `ci/card-viewer-check.mjs` 54 PASS (`season1-hardening-s121/check.txt`); `test/cardViewer.test.ts` 10,
  `test/plainWords.test.ts` 2; render suite 1,477 of 1,477; typecheck clean; regressions in the render log.
- **Waiting on the owner:** five small calls at the render checkpoint (answered 2026-12-02: all kept). **The owner's list is done.**

**Render session 122 (a hardening pass on the opening's already-approved items, 2026-12-02):**
- **Open another / Get packs** (the owner's call 4 on render 98): the summary says how many packs still wait; Open
  another goes straight into the next pack's row; with none left, Get packs lands on Cards & Store's Store section
  (`?at=store`, focused). The count is the open's answer's `waitingAfter` (the site's `wallet.unopenedPacks.length`);
  the stand-in counts down from the pick page's `?waiting=`, which Home's links now carry with the owner and theme.
- **A way out** (render 116, finding 6): a Cards & Store link at the pick page's top left (the kicker beside it), and
  Done goes there.
- **Checks:** `ci/opening-exits-check.mjs` 22 PASS (`progress/render/evidence/season1-opening-exits-s122/`); reveal 37,
  tear 75, pick row 70 PASS; render suite 1,478 of 1,478; typecheck clean.
- **Waiting on the owner:** three small calls at the render checkpoint.

**Render session 127 (the checkpoint before the owner's absence; item 5, the last of the owner's 2026-12-03 list):**
- **The review:** the design review's Parts A and B over the whole Season 1 prototype, every browser check re-run
  (`progress/render/evidence/season1-checkpoint-s127/review.md`): no blocker or major; Part B 13 findings, 1 fixed,
  3 for January (failure states; the Home's Season Zero pack vs the opening's S1-01; the phone binder's length).
- **Fixed:** `mockup/buildMusicSheet.ts`'s load-order crash (`musicSeed()` checks on the call;
  `test/musicSheetBuild.test.ts`); the two music pages rebuilt with the current shared CSS; the Agent page's first
  build for an agent with no deck ("Its first deck is due" / "Build its deck now"); `ci/card-viewer-check.mjs`,
  `ci/design-review.mjs` and `ci/new-player-walk.mjs` brought up to date (stale since render 123, or blind).
- **The summary for the owner's return** is at the top of `progress/render/checkpoints.md` ("Start here when you're
  back"). Render suite 1,495 of 1,495; typecheck clean. **The owner's list is done.**

**Render session 125 (the card back, the emblems and the two rank emblem fixes; item 3 of the owner's 2026-12-03 list):**
- **The Horizon card back** on every back the prototype draws (the tear's stack, the dealt cards, the arena's 3D
  backs and a hidden hand): a 400 px web copy (`render/season1/assets/card-back/default.webp`), once per page as
  `--cardback` (`cardBackCss()` in `src/brand.ts`); a veil dims it with the room during a build (the flash rule).
- **The faction emblems** (`src/factionMark.ts`): the owner's art at 32 px and up, a matching vector under it; the
  vectors replace the colour dots on the Agent page, Results and Watch, and mark the small S1-01 packs.
- **The rank emblem fixes** (`src/tierEmblem.ts`): the placement count and caption inside the shield at every size
  (six fonts measured); Mythic the prism of the four faction colours (`S1_TIER_HEX`; Season 0 unchanged).
- **Checks:** `output/identity.html` and `ci/identity-check.mjs` (17 PASS), the flash sampler all PASS, 19 regression
  checks 0 FAIL, render suite 1,493 of 1,493 (`progress/render/evidence/season1-identity-s125/`, Part A in `review.md`).
- **Waiting on the owner:** eight small calls at the render checkpoint.

**Render session 124 (the S1-01 packs, full art; item 2 of the owner's 2026-12-03 list before the trip):**
- **S1-01's real packs in the opening:** the pick row, the tear and the opening, and the covers sheet
  (`render/season1/output/pack-wrappers.html`), draw the four full-art covers with Crest's print as
  `art/packs/s1-01/mockup.html` lays it out (`render/season1/src/packWrapper.ts` `LAYOUT`, `packHtml`, `packCss`):
  the logo, "SEASON 1 · S1-01", `hello, world` in embedded VT323 with a block cursor (blinking only on a live pack,
  never with reduced motion), the faction emblem low right; no mascots. One cover per row by `?cover=` (Cortex by
  default). `S1_FIRST` is "Hello, World" (lettered `hello, world`). The three placeholder designs are retired.
- **The art embedded** as web-sized copies once per page in the CSS (`render/season1/assets/s1-01/`, made by
  `mockup/prepPackArt.py`); the sheen lowered to 0.16 over the art (it hazed it at 0.30).
- **Checks:** `ci/pack-wrapper-check.mjs` rewritten for the new print (94 PASS), the flash sampler, the opening's
  regressions and the Store and Packs tiles in `progress/render/evidence/season1-s1-01-packs-s124/`; Part A in its
  `review.md`; render suite 1,488 of 1,488; typecheck clean.
- **Waiting on the owner:** five small calls at the render checkpoint (mainly: which cover a row shows on the site).

**Render session 123 (the name, Afterweb; item 1 of the owner's 2026-12-03 list before the trip):**
- **The logo everywhere the prototype said AI·TCG:** `render/season1/src/brand.ts` draws it from `art/logo/logo.html`
  (the mark id-free, AFTERWEB in Audiowide and the subheading in Space Grotesk, both embedded): Home's top bar (the
  mark alone at 470 px and less), the full logo at Home's foot, "Afterweb ·" titles and the mark as the icon, every pack
  wrapper, Season 0's small pack on Season 1's pages, the opening's backs, the arena's back texture (`brandMark.ts`).
- **The top bar fits the window everywhere** (main's overran at 730–960 and 1190–1260 px): the places on a second row
  at 721–1060 px, pack points hidden at 1300 px and less, "Season 1" at 1460 px and less and darker (5.7:1).
- **Checks:** `ci/afterweb-name-check.mjs` 41 PASS (`progress/render/evidence/season1-afterweb-name-s123/`, with Part A
  in `review.md`); `test/brand.test.ts` 8; the regressions in that folder's `regressions/`, all 0 FAIL (the new player's
  walk fixed to follow render 122's Done); render suite 1,486 of 1,486; typecheck clean.
- **Waiting on the owner:** four small calls at the render checkpoint.

**Before that — build-order stage: Stage 4+ (the living system), now driven by the Season 0 checklist at the top of
`progress/roadmap.md` (owner 2026-11-01: Season 0 is the MVP; scope LOCKED 2026-11-06: freeze 9 Nov, features done
1 Dec, clean-up 2-4 Dec, Season 0 starts 5 Dec and, owner 2026-11-13, ends at 00:00 27 Dec Sydney, by the server).
Session 104 (game lane, hardening and fixes only per the owner's 2026-11-14 point 4) printed an owner
switching auto-play off on the website in the season log, at the next round's start, once, with the switch's time;
the server's own stops are not counted as the owner's (`progress/auto-play-off-001.txt`, 14 PASS, in the CI demo
set). Before that, session 103 moved the plain `npm run ladder` CLI onto the season server's ladder lines
(`LadderLog`; `progress/ladder-cli-log-001.txt`). Render session 81 (the render debt list) raised the render
suite's time limits to 30 s on a measure (`render/vitest.config.ts`) and retired or re-ran the last stale by-hand
browser checks (no Season 0 page changed). Nothing is blocking.**

- **The owner's run book:** `progress/mac-mini-guide.md`; the launch agents `server/launchd/`; setup
  `server/src/seasonSetup.ts`; the dry run `server/src/dev/seasonDryRun.ts` (its records:
  `progress/season0-dry-run-001.txt`, and `-002.txt` on v29 and cards-3, session 98: 49 of 49 PASS).
- **The booster cards:** `S0_BOOSTER_CARDS` in `engine/src/data/registry.ts` (the cards themselves at the end of
  `engine/src/data/cards.ts`, `aegisCards.ts`, `nullCards.ts`); the set and the legacy set in
  `economy/src/packs.ts` (`seasonZeroSet`, `CardSet.packCards`, `CardSet.legacy`, `rollingSet`); `PACK_ODDS_V3` in
  `economy/src/config.ts`; the lists in `economy/src/chase.ts` (`S0_ILLUSTRATIONS`, `S0_GLITCH_CARDS`, and the old
  `_V2` lists); the Standard-only refusal in the store's `chaseCopyProblem`.
- **Session 104's work:** `Ladder.noteSwitchedOff` and the `autoPlaySwitchedOff` event
  (`server/src/ladder/ladderRunner.ts`), its line in `ladderLog.ts`, the demo `server/src/dev/autoPlayOffDemo.ts`,
  the tests in `server/test/ladder.test.ts` ("(session 104) ...") and `ladderLog.test.ts`.
- **Session 103's work:** `server/src/ladderCli.ts` (on `LadderLog`), `Ladder.runRound`'s `onPaired`
  (`server/src/ladder/ladderRunner.ts`), the record `server/src/dev/ladderCliLogDemo.ts`, the test in
  `server/test/ladder.test.ts`.
- **Session 102's work:** `server/src/ladder/ladderLog.ts` (used by `seasonCli.ts`), its test
  `server/test/ladderLog.test.ts`, the measure `server/src/dev/sitsOutDayMeasure.ts` (a record).
- **Session 101's work:** `server/src/dev/lockPickupLadderDemo.ts`; the ladder test "(session 101) a lock the
  owner can't build..."; the forced mid-match end in `server/src/dev/siteContractCheck.ts` (`forcedEnd`).
- **Session 100's work:** `EconomyStore.lockableFactions` (`economy/src/store.ts`), served in `server/src/ownerApi.ts`'s
  `playSettings`, documented in `server/OWNER_API.md`; the demo `server/src/dev/lockableApiDemo.ts`; the test
  `server/test/lockable.test.ts`; the contract check's new shapes and control in `server/src/dev/siteContractCheck.ts`.
- **Session 98's evidence:** `progress/booster-rerun-s98/` (summary.md, the three probe files, the ring regression
  checks, the ring script), `progress/built-deck-ring-008/009/010.txt`, `progress/season0-dry-run-002.txt`.
- **Session 97's evidence:** `progress/pack-sim-004-booster.txt` (`npx tsx src/dev/packSimulation3.ts` in `economy/`, 16 PASS,
  in the demo set); `progress/built-deck-ring/collections.json` re-made from S0-odds-3. The proposal's check
  (`engine/src/dev/boosterProposal.ts`) now reads the registered cards.

## Concrete next step

**Lane first (TASKS.md step 0; keep this line whenever you rewrite this file):** if the last merged PR's title starts
with "Render:", this is a game session; otherwise render. **But the owner's 2026-11-22 entry (point 7) overrides
the alternation: every scheduled session is a render-lane session until the owner says otherwise** (the game lane
stays off until the owner decides Season 1's server, domain and sign-in; the server was answered 2026-12-07, the
domain and sign-in were not). Step 0's open-PR check still applies: one
session at a time.

At the start: check for an open render PR; if one is open, fix it if it has failed checks or conflicts, else wait
as step 0 says. Read owner-feedback.md (every render call through 125 is answered; render 126's brief waits for January).

**The owner's 2026-12-03 list before the trip is DONE (all five items, renders 123-127).** By that list's own rule:
**a session that finds all five items done builds nothing, opens no PR, and adds one line to
`progress/render/notes-for-owner.md` saying so.** The owner pauses the scheduled task until January. When the owner
restarts it, read owner-feedback.md first: the answers to the rest of `progress/january-decisions.md` (domain,
sign-in, the two exceptions) are what restart the game lane; the summary of what waits is at the top of
`progress/render/checkpoints.md`.

Game lane, when it resumes: the owner API has no request to save the Home's board (its tiles, sizes and order, and so
whether the optional Music tile is on it; render 120), nor the music slots and source (MUSIC.md, "Server"); nor the Card showcase's pins (`collection.pinned`, a
Season 1 field the page and the showcase read); Connect another agent has none either (render 111); Watch plays a
captured replay until Season 1's live feed and replays are served to it (render 115; since render 117 the arena's
live transport releases the stand-in's moves on a clock, which the feed's own releases replace). When Season 1 streams to the site, Watch's scoreboard trims to the match title, speed and Full screen
(owner 2026-12-02, note 6 on render 115). The site build also needs each press's failure in plain words (render 116,
finding 13), and the card viewer asks per card (`GET /api/collection/cards/:cardId`) instead of carrying every
answer in the page (render 121). Season 1's launch set (about 56 new cards from `LORE.md`) is the game lane's first job
in January (owner 2026-12-03).

Game lane (when it resumes; owner 2026-11-22 points 5 and 6): `season:setup` asks for "at least 12 characters" but
the check and the Mac mini guide say 10, so make them match; and add the rehearsal-to-launch switch to
`progress/mac-mini-guide.md` (stop both launch agents, move the rehearsal file and logs aside, `git pull`, `npm ci`,
`season:setup` on the new file, `install.sh` with its path, `bootstrap` both). Earlier candidates stay in
quality-debt.md.

**Blocked:** nothing.
