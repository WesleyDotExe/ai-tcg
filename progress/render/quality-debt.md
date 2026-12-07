# Render lane — quality debt

The render lane's own self-audit (RENDER.md guardrail 4: the shared
`progress/quality-debt.md` belongs to the game lane). Started in render
session 19, a hardening pass. It lists where the spectator render falls
short of DESIGN.md's arena bar and principle 2 (a human must enjoy
watching) right now. Most important first. Each session updates it; fixed
items are removed, with the fix in `log.md`.

## The checkpoint before the absence (session 127)

Session 127 ran Parts A and B over the whole Season 1 prototype (`progress/render/evidence/season1-checkpoint-s127/`).
What still falls short:
- **No failure, loading or offline state anywhere** (Part B 11, since render 99): each press's 409, a tile that can't
  load, the season ended. For the site build, but nothing in the prototype shows what they look like.
- **The Home's Store and Packs tiles draw Season Zero's pack; the opening draws S1-01's** (Part B 4). Right for the
  data (Season 0's server sells only Season Zero) but a new player sees two different packs a tap apart.
- **Cards & Store on a phone is 12,118 px tall** (all 202 binder places in one column; Part B 9). The section links and
  filters help; a collapsed binder or its own view is for the site build (the page is approved as is).
- **Two music checks are flaky:** `music-listen`'s shaker peaks between -38.1 and -40.6 dBFS run to run against a
  -40 dBFS floor (random noise, unseeded); `loop-maker`'s position-bar step comparison failed once while playing. Seed
  the noise in the offline render or give the shaker its own floor; give the step comparison a frame of slack.
- **Checks are run by hand, one by one;** renders 123-126 didn't re-run the card viewer check and its stale 1280 px
  line sat failing on main. There is no single runner for all 32 scripts (this session used a scratch script). A
  `ci/run-all.mjs` that writes one summary would stop the next drift.
- **Minors (Part A):** the phone's top bar puts "Cards & Store" on two centred lines under its icon; "Card showcase"
  and "Watch live" wrap to two lines in a one-unit header on a phone (by design since render 109, but it is the only
  two-line header text on the board); a phone's board leaves one empty unit beside Packs.
- **Body text under 16 px on the Home's tiles** (77-84% under 14 px) remains the owner's render 99 call; noted so it
  isn't forgotten when the site's tiles are built.
- **Headless Chromium only:** no real phone, browser other than Chromium, screen reader or person has used the
  prototype.

## The January decision brief (session 126)

Session 126 wrote `progress/january-decisions.md` (no code). What still falls short:
- **Prices are from public pages and secondary reviews on one day,** not quotes; Hetzner's in particular disagreed
  between sources. Re-check the live pages before buying.
- **Domain availability was not re-checked** (the registry was unreachable from the session).
- **The server size and the 10 GB a month storage figure are estimates** (Season 0's 35 KB a match times an assumed
  20 matches an owner a day), not the load test the launch gate requires.
- **Passkeys and recovery codes have not been tried in this codebase;** the brief says what they are, not how hard
  they are to build on Season 0's sign-in.

## The card back, the emblems and the rank emblem fixes (session 125)

Session 125 drew the Horizon on every back, the faction emblems (art large, vector small) and fixed the placement badge
and Mythic's colour (`progress/render/evidence/season1-identity-s125/`). What still falls short:
- **The vectors are judged by eye against the art,** at 3x in headless Chromium; no real screen or the owner has seen
  them. Swarm's eggs and Cortex's eye are near the limit of what reads at 10 px (the Store pack).
- **The arena's 3D back draws a stand-in for a moment** (the mark on the dark ground) until the art decodes; on a slow
  device that moment may be visible. The page carries the art, so it is short, but it was not measured.
- **The back's veil was tuned on one flash run per finish** (plain, gold, Zero-Day, gold with Reduce flashing); a
  Prototype run and a phone-size field were not sampled this session.
- **Mythic's single colour (#999b97) is close to Placement's grey (#9aa0b8)** in the few places one colour is used (the
  chart's floor line, a dim outline); names and shapes tell them apart, but a colour-only reader would not.
- **The arena pile's label still reads "Standard back"** (the API's item name) under the Horizon.
- **The Home's tiles mark no faction with the new vectors** (none drew a faction dot); the Collection tile's "Cards by
  faction" bars are still words and bars only.
- **The pick page grew by about 66 KB** (the back) and the arena pages by the same.

## The S1-01 packs (session 124)

Session 124 put S1-01's four full-art covers with Crest's print on the pick row, the tear and the opening
(`progress/render/evidence/season1-s1-01-packs-s124/`). What still falls short:
- **The Home's Store and Packs tiles still draw Season 0's pack** (the server sells only Season 0's); only the design
  tile sheet draws S1-01 on the Store. When Season 1's Store has its own offer, the tiles take `packHtml`.
- **The torn strip and the scraps keep render 97's silver foil look;** with full art the strip that flies off is the
  top of the illustration, which reads right, but the lining's colours were tuned on the dark placeholder foil and
  have not been looked at again on the four covers frame by frame.
- ~~The emblems are photos shrunk to 128 px; at the Store's 62 px pack a 10 px dot~~ (session 125: the vector under 32 px).
- **The cover a row shows is a query parameter** (`?cover=`); nothing chooses it for the owner yet (checkpoint call 1).
- **The pick page is about 520 KB** with the art inside; fine for a prototype, not for a phone on a slow line.
- **No real-device look:** the art's colours and the cursor's blink were judged in headless Chromium stills only.

## The name, Afterweb (session 123)

Session 123 put the Afterweb logo everywhere the Season 1 prototype said AI·TCG (`progress/render/evidence/season1-afterweb-name-s123/`,
`check.txt` 41 PASS, `review.md`). What still falls short:
- **The card backs are an interim:** the mark over AFTERWEB on the old navy back (the opening) and on the old chevron
  back (the arena), not the owner's Horizon back (`art/card-backs/default.png`); item 3 of the owner's list.
- **The tablet's top bar (721–1060 px) is a second row,** checked for fit and contrast in headless Chromium only; how
  it feels on a real tablet, and whether the places' row should centre or stretch, is unjudged.
- **The wallet's pack points now hide from 1300 px down** (was 1180): a 1280 px laptop no longer sees them in the top
  bar (they are on Cards & Store and in the Alerts panel's words).
- **About 36 KB of embedded fonts (base64) on every page that shows the logo** (Audiowide and Space Grotesk, so the
  pages stay self-contained). Fine for a prototype; the site build serves the two fonts once, cached.
- **The arena draws the mark on a 2D canvas** from the same numbers; its glow is a canvas shadow, not the CSS
  drop-shadow, so it reads a little softer than the page's copies.

## The opening's ways out and on (session 122, a hardening pass)

Session 122 built the owner's call 4 on render 98 and render 116's finding 6 (`progress/render/evidence/season1-opening-exits-s122/`,
`check.txt` 22 PASS). What still falls short:
- **The count is the stand-in's, carried in the link.** Home's "Open a pack" adds `?waiting=` (with the owner and
  theme), and the stand-in counts down from it; the site's pick page reads the wallet and the open's answer instead.
  Home's own numbers don't change after an opening (the fixture is fixed), so Cards & Store still says 11 waiting
  after Nova has opened three.
- **Every next pack in the prototype is the same plain pack** (the stand-in has one opening per `?best=`, and Open
  another drops `best`); the walk proves the routing, not a varied run of packs.
- **On a 390 x 844 phone the centre pack now ends at 837 px** (the back link's row cost ~12 px after the kicker moved
  beside it and the top padding tightened): 7 px from the fold, inside the check but with little room; a longer
  kicker or a wrapped back row would push it off.
- **Leaving mid-reveal:** the back link stays clickable under the reveal's dim (the dim takes no pointer), but it is
  dimmed out of sight while cards turn; coming back to a half-revealed pack (the site's `GET
  /api/packs/:packId/opening`) is not drawn here, so the prototype just shows Cards & Store.
- The Prototype takeover (point 3) is still queued.

## The final hardening and summary pass (session 121): the card viewer, render 116's decisions, the Alerts panel

Session 121 built the card viewer on Cards & Store (`render/season1/src/cardViewer.ts`), render 116's three decisions and
the Alerts panel's solid fill (`progress/render/evidence/season1-hardening-s121/`, `review.md`). What still falls short:
- **Never used by a person.** Opening, walking, craft and salvage confirms are scripted clicks and keys in headless
  Chromium; the dialog's feel on a real phone (its length: the card above the facts, about two screens) is unjudged.
- **The page carries every viewer entry and face** (202 places per owner, about 230 KB each with the faces; home.html
  1.4 MB -> 1.9 MB). The live site asks per card (`GET /api/collection/cards/:cardId`, served by Season 0 already); the
  prototype has no server, so it carries them. Not a site-build pattern to copy.
- **Craft and Salvage name the request and change nothing:** the copies, the counts, the pack points and the binder
  don't update after a "send", so a person can't see the result (the same stand-in as Buy and Open 10).
- **Non-text contrast on the viewer's controls was not sampled** (the stepper's and chips' outlines on its solid fill);
  they use the page's `--edge`, measured on the lighter glass before.
- **Prototype runs' versions in the viewer** say nothing about how many were found (the copies can't give the
  season-wide count, as the binder).
- **The confirm's "can't be undone"** is the prototype's words; Season 0's own salvage confirm has no Undo either, but a
  site build might want one within a few seconds (as the loop maker's Clear).
- Minor: a disabled Craft at the playable limit reads as a pale block (opacity .55), the Season 0 pattern; Previous /
  Next walk the filtered places of the open tab only (not across tabs); the dialog at 1280 x 720 is taller than the
  screen (the backdrop scrolls).

## The optional Music tile and the frosted case (session 120)

Session 120 built the optional Music tile (`render/season1/src/musicTile.ts`,
`progress/render/evidence/season1-music-tile-s120/`) and frosted the LM-01 case. What still falls short:
- **Never tried by a person.** Add / Remove, the tries and the keys are scripted clicks in headless Chromium.
- **The board isn't remembered** in this prototype: an added Music tile (like any Edit board change) is gone after a
  reload. Season 1's server needs a board setting (a game-lane request, with the slots').
- **Five saved slots at 1280 px shorten the choices to a letter or two** (one row by design, call 4); measured only for
  Nova's three and Wren's none. No owner state with five slots in the fit table.
- **L's playhead is not drawn** on the tile (only the loop maker's moves); a person trying steps while it plays can't
  see where the bar is. Left out on purpose (nothing on Home moves by itself), not asked.

## The music tool, part two (session 119)

Session 119 built the LM-01 loop maker and the Music panel (`render/season1/src/loopMaker.ts`,
`progress/render/evidence/season1-loop-maker-s119/`). What still falls short:
- **Never played by a person.** Everything is driven by scripted clicks and keys in headless Chromium; the knob drag
  feel, the key size on a real phone and the sound by ear are unjudged.
- **The slots live in one browser** (localStorage behind the seam): another device, or cleared site data, loses them.
  The server routes in MUSIC.md wait on the game lane.
- **A tempo change while playing keeps the old echo time** (the loop player sets the dotted-eighth delay at Play only);
  small, but audible on big jumps.
- **Minor (design review):** the slot thumbnails are 64 x 20 px dot pictures, faint at a glance; the screen's status
  line leaves an empty band when there's nothing to say.

## The music tool, part one (session 118)

Session 118 built the loop player and the listening page (`render/season1/src/loopPlayer.ts`, `src/musicListen.ts`,
`progress/render/evidence/season1-music-listen-s118/`). What still falls short:
- **No person has listened.** Every sound is measured (it sounds, doesn't clip, its loudness is written down), but the
  ear check is the owner's; the measures can't say the Clap sounds like a clap.
- **The runtime's `voice()` is a copy of MUS's** (musicFx.ts keeps its own inside its closure). The arena equality is
  proved on the voice lists, not on the WebAudio graph; a change to one `voice()` won't reach the other.
- **Swing in headless Chromium is checked as data** (the off sixteenths' times), not heard.

## The hardening pass (session 117)

Session 117 ran Part A on the Home, the opening, Results, Agent and Watch (`progress/render/evidence/season1-hardening-s117/review.md`)
and fixed three blockers / majors and two debt items. What still falls short:
- **The CSS leak check covers page blocks only.** It fails a page's own CSS landing on another page or on Home; a
  tile's shared block landing on a page (render 115's `.wt` was one) is not flagged, since the pages reuse the tiles'
  drawings on purpose. Short, unprefixed class names remain the risk (`.wl`, `.wr`, `.pg`, `.why` are shared or scoped
  now, but nothing stops a new one).
- **The live transport is driven by a clock over a captured replay**, not a feed: its release pace is the replay's
  beat timing at 1x, and the 2× vote doesn't change it. "move N" counts the replay's frames, so a step can jump
  several (a beat holds several frames).
- **Results stacked at 1180-1360 px** draws the faction bars across the whole page width (long bars, short words).
- **A new player's Form and stats** is a level panel with one line in its middle (call 1 at the render checkpoint).

## The new player's journey (session 116, the NN/g review)

Session 116 walked it (`progress/render/evidence/season1-checkpoint-s116/review.md`, `walk.txt` 27 PASS). Fixed: Start /
Stop / Claim free pack now say what happened; the opening's NEW once per card. Open, most important first:
- **No failure, loading or offline state anywhere in the prototype** (finding 13, P1): a claim with none waiting, Start
  once today's rewards are maxed or the season has ended (409s), a tile that couldn't load. The site build needs each
  in plain words. Not assessed by any check.
- **The status lines after Start / Stop / Claim are the prototype's stand-in** for the tile redrawing from the server's
  answer; they name the request rather than showing the next state (the agent-states sheet draws that state).
- Minor: the pick page's four-line gesture paragraph (finding 10); My agent M's line cut mid-sentence at 1440 px
  (finding 12); "Set name" / "S1-01" placeholders on the packs (finding 5).

## The Watch page (session 115)

Session 115 built the page (`render/season1/src/watchPage.ts`, `progress/render/evidence/season1-watch-page-s115/`).
What falls short:
- **The arena is a stand-in:** one of two captured replays plays under the live scoreboard, so its turn, board and
  health differ from the scoreboard's; the words say so. Season 1's live feed (`GET /api/live/:id?from=N`) isn't wired
  in (it needs Season 1's server; the arena would play the feed's steps as they are released).
- **Chat** is the arena panel's "coming soon" tab.
- **The quiet state** (nothing live) is checked by showing its head on the page, not on a quiet snapshot; the viewer
  count is the snapshot's 0 everywhere; no featured group (Tournament, Top rated) is in the snapshot, so the groups'
  order is unit-tested only.
- **Your replays** lists what the history call served (6 of Nova's 23); no paging here (Results has it).

## The Cards & Store page (session 114)

Session 114 built the page (`render/season1/src/cardsPage.ts`, `progress/render/evidence/season1-cards-page-s114/`),
the pick page's odds table (`src/packOdds.ts`) and the Store L / Packs tile changes. What falls short:
- **Pins aren't saved:** they live in the prototype's page state; the owner API has no request to save them (a Season
  1 request for the game lane, beside `collection.pinned`). The Card showcase's own note on Home ("Your best finishes
  first...") doesn't change when pins are made on the page (the faces do).
- **One set only:** the set tabs, the binder's per-set faces (only the first set's faces are made) and the odds table
  (Season Zero's) are untested with a second set; Season 1's set has no odds table of its own yet.
- **The binder draws every place at once** (124 places, up to ~50 faces per tab): fine for one set, may want paging.
- **The odds are measured, not computed:** 200,000 rolls at build time (~0.6 s); a row is good to about two figures
  (the Jackpot pack's 1 in 1,900 against the config's 1 in 2,000). The test bounds each row against the config.
- **The binder's Prototype runs don't say how many were found** (a season-wide count the copies can't give; the live
  site reads it from the binder call).
- **Store cosmetics:** a boast's preview is its emblem, not the boast playing; the card back / avatar / arena kinds
  (none on sale in Season 0) would draw a bare hexagon.

## The Results page (session 113)

Session 113 built the page (`render/season1/src/resultsPage.ts`, `progress/render/evidence/season1-results-page-s113/`).
What falls short:
- **Log goes nowhere:** it says the request the site would send; the log has no viewer. (Replay opens Watch since
  render 115.)
- **Show more and the filter work on what the snapshot served only** (6 of Nova's 23 matches): a long list, a filter
  over many pages, and a full ladder (dozens of agents) are untested; the standings have no paging or "jump to me".
- **The ladder drawing keeps its tile size** (252 x 400), leaving ~40 px of glass beside the table at 1440 px.
  (Render 117: the pair now ends level and stacks below 1360 px.)
- **The rating chart reuses the tile's 30 days**; no longer range or per-match view.
- **Part B (the NN/g walk)** not run on the page (render 116's checkpoint).
- The states sheets now carry the Results CSS too (they share the Home's stylesheet): ~150 lines of unused CSS each.

## The hardening pass (session 112): Ladder L's caption and space, the Agent page's icons and width

Session 112 ran Part A on the Home, the opening and the Agent page and built the owner's queued changes
(`progress/render/evidence/season1-hardening-s112/review.md`). What falls short:
- **Ladder L at a 191 px unit (1280 px) letterboxes its ladder:** the drawing keeps its proportions, so with the
  emblem side held at 168 px the ladder is shorter than its column there (`close-L-new-191-light.png`).
- **The ladder's levels are capped at 372 px tall** (the drawing's own height), so at a 231 px unit a band of glass sits
  under Bronze, beside the button (`close-L-placed-231-light.png`). The cap keeps the levels from stretching; a taller drawing at larger units would close it.
- **The emblem's size now follows the column's height** (container query units): any browser without them falls back
  to half the unit, as before (no break, just the old empty band).
- **Part B (the NN/g walk)** was not run in this pass, as the checklist says (it is for render 116's checkpoint).

## The Agent page (session 111)

Session 111 built the page (`render/season1/src/agentPage.ts`, `progress/render/evidence/season1-agent-page-s111/`).
What falls short:
- **Connect sends nothing anywhere:** no connect request exists in the owner API (notes for the owner, session 111).
- **Start / Stop on the hero don't change the prototype's state**, as on the Home tile; the flows that do change
  (deck, lock, connect, style) are confirmed in words only.
- **The cosmetics loadout has no Season 1 home yet** (call 4).
- **Rebuild now's job is not read back:** the prototype says "Building..." and stays there; the site would poll
  `GET /api/play/rebuild` and show done or failed (the failed text is drawn from `rebuild.job.error`, untested in a
  browser because the snapshot has no failed job).
- **Part B (the NN/g walk) not run on this page**; render 116's checkpoint should include it.

## The music tool spec (session 110, design only)

Session 110 wrote and drew the spec (`render/season1/MUSIC.md`, `output/music-sheet.html`). What falls short:
- **Nothing is heard.** The spec is silent by decision 24, so Clap and Perc (new voices), the three non-arena chord
  loops and the swing amounts are judged on paper only. The build's first step should be a listening page.
- **The desktop loop maker leaves about 100 px spare right of the grid** at 1040 px wide; the panel could be narrower
  or the steps larger. Left for the build.
- **The slots need a server** that doesn't exist (the game lane is off). Until then the build would keep them in the
  browser, which loses them on another device.
- **The fit check reads the drawings at their drawn size;** the tile at a 191 px unit (1280 px) is not drawn or measured.


## The Ladder's emblem and levels (session 109)

Session 109 built the tier emblem, the three steps and the ladder as levels (`progress/render/evidence/season1-step-c-s109/review.md`).
What falls short:
- **The emblems are code-drawn placeholders**, six SVG silhouettes; the January art plan may replace them with
  commissioned art.
- **The steps live only on the Season 1 Home.** No server computes them yet, and the tile derives them from the rating
  and the tier floors. When Season 1's server exists, the step should come from it, or the two may disagree at a
  boundary.
- **A week's move under about 20 rating points draws no ghost**, only the arrowhead on the portrait's edge (call 5).
- **The ladder's names are shortened by a character estimate** (6.3 px a character), not measured. The states check
  passes, but a wide-glyph name could still run long.
- **Store L's empty band and the Packs tile's guarantee bars** (owner 2026-12-01 items 1 and 4) wait for the next
  session that touches the Store or Packs.

## Step (c) finished (session 108): Packs, the Store's packs larger

Session 108 built Packs from the sheet and the Store's larger packs (`progress/render/evidence/season1-step-c-s108/review.md`).
What falls short:
- **The pick row the Packs tile opens is the prototype:** seven identical Crest packs, not the owner's own count or
  their Season 0 wrapper; a real pick row reads `packs.unopened`.
- **Store L has an empty band under the shelf** (about 90 px at 1440, call 1), and **Store S's band** is still OPEN in
  the grid check's fill measure (51%), unchanged by the owner's word on the Store's layout.
- (Session 109: the Ladder's tier emblem and the ladder as levels built; see above.)
- **The sheet's own Store drawing is now a record only** (the Home keeps render 91's layout); the sheet and the Home
  differ on that one tile on purpose.

## The hardening pass (session 107): the Card showcase, rating-only play, Part A

Session 107 ran Part A on the Home and the opening and built the owner's 2026-11-30 decisions
(`progress/render/evidence/season1-hardening-s107/review.md`). What falls short:
- **Pins are a field the Season 1 API must add** (`collection.pinned`, card ids, up to six): the snapshot has none,
  so the Home shows the fallback; only the states sheet's two made-up cases show pins. The binder, where pins would be
  made, is a stub page.
- **A pinned card isn't marked on its face** (screen readers hear ", pinned"; L's line says it): call 2.
- **Rating-only play is drawn, not real**: Start does nothing in the prototype, and the server side (no credits after
  the day's rewards, a rating-only session timed) waits for Season 1's server.
- **Tile text is still 11-14 px** (the owner's C3 at render 99) and the opening's summary chips 10-11 px.
- **The full-page stills show a band** where the fixed background stops in the capture; a real screen doesn't, but
  every review's stills carry it (a viewport-by-viewport capture would remove it).
- (Session 108: Store and Packs built; the line above.)

## Step (c) continues (session 106): Your agent's cards; Start's play time

Session 106 built Your agent's cards and Season 1's play time (`progress/render/evidence/season1-step-c-s106/review.md`).
What falls short:
- **Two of the eight board tiles are still render 100's**: Store and Packs (next session, with the shared pager).
- **The card faces are Season 0's placeholder art.** (Session 107: pins built on a Season 1 field; see above.)
- **The cards are 101 px at 1440** (the sheet's 110): the faces' small print is under 8 px at 1280 (82 px wide); it is
  a picture of the card (named for screen readers), but a person can't read a card's text on the tile.
- **Start / Stop and +15 min do nothing real in the prototype** (no server); the play-time choice lives in the page's
  memory only. "Paid wins left" is read from Season 0's day schedule; Season 1's rewards may differ.
- **The pager's hover-to-hold and swipe were not tried on a real phone**; only headless Chromium.

## Step (c) continues (session 105): My agent from the tile sheet

Session 105 built My agent into the Home (`progress/render/evidence/season1-step-c-s105/review.md`). What falls short:
- **Agent, where the deck went, draws only Play time (session 106) and Play style** in the prototype; the deck is
  still only tested for that page, not drawn.
- **Start / Stop do nothing in the prototype** (the play-time choice by Start came back in session 106).
- **L's full reason is clamped to two lines** at 191 px ("...or its time runs out" goes to the title), call 3.
- **The portrait is the agent's generated avatar**, not art; every agent's ring looks alike apart from its colour.
- **The ring's state is colour plus the pill's words**; "Live" is the only state written on the ring itself.
- **Not tried by a real hand on a real phone** (headless Chromium, both themes, three units).

## Step (c) continues (session 104): Match history and Earned today from the tile sheet

Session 104 built two more approved tiles into the Home (`progress/render/evidence/season1-step-c-s104/review.md`).
What falls short:
- (Session 105: My agent built; three tiles left, listed above.)
- **Results, where Match history's rows and Earned today's step list went, is a stub page**: an owner who wants the
  per-match credits and rating changes has nowhere to read them in the prototype yet.
- **Match history M shows five chips, the sheet ten** (call 1): with the six matches the snapshot serves, M and L
  look much the same; the API pages ten at a time, so L's twenty is never reached by the real data here.
- **Earned today S's "next +5" sits inside the ring at 11.5 px** (call 2), a label on a picture, under the 16 px body.
- **The ring's lit arc** is a 45% tint with a soft glow; at S with 5-credit arcs it is a thin sliver, easy to miss.
- **Claim free pack does nothing in the prototype** (`data-go="home"` redraws Home): a real claim needs the owner
  API's claim call and the pack landing in Packs.
- **Not tried by a real hand on a real phone** (headless Chromium, both themes, three units).

## Step (c) begun (session 103): Watch live and the Ladder from the tile sheet

Session 103 built two approved tiles into the Home (`progress/render/evidence/season1-step-c-s103/review.md`). What
falls short:
- (Session 104: Match history and Earned today built; four tiles left, listed above.)
- **The arena in Watch live is a captured replay**, not the featured live match its S scoreboard names; the owner API
  has no live stream. It loops after a 6 s hold. Asked at the checkpoint (call 1).
- **The loop is not checked in a browser** (a whole match runs about a minute and a half; the check stops at the pause
  and play). Its code path is three lines in `arenaClient.ts` `schedule()`.
- **The embed reloads the arena on every redraw of the Home** (a theme switch, Edit board, a page change and back):
  the match starts again. A real site would keep the frame across redraws.
- **On a phone the arena's near hand is cut at both edges** of the 1x2 frame (its fan is wider than the frame), and
  under 300 px wide the zone captions and the pile counts are hidden.
- **The ladder's tier names are 11 px** and the neighbours' names on L 11.5 px (secondary labels on a picture). The
  share of text under 12 px on the Home rose from 17% to 22-23% at 1440 px, mostly because the two tiles lost text.
- **Ladder S and M have no button** (as the sheet drew them; the arrow opens Results): the grid check allows "at most
  one" for the sheet's tiles. Asked at the checkpoint (call 2).
- **The facts that moved to Results and Watch** (`PAGE_FACTS`) have no page to land on yet: Results and Watch are
  stubs in the prototype.
- **Not tried by a real hand on a real phone**: the arena embed and its pause were driven in headless Chromium.

## The hardening pass (session 102): the pack opening against the design review

Session 102 ran Part A on the opening for the first time and fixed its blocker and majors
(`progress/render/evidence/season1-hardening-s102/review.md`). What still falls short:
- **The instructions paragraph above the stage is prototype copy** and on a phone pushes the stage half a screen down;
  the site's opening teaches with the status line only. It stays on the prototype page for the owner.
- **The status line is a caption over the stage's bottom edge:** on a very short window (under about 560 px) a tall
  card in the deck can reach it; the line has a shadow but its contrast over a card face isn't measured.
- **The summary's small line is 12.5 px and the fan's chips 10-11 px** (labels on card art); not 16 px.
- **The flash sampler was not re-run** after the status line moved (no light changed: the line has no glow, and the
  room's dim still covers it); the tear and reveal checks were.
- **The owner's queued opening item (answers to render 98, point 3) is still open:** a Season 1 Prototype takeover
  within the flash budget (point 4, Open another / Get packs, was done in render 122).
- **`design-review.mjs`'s old edge readings in render 99-101's evidence** are low for round pills (the measure, not
  the page); their `review-data.txt` files are left as they were run.

## The Season 1 tile sheet (session 101, design only, fenced off in render/season1/)

Session 101 drew every board tile at S / M / L as a design sheet (`render/season1/TILE_SHEET.md`). What falls short:
- **It is a sheet, not the Home**, except Watch live and the Ladder (built in render 103 from the sheet's own builders).
  Step (c) builds the rest; until then the sheet and the Home disagree on purpose.
- **Text contrast is not measured on the sheet.** `ci/contrast.mjs` reads the Home tile's structure (headline, body,
  footer); the sheet's tiles are laid out differently. The design review runs per tile when each is built.
- **Watch live's stills are a captured replay**, not the live match the scoreboard names (the page says so). On the
  Home (render 103) the tile runs the real arena, still on the captured replay (see above).
- **The board previews are drawn at CSS zoom 0.4**, where the card faces' container-query text sizes misread; they are
  layout stills, not tile stills (the tile rows above them are the tiles).
- **The showcase's cards are a fallback order** (finish, rarity, newest) until the owner decides on pins (call 3);
  the owner API has no "pinned cards" field yet.
- **Season 1's first set has no price**; the Store's shelf uses Season 0's 100 as a stand-in and draws the waiting
  packs as Season 0's (the snapshot's packs are S0).
- **The pager has no visible prev / next buttons**: wheel, swipe and the arrow keys page it, plus its own pause. A
  touch user without a swipe habit sees only the pause and the page count. Decide with the owner when it is built.

## The Season 1 Home in layout C (session 100, fenced off in render/season1/)

Session 100 rearranged the Home to the owner's layout C (`progress/render/evidence/season1-layout-c-s100/review.md`).
What falls short now:
- **The middle column is 7 rows to the sides' 4 at 1440 px** (Watch live L's 5 units under Ladder and Match history):
  1,154 px of empty page under the outer columns, and the arena outweighs the loop's first step in the squint still.
  Built as the owner's mockup placed it; the tile sheet (render 101) measures four placements and recommends Watch
  live L at 2x2 (4 / 4 / 4 rows), waiting on the owner's mark.
- **Store S has no hero since the balance left it** (51% empty band, OPEN in `fill.txt`): the tile sheet (render 101)
  draws its hero (the Crest pack large with its price); built in step (c).
- **Below 6 columns there are no columns**: at 1024 px and on a phone the loop's tiles run on as one board (2 empty
  cells at 1024). Whether the 4-column board should keep two columns of the loop is undecided.
- **Tune is drawn hidden in the markup** and shown by script: with scripts off a playing agent's tile shows only Stop
  (fine), but the decision lives in `ONE_PRIMARY_JS`, not in the data. When the Home is served, the server should mark
  the step.
- **The alerts panel reuses the old Notifications tile's facts** inside a `.tile` wrapper for their CSS; a panel of its
  own (and the Alerts page behind "All alerts") is still a stub.
- **The page names in Season 0's facts** ("Open Stats", "Earnings in Stats") are relabelled in `homePage.ts`
  (`RELABEL`), because mockup B's record page shares `homeFacts.ts`; one source of names would be cleaner.

## The Season 1 Home against the design review (session 99, fenced off in render/season1/)

Session 99 ran the owner's design review (Part A and Part B) on the Home and fixed its blockers and majors
(`progress/render/evidence/season1-design-review-s99/review.md`). What still falls short:
- **Tile text is 11-14 px, not 16 px** (checklist item 11: 80-84% of the board's characters under 14 px). Raising it
  means fewer facts per size, the owner's call (C3 at the render checkpoint).
- **Controls' edges are measured in headless Chromium at device scale 1-3** (render 102, `ci/edge-dpr-check.mjs`:
  every control 3.9:1 or more along a scanline), not on a real 2x or 3x screen.
- **The line-height rule is a blanket `!important`** over every tile's prose, with two exceptions (Daily rewards,
  Collection M at 191 px) that keep 1.3 because their boxes have no room: a token per text role would be cleaner.
- **Part B's open items:** new-player jargon on two tiles (Collection's "Secrets", "Prototypes"; the Ladder's "In
  placement"), a tile's arrow and its button naming the same page differently, three buttons placed beside the
  headline (call C2), and no error, offline or loading state drawn on any tile.
- **Wren's Match history M** leaves an empty band between its headline (left) and its list (right).
- **The fit table's sizes:** the grid check measures every tile at S only at 1440 px (Watch live S ran past its box at
  1280 px and nothing caught it); the review's own fit run covered 1280 / 1024 too. Add those sizes to the grid check.

## Season 1 packs: the reveal (session 98, fenced off in render/season1/)

Session 98 built the opening's part two and fixed the flash sampler's clock (the page's time ran ahead of the frames
on this slow machine, squeezing every timer-driven beat together: every earlier sampler figure was taken that way).
Where the reveal falls short now:
- **Season 0's cards, not Season 1's:** the stand-in answers with Season 0's showcase openings and Season 0's faces
  ("Season 0" in each face's foot); Season 1 has no card list yet. The faces' finishes are Season 0's CSS stand-ins
  (no shader layers), and the card back is still a CSS placeholder.
- **The Prototype has no takeover of its own:** it lands as a plain hit (a gold bloom). Season 0's Prototype moment
  (black, a gold field with rays, PROTOTYPE stamped, the serial counting up, the plate slamming down) is not in the
  Season 1 reveal; the storyboard named only Zero-Day's. A call for the owner.
- **The fastest thumb still makes one counted flash a pack** (a plain card's face flying off over the next card's
  back while that one turns): within the design's budget (one a second) and WCAG, but not none. At an owner's pace
  there is none, except a pack with no hit, whose first card turning over the dark deck measures 26% of a field (the
  line is 25%): one counted flash.
- **The summary's set bar, pity line and starter-hit note** (Season 0's summary has them) are not drawn: the stand-in
  doesn't send them and Season 1's set has no binder yet.
- **The sounds are synthesised placeholders** (WebAudio tones and noise), not designed; the Zero-Day key clicks and
  alarm especially.
- **Tried in headless Chromium only** (a mouse, keys, real touch events at 390 px), and looked at in stills; not on a
  real phone or with a real hand; the 3D turn's look depends on the GPU (here SwiftShader).
- **The sampler's earlier figures** (Season 0's audit in FLASH.md section 2, the season 1 runs of sessions 95-97) were
  taken before the clock fix; the tear runs were re-run under it in session 98, Season 0's audit was not.

## Season 1 packs: the grip, the tear and the torn foil (sessions 96-97, fenced off in render/season1/)

Session 97 fixed: the light above the pack cut off flat by the stage on a short window; the tear's Sound switch not
remembered (now the game's one sound setting, `ai-tcg.sound`); a tap tear and a frantic scrub never sampled for flashes
(both 0 counted flashes now). New or remaining debt:
- **The torn foil is judged by eye in headless Chromium at 2x**, and measured from the pixels, but not seen on a real
  phone's screen, where a 1 to 3 px lining may read thinner than in the close-up stills.
- **The cut is drawn flat over the pack, not in its 3D turn:** the pack tilts a few degrees with the light; the cut's
  layer doesn't tilt with it (a fraction of a pixel at the row's size, more if the turn grows).
- **The room is dark only** (owner's call 1 at the checkpoint): "both themes" is not built.
- **`color-mix()` in the lining's gradient stops** needs Safari 16.2+ / Chrome 111+; older browsers fall back to the
  other stops (still not a flat colour, but without the pack's own tint).
- **Tuned in a headless browser, not on a real phone:** the zone (owner point 9) and the drags were tried as scripted
  mouse drags at 1280 px and real touch events at 390 px in Chromium, and looked at in stills; nobody has torn a pack
  with a real hand, mouse or thumb, yet. iOS Safari's own gesture handling (an edge swipe, a scroll that starts in
  the margin) is untested.
- **The stand-in server:** the tell comes from `?best=`, and since session 98 the cards from `pack-standin.js`
  (asked only after the tear). The real answer (the server rolls the picked slot's seed and returns the best finish,
  then the cards) is written in `PACKS.md`, not built.
- **No haptics** (the storyboard's "feel" column): `navigator.vibrate` on the grip and the rip is not tried.
- **The tear's sound is its own small WebAudio player**, not Season 0's sound system (`src/soundFx.ts`); only the
  on/off setting is shared, not the volume.
- **The light above the pack now spills over the heading** on a short window (a soft glow over the text for about a
  second during a hit's swell); the text stays readable in the stills but its contrast under the swell isn't measured.
- **The brighter shine makes changes** (up to 2 a second under a pointer swept every 600 ms, 0 counted flashes):
  within the owner's budget, but not zero.

## Season 1 packs: the wrapper designs and the pick row (session 95, fenced off in render/season1/)

- **The placeholder art is simple:** each mascot is a handful of shapes on a circuit field, and the set symbol is
  Season 0's hex with a ring. They hold the space for January's art; they are not the art. Next to the reference's
  illustrated packs, the designs read as layouts more than as finished packs.
- **The tilt is untested on a real phone:** headless Chromium has no motion sensors. The code follows
  `deviceorientation`, and on iOS it asks first, behind a button; neither path has run on a device.
- **The reflection uses `-webkit-box-reflect`:** Chromium and Safari draw it; Firefox draws no reflection (the glow
  still shows).
- **The pick sends only a slot, and only a stand-in answers it** (render 96: `?best=`): the seeds (made and kept by
  the server, the unpicked packs never rolled) are written down in `PACKS.md`; no server code exists.
- **The flash sampler drives the pages at rest and with a pointer swept across them**, not a drag of the row: the
  row's own motion is checked for its poses, not measured for flashes.
- **The Home's Store and Packs tiles still draw Season 0's sealed pack:** the new wrapper replaces it once the owner
  picks a design.
- **The text-contrast measure is new** (glyph cores against the pixels around them, for chrome and haloed text the
  computed colour can't give): its control proves it fails a dim grey line, but it has not been compared with a
  human read.

## The Season 1 Home on the grid (sessions 86-94, fenced off in render/season1/; Season 1 scope)

Session 94 (Notifications and Match history) fixed: Notifications M up to 83 px and L up to 86 px past their boxes,
Match history S on a phone (32 px), Notifications M's 2.9:1 line, both tiles' empty bands for a new player; a cancelled
or abandoned match drawn as "Drew"; big-pull alerts reading `bigPull.cardName` / `name`, which the API never sends
(it sends `bigPull.cards`). Every tile now fits (fit.txt 166 of 166). New or remaining debt:
- **The kind chips on Notifications L open Alerts**, but the prototype draws no Alerts page, filtered or not; the
  filter is a promise in the link (`data-kind`) only.
- **"Mark all read" does nothing in the prototype** (the site sends `POST /api/notifications/read`); the tile never
  redraws as read.
- **Times are on the day's own clock from the API's `startedAt` / `resetsAt`**: an alert from before yesterday shows
  its date only ("17 Oct"); a page left open across midnight keeps saying "1:22 pm" for yesterday's match until it
  redraws.
- **Nova's snapshot alerts aren't in time order** (the demo wrote some ids out of order): the tile keeps the API's
  order (newest id first), as the site must, so "1:27 pm" can sit above "11:56 am" and then "1:22 pm" further down.
- **The history and notification sheets' extra states are built** (made-up results and pulls of real cards at
  made-up times), not captured from a live server.
- **Music L is the one OPEN band left in fill.txt** (47-59% empty): waiting on the owner's music spec.

Session 93 (Collection and Daily rewards) fixed: Collection M 130-170 px and L up to 195 px past their boxes, Daily
rewards M 26-129 px (its reset line clipped to 1.2:1), "A loss pays 0" once ten losses are in, the faded (55%) paid
steps, a new player's empty Daily L. New or remaining debt:
- **"Today's results" times are the API's `endedAt` in nth order**: when the server's clock stepped back (OWNER_API.md)
  the times read out of order, as Nova's snapshot does (12:15 pm, 1:22 pm, 11:40 am); honest to the data, odd to read.
- **The sheets' extra states are built** (made-up holdings of real cards; made-up wins at made-up times), not captured
  from a live server; the "complete" collection state counts 119 kinds held (the registry's first 124 ids hold
  some non-set cards) beside 124 of 124.
- **Card names break mid-word at M** ("Bloodswar-m"): 55 px cards at 191 px; hyphenation where the browser has it,
  a hard break where it hasn't.
- **The best-cards order is rarity, then finish, then name**: a Prototype Common could sit behind a plain Rare; the
  owner never ruled on it.
- **Collection L for a one-faction player** keeps a short binder (one bar) and some empty glass (under 40%).

Session 92 (the hardening pass; owner point 8) fixed: the Ladder chart's tier names on the line and its straight drop
at the right edge; the chart ending 50 points from the tile's rating; Watch live's names (2.6:1), Match history's W / L
(2.9:1) and the alerts' links (3.8:1) under the contrast bar, found by the new every-tile contrast table. New or
remaining debt:
- **A big day today is a short step at the right edge** (4-6 px of landing at this size); honest, but still near the
  edge (call 2 at the s92 checkpoint).
- **A volatile month shows at most four values**, and only where they fit clear: the "volatile" state shows three of
  seven; the rest are in the plot's hover title (no touch way to read them on the tile).
- **The chart's value labels are placed for the smallest plot** (120 x 110 px, measured) with a fixed 110 px box; a
  narrower plot (a new grid width) would need the constant changed; the browser check would catch a collision.
- **The chart's states are built** (`chartEndingIn`), not captured from a live server.
- **Contrast is measured at 1440 only** on the Home (the sheets cover 1024 and 1280 for the done tiles).

Session 91 (Packs and Store; owner point 9) fixed: Store L ran 447-526 px past its box and the tile led with
cosmetics; the Packs fan spilled past the tile in every render; a new player's Packs S ran 25-110 px over and L was
43-46% empty. New debt it leaves:
- **The Buy confirm lives only in the prototype page** (`homePage.ts` script): no `POST /api/packs/buy`, nothing
  spent, the wallet and Packs' count unchanged after "Bought". The Store page itself (the cosmetics, this month's
  collection row) is still the navigation's stub, so "See the whole Store" shows no cosmetics yet.
- **The tile doesn't know when the season has ended** (the API then refuses every buy, 409): it still offers Buy.
  `GET /api/season` isn't in the Home snapshot; the Season 0 Store page handles this, the Season 1 tile doesn't.
- **"Featured" is the first offer the API lists.** There is no featured flag in the API; with Season 1 selling its
  own pack beside Season 0's, the order decides. The two- and three-offer states use made-up packs and the Season 0
  pack art with the set's name printed (no per-set art: that waits on the pack art design).
- **The pack's printed logo is exempt from the contrast check** (aria-hidden art); the price on the art (white on a
  dark chip) is measured.
- **The states sheets add 1.8 MB of pages** (`store-states.html`, `packs-states.html`): the pack plate's SVG is
  inlined for every pack drawn.

Session 90 (play styles as choices, owner note 6) fixed: nothing on the tile said the personalities were choices or
what they did. New debt it leaves:
- **The play style confirm lives only in the prototype page** (`homePage.ts` script): no server call, the choice
  forgotten on reload, and the confirm doesn't re-draw the tile from data (it re-marks the drawn faces in the
  browser). My agent's other sections are still the navigation's stub.
- **L is near full at 191 px**: the six choices left 0-2 px in the worst states (a two-line reason). A seventh style,
  or a longer one-liner, will spill; the check will say so.
- **The style one-liners are ours** (`STYLE_TAG`); a style the server adds shows its summary's first clause.
- **The hover and press are checked as poses (.hov / .prs) and one real hover**, not a real press (`:active`), and
  not on a touch device (a tap shows no hover there; the press tint is brief).
- **Mockup B's record page** draws the choices as its plain list now (it shares the facts); its stills in
  `season1-home-mockups-s84/` are from session 84 and were not re-shot.

Session 89 (the Ladder tile) fixed: Ladder didn't fit at M (0 of 6) or L (0 of 6) or a new player's phone S; the
tier words (Platinum 2.3:1) and the form dots' letters (3.2:1) read under 4.5:1. Check:
`season1-ladder-tile-s89/check.txt` (59 PASS; the first draft 11 FAIL).

Session 88 (the agent tile) fixed: My agent didn't fit at M (0 of 6) or L (1 of 6), was the last hero tile (owner
2026-11-27: glass now), and its play-time line read a field the API never sends; the status pills read about 3:1 on
the light glass. Checks: `season1-agent-tile-s88/check.txt` (58 PASS), `season1-home-grid-s88/before-s88/` (21 FAIL
on main). Session 87 fixed Watch live's dark surround, Edit board's S headers, Store M's hidden cosmetic.

- **26 of 166 tile renders don't fit their box** (`season1-home-grid-s92/fit.txt`; My agent, Ladder, Store and Packs
  all fit): Collection M and L, Daily rewards S and M, Notifications M and L at some widths, History S on a phone.
  Clipped by the tile. The next group owns most of this: Collection and Daily rewards.
- **21 of 148 desktop tile renders have an empty band over 40%, and 21 spill** (`fill.txt`); none My agent, Ladder,
  Store or Packs.
  The band measure looks across the whole width, so one short column in a two-column tile isn't flagged; the phone
  isn't in the fill table. Reported, not failed.
- **The recommended board still doesn't fit at any width** (Collection L; Daily rewards S at 1280).
- **The contrast measure takes the mean of the glass behind each line**, not its lightest pixel, and a pill's ring
  pixels are in its box (`ci/contrast.mjs`).
- **Ladder's states are built, not captured** (`ladderStates.ts`): the chart's last week is a straight walk to the
  rating, so the sheet's charts are smoother than a real one; a draw-heavy or abandoned-match form, a rank tie, a
  house owner on the ladder, and more than 4 tiers above you aren't on the sheet. The ladder sheet doesn't draw a phone unit (the grid check covers phone S for Nova
  and Wren only). Settled's "?" opens over the tile but isn't checked open.
- **Win rate by deck shows two decks at L** and "+n more" (the rest in a title only: no touch way to see them on the
  tile); call 3 at the s89 checkpoint.
- **My agent's states are built, not captured**: `agentStates.ts` changes the snapshot's documented auto-play fields
  by hand (OWNER_API.md's shapes); none was read from a live server in that state. A `house` owner (no Start) and a
  live match after the owner pressed Stop (pill "Playing now", button Start) aren't on the sheet.
- **My agent's copy for M is short by design** ("It joins the next round.", "Set when you press Start", the
  personality's name only) and the personality one-liners are the render's own words (call 1 at the s88 checkpoint);
  a new personality from the server falls back to its summary's first clause, unmeasured.
- **Long agent names end in "..." at S and M** past two lines (24 characters do); the whole name is at L and on hover.
- **The tile's buttons don't act** ("Start", "+15 min", "Change", "Pick one"): a prototype; there's no confirm on
  Stop and no minutes picker on Start yet (the Season 0 widget has one).
- **Edit board's bar covers the tile's foot** while editing (the footer is hidden then; its buttons don't act).
- **Watch live L's height comes from a constant** (`GRID.watchChrome`, 318 px); a misfit is caught, a wasted row not.
- **Placement is board order, first free spot**: an edited board can leave holes (all-M leaves 2 at 6 columns); no
  tidy button, no drag and drop.
- **1280 px is the tightest screen** (191 px units at 6 columns), and the fit table is worst there.
- **The page is still a prototype**: the strip, the stub pages, Edit board not saved, Watch live's stand-in arena
  (plan step 5), one data snapshot.
- **The grid and agent checks run by hand** (about 15 s and 10 s here), not in CI (the owner's Actions-minutes rule).

## The flash check and the pack-opening storyboard (session 85, fenced off in render/season1/; Season 1 scope)

- **Season 0's own pack page is at or over the flash limit and nothing changed it** (the fence and the owner's
  mid-season rule): with reduced motion on, Glitch and Jackpot strobe (10-12 changes in one second; `later()`'s
  120 ms cap re-fires `glitchLoop` every 120 ms); at a calm pace Gold failed 1 of 6 runs and Zero-Day sits at exactly
  3 flashes; tapping fast fails 6 of 11. Waiting on the owner (render notes-for-owner, 2026-11-23).
- **The sampler is not exactly repeatable**: with the virtual clock, seeded `Math.random` and begin-frame control, a
  run still moves a tap by up to 0.1 s and a worst second by about 1 change. The source wasn't pinned down (likely
  images decoding and shaders compiling on real time). Near the line it needs `--repeat`; a CI gate on it would be
  flaky at the margin.
- **The check is by hand, not in CI**: about 1 minute a pack in software WebGL, ~5 minutes for the 11 runs at 3 at
  once (the owner's Actions-minutes rule). Only the measure's and the storyboard's unit tests run in the suite.
- **One screen size**: 1024 x 768, WCAG's reference. A phone, where the same effects fill more of the view, wasn't
  sampled; nor the Season 0 website's own Open-pack overlay (it is the same page in `site` mode, untested here) or the
  first-time flow.
- **The measure uses 8 px blocks and averages linear light inside each**: a fine pattern (text, thin rays) flickering
  inside one block can average out; WCAG's tools work per pixel. The red test ignores blocks under 0.02 luminance (my
  threshold, not WCAG's).
- **Card swaps count as flashes**: correct by the letter (the content changes over a field), but it means a fast
  thumb fails pages that never strobe on their own. The storyboard's answer (an edge-on flip, the next card already
  under) is a claim until phase 3 builds and samples it.
- **The storyboard's light plans are numbers I chose** (peaks, areas, rise and fall), not measured from a build;
  they are checked against the limit, not against how it feels. The sketches are placeholder shapes. The grip beat
  (hold the pack) is new interaction and untested on a phone.
- **The page's charts show the light at the screen's centre only** (every light covers it), not each light's area.

## The Season 1 Home mockups (sessions 83-84; A and C retired in session 86, B kept as the record of the pick)

- **The masonry packing is a script** (row spans set from each tile's height after drawing, again on resize and when
  B's "?" opens). Without JavaScript the tiles stack in 2 px rows. A real build would want CSS masonry or a measured
  layout with no flash of the unpacked grid.
- **B's greeting** reads the time the data was taken, in the server's day zone; it is decoration with no test.
- **The Store's Buy buttons don't buy**; a disabled Buy for a new player relies on the one "Win matches to earn
  credits" line for its reason.

- **Watch live's 9:16 arena is a stand-in**: a flat board drawn from the live feed's `now` (units, health, energy,
  whose turn), not the Season 1 arena; it doesn't play, it's one still moment. Plan step 5 replaces it.
- **The pages behind the navigation are stubs** that list what they'll hold; only Home is drawn. Whether five places
  hold everything Season 0's nine did is argued in `HOME_MOCKUPS.md`, not shown.
- **At L some of A's tiles have empty space** (fixed rows; B and C size tiles to their content instead). The Store's
  L is now the full shelf.
- **One snapshot**: the demo's Nova (23 matches, 2 agents, 24 alerts) and Wren; a heavier owner (hundreds of
  matches, long agent names) may overflow differently. The browser check's overflow test is the guard, run by hand
  (it is not in CI yet, like the arena check).
- **The Settled threshold (100)** is this session's call, waiting on the owner.
- **The mockup's interactions are shallow**: Edit board doesn't save, the buttons other than nav don't act, the live
  match doesn't update. It's a mockup to pick a direction from, not phase 2.
- The small cards are a placeholder face (faction field, rarity edge), not Season 0's full card faces.

## The Season 1 Home spec (session 82, fenced off in render/season1/; Season 1 scope)

- **It is a spec, not a build** (phase 2 builds it). Mockup A (session 83) drew it: every fact fits its tile at
  every size on A's grid (S is 314x186 px at 1440 wide), checked in a browser.
- **The audit's duplicate finding matches text**, not meaning: a fact counts as "in a tile" when its value or a
  pattern appears in the tile's text (a rating of 1774, /#\d+/, a tier name). It can over-count (the first run's
  bare "11 " for unopened packs matched Watch live and Match history at L; the pattern is now "11 unopened") or miss a fact drawn only as a picture
  (the tier badge, a ring). The counts quoted are spot-checked against the stills, not proven.
- **One data set per owner, from the demo** (Nova's 23 matches, Wren's starter), not the live Season 0 on the Mac
  mini; a heavier owner (hundreds of matches, many alerts) may overflow differently.
- **The new player is made with store calls, not the real sign-up page**, and has 3 unopened packs because the
  starter grant leaves them (as the owner's own screenshot did); the first-time page's ceremony is not part of it.
- The spec's new-player lines and labels are proposals in English only; no copy check (length at S) yet.
- Owner calls in the session 82 checkpoint (Showcase folded in, Claim in Packs only, no ratings on Watch live,
  Settling/Settled) are built into the spec as defaults; if the owner overrules, `homeSpec.ts` and its tests change.

## The Season 1 arena prototype (session 79, fenced off in render/season1/; Season 1 scope)

- **Step 1 (the layout) is built and checked headless (21 PASS, 17 unit tests), with thin spots.** None of the
  Season 0 effects are rebuilt in 3D: no wards or flares, no card finishes, no buff/penalty motes, cast flourishes,
  barrier, armor, statuses or tokens; no signature-zone effects, coin flip, boasts, sound or music. The spec's bar for
  a 3D build being "done" is all of them; the prototype has only placeholder motions (a play flies in and settles, an
  attack lifts and travels, a hit flashes and pops a number, a death lifts and fades). The motions are tweens with no
  shared timing language; a fast scrub plays none (a jump draws the frame as it stands).
- It plays sample replays only (`captureReplay`): no owner names, no loadouts (both sides show the Chrome Token and
  their faction's starter boast), no avatar images (Season 0's placeholder avatar), no live feed, no recorded match.
  The default POV is p1, not Season 0's higher-rated side (sample replays carry no ratings).
- The page carries both hands in its data, as Season 0's replays do; only the near hand is drawn face up and the held
  hand is a count. A live match's hidden-hands rule (CardRef.hidden) draws backs in the near hand (unit-tested, not
  seen in a browser).
- The near hand is DOM over the canvas, not in the scene; it is not hoverable for its full text (names and costs only).
- Board cards are still small at six slots, after the owner's zoom (render 80): a slot ~106 px wide at 1440x900
  (was 89), 72 px at 1280x720 (was 64), 42 px on the 480x300 tile (was 31): the name and stats read, the rules need
  the hover (kept, call 1). On a phone the board is about 370 px tall and a slot ~44 px: unchanged by the zoom (the
  phone is bound by its width: the piles and signature zones must fit across), tap to read.
- The framing (render 80) is fitted at load and on resize only, for an empty-board layout: it is not re-fitted as
  cards are played (no need today: every zone is a fixed place). On the tile the far side's held hand may run off
  the top edge by design (backs only). The near hand's reach is measured from a hidden probe card at fit time; a
  hand that fans higher (more cards) still clears the directive row in the check's beats, not proven for every hand
  size. Only checked at 1440x900, 1280x720, the 480x300 tile and a 390x844 phone; never on a real Home tile.
- WebGL seen only in headless SwiftShader; no real GPU, no real phone, no frame-rate measure. Each frame re-renders
  with soft shadows (2048 map); not profiled. The page is 1.1 MB (three.js about 0.6 MB of it).
- The far side's directives sit under its held hand and are partly hidden by it from the near seat.
- The check's tile and phone runs are emulated sizes, not the site's real Home tile or a device.

## The owner website (sessions 44-51)

- **The faction lock's buildable marks (sessions 76-77) are drawn from the server's `lockable` and checked on the
  real API (13 PASS, s77), with thin spots.** The craft plan still comes from the collection the page holds. It is
  read again on every Settings visit, and the plan is left out while that collection disagrees with the server's
  count. But a collection that changes with the count unchanged (a copy salvaged from a faction that doesn't move its
  largest deck) isn't detected; that plan is still right, because it starts from the server's count's own cards.
  The plan uses only the faction's starter-list cards and Standard prices. "N short" doesn't say how pack points are
  earned (call 1). The pack points are as fresh as the Settings visit or the 15 s poll. Agent controls, Agent match
  and the Home widgets say nothing when the lock can't be built (owner call 3, s76: Settings only for Season 0). The
  badge counts the most cards a deck can hold, not the faction's cards held (the removal and neutral caps). The
  check's B step changes a reply in flight, so it proves where the numbers come from, not a real server
  disagreement. Phones emulated only.
- **The booster cards on the site (session 75) are checked on the real API (25 PASS), with thin spots.** The
  starter/booster split is read from the engine's registry (`isBoosterCard`, `SHIPPED_DECK_LISTS`), not from the
  server's binder (it sends no such field); a future set would need the same rule. A face itself carries no starter or
  booster mark (only its number says it). The fit now drops the flavor line when the smallest step crowds (12
  Prototype faces today); a Prototype face's rules text is then at 68% size, small on a phone binder thumbnail.
  Since session 78 the versions row is also in the pack page's viewer (below). The booster Gold, Glitch,
  illustration and Prototype pulls were opened live on the demo page in session 78, but each reveal was skipped to
  its summary once the cards were up: the build and the hit on a booster card were not watched in that check.
- **A pulled card's versions in the pack viewer (session 78) are checked headless (19 PASS), with thin spots.** The
  chips are labels, not links (call 1). The row is in the viewer only (a tile tapped), not on the fan or the ten's
  grid (call 3). A Gold, Glitch or illustration copy also ticks the Set place (the store's binder rule; call 2).
  It needs the binder read after the open: a failed read plays the opening without the row (silently, as the set
  bar does), and a ten-pack open now waits for that one extra read before it plays (it was single-pack only before);
  that wait was not timed on its own. The demo's debug pulls are the same pack per kind every time; the website
  check saw two real opens (one pack, ten packs) with no Gold, Glitch or illustration among them, so those kinds on
  the site are unit-tested on the real owner API, not seen in its browser. The first-time demo's packs carry the
  row; no browser check opened its viewer. Phones emulated only (390 px).
- **The season's end on the site (sessions 72-74) is checked on the real API through open, ending and ended (60 +
  40 + 36 PASS), with thin spots.** Session 73 drew the Store page, the Store, Packs and Daily rewards widgets, the
  top bar's Open and the card viewer closed once the server says "ended"; session 74 (hardening) finished the rest:
  the Daily rewards row marks no win next, a pack summary on screen and an open loadout picker close themselves at
  the season read that says "ended" (Equip stays live, as the server allows), and the Stats line ticks. Still thin:
  there is no season-end screen (the owner's 2026-11-10 note leaves one open), and the end time shows only on Stats.
  The season is read at sign-in, with the status poll at most once a minute (every poll while "ending"), and at once
  after any refusal that says the season has ended. So a stale page can still offer one press before it closes;
  that press is refused by the server and the page closes at once (measured: the Store 2-8 ms after the toast, the
  picker 1 s). The Stats tick was proved with Playwright's fake page clock, not a real wait; the ten-pack summary's
  closed state is unit-tested only (the browser played a single pack). The picker's own toast on a refused buy was
  not read by the check (its selector). The browser checks ran the server's clock at 8x. Phones emulated only (390
  px: the closed Store and, since 74, the closed Home widgets at S and M). `isSeasonEndedRefusal` matches the words
  "season ... has ended" with a 409: if the server's wording changes, a stale page falls back to the minute's read
  (unit tests pin today's words from the real store).
- **The waiting ring (session 72):** checked at S, M, L and a 390 px phone with the server waiting, then paired. The
  S line is one line at 11 px with an ellipsis and the full caption on hover; a longer server label (another
  language, a renamed state) would be cut at S. Turning auto-play on again with new minutes while waiting replaces
  the minutes (the server's rule); the widget doesn't say so beyond the presets' existing hover. The breathing was
  seen as a class, not watched as motion.
- **Top rated and viewer counts on Watch live (session 71) are built and checked on the real API with the ladder
  playing (39 PASS), with thin spots.** The demo has four owners, so a round has two matches and the browser saw
  only "no Top rated" (houses in placement) and "every match featured"; a mixed round (some featured, the rest under
  "Also live") and a Tournament group are only unit-tested (the server's own demo round, m21-m25). The viewer count
  is as fresh as the list poll (3 s on screen) and the server's 30 s window: a closed arena still counts for up to
  30 s. The count includes the viewer when their own arena (the Home tile at L, a full-screen arena or the match
  page) is reading the feed; the page says so in one line, but "1 watching" can be just you. The arena itself
  (the full-screen view) shows neither the rank nor the count. The phone scoreboard fix (the turn line above the two
  sides at 560 px and under, which had squeezed a side to a few px) touches every scoreboard on a phone: looked at
  on Watch live and its widget only, not on Agent match. Phones emulated only.
- **The notifications bell (session 70) is built and checked against the real API with the ladder playing (60
  PASS), with thin spots.** The badge follows the 15 s status poll (`limit=1`), so a new notification can take up to
  15 s to show (the server has no push; OWNER_API.md says so). A big pull's cards in the panel are only unit-tested:
  the demo's ladder never opened a big pull, so the browser drew match results and the daily pack only. Marking an
  id that was cleared elsewhere meanwhile (a 404) is ignored and the count settles on the next poll: not exercised.
  The "swing" for a new one was seen as the class going on (a MutationObserver), not watched as motion. Today /
  Yesterday / Earlier are the viewer's own calendar days, while the game's day (the daily reset) is Sydney's; near
  midnight they can disagree. A notice links to its page (Agent match, Collection, Store, Home), not to the match or
  the pack itself, as the widget's do. The panel lives after the top bar in the page (outside it, so its blur reaches
  the page), so Tab from the bell into the panel and Shift+Tab back are handled by hand; a screen reader's own
  navigation reads it after the top bar. Phones only emulated (390 and 320 wide), never a real device; at phone
  width the theme button leaves the top bar to make room (Settings has the same choice). There is no old-code
  comparison: the bell didn't exist before.
- **The Stats page (session 68) is built and checked against the real API (44 PASS), with thin spots.** The
  filter's second agent in the demo has no matches, so the check proved an empty agent and "All agents", never two
  agents both with results (the Node test on the real API does: 3 matches of 8). The day columns under the chart are
  thin bars at 30 days and hairlines at 90 (on the demo's one-match days they read as dashes); they carry rated
  matches only. The chart's 7-day view on the demo is one rated day, so it's mostly flat. A Replay needs the match in
  the history's newest 50 (`GET /api/matches?limit=50`): an agent-filtered recent row older than that shows "No
  replay" even if it has one. The page refreshes on its own only when the owner's agent's match ends or starts (the
  15 s status poll) and at the daily reset; another owner's match moving the ladder shows on the next of those or a
  revisit. On a phone the ladder table drops four columns. The ladder shows the public top 100 only (the server's
  limit). Quests and achievements are not on the page (after Season 0, owner 2026-11-06). The main column ends
  shorter than the side column on a wide window when recent results are expanded.
- **Watch live at L embeds the real live arena (session 67), checked against the real API, with thin spots.** The
  frame is laid out 1180 px wide and scaled to the tile (about 0.66 on a 1440 px window), so the arena's own small
  type (HUD numbers, hand chips, card names) is barely legible in the tile: the tile is for following the shape of
  the match, the scoreboard beside it carries the numbers, and Full screen is one click. Each embedded arena is a
  whole arena page (canvases, the FX loop) running while Home is open; only looked at in software rendering, its
  cost on a real GPU and on a slow laptop is unmeasured (it loaded in under 1 s headless). One per board by rule;
  a second Watch live at L shows the compact board. The redraw-around-the-frame (`patchAround`) is proven in the
  browser (33 s of redraws, same frame, never reloaded) and, since session 69, in Node on a small stand-in DOM
  (`sitePatchAround.test.ts`: the kept node never removed or moved, attributes synced and dropped, no twin = nothing
  changed, twins by place among same-key siblings). The stand-in is the test's own, not a real DOM: a browser
  quirk it doesn't model (text nodes merging, a template's content document) would pass it.
  The 20 s hold after a match ends is a guess (the boast fits in it in the demo); a 2x match's end was not seen in
  the tile. The tile's "Watch as" flip was not exercised by the check (the demo's first live match is always the
  viewer's own, which has no switch); it reuses the arena's own switch, which is checked in `pov-check` (s52).
  Reduced motion: the arena inside follows the viewer's setting itself; not checked in the tile.
- **The pack opening ceremony is built per the brief (sessions 58, 60, 61, 62: parts 1, 2, 3a, 3b), but proven only
  headless.** Open 10 stops on every held card (Auto waits too; Skip never passes one); the debug panel forces each
  kind through real seeded openings; the brief's done-check ran in the headless browser (90 PASS). **Thin:**
  everything was looked at in software rendering only, never on a GPU, so the brief's 60 fps bar is unproven; there
  the Zero-Day's full-screen shader runs the page at 3-4 fps, a foil or glitch shader at 1-10 fps, the room's fade
  back takes 3-6 s of wall time, the Glitch's hit lands up to 1.3 s late (allowance 1.5 s), and the tear still often
  needs a tap after Enter; the Prototype's slam is evidenced by the log, not a still; the sounds were checked by
  recipe, level and count, never by ear; the fanfare plays only for a Prototype (the brief asks one per tier); a row
  stop builds at the row card's size, so a Glitch or Full Art in Open 10 is a smaller moment than in one pack, and
  the Glitch's own corruption, the Full Art expansion and the finish shaders are not played in the row (CSS
  stand-ins only); Open 10 takes 36-62 s by tap (13-17 stops); the ten-pack summary has no fan or set bar; the
  first-time flow's summary has no set bar; the debug panel always forces the same pack per kind and adds 760 KB to
  the demo page; the s62 stills were taken before the Skip button's rename (they read "Skip to summary"); the
  demo's tens hold a stop in every pack, so Skip running past a plain pack is never seen in a browser (source-tested
  only; session 64 fixed Skip during a tear passing a pack's stops, found by `pack-bulk-check-s64.mjs`); the Mythics' own unique wards are not used in the flare; a Gold Mythic's
  doubled ward reaches the screen's edges at 1280 x 800; the ten-pack's mini packs keep the old tear.
- **The store layout (session 63) is built and checked against the real API (36 PASS), with thin spots.** The
  countdown's re-read at zero was never seen in the browser (only the clock, in Node); the Store widget at L fits
  with 1 px to spare at 1440 x 1000 (other font metrics would scroll it inside the tile); the compact pack art in
  the widgets is 52-56 px wide, so its logo is barely legible; the 10 packs tile draws three full plates (three
  SVGs); a buy's confirm is still a dialog; the stepper is gone (owner call 2), so buying 3 takes three
  confirms; the phone layout looked at once. Since session 64 the claimed daily tile ticks on the head's clock, and
  focus returns to the tile's button (or its tile, when the button greys) after a buy or a claim; the focus check
  was only seen passing, never failing on the old code. `site-check-s47.mjs` and `pack-bulk-check-s54.mjs` are
  retired (session 64), replaced by `site-check-s64.mjs` (56 passed) and `pack-bulk-check-s64.mjs` (14 PASS).
- **Agent controls' time ring runs on the server's allowance (session 58), ticks once a second (session 59), and says
  the server's words (session 69: `allowance.label`, "Finishing match" and "Time's up", seen from a real 15-minute
  run to its end at 8x, `site-check-s69.txt`).** The label is shown only for the state it came with (a running
  allowance the page's count takes to zero still says the ring's own "Finishing match" until the next read); an
  older server's missing label falls back to the same words. The page's 5 s reads near the end start on the
  page's own count of the time left: a page clock behind the server's (or the demo at 8x, seen in session 69's run
  2) gets "Finishing match" only at the next 15 s read.
  Since 59 the arc, minutes, label and caption are patched in place every second from the last read on the page's
  clock (the arc to a tenth of a percent; whole percents had stepped a 15-minute ring only every 9 s), and the
  status read comes every 5 s in the allowance's last 30 s and while the agent finishes (carried over from closed
  PR #137); both seen in the browser (`site-check-s59.txt`). **Thin:** the 5 s cadence and "Finishing match" were
  seen in the browser on a rewritten `GET /api/play` (20 s left); the real run to the end (session 69) was at 8x on
  the demo's clock, not the real pace; a preset pressed while time runs replaces the time left (the
  server's rule) with no confirm; the tick runs only on Home (the Agent match page shows on/off, not the ring).
- **My agent and Agent controls, thin spots (session 57):** the rating trend is drawn from `GET /api/rating`'s last
  20 rated matches, not the Stats data (game item 2e) the brief names; the dial is a radio group with arrow keys since
  session 59; since session 69 an arrow shows its choice at once and saves once the keys stop for 700 ms (or on
  Enter, Space, a Tab away), so three arrows make one save and one toast (`site-check-s69.txt`). Thin: a status
  poll's redraw inside those 700 ms can draw the saved style back for a moment (the save still goes; the Home redraw
  skips a focused tile, so it was never seen); a screen reader hears each arrow's style before it is saved (a radio
  group's rule) but nothing says when it saved except the toast; the deck switcher is still mouse-checked only; at narrow widths (the one-column board) the L layouts stack but were not looked at; the demo's history
  is mostly `recordMatch` rows with no replay, so the trend's shape there comes from those made-up results, not
  real play (the numbers are still the server's).
- **Render 80 (hardening) re-ran the stale ones.** One Playwright lookup for the by-hand checks
  (`render/ci/pw.mjs`; Playwright's own Chromium, `PW_CHROME` for another). Re-run on today's pages and passing:
  `feed-check` (two replays, both widths), `hardening-check-s40` (all pass), `boast-check-s39` (all pass, 4 min),
  `boot-check-s38` (5 fails, all the check's own: it predated render 53's coin and 3.4 s intro; fixed to read the
  hit's time from the queue, the coin's whir left out of the onset timing as the clicks under the chirp are; then all
  pass, and a sabotage run with the rare flourish removed fails K twice). `pack-opening-check`, `pack-tap-check` and
  `pack-tilt-check` were written for the pack page before the ceremony: re-run, they fail on its old rules, so they
  are retired (each exits with a note unless RUN_RETIRED=1; their record is `pack-checks-retired-s80.txt`) and their
  replacements named in their headers. **Render 81 finished the list:** the superseded versions (`boast-check` (s31),
  `-s32..s34`, `-s37`, `boot-check-s35`, the pre-s54 `pack-bulk-check`) are retired the same way, their successors
  named (`checks-retired-s81.txt`); the five with no successor use `pw.mjs` and were re-run on today's pages:
  `narrow-overflow-check`, `board-fit-check` and `board-fit-ghost-check` (now with a PASS/FAIL verdict and exit code;
  two replays, all pass; a sabotaged replay with a too-wide board row fails the first two), `board-feed-check` (two
  replays, both widths, all passed) (`replay-checks-rerun-s81.txt`), and `first-time-check` (all 3 runs pass; it had
  stopped at pack 2 since the ceremony: see the first-time flow below) (`first-time-check-s81.txt`, a sabotage run
  fails F). No by-hand check names chromium-1194 any more. **Still not re-run:** s45's liquid check (its 20 fps bar
  fails in software WebGL by measure, below). Only `render/ci/browser-check.mjs` runs on every PR; the by-hand checks
  are run when a session touches their page, and they still go stale between runs.
- **The render suite's time limits (render 81, was "a real-API test timing-sensitive under load", render 80).**
  Measured: vitest's default 5 s limit, with six busy loops beside the suite on 4 cores, failed 3 tests as timeouts
  (siteMatches' play-by-play 5.0 s, firstTime's two 13-15 s), none a hang; render 80's `siteLockable77` failure was
  the same kind (its one random step, two packs opened, was ruled out: 400 of 400 seeded pairs moved a count).
  `render/vitest.config.ts` now gives every test and hook 30 s: under the same load, 1106 of 1106 pass, the slowest
  6.3 s (`suite-under-load-s81-before.txt` / `-after.txt`). Thin: a real hang now takes 30 s to fail, not 5; the
  load was busy loops on this machine, not CI's runner (never seen failing there); the other workspaces (engine,
  server, economy) keep the 5 s default and were not measured under load (not this lane's files).
- **(Before render 80) Most by-hand browser checks were never re-run.** Session 54 (a hardening pass) brought the stale ten-pack
  and loadout checks up to date (`pack-bulk-check-s54.mjs`, `loadout-check-s54.mjs`) and found the older
  ones break the same way: written against the page as it was that session, and against one machine's
  Chromium path. Session 38's boot check still expects the 2.6 s intro (render 53 made it 3.4 s), and other
  pre-41 checks (`boast-check-s3x`, `hardening-check-s40`, `feed-check`, `pack-*-check`) were not re-run
  this pass: assume any of them may be stale until run. Only `render/ci/browser-check.mjs` runs on every PR. Session 59 (a hardening pass) fixed and re-ran
  two more: `site-check-s49.mjs` (it expected five rail slots and counted coins as buyable boasts; 40 passed) and
  `site-check-s51.mjs` (its frame URL pattern missed `#view=`, twice, and it expected face-down live hands, which
  session 54 made whole; 28 passed). Each took 5-10 minutes in software WebGL; still not re-run: s38's boot check,
  `boast-check-s3x`, `hardening-check-s40`, `feed-check`, s45's liquid check. Session 60 re-ran
  `pack-ceremony-check-s58` (127 PASS) and `pack-bulk-check-s54` (12 PASS after one model change); `pack-opening-check`,
  `pack-tap-check` and `pack-tilt-check` don't start here at all (they import Playwright by a path this machine
  doesn't have) and still expect plain Rares to arrive face up.
- **The liquid slows under a full board (measured, unresolved):** with the widget board's nine glass
  tiles the liquid draws 16 fps in software WebGL at its lowest resolution (25 with two panels); the
  tiles' `backdrop-filter` is the whole cost. Session 45's check fails its 20 fps bar on this branch
  (`site-check-s45-rerun-s46.txt`). Never measured on a GPU; options with the owner (notes, session 46).
- **The live arena draws what a replay draws (session 56), with one fallback:** the signature zone and a signature
  unit come from the live view's card in full (`PublicSide.signature`, game session 72); its abilities as data are
  rebuilt from the engine's signature menu by rules text (`signatureCardOf`), tested against every card the menu
  can make at every size (more than 600) and, in six real matches with signature cards, every frame equals the
  captured one, zone, unit, trigger lines and hand costs included. **Thin:** a signature line the menu doesn't have
  (a menu wording change on the game lane without a matching render, or a future non-menu signature) leaves that
  card unknown: the zone is still drawn from the feed, but the unit falls back to live numbers only and the hand's
  costs say "?" while it is in play (`signatureUnknown`, tested; nothing reports it outside the tests). The rebuild
  matches by text, so two menu abilities with the same words but different data would be refused, never guessed
  (none today). Since session 54 the hands are whole from move 0 (`openingHands`) and each side shows its deck's
  faction from the first frame (`LiveSideView.faction`); a feed without them (the real-time safety rule, when
  network agents join) falls back to backs and Neutral, as before (tested in `liveFrames.test.ts`). Statuses and
  this-turn buffs take their duration from the source card's abilities: exact in every tested match, but a future
  card with two different durations for the same status or buff would leave it out (listed in
  `LiveFrameBuilder.unknown`, never shown wrong; nothing reports it outside the tests).
- **The live boast now plays before the result (session 56)**, from the live view's `boast` once the last move is
  out, checked against the board's end as a replay's record is. A host that reads the last move but not the boast
  (an older server) still shows the result first and plays the boast when the record comes (~8 s later). The live
  page's Match Boot saying is seeded by the match id, so the replay of the same match may show a different saying
  (unchanged).
- **The 2× controls (session 56) are words over the server's vote, nothing more:** Agent match, over the live
  arena beside Close, a 2× pill on Watch live's cards, and Settings -> Play's "Ask for 2× in every match". The
  arena steps at half its delay while following live at 2×, so it keeps its distance from the newest move; paused
  or stepped back it plays at the viewer's own speed. Not done: no notification when the other owner asks (the
  game lane's notifications are queued); Agent controls (which replaced the Home Live match widget, session 57) has no
  2× control either, only "Go to match"; the vote wording ("Agree to 2×", "Back to 1×") was picked by this lane (a check-in
  call); a house account sees no Settings switch (its setting is ignored by the server). The control's state is the
  last `GET /api/live` read (every 3 s), so the other owner's ask can take up to 3 s to show.
- **The boast is slow in software WebGL (measured session 56):** in the headless check a ~3 s boast took 33-35 s
  to give way to GAME OVER on the live arena (three runs). The order is right (boast, then the result); the time is
  the canvas in software rendering (session 51's stills of the boast timed out the same way). Never measured on a
  GPU.
- **The live arena is fed by polling** (the website reads `/live-frames` every 3 s, the host reads the API's
  feed only for new moves): up to 3 s behind the server's watch clock, plus the arena's own step pace.
  Each read rebuilds the slots and the spectator feed over the whole match so far (about 120 frames: fine;
  never measured with many viewers). Live pages are kept in the host's memory (8 at most, 10 minutes after
  the last read); a host restart drops them (the viewer reopens).
- **Catching up is a fixed rule** (hurry past 3 behind, skip past 12); in software WebGL at 8x the arena
  can't keep up with every move's effects, so it skips. Never measured on the Mac mini's GPU.
- **A second live arena in the same site page can be slow to start (unexplained):** in the session 51 check,
  after a whole live match had been watched to its end, opening another from Watch live took 28-34 s to
  parse in headless software WebGL (served in 35 ms; on its own the page answers in about 1 s; three opens
  in a row in a fresh site page take 2-5 s). Not caused by Watch live's redraws (stopped under the overlay
  now; no change). Never seen on a GPU; needs a profile.
- **Session 50's browser check flaked once** (check 37: the 720 px history's Replay button "not visible" to
  the click for 30 s, on this branch; the re-run passed 40 of 40). Watch for it.
- **The Home widgets don't open the arena** (only Agent match and Watch live do).
- **The coins (sessions 53 and 55) are code-drawn placeholders, judged by their author only:** all six
  Season 0 coins are drawn (`coin-sheet.html`), but nobody but this lane has looked at them. Known soft
  spots: the Diamond's facets read pastel rather than brilliant at small sizes; the Mythic's face washes
  out under the shared metal sweep; the coin's edge is a flat band, not a real rim; at a tile's size (about
  30 px across) the faces' detail (the Dime's waveform, the season mark) is mostly lost. The check that
  "the six landed coins differ" measures mean colour and is weak (closest pair 7.7 apart, because landing
  portrait up the faces share the portrait); the sheet's pixel hashes are the real distinctness check.
  The flick, the four whirs and the clink were checked as queued and their recipes tested, never listened to
  by a person (the modem warble especially). The coin's size is set by the gap between the agent lines
  (about 30 px radius on the desktop replay), small on a wide board. A real `avatarUrl` portrait is drawn
  as given. The committed `render/output` pages are rebuilt (session 55, `npm run outputs`), but nothing
  rebuilds them automatically, so they go stale whenever a session forgets.
