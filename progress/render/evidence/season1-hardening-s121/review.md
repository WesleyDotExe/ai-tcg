# Render session 121: the final hardening and summary pass

The owner's order (2026-12-01, point 7; restated 2026-12-02 after render 120): "then a final hardening and summary".
Its list, from `progress/current.md`: the design review's Part A on everything since render 117; the card viewer on
Cards & Store (owner 2026-12-02, call 4 on render 114); render 116's three decisions (owner 2026-12-02); the Alerts
panel's glass (render 119's debt); then a summary of everything built on Season 1. After this, sessions only harden and
polish (owner 2026-12-01, point 8).

Measures are in `check.txt` (`render/season1/ci/card-viewer-check.mjs`, new) and in each regression folder here; this
note is what was looked at, what changed because of it, and the summary.

## What was built or changed

1. **The card viewer** (`render/season1/src/cardViewer.ts`; Season 0's viewer as the model). Every place in the binder,
   held or empty (202 on Season Zero's tabs), is now a button that opens a modal dialog: the card large (an empty place
   greyed, "Not held yet"), its caption and where it comes from, its other versions as chips that open them, every copy
   held (finish, where it came from, account-bound), the saved decks that use it, **Craft** (the price in pack points,
   or why not, and the balance) and, on a set place, **Salvage** (a stepper, the pay, how many of how many can go, and
   why the rest can't). Both actions ask first; a salvage that leaves a saved deck short says which, in Season 0's
   words, and the send carries `confirmDeckImpact: true`. Then, as everywhere in the prototype, it says what the site
   would send and sends nothing. Previous / Next and ← → walk the places the filters show; Tab stays inside; Escape
   (a confirm first) and the backdrop close it; focus returns to the place it ends on.
   - **The numbers are the store's own.** The snapshot didn't call `GET /api/collection/cards/:cardId`, but it holds
     what that answer is made of (every copy's finish, origin and binding; every saved deck's list). `holdingsFrom`
     applies the economy's exported `salvageBlockReason` and the store's deck-use count to them; a unit test builds a
     real store (a starter, 30 real packs, a saved active deck) and checks it equals `cardHoldings` for every card, and
     that it agrees with every card's `salvageable` in the snapshot for both owners. Craft is Season 0's `craftView`,
     salvage Season 0's `salvageView`, the confirm Season 0's `salvageConfirmText` (its plain-JS twin is tested word for
     word against it).
2. **Render 116's three decisions** (owner 2026-12-02):
   - Ladder M and L in placement say what it means: "Its first 5 matches set its rating", right under "Placement" at M;
     at L in the place of its older line ("The first 5 matches place it."), under the emblem. Directly under the word,
     L's emblem side left a 69 px empty run (the owner's 2026-12-01 point 6 bound is 64; the Ladder states check
     caught it: 188 PASS, 2 FAIL), so the line kept the old line's spot (190 PASS). The top bar reads "65 pack points (for crafting)", and its
     accessible name says so; it still fits one line at 1280 and 1440 px (34 px tall).
   - The empty Match history's button reads **"Open Agent"** (it opens the Agent page). The Results page's placement
     hero had the same mislabel (a link to Agent called "Start your agent"): renamed too, for consistency.
   - **Claim free pack on Cards & Store's Packs**, the same request as Home's, the page's one filled button while a pack
     waits (Open a pack outlined until then: the loop's order, as on Home); it says what happened and stays on the page.
3. **The Alerts panel is solid** (render 119's debt): the top bar's own backdrop blur meant a panel's blur never took, so
   the Daily rewards tile read through the alerts' text (see `alerts-panel-dark-1440-main.jpg`). Now the same solid
   fill as the Music panel: a band of bare panel with its text and art blanked measured a luminance spread of 0.1235
   (light) / 0.0195 (dark) on main and 0.0000 / 0.0000 here.

## Part A (Practical UI + WCAG) on the new and changed surfaces

Screens: the viewer (a held card, an empty place, a starter copy, the salvage confirm with a deck short) in light and
dark at 1440 px and on a phone, plus 1280 and 1024 px for fit; Cards & Store's Packs with Claim; the Alerts panel in
both themes; Ladder M and L in placement; the top bar at 1280 px. Each with squint and greyscale stills
(`*-squint.jpg`, `*-grey.jpg`).

| Check | Result |
|---|---|
| 1. Grouping by space | **Pass.** The card and its Previous / Next on the left, the facts on the right in headed groups (You hold, Craft, Salvage); the confirm sits under the action it confirms. |
| 2. Hierarchy | **Pass.** In the squint stills the eye lands on the card, then the name (26 px bold), then the one filled button (Craft when it can be pressed). |
| 3. No styling without meaning | **Pass** after F1: one fill, one shadow; the "Booster card" / "Starter card" tag is the only tint. |
| 4. Consistency | **Pass.** The page's own buttons, chips shaped like the binder's set buttons, Season 0's words for craft, salvage and their refusals. |
| 5. Look-alikes behave alike | **Pass.** The binder's places were pictures only ("a slot is a picture, not a button", render 114); now each is a real button with a hover ring and a focus ring. A disabled Craft looks disabled and the reason sits under it. |
| 6. Purposeful colour | **Pass.** One filled button per view: Craft (when possible) or the confirm's yes; Salvage is outlined (it destroys copies). Claim free pack is Cards & Store's only filled button while a pack waits. |
| 7. Non-text contrast | **Not re-measured on the viewer.** Its buttons and chips use the page's `--edge` outline (measured 3.6–3.9:1 on the lighter glass in render 99); the viewer's fill is solid and close in tone, but it wasn't sampled from the pixels. In the debt list. |
| 8. Text contrast | **Pass** (from the pixels, the whole dialog on screen): lowest 5.53:1 light, 6.30:1 dark (27 lines; disabled controls excluded, as WCAG does). The Alerts panel: lowest 6.25:1 light, 7.29:1 dark after F3. |
| 9. Not colour alone | **Pass.** Held / not held is written on every version chip; an empty place is greyed *and* says "Not held yet"; account-bound is a word. |
| 10. One family | **Pass** (the page's `--sans`, set on the dialog since it lives on `<body>`). |
| 11. Readable size | **Pass.** Body 16 px; metadata 13–15 px; nothing under 11 px at any width (measured). |
| 12. Uppercase sparingly | **Pass.** None. |
| 13. Two weights | **Pass.** 400 and 700. |
| 14. No pure black | **Pass.** The theme's ink. |
| 15. Left-aligned | **Pass.** "Not held yet" is one centred line under the card. |
| 16. Line height | **Pass.** 1.45–1.5 on body text. |

**Findings, fixed in this pass:**
- **F1 (blocker): the viewer's first build was see-through.** An 84% glass with its blur swallowed: the binder's pins
  and card names showed through the text. A solid fill (`#f3f4fc` / `#171c44`, the panels'), and the frame moved onto
  `<body>`: the page's sections are glass with a backdrop blur, and such an ancestor contains a fixed element.
- **F2 (major): the Alerts panel was see-through** (render 119's debt): measured above, fixed with the Music panel's fill.
- **F3 (major): "19 more new in Alerts" was 3.93:1 in light** (the pure accent on the panel): the tiles' darker link
  colour, now 6.25:1 or more.
- **F4 (minor): the Alerts panel clipped the first glyph** of "19 more" and "24 new" (the tile's clip sat on the text's
  edge): 2 px of room inside, the same place on screen.
- **F5 (minor): an empty place said "You hold 0" and then, under Salvage, "Nothing to salvage" with a bullet "You hold
  no copies."**: one line, "Nothing to salvage: you hold no copies."

**The loop maker, the Music panel and the Music tile** (renders 118–120, each with its own Part A in
`season1-loop-maker-s119/review.md` and `season1-music-tile-s120/review.md`): their checks re-run on this build (below);
nothing in them changed here. Their open minors stay in the debt list (the slot thumbnails faint at a glance; five
saved slots shorten the tile's choices at 1280 px).

## Regressions (this build)

Each folder here holds its `check.txt` (and stills): `home-grid/` 182 PASS, 0 FAIL (1 OPEN, as main); `cards-page/` 161
PASS; `css-leak/` 24 PASS; `new-player-walk/` 27 PASS; `results/` 153 PASS; `agent-page/` 132 PASS; `music-tile/` 97
PASS (run without main's page, so its two case-against-main lines aren't in it); `loop-maker/` 114 PASS;
`ladder-states/` 190 PASS (188 and 2 FAIL before the Placement line moved, above); `history-states/` 59 PASS;
`watch-page/` 175 PASS. The render unit suite 1,477 of 1,477; typecheck clean.

## Summary of everything built (Season 1, `render/season1/`, renders 79–121)

Everything is a prototype fenced off from Season 0 (no Season 0 page links to it; Season 0 runs unchanged on the Mac
mini). Every number on it is the Season 0 owner API's answer (two owners: Nova, playing; Wren, just signed up).

- **The arena** (renders 79–80, 103, 117): a true-3D round table (three.js, bundled), both sides' unit slots,
  directives, signature zone, piles, the held hand, HUDs, the Play-by-play | Chat panel, Watch as, a transport (and a
  live transport: released moves only, Go live), a phone layout and a tile mode. Plays captured replays of real engine
  matches. `output/arena-*.html`.
- **The Home** (renders 82–109, 120): mockup B on a uniform grid (S 1×1, M 2×1, L 2×2), light by default, the top bar
  (Home · Agent · Results · Cards & Store · Watch; the wallet with pack points "for crafting", Alerts and Music as
  solid panels, Settings), Edit board (move, resize, and the optional Music tile added or removed), one filled button
  that follows the loop (start, claim, open, tune). Eight tiles drawn for S / M / L and every state: My agent (play
  time, six play styles), Ladder (the tier emblem, three steps a tier, the ladder as levels, placement in plain words),
  Match history, Watch live (the arena at tile size), Earned today, Store, Packs, Card showcase (the owner's pins).
  `output/home.html`, the states sheets `output/*-states.html`, the tile sheet.
- **The pack opening** (renders 85, 95–98, 114): three wrapper designs (Crest picked), the pick row, the grip and the
  torn-foil tear, the reveal (plain snaps, held builds, the hit's bloom, the Zero-Day takeover), the summary, the odds
  table (13 tiers measured over 200,000 packs), the flash check (every run 0 counted flashes). `output/pack-pick.html`.
- **The pages behind the menu** (renders 111–115, 117, 121): Agent (Start / Stop, play time, play style, the deck,
  rebuild, the lock, your agents), Results (where it stands, form and stats, the ladder, match history with replays
  and logs, today's earnings), Cards & Store (Packs with Claim and Open 10, the full Store, the binder with set counts,
  pins for the showcase, **the card viewer with craft and salvage**), Watch (the hero, Live now, Your replays).
- **The music tool** (renders 110, 118–120): the spec (approved 2026-12-01), the loop player (the arena's presets
  proved voice for voice equal to the match music), the listening page (40 sounds), the LM-01 loop maker (frosted
  glass case, five slots behind a store seam), the Music panel and the optional Music tile.
- **The design reviews:** Part A on every hardening pass (99, 102, 107, 112, 117, 121) and on each new page and tile;
  Part B in render 99 (Home) and 116 (the new player's whole journey).
- **Checks:** a browser check per page and tile (`render/season1/ci/`, 29 scripts), the render unit suite (1,477
  tests).

**The owner's list is done.** From here, sessions only harden and polish what exists (owner 2026-12-01, point 8): fixes,
tests, the design review and the debt list, no new features, tiles, pages or rules without the owner's word.

**Waits on the game lane** (off until the owner decides Season 1's server, domain and sign-in): saving the Home's
board, the music slots and source, the showcase's pins; Connect another agent; Season 1's live feed and replays for
Watch; the card viewer's own call (`GET /api/collection/cards/:cardId`, which Season 0's server already serves: the
site build would ask per card instead of carrying every entry in the page); each press's failure in plain words.

**Not built anywhere yet:** Settings and Alerts are each a page of what they will hold; no failure, loading or offline
state (render 116, finding 13); Chat is "coming soon"; the opening's three queued items (a Season 1 Prototype takeover,
"Open another", a way out of the pick page) wait for the next session that touches the opening, which under point 8 is
a polish session.

**Never tried by a person:** everything above was driven by scripted clicks, keys and touches in headless Chromium; the
40 sounds wait on the owner's ear.
