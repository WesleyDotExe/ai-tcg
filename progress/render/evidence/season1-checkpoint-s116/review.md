# Render session 116 — the checkpoint before the owner flies

Two parts, as the owner's 2026-12-01 order says ("116 the checkpoint before the owner flies: the NN/g new-player review
and a summary of everything built"), under the standing rule of 2026-11-28 (point 2) and
`progress/render/design-review.md` Part B.

Evidence in this folder: `walk.txt` (`render/season1/ci/new-player-walk.mjs`: every step's words as a new player reads
them, 27 PASS, 0 FAIL), and the stills it writes: Home on a first visit (`home-1440-light.jpg`, `home-phone-light.jpg`,
`home-1440-dark.jpg`), the presses (`press-start.jpg`, `press-claim.jpg`), each page behind the menu at 1440 px and on a
phone (`page-*.jpg`), the first pack step by step (`open-1-row` … `open-5-summary`, both sizes) and the way to the Store
(`store-from-tile.jpg`).

## Part B: the new player's journey (NN/g's 10 heuristics)

Walked as Wren (just signed up: an agent, Moth Lantern, its 20 starter cards, 3 starter packs, a free daily pack,
0 credits), light at 1440 px and on a phone, Home also in dark: land on Home; read each tile and its "?"; press the one
filled button; open a first pack (pick, tear, reveal, summary); find the Store. Severity 0–4, priority P0–P3.