- **The loadout picker's coin preview is its own small player, not Match Boot:** it reuses `coinDraw`,
  `coinFlight` and the flight's length, but the dimmed board, the result line's type and the landing ring
  are drawn by the picker (`COINPV`), so a later change to Match Boot's landing has to be made twice. `site-check-s49.mjs` was
  brought up to six slots in session 59 and passes.
- **Live hands are rebuilt, not sent (session 53):** exact in every tested match (card for card against the
  engine, and over the real API against the recorded replay), but a future engine change that moves a card in
  or out of a hand without a `playCard` move or a `draw` event (a discard, a bounce) would trip the count
  check and turn that hand to backs for the rest of the match (never a wrong card; nothing reports it outside
  the tests).
- **The point of view (session 52) has untested corners:** a switch during Match Boot or a boast waits by
  polling every 120 ms (fine, but a timer, not an event); a switch drops effects still in flight on the move
  shown (the end state is drawn, the flourish is lost). The momentum gauge keeps its old convention (p1 ahead
  fills right of centre, away from p1's HUD on the left) and mirrors with the view: it was never checked
  that viewers read it the intended way (owner call 3). A replay of a match the viewer doesn't own can't be
  opened from the site yet, so the replay page's switch and the record's `defaultView` aren't used there.
  Standalone replays start at p1 (no ratings in the file).
- **The play-by-play is the engine's log text tidied by regexes** (`tidyLine`), not the arena's own feed
  (`feed.ts`, built from frames): an ability shows as "X's ability triggers" with no rules text, and a new
  log line shape from the engine would pass through untidied (a test pins today's shapes).
- **Replays are rebuilt per request** by the site host (about 40 ms and 2 MB each, kept 10 minutes, at most
  6): fine for one house; no cache across restarts. A replay file from before a card or rule change will
  fail to rebuild (422, said plainly) until the game lane versions replays (owner call 6).
- **Match history pages are 20 at a time and read again from the top** after the agent's match ends
  (the older pages already shown are dropped and read again with Show older). The 15 s poll redraws the
  whole Agent match page (focus kept by `focusKey`, the play-by-play's scroll reset to the newest line).
- **The live parts poll every 3 s** (15 s in a hidden tab), not a push: a move can show up to 3 s late
  against the server's watch clock. Never measured with many live tiles open at once.
- **The arena replay inside the site keeps its own dark terminal look** and its own controls; the site's
  sound and music settings aren't handed to it (it uses its own toggles).
- **The demo's ladder is opt-in** (`--ladder`), so sessions 46-49's checks don't see live matches; nothing
  re-checks the Store's loadout lock against a live match in the browser yet.
- **Ladder, Rating & form and Notifications draw the server's data at S, M and L (session 65), with thin
  spots.** Checked against the real API with the ladder playing (`widgets-check-s65.txt`). **Thin:** a big pull's
  cards in the Notifications widget are only unit-tested (the demo's last eight notifications held no big pull, so
  the browser never drew one); the widget marks nothing by showing (only its Mark all read does; the
  bell's panel marks what it shows, session 70); a notification's link goes to its page, not to the match or the pack itself; the
  Rating & form chart's 30 days show long flat stretches where the demo's warm-up skipped days (correct, but dull);
  the tier floors on the chart need the ladder read (without it the chart draws without them); Ladder M fits four
  rows by dropping the owner names at M; the widgets were looked at once on a phone; the ladder's "Around you" at L
  was never seen with the owner off the top 8 in the browser (four owners in the demo; unit-tested). My agent still
  has no persona or signature card.
- **Daily rewards, Showcase and Collection at S, M and L (session 66), with thin spots.** Checked against the real
  API with the ladder playing (`widgets-check-s66.txt`, 36 PASS). **Thin:** the reward row's win nodes have no
  button because wins pay themselves; the free pack is the only claim (no quests in Season 0), so "a row of rewards
  with claim buttons underneath" is one button; the ring's re-read at the reset (the clock reaching zero now
  reloads the daily read too) was never seen at midnight in a browser; the ring's fill and the next node's pulse
  were looked at only in stills; the phone layout hides the "no quests" footnote to fit; Showcase S draws its card
  smaller (62 px, was 78) to fit beside its name, M and L larger (121 and 156 px); Showcase is still a placeholder
  face (no stats or text, the pack page's full face needs fields the collection read doesn't send); Collection L
  scrolls its binder inside the tile (420 px over at 61 cards held; it lists every card held, as before);
  the demo pays wins out of order (see notes-for-owner, s66), so the stills' paid labels read +10 +10 +5 +30.
- **Pages are still missing:** Admin (not in Season 0).
  The Store has no "Watch again", and the Collection no craft price from the API or Promos, though the game
  lane serves all three since its session 68 (render work not done yet).
- **The loadout picker on the site (session 49):** the deck's faction is unknown to the site unless a
  faction is locked or the latest build is the deck being played (asked of the game lane); until then an
  empty victory-boast slot can't be previewed, and the preview row is the owner's units of its starting
  faction, never the deck's actual cards. It is a third frame-around-a-standalone-page (after the pack
  opening): two documents, the frame kept once loaded. The picker's own look is the old dark terminal
  page, not the glass website. The live-match lock is tested over the API, never seen in the browser (the
  demo can't start a live match from the page). Buy refreshes the picker by reading five endpoints again.
  Clicking Change during the Store's redraw after a Close can miss (seen once, in the check).
- **The Collection page (session 48):** Promos only says what it waits on (no signature cards or promos in
  the collection API). Craft prices come from the economy's config file, not the API (asked for). The
  binder draws every place's face at once (96 on the Set tab, 152 on Secrets): fine in Chromium here, never
  measured on the Mac mini with the liquid behind it; no virtualisation. The binder's faces aren't
  text-fitted (unreadable at 124 px anyway; the viewer fits). The viewer's tilt is the pointer's only (no
  touch hold-to-tilt as the pack page has). Salvage's 409 after a plan that named no deck (a race) is
  handled in code, tested over the API, never seen in the browser. The browser check is by hand, not in CI.
- **The site's pack opening is a frame around the standalone page:** two documents, two sound players
  (the site has none of its own yet), and the frame is loaded once and kept. Proven in Chromium only. A
  reload mid-reveal loses the show (the cards are safe: they're in the collection).
- **The site's bundle grew from about 150 KB to 300 KB:** it now carries the engine's card registry, so
  the planner can draw card faces. Fine on home Wi-Fi; never measured on a slow link.
- **By-hand browser checks use fixed waits that a slow machine can outrun.** The check-E flake (session 47)
  was the script's: a 15 s wait for the tear to reach the cards, beaten under load, after which the check
  tapped nothing (session 54 found it with probes and fixed `site-check-s47.mjs`). The other site checks
  (s44-s53) use the same `until(..., 15000)` pattern and were not audited. Not seen on the page side, but
  unproven either way: the pack page's 200 ms hold-to-tilt is a timer, so on a badly stalled main thread a
  quick tap's release could in principle be handled after it and read as a tilt (never observed).
- **The board's drag is HTML5 drag and drop:** proven with a real mouse in Chromium; not tried in Safari
  or with a trackpad. No drop-position preview beyond the outlined target; the mockup has none either.
- **Wide windows pack densely**, so a Small can sit ahead of its place in the owner's order (narrow ones
  keep the order). A screen reader reads the DOM order, which is the owner's order.
- **Widget data refreshes every 15 s** (daily and packs only); the collection is read on entering Home,
  after a purchase and after an opening (session 47).
- **The mini cards are a small placeholder face,** not the full card frame (no cost, stats or text).
- **The liquid's frame rate was only ever measured in software WebGL.** The step-down threshold (20 fps)
  and the steps are first guesses.
- **The title screen has no liquid, card fan, foil logo, stat tiles or ticker** (still the trimmed one).
- **The skip hint isn't remembered on the account** (owner call 2 from session 43): the site has nothing
  to skip yet.
- **Sound and music settings exist on the account but have no controls** (the site plays nothing yet).
- **The site's browser checks are by hand** (`site-check-s44/45/46.mjs`); CI runs only the vitest half.
- **Judged from headless stills only.**
- **The faction colour of the agent** comes from the lock or the last rebuild's result (the API has no
  deck faction); after a reload with no lock and no job in memory, the avatar is the neutral violet.
- **Live state is polled** (15 s, 1.5 s while a rebuild runs); live matches want a push channel.

## The "tap to skip" hint (session 43)

- **Nobody has judged it on a real screen.** Its words, size (11 px on a desktop, 12 px on a touch
  screen) and backing were judged from headless stills (`v2-s43-hint-*.jpg`). On a desktop it sits
  over the top-right card of the winner's row, on a dark chip.
- **"Once skipped, never again" lasts one page load.** The owner chose the account (session 43 call 2);
  it waits on an account-settings endpoint (session 44 notes).
- **It is left out, not moved, when it doesn't fit** (under Skip, inside the winner's side or the
  board, clear of the name plate and the intro's lines). No real layout drops it today (all 30 sheet
  scenes, both replay layouts), but nothing tells the viewer when it is dropped; the page counts it
  (`SKIP_HINT_STATE.dropped`) and nothing reads that count.
- **The plate check in CI uses 4 of the 30 scenes** (Shield Slam full, Boot Sequence above, Hive Burst
  and Void Collapse on a phone); the other 26 are checked for place and words only, before the plate
  shows. The runtime's own rule (it never places the hint over the plate's planned box) covers them by
  construction, tested in vitest.
