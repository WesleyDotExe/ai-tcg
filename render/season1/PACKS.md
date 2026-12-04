# Season 1 packs: S1-01 "hello, world" (full art) and the pick row

Render session 95 built the pack as a foil object and the pick row on three placeholder designs; render session 124
(item 2 of the owner's 2026-12-03 list before the trip) put S1-01's real packs on them: the owner's four full-art
covers with option A (Crest)'s print (owner 2026-12-03 and 2026-12-04). The placeholder designs (A Crest, B Window,
C Full bleed) and their mascots are retired. Fenced off like the rest of `render/season1/`: no Season 0 page changed.

**Look at:** `output/pack-wrappers.html` (the four covers, large with their light and at the pick row's and the
Store's sizes) and `output/pack-pick.html?cover=cortex|aegis|swarm|null` (the row; Cortex when absent). Stills:
`progress/render/evidence/season1-s1-01-packs-s124/`.

## What every S1-01 pack carries

As `art/packs/s1-01/mockup.html` lays it out (ART.md, "Pack art"), in pack units of 100 x 160 (`LAYOUT` in
`src/packWrapper.ts`, the mockup's px over 2.4):

- **The art, edge to edge** (owner 2026-12-03: full art): one cover per faction, a scene inside the lost game server
  waking up; no mascots on this set's packs. A dark fade over the top 48% that the print sits on.
- **Top to bottom, centred:** the **Afterweb logo** without the subheading (`logoHtml`, drawn in code, render 123);
  **"SEASON 1 · S1-01"** small in Space Grotesk 500; the set's name as its lettering, **`hello, world`**, lowercase,
  VT323 in Lattice cream `#fff4d6` with the logo's faint cyan glow and a **block cursor** after it.
- **The faction emblem low right** (`art/emblems/`), round with a dark halo, as the mockup draws it.

`S1_FIRST` is `{ name: "Hello, World", lettering: "hello, world", season: 1, code: "S1-01" }`: the name in ordinary
text everywhere (labels, the Store tile), the lettering only on the pack. A set not yet named still prints "Set name"
and never a made-up name.

**The cursor blinks only where motion is allowed:** on a live pack (the pick row's centre pack, the covers sheet's
large ones), on and off every 1.06 s in steps; still on a pack that isn't live, and with reduced motion. It is about
2% of the pack's face, far under the flash rule's area.

**The art in the pages:** the pages stay self-contained, so the art rides in them as web-sized copies
(`assets/s1-01/`, made from the owner's originals by `mockup/prepPackArt.py`: a cover 540 px wide, 46-80 KB WebP; an
emblem 128 px), each once per page in the CSS (`packArtCss`, keyed by the pack's `data-cover`), never once per pack.
The originals in `art/` are untouched. The pick page grew from 166 KB to about 520 KB; the Home doesn't draw an S1-01
pack, so `home.html` is unchanged.

Under 150 px wide (the Store tile's sizes) the season line is dropped: it would draw under 6 px. At 62 px the
lettering still draws at 9.7 px; the logo is then a picture, and the Store tile names the pack in text beside it.

## The pack as an object

Built from layers in CSS on one markup (`packHtml`, `packCss`), so the real art drops in:

- **The seal:** a serrated top and bottom edge (`crimpClip`, a polygon of teeth) and crimp strips with ridges and a
  metal sheen, shadowed onto the face.
- **The pillow:** the face darkens toward its sides and toward the crimps, where a real pack pinches, with a soft
  static lobe of light high on the left: it reads as curved, not flat.
- **The foil:** a fine diagonal grain over the art, as on a printed foil wrapper (render 95's faction-tinted metal
  gradient is under the art now, only a fallback colour).
- **The light** (`lightAt`, one function the page and the tests share): the pack turns up to 14° toward the pointer
  (desktop) or with the phone's tilt (where the browser gives it; iOS asks first, behind a button shown only on touch
  screens); left alone, a slow sweep, across and back every 7 s. As it turns, a **specular highlight** and a narrow
  **gloss streak** slide across the face against the turn, the **holographic sheen** shifts its colours (0.16 at most over the full art since render 124: 0.30, tuned on the dark placeholder foil, lifted the art's blacks by about 0.03 in mean luminance, a haze; `evidence/season1-s1-01-packs-s124/holo/`), and the
  **edges** catch the light on the side facing it.
- **Under and behind it:** a soft reflection below (fading out) and a glow in the faction's colour behind.
- **Reduced motion:** the still pose (a light high on the left), nothing listens, nothing moves.

**The flash rules** (FLASH.md; owner 2026-11-28 point 4: "the shine is a soft sweep, never a flash"; render 96
raised it under call 3, see below): in render 95 the highlight's and streak's strongest whites were capped
(`LIGHT.specAlpha`, `streakAlpha`: 0.12 each) so that, over the dark foil,
the light crossing a block lifts it by under 0.1 in relative luminance, which is the size of a change the flash check
counts. So the light makes no counted change at any speed: held by a unit test (the highlight drawn as the page draws
it, swept as fast as a pointer, read by `flashScan.ts`: 0 changes) and by the sampler on the built pages (below).

## The pick row

`src/packPick.ts` (pure: the row's geometry and motion; the page runs the same functions as `PICK_JS`) and the page's
client in `src/packWrapperPage.ts`:

- **Seven packs** of one cover (owner 2026-11-28: one cover per row; `?cover=`). The centre one large and facing the owner; its neighbours turned 40°
  inward, 76% the size and 58% the light; two more behind each side, smaller and dimmer; the row fades out past them.
- **Moving:** drag or swipe (a pack's width of drag is about one pack); a fling carries on a little (up to three packs)
  and **snaps** to a pack with a critically damped spring (no overshoot, settles in about 0.4 s); the wheel or a
  trackpad steps one pack; the arrow keys step one pack. **No buttons** under the row (owner 2026-11-28, point 6,
  render 96): the keyboard works with nothing drawn for it, and the row shows its focus ring.
- **Picking:** a tap on a side pack brings it to the centre; a tap on the centre pack, or Enter, picks it: it
  **lifts** out of the row (higher and 8% larger) and the rest fade. **A pick is final** (point 7, render 96): no
  "Back to the row"; keys, the wheel and taps no longer move the row. The grip and the tear follow (below).
- **Nothing tells packs apart** (owner 2026-11-28): every slot holds a clone of one template; only its place differs
  (`data-slot`). The page holds no seed, no card and no odds line, and the screen doesn't say every pack has the same
  odds. The pick sends only the slot number (`packpick` event, `{ slot }`).
- **Reduced motion:** the row jumps to the next pack and the pick is instant.

**How the seeds work on the site (for phase 3 and the server; nothing of it is in this page):** when the owner starts
an opening, the server makes one seed per slot from its own secret (never sent, not guessable from the opening's id,
the time or the slot), keeps them with the opening, and sends the page only how many packs to draw. The pick sends the
slot; the server rolls that slot's seed and sends that pack's cards. The slots not picked are never rolled or sent.

## The grip and the tear (render session 96)

Phase 3 of the owner's plan, the opening rework's first part (the build-up: shake, tear, sound, no strobe), on Crest
(owner 2026-11-28), with the owner's points 8-9 and FLASH.md's storyboard beats 2-4. `src/packTear.ts` (pure: the
zone, the gesture, the tremble, the torn edge, the light levels; the page runs the same functions as `TEAR_JS`) and
the page's `TEAR_CLIENT` in `src/packWrapperPage.ts`. Look at `output/pack-pick.html?best=gold` (or `plain`, `foil`,
`fullArt`, `prototype`, `zeroDay`).

- **The stand-in server.** On the site the pick goes to the server, which answers with the best card's finish (for
  the honest tell) and, after the tear, the cards. The page has no cards: here a stand-in answers from `?best=`
  (default `plain`). Still nothing in the page tells packs apart before the pick.
- **The grip** (beat 2): press and hold anywhere on the pack: it trembles, 0.5 px growing to 3 px over 1.6 s (at a
  270 px pack, scaled to the pack), 18 times a second with a second, slower wobble so it reads as a hand; it leans up
  to 3° toward the finger; the foil crinkles, faster the longer it is held. For a hit (Full Art or better, Season 0's
  rungs `charged` and up) the seam under the top crimp glows in the tell's colour (Season 0's `TELL_BACKDROPS`, so
  a Gold is gold, a Zero-Day pale gold: never red), rising over 0.6 s and holding, never pulsing; a plain or foil
  pack's seam stays dark. Letting go below the top band doesn't tear.
- **The grab zone** (point 9): the pack's top quarter (the crimp included) plus a margin of 14% of its width (16 px
  at least) above it and past each side; on a touch screen never under 48 px tall. Measured: 373 x 157 px on a
  desktop pack of 292 x 467, 277 x 117 px on a phone pack of 216 x 346. The page listens on the whole document, so
  the margin above the pack works even where it reaches past the stage, and, until the pack is open, a swipe near it
  is a tear, never a scroll (`touch-action: none`).
- **The tear** (beat 3): a drag that starts in the zone tears once it has moved a third of the pack's width, in any
  direction: slanted, crooked or straight down all count (the distance moved, not the line followed). The cut runs
  from the side the drag moves away from and leads the finger a little (`cutLength`); a jagged edge (a seeded
  zigzag just under the crimp) opens dark with a lip of light, light from inside leaking through it in the tell's
  colour; scraps of foil curl off its head; a rip sounds whose pitch and loudness follow the finger's speed. Let go
  early and the cut stays where it got to; the next drag carries on from there. Once torn, the cut runs to the far
  edge in 260 ms. A **tap or click in the zone** tears by itself in 600 ms (from the side tapped), and so does
  **Enter**. A **cue** (a dashed glowing seam with a notch at each end, drifting) shows where to tear until the first
  tear; a tap lower on the pack bobs it once.
- **The open** (beat 4): the strip above the torn edge comes away as its own piece (the pack drawn twice, clipped
  along the same edge) and flies off the way the tear ran; a deep thump and a rising shimmer (heavier for a hit);
  one swell of light from the opening (rise 300 ms, hold 100, fall 800), high only for a hit; the stack of five
  rises out of the cut, backs up (it sits behind the pack's face, so only what has cleared the torn edge shows),
  the rest of the pack drops away under it, and the stack settles where the pack was. The reveal is part two.
- **Sound:** made at play time with WebAudio (filtered noise and tones, no files), after the first gesture, with a
  Sound switch under the stage (on by default, as Season 0's). **Reduce flashing** (a switch, or `?flash=reduced`)
  lowers every light (the seam to 0.22, the leak to 0.2, the swell to 0.1 or less).
- **Reduced motion:** no tremble, no lean, no scraps, no cue drift; the strip slides off; the stack fades up.
- **The shine, brighter** (owner call 3): the highlight 0.12 -> 0.26, the streak 0.12 -> 0.22, the sheen 0.2 ->
  0.3. The pointer swept across the pack every 600 ms now makes up to 2 changes a second over a field and no counted
  flash (the budget: at most one counted flash a second); the Crest season line's halo and colour strengthened to
  hold 5.2:1 under it.

**Checks:** `ci/pack-tear-check.mjs` (54 PASS: the row's buttons gone and the keys still working; a pick final;
the zone's size on a desktop and a phone; nine drags each on a desktop (mouse) and a phone (real touch events, so the
browser's own touch rules apply): off-centre, either way, slanted 30° and 45°, from the margin above, left and right,
crooked at the band's lower edge, straight down, all tear; a tap low on the pack, a drag from 45% down and a short
drag don't, and the short drag's cut is carried on by the next; a tap on the crimp and in the margin above tear by
themselves; the tremble's growth, the lean, the tell for a Gold, none for a plain pack, lower with Reduce flashing;
the cut midway with scraps, the strip coming away, five backs settling on screen; reduced motion), `test/packTear.test.ts`
(16), and the flash sampler's new `tear=MS[@best[:reduced]]` run (Enter picks at 0.6 s, a press on the top at 1.5 s
held 0.9 s, then a drag across in 0.4 s): plain, Gold, Zero-Day, Gold with Reduce flashing, and Gold with reduced
motion all **0 counted flashes**, worst 2 flashes' worth of changes a second, no red
(`progress/render/evidence/season1-pack-tear-s96/`).

## The torn foil (render session 97)

The owner's 2026-11-29 entry, point 6: the cut should look like torn foil, not a drawn line (render 96 drew a flat
zigzag stroke over the pack). Pure geometry in `src/packTear.ts` (`tornEdge`, `liningWidths`, `tornFibres`,
`cutRun`, `cutShape`, `pieceLips`, `tipFlecks`, tuning in `FOIL`, all in pack units of 100 x 160), shared with the page
as `TEAR_JS`; the paints (`FOIL_DEFS`) and the drawing (`drawCut`, `cutLight`) in `src/packWrapperPage.ts`.

- **A ragged edge, new on every tear.** Uneven spacing (0.6 to 4.2 units between points), teeth of every size with
  now and then a deep notch, sometimes two the same way, over a slow wander; within 2.2 units of the line under the
  crimp. Every tear draws its own edge from a random `rip` (cosmetic only: it has nothing to do with the cards and
  the page still holds no card, seed or odds); `?rip=N` draws a given one, so the checks' stills are repeatable.
  Both pieces are clipped along the one edge, so they match like real torn foil.
- **The foil's layers.** The printed face is the pack itself; along the body's torn lip a thin silver lining of
  uneven width (0.42 to 1.05 units, about 1 to 3 px at the row's size), the strip's lip a thinner one; the body's
  lip curls up behind the head of the cut (more of the lining shows, up to 1.55 times) with a soft shadow under it;
  small fibres (8 to 14 strands, short and curved) hang from both lips once the cut has passed them.
- **The gap.** Behind the head the two lips part (to 2.3 units, about 6 px), wider as the strip lifts at the end
  of the tear; inside is the pack's dark, with the light inside coming through: a plain pack's room blue, a hit's
  tell colour (a Gold's gold). The tell's light is clipped to the gap, so it never colours the line.
- **At the finger.** A fine split runs 3.2 units ahead of the head (which already leads the finger), with four tiny
  flecks just ahead of it, placed from the rip and how far the cut has run: they shift as the cut moves and hold
  still when it stops; the scraps still curl off the head.
- **Never a flat colour.** The lining is a gradient of the foil's colours (a silver mixed with the pack's own
  colour, pastel holo hues and a darker band), sliding with the pack's holo, with a highlight that sits where the
  pack's light is (pointer, tilt or sweep). The cut has no stroke of its own.
- **Once parted** each piece carries its lip: the body its silver lining and curl's shadow, the strip its thin one.
- **Reduced motion** keeps the look; the curl is drawn at rest, the same all along the cut, so nothing moves but the
  cut itself. Reduce flashing lowers the gap's light with the rest (a plain pack's gap 0.45, 0.18 reduced).
- **Hardening (the same session):** once a pack is picked the stage no longer clips the light above it
  (`overflow-y: visible`; it still clips sideways), so on a short window the leak and the swell aren't cut off flat
  at the stage's top; the flash sampler drives a tap tear and a frantic scrubbing drag as well as one drag.

**Checks:** `ci/pack-tear-check.mjs` (74 PASS: render 96's 54 plus the foil's: the lip filled with the gradient and
no stroke; from the pixels, the lip bright and varying along the cut, the gap darker, a Gold's gap gold and its lip
not, a plain gap blue; the split and flecks at the head, fibres behind it; a new edge per tear and the same for the
same rip; the pieces matching point for point and each carrying a lip; the highlight following the sweep; reduced
motion's resting curl; the short window and the phone), `test/packTear.test.ts` (24), and the flash sampler, ten runs
(one drag, a tap, a scrub, plain, Gold, Zero-Day, Reduce flashing, reduced motion): all **0 counted flashes**, no red.
Stills: `progress/render/evidence/season1-pack-tear-s97/tear-midway-plain.jpg`, `tear-midway-gold.jpg` (close up),
`tear-midway-gold-reduced-motion.jpg`, `short-window-swell-gold.jpg`.

## The reveal (render session 98)

Phase 3's second part (the owner's plan: "the reveal and big-pull moments within the flash limit, plus a
reduced-flash setting"), FLASH.md's storyboard beats 5-8 and the Zero-Day takeover, from the stack of backs the tear
leaves on screen. Pure parts in `src/packReveal.ts` (shared with the page as `REVEAL_JS`), the page's CSS and client in
`src/packRevealPage.ts`. Look at `output/pack-pick.html?best=gold` (or `plain`, `foil`, `fullArt`, `glitch`, `secret`,
`prototype`, `zeroDay`): pick, tear, then tap through.

- **The stand-in server, asked only after the tear.** The page still holds no card, seed or odds: once the cut has
  run to the far edge it loads `pack-standin.js` and asks it for the picked slot's cards (`{ slot, best, torn: true }`);
  the stand-in refuses a pack that isn't torn and answers after a short wait like a network's. Its packs are real
  openings from the economy's own store (Season 0's showcase, `src/packDemo.ts`), cut by `answerOf` to what the page
  draws (no seed, no odds, no pity). Season 1 has no card list yet, so the cards and faces are Season 0's.
- **The faces** are Season 0's own (`card-face.js`: the website's face bundle, `packFaceHtml`, the same face the
  Collection and Season 0's opening draw), with their text fit and their finishes' lasting looks.
- **The deal:** the stack becomes the deck, card for card (the same backs, scaled from the stack's place to the
  deck's), so nothing changes but their size.
- **Beat 5, plain cards:** a tap (or a swipe, Enter, Space or the right arrow) turns the card about its long edge in
  150 ms, edge-on at the middle (4% of its width: a sliver, never a full-card cut), with a snap a step higher each
  card; the next tap flies it off to the right (300 ms) and turns the one under it, so a plain card is one tap.
- **Beat 6, the build:** a held card (Season 0's ladder: a plain Rare or Mythic, Foil and up) waits face down and
  glowing (low, 0.1-0.2) for its own tap; the tap dims the room (500 ms) and the back climbs its glow stages in the
  tell's colours, each brighter (0.34, 0.48, 0.62, 0.76), never dropping between them, with a riser per stage, while
  the card trembles faster each stage. Its timing is Season 0's (`revealBuildOf`: the owner's escalation). Taps
  during the build and the hold are ignored, so a double tap can't skip a reveal.
- **Beat 7, the hit:** the flip (slow for a big pull), then for a hit (Full Art or better) **one bloom**, from the
  card in its finish's colour, rising over 250 ms and falling over 900, capped at 0.34 + 0.3 x the ladder's weight
  (0.62 at most), at least a second after the last big light; the room comes back up behind it over 700 ms; the
  faction's ward flares and turns (a thin ring), motes in the faction's colour (both mixed 60/40 with white, so even
  Aegis's orange is under WCAG's saturated red), a shake by tier, a bass hit and a sting; the finish's own shine
  starts once the bloom has fallen. A held card that isn't a hit lands on a soft settle under the flash line: no
  bloom.
- **Zero-Day's takeover** (7a-7c): the room falls to black over 600 ms with the card hanging still; a terminal types
  ZERO-DAY DETECTED and the breach lines in phosphor green above the card, the breach a slip of the text's lines
  (motion), the cursor blinking at 1.25 Hz; then the card turns and arrives from 1.5x, one bloom in a cold
  green-white, the room comes back, and a slow turning band of green and violet rings the card (no saturated red
  anywhere: Season 0's red-to-green ring is gone).
- **Beat 8, the summary:** the cards fan in 70 ms apart with their finish chips; NEW stamps land one by one with a
  soft chord each; the pack points, how many are new and how many packs still wait; **Open another** while one waits
  (straight into the next pack's row), else **Get packs** (Cards & Store's Store section), and **Done** (back to Cards &
  Store) (render 122, the owner's call 4 on render 98). The open's answer says how many wait: the site's `POST
  /api/packs/open` answers the wallet, `wallet.unopenedPacks.length`. A **Cards & Store** link at the page's top left
  leaves before a pick (render 116, finding 6). A Prototype pack's sixth card is in the deck and the fan. On a phone the fan closes up to fit.
- **Tuned by the flash check (the same session):** the last card first cut away and the fan popped in, a counted
  flash on top of the bloom's fall: now the deck fades out as the fan fades in (500 / 650 ms) and the fan's finishes
  start their shine once it has settled. The finishes' lasting shine (Season 0's CSS sheens) at the reveal's size is
  at 30% and 7 s a sweep: at full strength a Gold's band crossing a 300 px card read as two counted flashes a sweep.
- **Reduce flashing:** the bloom 0.07, the glows 0.08-0.17, the dims 0.35 at most, the settle 0.05; and the cards
  themselves: a face cross-fades in over as long as its turn would take (a bright face widening from edge-on, or
  Zero-Day's arriving at 1.5x, was itself a counted flash with every light already low), cards fade off instead
  of flying, and the hit's shake stays under 3 px (a bright card jolting 9-12 px flipped the blocks along its edges). **Reduced
  motion:** the faces cross-fade (200 ms) instead of turning, cards slide off, no tremble, no shake, no motes, the
  ring and the cursor still; the moments are kept (the Gold still lands its bloom).

**Checks:** `ci/pack-reveal-check.mjs` (37 PASS: the stand-in not even requested before the tear, asked once for
the picked slot after it, refusing an untorn pack; the deck; the edge-on turn measured mid-animation; one tap a plain
card; the waiting glow; ignored taps; the Rare's settle without a bloom; the Gold's build sampled every 250 ms, only
climbing; one bloom near its cap a second clear of other lights; the shine after it; the summary's five cards, NEW
badges on top, the chip, the points, the buttons; a pack with no hit, no bloom, seven taps; Zero-Day's dark, terminal,
arrival and ring, every colour's red share measured on screen (0.42 at most); the Prototype's six cards; Reduce
flashing's levels; reduced motion; a phone with real touch taps and a swipe, the fan inside the screen; Open another),
`test/packReveal.test.ts` (19), and the flash sampler's `open=` runs (below and in
`progress/render/evidence/season1-pack-reveal-s98/flash/`).

## Checks

    npx tsx season1/mockup/buildPacks.ts                 # (in render/) -> season1/output/pack-wrappers.html, pack-pick.html
    npx vitest run season1/test/packWrapper.test.ts      # (in render/) 19 tests: layout, set name, light, row motion
    node render/season1/ci/pack-wrapper-check.mjs         # headless Chromium -> progress/render/evidence/season1-pack-wrappers-s96/
    node render/season1/ci/pack-tear-check.mjs            # the grip, the tear and the torn foil -> progress/render/evidence/season1-pack-tear-s97/
    node render/season1/ci/pack-reveal-check.mjs          # the reveal -> progress/render/evidence/season1-pack-reveal-s98/
    npx tsx render/season1/flash/sample.ts --page render/season1/output/pack-pick.html --pace 0 --runs open=0@gold,open=0@zeroDay,open=0@gold:reduced --out ...
    npx tsx render/season1/flash/sample.ts --page render/season1/output/pack-pick.html --runs tear=6000@gold,tear=6000@gold:reduced,tear=6000@gold:tap,tear=6000@gold:scrub --out ...
    npx tsx render/season1/flash/sample.ts --page render/season1/output/pack-pick.html --runs idle=10000,sweep=8000 --out ...

`ci/pack-wrapper-check.mjs` measures: print inside the safe area and inside its own region, nothing overlapping, the
wordmark, title, season line and symbol on every pack, text size, **text contrast from the pixels** (glyph cores
against the pixels around them, at three light positions; with a control that a dim grey line fails), the sweep, the
pointer and reduced motion's stillness; and the row: the poses, nothing telling packs apart, keys, wheel, taps, a
fling and a slow drag, the pick and its lift, Back to the row, the phone, reduced motion. `flash/sample.ts` gained a
`sweep=MS` run (the pointer swept across the page and back every 600 ms) for a light that follows the pointer.