| # | Heuristic | Step | Finding | Sev | Pri | Fix |
|---|---|---|---|---|---|---|
| 1 | Status | Home: the one filled button | **Start, Stop and Claim free pack changed nothing on screen.** Home's one filled button is the first thing a new player presses, and the prototype gave no sign it was pressed (Buy, by contrast, said what it bought). The design has the next states (the agent tile's "Waiting for the next round"; the daily pack in Packs) but the walk never reached them. | 3 | P0 | **Fixed.** A status line, focused for a screen reader, names the request the site sends and the state that follows: Start (`PUT /api/play/auto-play {on:true, minutes}`; "My agent reads 'Waiting for the next round' until it is paired"), Stop (`{on:false}`), Claim free pack (`POST /api/packs/daily/claim`; "waits in Packs with the others"). On Home it sits over the tile's foot inside the tile's fixed box (checked), on the Agent page in the flow. `src/homePage.ts`. |
| 2 | Status / Consistency | Opening: the summary | **Two copies of one card both read NEW, and the line counted copies:** the walk's pack held two Egg Couriers the player didn't own; the summary stamped NEW on both and said "5 new to your collection" for four new cards. The economy marks every copy of an unheld card new and counts "new" once per card (`economy/src/store.ts`), and Season 0's summary folds it; Season 1's page didn't. | 2 | P1 | **Fixed.** `newOnce` (`src/packReveal.ts`, the page's own copy via `REVEAL_JS`): NEW on the first copy of each binder place (the card; a Glitch version and a secret are their own places). Now "4 new", four badges. Unit tests (3) and the walk's check. |
| 3 | Status | Opening: pick, tear | After the pick the line reads "Your pack. Hold it, then drag across the top to tear it open."; each card's tap says what's next. | 0 | — | — |
| 4 | Real-world match | Home: Ladder, Store, Cards & Store | "Placement" (Ladder) and "pack points" (top bar, Store) are game words a newcomer hasn't met. The tile's "?" gives the tile's question ("How good is my agent…?"), not what the word means; Results' "How placement works" explains it, one tap away. (Render 99 found the same and left the words to the owner.) | 2 | P2 | For the owner (call 1): a plain sub-line under "Placement" at M and L ("its first 5 matches set its rating"), and "pack points (for crafting)" where the top bar names them. |
| 5 | Real-world match | Opening: the pick row | The packs read "Set name" and "S1-01": placeholders for Season 1's set name and art. | 1 | P3 | Waits on the set's name (the art pass is the owner's, launch set only). |
| 6 | Control and freedom | Opening: before the pick | **No way out of the pick page but the browser's Back.** Its only links are the prototype's design switches; after the summary, Done says "On the site this goes back to Cards" and stays. A pick is final by the owner's word (render 96), so this is only about leaving before picking and after Done. | 2 | P2 | For the opening's next session (queued with the Prototype takeover and "Open another" to the next waiting pack, else "Get packs"): a "Cards & Store" back link at the page's top left, and Done going there. Not built here so the opening's queued items land together. |
| 7 | Consistency | Home: Match history | **"Start your agent" on Match history opens the Agent page; "Start" on My agent starts it.** Same verb, two behaviours on one screen. | 2 | P2 | For the owner (call 2): recommended, the empty Match history's button reads "Open Agent" (it goes there; My agent's Start stays the one that starts), or it is cut since My agent's Start is beside it. |
| 8 | Efficiency / Consistency | Cards & Store: Packs | "A free daily pack is waiting to be claimed. Claim on Home": the page that holds the packs sends the player back to Home to claim one. | 1 | P3 | For the owner (call 3): a Claim button there (the same request), so claim-then-open happens on one page. |
| 9 | Error prevention | Cards & Store, Store tile | "Open 10 needs 10 waiting" and "100 more credits" in place of a Buy say why; Buy confirms first; a pick is final but needs a deliberate tear. | 0 | — | — |
| 10 | Recognition over recall | Opening: the pick row | The page opens with a four-line paragraph of every gesture (swipe, pick, grip, tear, tap, the keys) to remember before acting. The step's own status line already says the next move at each step. | 1 | P3 | Listed: the site's opening drops the paragraph for the step lines (the prototype keeps it as its key). |
| 11 | Efficiency | Home, Agent, opening | Play time beside Start (one tap for the default), Open 10, keys on the opening, the wallet as a link to Cards & Store. | 0 | — | — |
| 12 | Minimalist design | Home at 1440 px | My agent's line under the status is cut mid-sentence ("…until today's rewards are done, or the…"): the cut part (the play time) is the choice beside Start, so nothing is lost, but a cut sentence reads as broken. | 1 | P3 | Listed: end the line at "…the ladder's next round." at M (the play-time choice says the rest). |
| 13 | Error recovery | everywhere | Not assessed: the prototype draws no failure (a 409 for a claim with none waiting, Start once today's rewards are maxed, the season ended; offline; loading). | — | P1 | For the site build (as render 99 listed): each press's 409 in plain words from the server's own message, and each tile's "couldn't load" with a retry. |
| 14 | Help | Home, Results, Watch, Cards & Store | Empty states teach: Match history "No match yet. Start your agent: its first match lands here."; Results' "How placement works" and its W / L / C pay rule; Watch's "No replays yet…"; the binder's "an empty place is a card you don't hold yet"; the "?" on every tile. | 0 | — | — |
| 15 | Finding the Store | Home → Store | Five ways from Home: the menu's Cards & Store, the wallet ("0 credits and 0 pack points: open Cards & Store"), the Store tile's arrow and "See the whole Store" (lands on the Store section), and Packs. With 0 credits the Store tile says "Win matches to earn credits". | 0 | — | — |

Quick ones fixed this session: 1 and 2. Calls 1–3 (findings 4, 7, 8) are the owner's; 6 waits for the opening's next
session; 5, 10 and 12 are in `progress/render/quality-debt.md`; 13 is for the site build.

## Summary of everything built (Season 1, `render/season1/`, renders 79–116)

Everything is a prototype fenced off from Season 0 (no Season 0 page links to it; Season 0 runs unchanged on the
Mac mini). Every number on it is the Season 0 owner API's answer (two owners: Nova, playing; Wren, just signed up).

- **The arena** (renders 79–80, 103): a true-3D round table (three.js, bundled), both sides' six unit slots, directives,
  signature zone, piles, the held hand, HUDs, the Play-by-play | Chat panel, Watch as, a transport, a phone layout and a
  tile mode. Plays captured replays of real engine matches. `output/arena-*.html`; `season1-arena-s79/s80`.
- **The Home** (renders 82–109): mockup B on a uniform grid (S 1×1, M 2×1, L 2×2), light by default, B's top bar
  (menu Home · Agent · Results · Cards & Store · Watch; the wallet, Alerts, Music, Settings), Edit board, one filled
  button that follows the loop (start, claim, open, tune). Eight tiles each drawn for S / M / L and every state:
  My agent (play time, six play styles), Ladder (the tier emblem, three steps a tier, the ladder as levels), Match
  history, Watch live (the arena at tile size), Earned today, Store, Packs, Card showcase (the owner's pins).
  `output/home.html`, the states sheets `output/*-states.html`, the tile sheet; `season1-home-grid-*`, `*-tile-*`.
- **The pack opening** (renders 85, 95–98, 114): three wrapper designs, the pick row (drag, swipe, wheel, keys), the
  tear, the reveal (plain snaps, held builds, the hit's bloom, the Zero-Day takeover), the summary, the odds table
  (13 tiers measured over 200,000 packs), the flash check (`FLASH.md`, every run 0 counted flashes). `output/pack-pick.html`;
  `season1-pack-*`, `season1-flash-audit-s85`.
- **The pages behind the menu** (renders 111–115): Agent (Start / Stop, play time, play style, the deck, rebuild, the
  lock, your agents), Results (where it stands, form and stats, the ladder, match history with replays and logs,
  today's earnings), Cards & Store (Packs, the full Store, the binder with set counts, pins for the showcase), Watch
  (the hero, Live now, Your replays). `season1-agent-page-*`, `season1-results-page-s113`, `season1-cards-page-s114`,
  `season1-watch-page-s115`.
- **The music tool spec** (render 110): approved 2026-12-01; renders 118–119 build it (`MUSIC.md`, `output/music-sheet.html`).
- **The design reviews:** Part A on every hardening pass (99, 102, 107, 112) and on each new page; Part B in render 99
  (Home) and here (the whole journey).
- **Checks:** a browser check per page and tile (`render/season1/ci/`, 24 scripts), the render unit suite (1,409 tests).

**Still to do, in the owner's order:** 117 hardening (with Results' "Form and stats" evened beside "The ladder" at
1440 px); 118–119 the music tool; then the final hardening and summary pass (with the card viewer on Cards & Store).
**Waits on the game lane** (off until the owner decides Season 1's server, domain and sign-in): saving the showcase's
pins, Connect another agent, Season 1's live feed and replays for Watch.
**Not built anywhere yet:** Settings and Alerts are each a page of what they will hold; no failure or loading states
(finding 13); Chat is "coming soon".