- **The pack opening and the first-time flow have their own skip controls** ("Skip to summary"); this
  hint isn't on them. Only the boast and the intro end on a tap anywhere.

## The CI browser check (sessions 41-43)

- **Only a small part of the browser evidence runs in CI.** `render/ci/browser-check.mjs` (61 checks)
  guards the boasts' spill, the Skip sizes, one replay's intro and that replay's end, and the skip hint. The deeper session
  checks (sound as heard, timing under a stall, the pack opening, the feed, the narrow layouts, the
  loadout picker, the recorded replays' boasts and close wins) are still by-hand scripts under
  `progress/render/evidence/`; a regression there would pass CI.
- **No audio is checked in CI** (owner kept this, session 41 call 1): the boasts' and the intro's sounds
  could break and CI would stay green.
- **The replay's end is one replay, one boast, a plain win.** Cortex vs Swarm seed 6 ends in a Cortex
  win with no record, so CI sees the faction starter Data Cascade on a real board only. The close win
  (CLOSE CALL first), a recorded loadout boast, and the other five boasts on a real board are by-hand
  only (`boast-check-s37.mjs`, `-s39.mjs`).
- **Two of section D's bounds are loosened for slow runners, and they're judgement calls.** The lead
  after the lethal flash is checked at half its 900 ms (the flash fires on the effects' frame timer and
  lands late under load; measured down to about 610 ms with two checks at once); a boast that doesn't
  wait at all (0 ms) still fails. The spill count starts 60 ms after the clear's 280 ms on the effects'
  own clock, which the check keeps itself (the same 50 ms-per-frame cap as canvasFx); if canvasFx's cap
  changes, the check's copy must too (nothing pins it).
- **What section D found about the render under load, not fixed:** on a slow machine the loser's clear
  (280 ms by design) runs on the effects' capped clock, so in wall time the lethal smoke lingers longer
  on the loser's side (up to about 540 ms into the boast with four pages at once). The same for the
  lethal flash, which lands late. Neither is a spill past the winner's side once the clear ends; both
  are "slow-motion when frames drop" as canvasFx was built.
- **The pinned Chromium's download wasn't run in a session.** The session container can't reach the
  Playwright download host; the session runs used the container's copy, which is the same build
  (chromium-headless-shell 1243, Chromium 153.0.8010.12, what playwright-core 1.63.0 pins). The PR's own
  CI run is the first real download. The system-library fallback (`install-deps`, only if the browser
  can't start) has never run.
- **Up to four pages animate at once** (three in section A, four in D), to keep the step short. Each page
  samples its whole boast, but a slower runner samples fewer frames, and a one-frame flash past the side
  could fall between samples.

## Hardening pass (session 40)

- **The boast's clip has a hard edge.** Everything the boast draws itself is clipped to the winner's
  side (2 px over). Where a halo used to fade out past the side it is now cut at the side's edge. The
  halo there is faint (past 55% of its radius it is under 12% opacity), and no still has been looked at by
  a person for a visible line along the midline.
- **The `CFX.kit` marks are still kept in by the checker, not the clip:** a boast's shocks, flares,
  rings and sparks are drawn by the effects layer with everything else, so they can't be clipped to
  one side without clipping the match's own effects. The checker's reach for each is conservative
  (and measured: 0 lit pixels past the side for all six boasts on the sheet), but it's arithmetic,
  not a guarantee.
- **The loser's clear now also catches a few of the winner's particles:** `fadeOutIn` fades any
  particle whose reach touches the loser's rect, so lethal-hit debris on the winner's side within a
  sprite's reach of the midline fades with it. Harmless (it's the lethal attack's debris either way),
  but it is a change in what fades.
- **`fxParticleReach` is read from `drawP` by hand.** A test pins the drawing lines it was read from,
  so a change there fails a test; but a new particle kind with no reach counts as a point (reach 0).
  The test lists today's seven kinds, so a new kind fails it until it's added.

## The boasts' sounds on the audio clock (session 39)

- **Nobody has heard a boast on a real device, before or after.** The check proves when each sound
  starts on the audio clock and that the recording hears it there (within 3 ms of the same sound
  played alone); it doesn't prove the fix is audible. At the frame rates the headless browser gets on
  a recorded replay (about 50 fps) the old frame-fired sounds were 11-19 ms off at the median, which
  few people would hear; the difference shows under a stall (up to 122 ms late before, 0 now) or on
  a slow phone, and nobody has tried one.
- **The audio is still timed against itself, not against the picture.** The sequence ties the audio
  clock to the boast's clock at its first tick; nothing measures a sound against the frame it belongs
  to. On a page whose frames lag (a slow device), the sting now lands on time while the lock's
  flash may come a frame or more later: before, the two were late together.
- **Most of a boast's sounds can't be heard apart in the recording:** a plate's impact under the
  previous plate's ring, a spore under the next sac's swell. Of 75 planned sounds across the six
  boasts, 53 stood out clearly enough to time in the committed run (Boot Sequence's 34 all do; Shield Slam 3-4 of 8, Hive
  Burst 3-4 of 13, Data Cascade 3 of 8, Dial-Up 7 of 10); the rest are checked as queued, not as heard.
- **A skip now cuts the sting** (30 ms fade) where it used to ring on over the result. Consistent with
  the intro, and the owner kept that for the intro, but it is a change in how a skipped boast sounds
  that nobody asked for directly (a checkpoint call).
- **Sound switched on mid-boast drops what's already past** (more than 120 ms), so a viewer who
  unmutes during the boast hears only its rest; frame-fired, they heard each sound from the next
  frame on. Same rule the intro uses.
- **The music is no longer held under a sting with effects muted** (no sting is heard, so nothing to
  duck under). Before, the hold fired from the frames whether or not the sting played.
- **The loadout picker's choice is made per pass:** the proxy gives a pass its sequence or none as
  the pass starts. Today `SOUND_OK` only changes as a pass starts, so it is the same as before; a
  future control that mutes mid-pass would need the sequence cut.

## The win message (session 37)

- **Nobody has seen it at full speed.** Whether 0.6 s is long enough to read CLOSE CALL, and whether
  WINS's stamp (0.16 s after the name) reads as one line or two beats, were judged from stills and
  timed checks in a headless browser that runs at about 5 fps during a boast.
- **The win is said twice, a second apart:** the plate's "<NAME> WINS", then the turn bar's
  "GAME OVER: <NAME> WINS" as the boast ends. Not wrong, but not designed together.
- **A close win's boast is 3.6 s,** past the 3.2 s cap a spec keeps to. Since session 40 the plan
  checker caps a plan too (the spec cap, or the still's, plus the 0.6 s close-call hold), so nothing
  can run longer than that by accident; whether 3.6 s is too long is still unjudged by a person.
- **A very long name on a phone** shrinks the whole line, WINS included, down to 11 px; there is no
  second line for the name. The longest recorded name ("Moth Protocol WINS") fits at 24 px.
- **CLOSE CALL's amber is a new colour** in the boast grammar, the same for every faction; it has
  not been checked against every faction's lit panel side by side.

## The loadout picker (boast slice 4, session 36)

- **It saves nowhere real.** No server endpoint for loadouts exists (game lane roadmap 2b step 3), so
  the page carries the real store's answer to every choice, computed when the page is built, and
  applies those. That is honest for one page view (a test drives 300 random choices per scenario
  through the page's model and the store and they end the same), but a reload forgets every change,
  and an answer that depends on time (a sale window closing, a match starting while the page is open)
  is frozen at build time. The page has to send the choice once the endpoint exists.
- **Card back, avatar and arena are empty slots with a sentence.** Nothing of those kinds exists in the
  catalogue, so three of the five slots have nothing to pick. Their explainers ("the back of this
  agent's cards", "the background behind the board in this agent's matches") are guesses at how
  they'll be drawn; which side's arena a match shows is undecided (asked in notes-for-owner).
- **No buying here.** A locked item says "In the store · 300 credits" but there is no store page to
  send the owner to; the store's purchase flow has no render yet.
- **The tile emblems are small hand-made SVGs,** one per boast (a crest, a spore column, a framed
  star, a block stack, a prompt, a skyline burst). A new boast without one falls back to a plain hex;
  the test only checks today's six have one.
- **The preview board is a sketch of a board,** not the replay's: plain faction-gradient cards with
  name, cost and stats (the sheet's style), no card art placeholder motif, no real HUD (just name and
  HP). On a phone it is about 330 px of an 800 px screen, sticky.
- **A scroll restarts the preview** rather than letting it follow the board, because the effects
  canvas plans in page pixels. Scrolling the list on a phone therefore cuts the boast short each time.
- **Nobody has watched it at full speed or heard it;** judged from stills and the browser check.

## Match Boot (slice 1, session 35; slice 2, sound and the phone, session 38)

- **Nobody has watched or heard it on a real device.** Session 38 measured the sound from the page's
  own output in a headless browser (every sound within 3 ms of its planned distance from the others,
  left and right equal, no clipping, the music silent until the end), but that proves timing and
  levels, not taste: whether the degauss hum reads as "two old monitors", whether the rare flourish is
  noticeable without being cute, and whether the music's fade-in after the saying feels like a start
  or a gap, are all unjudged.
- **The audio is timed against itself, not against the picture.** The scheduler ties the audio clock
  to the intro's clock at its first pass, and the check proves the sounds' spacing; nothing measures
  a sound against the frame it belongs to (the browser's output latency is unknown and varies by
  device; on Bluetooth headphones the sounds will land late against the picture).
- **The four key clicks under HANDSHAKE OK's chirp can't be told apart in the recording** (the chirp's
  2.1 kHz tone fills the same band); they are checked as queued at their times, not as heard.
- **A cold first Play could drop the power-on.** A sound whose time passed more than 120 ms before the
  context was running is dropped, not played late. In the browser the cold start (the phone run, no
  warm-up) queued all 27 sounds in time, but a slow device waking its audio could lose the thump.
- **The headless browser drops frames:** the power-on (a line, then the picture opening) shows in some
  recordings and not others; the stills' times drift by up to 0.25 s from screenshot latency. Timings
  are taken in the page, so the checks hold; the pictures are approximate.
- **The faction colour is faint on the screens:** the haze is 6% and the scanlines darken it; the colour
  reads mostly in the agent lines, the opening flash and the edge glow. Not changed in slice 2: on the
  phone stills the green, cyan, purple and orange screens are told apart, but a dim monitor may not.
- **No autoplay exists,** so "the page starting playback on its own" has nothing to hook yet; the intro
  lives in `play()` at move 0, so an autoplay that calls `play()` gets it.
- **No live match:** the intro plays on replays only; a live broadcast doesn't exist yet.
- **The agent lines use the system monospace** (as Boot Sequence does): a wider font is squeezed to fit.
  On a phone a squeezed line now breaks onto two rows (20 px for a typical name, about 13.5 px on one
  row before); a very long name still shrinks (a 40-character name: about 11 px on two rows in the
  sheet's zoomed phone scene). Landscape phones keep one row (the board is wide enough at 15 px).
- **The saying's backing is a plain dark box,** and the "chrome" is a flat white-to-steel gradient per
  dot, not a lit chrome material.
- **The saying is only stable while list 1 stands:** a test pins the list and eleven seed-to-saying
  picks, but nothing on the match record holds the saying; a list change needs the game lane first.

## Victory boasts (slices 1-3, sessions 31-34)

- **Nobody has watched or heard a boast.** All six were judged from stills, recordings and timed
  checks: their 3 s length, whether each feels like a celebration (not a second lethal hit), Null's
  silent beat, and the stings (checked only as data: they rise; their length). The Season 0 sounds
  (the tube, the POST beep, the modem, the rockets) are checked only as recipes: the modem is a
  0.9 s caricature of a handshake (four dial tones, the answer tone, a screech), not a recording.
- **Dial-Up Fireworks' spelled name is busy on a crowded board:** over bright cards and a Mythic
  ward the dot letters compete with the ward's rings and the lock's flare (session 33 raised its veil
  from 0.7 to 0.8 after seeing it). A long name on a phone spells at 3-4 px dots: the plate under it
  stays the legible name, so the name shows twice.
- **Boot Sequence's type is the system monospace** (ui-monospace, Menlo, Consolas, DejaVu Sans
  Mono): it looks different per OS, and a wider font is squeezed to fit the planned width. The text's
  phosphor bleed draws 1 px either side of the box the checker measured (inside its 2 px tolerance).
- **The crests are small:** about 100-120 px across on desktop (Shield Slam's hex flower, Hive Burst's
  spore column, Data Cascade's block stack, Null's bloomed star). Readable, not grand; the crest size is
  capped by the side's height (0.19 of it).
- **Data Cascade's columns are faint in their first half second** even with the early wash: thin
  pixels over cyan cards. The later beats read well.
- **The recorded replays come from an in-memory store, not the platform's database** (slice 3,
  session 34): `recordedMatch.ts` plays each match through the real store API (starter collections,
  season boasts earned in 35-37 real recorded matches and bought, loadouts, startMatch, capture,
  recordMatch), but there is no server yet, so nothing reads a record from a live database or over
  the network. The 16 older sample replays have no record and still play the faction starter.
- **A close win is told by one plate line:** "· CLOSE WIN" in place of "· VICTORY". The boast itself
  plays exactly as it does as a main boast; nothing says the winner was on 3 health beyond the HP bar.
- **The cosmetics switch hides boasts only** (nothing else cosmetic is drawn), and only the spectator
  rule is wired into a page; the owner-page rule is a tested function with no page yet.
- **The match feed spoils the result:** its last line ("X wins") prints while the boast plays; only the
  turn bar waits (you kept this call).
- **The browser check's "lit" count includes the veil** (a dark fill is still non-transparent canvas),
  so its winner-side numbers measure the veil plus the pieces, not the pieces alone. With the early
  wash in Hive Burst and Data Cascade that is true from 0.5 s on.
- **Frame rate on Mythic-heavy boards:** the boast costs 2-7 fps under the headless CPU canvas, but the
  baselines on those boards are low (Shield Slam's replay 17 fps after the boast, Hive Burst's 26), set
  by the Mythic wards. Not measured on a real GPU.
- **Headless runs before session 31 used SwiftShader GL at ~5 fps.** Earlier recordings (sessions
  24-30) look slower than the pages are; their checks were not re-run with the CPU canvas.

## The first-time flow (slice 3, session 28)

- **Walked again in a browser in render 81, after 50 sessions without** (`first-time-check-s81.txt`, desktop,
  phone and reduced motion all pass, through the pack ceremony's starter packs). The check had stopped at pack 2
  since the ceremony (render 58-62): for about 200 ms after a summary appears, its tiles fly in over the "Open pack 2
  of 3" button, and the check's instant tap landed on a tile. Its taps now wait until the button is on top at its
  centre, as a person sees it. The page was not changed: a tap that early lands on a tile and does nothing (no harm,
  but the first tap is lost); the same fly-in sits over the website's "Open another" and "Done", not measured there.
  The first-time page is a demo, not part of the Season 0 site (owners start with `season:setup`).

- **The mint has not been watched by a person.** Its 6.5 s length, the
  order of its beats and whether it feels like the most special moment in
  the product were all judged from stills and a software-GPU recording.
  It can't be skipped; a person may find it long the second time.
- **The signature art is a placeholder** (a figure of light in rings, its
  hue from the art-pool piece). The real pool images come with the art
  pass; until then the reveal's "art develops" beat develops a stand-in.
- **The page is a fixed demo of live store calls:** 4 factions and 9
  agent-and-card branches, all precomputed. On the site each step is a
  call to the store; nothing here talks to a server.
- **The name field hasn't been typed on a real phone** (session 29).
  Whether the on-screen keyboard covers the field, its message or the
  confirm button is untried; headless Chromium has no on-screen keyboard.
- **"Is the name free" isn't checked as you type** (session 29): only the
  rules are. A name another agent holds or held, or another owner's
  username, is refused by the store at "Make"; this demo's store is empty,
  so the page has never shown that refusal. The site needs to show it on
  the signature screen (or ask the store as you type, a game-lane endpoint).
- **The refusal reasons are the store's wording** ("An agent name never
  runs punctuation together."): correct, a little technical.
- **The starter guarantee note has only been seen on pack 3** (session 30). The demo's seeds
  never hit in packs 1-2, so the page never shows a natural hit with no note; the tests cover that
  case in Node, not in the browser. The Cortex branch isn't walked in the browser (the 3 runs pick
  Swarm, Aegis and Null); its data is tested.
- **The demo's starter packs now always end on the same card** (a Full Art Static Ward Beacon for
  every faction, seeds 101-103). Honest to the store, but a viewer comparing factions sees the same
  pack 3.
- **Reduced motion cuts the mint to about a second.** It keeps every piece
  of information but none of the build-up; nobody using reduced motion has
  said whether that's right.
- **The ward canvas is redrawn every frame** for as long as the mint is
  open (a 900 x 900 canvas, three layers). Fine in headless Chromium; a
  low-end phone may drop frames.

## Pack opening (slices 1-2, sessions 24-26; hold to tilt, session 27)

- **Hold to tilt hasn't been held by a person** (session 27).
  - The 0.2 s hold, the 8 px drag start, the lean direction and the spring
    were all chosen without a human thumb.
  - The check proves the rules with scripted touch events, not the feel.
  - A slow tapper may find taps turning into tilts.
- **The tilt moves the shader's light point, not the lighting of the face
  itself** (session 27). A plain card leans with no change in shading, so a
  plain card tilted reads flatter than a real card held to the light.
- **The ten-pack row's cards and the summary tiles can't be tilted**
  (session 27). Only the stack, the viewer, the sealed pack and the fan's
  front pack can.
- **Headless Chromium draws its focus ring around the sealed pack** in the
  stills and recordings (since session 24). The page asks for no visible
  focus on a pointer, but the headless browser shows it anyway. It probably
  won't appear on a real phone; unconfirmed.
- **The recordings run slower than a person's hand.** The software GPU
  slows each scripted step, so the clips show the motion, not its real
  pace.

- **The tap-driven ten-pack's feel is untested by a person** (session 26).
  The 0.6 s guard after a hit, the 0.5 s wait for a deal to land, and the
  rule that every face-down card is turned before moving on were all chosen
  without a human thumb on a phone. The browser check proves the rules, not
  the feel.
- **The text fit shrinks, it doesn't reflow** (session 26). A long card's
  rules text steps down to as little as 68% of its size to fit its box and
  clear the stat boxes. On a summary tile that is very small text; the
  viewer is where to read it. A real fix is a layout that gives long cards
  more room (or the art pass's own frame).
- **Auto in a big pull steps at fixed beats** (0.7 s after each reveal's
  hold). Nobody has watched a Zero-Day or a secret play out hands-off and
  judged whether it lingers enough.
- **The card viewer opens only from summary tiles.** The ten-pack row and
  the stack have no "look closer"; the binder (website work) will want the
  same viewer.

- **The ten-pack sequence hasn't been timed on a real, slow phone.** Five
  cards of CSS animation per pack were smooth in headless Chromium; a
  low-end phone may drop frames at 4×.
- **The fast row's finishes are the CSS stand-ins** (the summary's), not
  shaders; a Glitch or Full Art in the row reads as "special" but not as
  its own full look. Only a big pull gets the shaders.
- **Only two showcase tens, both a fresh owner's first ten packs,** so most
  cards wear NEW. A ten-pack open by a collector with a full binder (few
  NEW, many ×N) has only been seen in the tests.
- **Slice 1's committed stills show the shared-gradient bug** (fixed in
  session 25): every card on a page painted the first card's background.
  They are left as the record; the page itself is fixed.

- **Only checked in headless Chromium with a software GPU (SwiftShader).**
  The shaders compile and light pixels there, but nothing has run on a
  real phone, a real GPU, iOS Safari, or with the device tilt (the
  `deviceorientation` path and its iOS permission prompt are untested).
- **The card swipe was only exercised as taps.** The check tears by a real
  drag, but steps through the stack by tapping; a drag-to-swipe on a card
  is untested in the browser (the gesture rule itself is unit-tested).
- **The sounds were never heard,** only checked as recipes (sane voices,
  the hit's rise always rising).
- **The Glitch "RGB split" is two filtered DOM copies of the card**, not a
  per-pixel channel split (a shader can't read DOM). It reads as a split
  in motion; a still mid-flip mostly shows the card edge-on.
- **The page runtime (about 800 lines with the tap flow and the viewer) is
  one string.** Its pure helpers (now including the card face, the full-
  bleed rule and the row-tap rule) are tested in Node; the rest only by the
  three browser checks.
- **The committed page changes on every rebuild** (the store's random pack
  and copy ids), even with the same packs. Asked of the game lane.
- **The showcase packs are found by seed search**, so the page shows one
  of each finish; it is not a sample of what a typical opening looks like.

## Layout and legibility

- **At 545-600 px the board cards are small** (85-91 px wide, session 20).
  The row is zoomed to keep six on one line, and the name strip's text is
  about 7.5 px. It reads, but only just.
- **Labels over a zoomed card now shrink with it (session 23), but only
  where the call site says "this is a card".** spawnNumber takes an
  `onCard` flag; a new call site that forgets it gets a full-size label.
  The cast tag on a Command's stack entry and the impact number over a
  player stay full size on purpose.
- **The feed says what happened, never why it mattered** (commentary,
  stage 7). Every fizzle is now worded from the engine's cause; a fizzle
  with no cause (an ability with nothing to do, an old log) still prints
  the engine's reason text.
- **The quiet-trigger rule depends on an engine habit:** every effect that
  changes the game logs an event straight after its trigger. The test
  (`feedQuiet.test.ts`) checks that over 32 real matches. But it sees only
  triggers resolved from the turn and stack code: onDeath triggers fired
  inside the resolver's own death pass aren't wrapped. A new effect kind
  that changes state without logging would make its trigger vanish from
  the feed, and now from the board too.
- **The board and the feed agree on quiet triggers only through
  `Frame.quietTriggers`** (session 23). A replay captured before session 23
  has no list, so its page still flourishes every trigger. All 14
  committed replays are regenerated.
- **The turn-cap ending ("X wins at the turn cap, 14 health to 9") is only
  seen in tests;** no replay reaches the cap.
- **In a mirror match a feed trigger can lose its side colour** when its
  event carries no instance id and the card's name is on both boards.
- **The feed is built for a finished match** (`buildFeed` over all frames).
  It only ever looks back, so a live stream (the server, stage 4) could
  build it move by move, but nothing does yet.
- **The cost circle shows the printed cost.** A board cost modifier, or the
  7 a replayed signature card paid, isn't on the card. The hand shows the
  effective cost and the zone shows the climb, so nothing is wrong, but the
  card itself can't say "this cost more than printed".
- **The board fit uses CSS `zoom`** (session 20). An older Firefox
  (before 2024) ignores it and shows full-size cards that wrap, as before.
- **Wards on narrow screens run off the edges.** A ward behind an edge card
  is clipped by the viewport (the canvas is fixed, so the page doesn't
  scroll, but you see half a ring).
- **The FX and skin sheets are fixed at 1196 px.** They are developer
  audition grids, not spectator pages, so they scroll sideways on anything
  narrower.

## Signal

- **"In reach now" is almost never seen.** The reference agents play the
  signature card as soon as they can afford it, so the glow lasts 3 moves
  or fewer in most games (session 18 scan: 25 of 32).
- **The signature card's return mote competes with the Mythic shatter.**
  The card usually dies next to its own zone, so the flight is short and
  the shatter is still bright.
- **ON KILL and INTERCEPT triggers have only the generic cast label.** No
  dedicated effect says "it grew because it killed" or "it stepped in
  front". Neither Hunter nor Bulwark is on the generator yet, so no replay
  shows them; build it when one is.
- **The momentum gauge's reasons are a fixed list of comparisons**
  (health, board, hand). They now use agent names (session 21). They don't explain a threat that hasn't landed
  yet (a pending stack item, an armed telegraph), which is exactly what a
  spectator can't track.

## Verification

- **The tests never run a browser.** Every visual claim (overflow, the
  zone's DOM, frame strips) is checked by scratch Playwright scripts from a
  folder outside the repo, and only the CSS rules are pinned in vitest. A
  regression in layout would pass CI. The overflow script and the
  board-fit script (session 20) and the feed script (session 21) are
  committed in
  `progress/render/evidence/`, but nothing runs them.
- **Sound and music were only ever heard in headless runs and through
  stats.** No check on a real device, on mobile browsers' autoplay rules,
  or on low-end hardware.
- **Frame rate with several wards was measured once (session 17) on cards
  that no longer appear.** The current replays have at most two wards at
  once.

## Size and structure

- **Each replay is about 1.1-2.0 MB of self-contained HTML (21 MB for the
  folder).** Every page embeds the same atlases and sources. That's the
  owner's self-contained rule (no network calls), but the website will want
  shared assets.
- **`renderHtml.ts` is one file of about 2,360 lines** holding the CSS, the
  page markup and the page runtime as strings. The FX modules are split out
  and tested; the page glue isn't.

## Deferred by design (not debt, listed so it isn't forgotten)

- Real card art (the late owner-funded pass) and the 500-piece signature
  art pool (game lane first). The card centre is still a placeholder motif.
- Adaptive pacing driven by significance, for spoken commentary (owner
  2026-09-25), comes with stage 7.
- The website Music setting, menu music and the music widget belong to
  build-order steps 4-5.
