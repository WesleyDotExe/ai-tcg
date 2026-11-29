# Render session 99 — the design review on the Season 1 Home (Part A and Part B)

The owner's 2026-11-29 entry: run `progress/render/design-review.md` Part A (Practical UI + WCAG 2.1 AA) and Part B
(NN/g's 10 heuristics, the new player's first visit) on the Home as it stands, fix every blocker and major within the
owner's decisions, and bring back anything that would change a decision as a call.

**Screens:** Nova (weeks in) and Wren (just signed up), the recommended board, light and dark, 1440 px and a 390 px
phone; plus Nova's board with every tile at S, at M and at L (light, 1440 px). Eleven screens, each with a screenshot,
a squint still (blurred 7 px) and a greyscale still, in `before/` (main at 2cc8812) and `after/` (this branch).

**The measure:** `render/season1/ci/design-review.mjs` (new), run on both builds; its numbers are in
`before/review-data.txt` and `after/review-data.txt`. It reads, over every visible text run on the board (the logo,
the arena's lettering, the cards' faces and other artwork left out): the font families, the weights and their share,
the sizes, uppercase runs, pure-black text, centred multi-line text and line height; each control's edge (or glyph)
against the glass behind it, from the pixels; text contrast from the pixels (`ci/contrast.mjs`); and how many filled
primary buttons the board shows.

## Summary: before → after (all eleven screens)

| | before | after |
|---|---|---|
| Font families in the interface | 3 (the system sans twice over, plus a monospace for every label) | **1** |
| Weights in use per screen | 7–8 (400, 550, 600, 650, 700, 750, 800, 850, 900) | **2** (400, 700) |
| Secondary buttons' edge against the glass (median per screen, pixels) | **1.10–1.14:1 light, 1.52–1.54:1 dark** (Stop, Open Stats, Open the binder, All matches, See the whole Store, Open the latest, Edit board…) | **3.58–3.85:1 light** (range 2.87–4.07), **6.32–6.71:1 dark** (3.65–6.97) |
| Filled primary buttons on the board | Nova 3, **Wren 5 (6 on a phone)** | **1** |
| Text under 12 px (share of characters) | 32–36% at 1440 | 26–30% (nothing under 11 px but card-art lettering) |
| Lowest text contrast (pixels) | **1.83:1** (Wren, phone: the arena's near name pushed off the arena onto the glass) | 4.53:1 |
| Status pills | outlined (read as buttons next to outlined buttons) | tinted, no outline |
| Multi-line prose line height | 1.25–1.40 | 1.45 (one-line metadata keeps its own) |
| Every tile fits its box (grid check) | 166 of 166 | 166 of 166 |

## Part A: the check table

| # | Check | Before | After | Evidence |
|---|---|---|---|---|
| 1 | Grouping by space | pass (one minor) | pass (one minor) | stills; F9 |
| 2 | Hierarchy (squint) | **fail** (major: up to five filled buttons compete; the eye lands on three blue pills) | pass | `*-squint.jpg`: the eye lands on the art, then the one primary (Claim free pack / Start) |
| 3 | No styling without meaning | pass (minor) | pass (minor) | F10 |
| 4 | Consistency | **fail** (major: a status pill and a button had the same outlined pill shape; one minor left) | pass (minor, a call) | F4, C2 |
| 5 | Look-alikes behave alike | **fail** (blocker: secondary buttons invisible as buttons, 1.1:1; outlined status pills looked tappable) | pass | F1, F4 |
| 6 | Purposeful colour, one primary | **fail** (major: 3–6 primaries) | pass | F2 |
| 7 | Non-text contrast 3:1 | **fail** (blocker: 1.1:1 on every secondary button) | pass (3 renders sample 2.87–2.97 at 1x: confirm from source, ~4.4:1) | `review-data.txt` controls lines |
| 8 | Text contrast 4.5:1 | **fail** (Wren phone 1.83:1) | pass (lowest 4.53:1) | text contrast lines |
| 9 | Not colour alone | pass | pass | `*-grey.jpg`: W/L chips carry letters, tiers carry names, rings carry numbers, pills carry words |
| 10 | One sans-serif family | **fail** (major, repeated: every label in a monospace) | pass | families line |
| 11 | Readable size (16 px body) | **fail** (85% of tile text under 14 px; 9–10.5 px labels) | **fail, partly fixed** (floor 11 px; 16 px body is a call: C3) | sizes line; F6 |
| 12 | Uppercase sparingly | pass (minor: a few multi-word labels) | pass (minor; a call: C5) | uppercase line |
| 13 | At most two weights | **fail** (7–8) | pass (2) | weights line |
| 14 | No pure black | pass (0 runs) | pass | |
| 15 | Left-aligned body | pass (only buttons and single lines centred) | pass | |
| 16 | Line height ~1.5 | **fail** (minor, repeated: 1.25–1.40) | pass (1.45 on prose) | F5 |

## Findings, most severe first (Part A)

**F1 — Blocker — secondary buttons didn't read as buttons** (checks 5, 7). Every non-primary button (Stop, Open Stats,
Open the binder, See the whole Store, Buy, All matches, Open the latest, Mark all read, Edit board; 6–8 a screen) was a
55% white fill on 46% white glass: **1.1:1** against the glass (measured from the pixels), gone in the squint still.
A new player can't tell "Open the binder" is tappable. **Fixed:** a 1.5 px edge in a new token,
`--edge: color-mix(in srgb, var(--ink) 62%, transparent)` (`homeMockupB.ts` `bCss`), on every enabled secondary
`.btn`, and on the play-style choices (they had a 14% line). After: a median of 3.6–3.9:1 in light and 6.3–6.7:1 in dark from the pixels at 1x; the three buttons
that sample at 2.87–2.97 are a 1.5 px line at a fractional y on a 1x screen; from the source colours (an estimate: the glass takes its colour from what shows through it; 62% ink over the
button's fill against the lightest glass) about 4.4:1.

**F2 — Major — up to six filled primaries competing** (checks 2, 6). Each tile chose its own filled button; Wren's
board had five (Start, Full screen, Claim free pack, Open packs, Open a pack, Start your agent on a phone), Nova's
three. **Fixed:** the board keeps one: `onePrimary` (`homePage.ts`, `ONE_PRIMARY_JS`, run on every draw) keeps the
filled button on the tile that most needs the owner now, in this order: My agent (Start: nothing happens until it
plays), Daily rewards (a free pack waiting: the next can't come until it's claimed), Packs, Collection, Match history,
Watch live, then the rest; the others keep their words and place as outlined buttons. Tests: `test/designReview.test.ts`.
Order is a call (C1).

**F3 — Major (repeated minor) — seven to nine weights** (check 13). 400 up to 900 in steps of 50 (550 "medium" for an
alert's title, 650 for a nav item, 750 for a tile's name, 850 for a headline number, 900 for a `<b>` inside bold text).
**Fixed:** every interface weight is 400 or 700 (550–900 to 700; the logo's 900 is the wordmark); `b, strong` pinned to
700 (a `<b>` in a 700 chip had computed "bolder" = 900). Size alone carries the headline's step.

**F4 — Major — status pills shaped like the buttons** (checks 4, 5). "Playing now", "Ready, not playing yet", "Free
pack ready", "In placement", the tier ("Platinum"): an outlined pill. With F1's outlined buttons they would read as
buttons; "Free pack ready" sat right above "Claim free pack". **Fixed:** a status is a tinted label with no outline (13%
of its colour; the tier 18%); its word still carries the meaning (greyscale still).

**F5 — Major (repeated) — labels in a second family** (check 10). Every label (TODAY, PLAY TIME, NEXT TIER, FORM,
STANDINGS, RARE FINDS, CURRENT, the match-history column names, the page kicker) was set in a monospace. **Fixed:** one
family (`--sans`, the system sans) through `bCss`, `homePage.ts` and the tiles' own CSS; the mockup's `.mono` helper
and the logo's "SEASON 1" lockup (artwork) unchanged.

**F6 — Major (partly fixed) — small text** (check 11). 32–36% of the board's characters were under 12 px; labels 10.5
px, the form chips 9 px, the column names, "CURRENT" and the chart's labels 9.5–10 px. **Fixed the floor:** nothing in
the interface under 11 px now (labels 11 px with lighter tracking; chips, chart labels, column names, the free-pack
slots 11 px). Not fixed: the 16 px body (tile text is 11–14 px); that would mean cutting each tile's content at each
size, which the owner set: a call (C3).

**F7 — Major — the arena's name spilling on a phone** (check 8). Wren's phone (Watch live M, one unit wide): the
arena's turn line wrapped to three lines and pushed the near side's name off the arena onto the light glass, white on
white, **1.83:1**. **Fixed:** on a phone the turn line keeps to one line ("turn 5 · V…"), the names ellipsize; at 1440
px the turn line still wraps to two and reads whole.

**F8 — Major — Watch live S ran 27 px past its box at 1280 px** (found by the review's wider fit run; the grid check
measured S only at 1440 px). **Fixed:** each side's name and health on one line, its bar under them; fits at 191, 218
and 231 px units.

**F9 — Minor — Match history (new player, M/L) said it twice** (check 1, and heuristic 8): "Your agent's results land
here." under the headline, and the list beside it "Press Start on My agent: every match it plays lists here…".
**Fixed:** at M and L the headline is just "No matches yet" (S keeps its line). Also the Store at 0 credits: "Win
matches to earn credits: your agent earns them by winning." → the spec's own words, "Win matches to earn credits."

**F10 — Minor — the page kicker "// HOME"** restates the nav's current place and the "//" is decoration. Now in the
interface's family; cutting it is a call (C4).

**F11 — Minor — multi-line prose at 1.25–1.40.** **Fixed:** prose (`.sub`, `.why`, `.hint`, `.of`, `.plain`) at 1.45
everywhere on the board; one-line metadata in a list row or a match line keeps its tile's own; Daily rewards and
Collection M at a 191 px unit keep 1.3 (the state sheets measure them: no room for the taller lines). Ladder L's and
Daily L's row gaps 6 → 4 px to keep every tile in its box.

**Left as minor (in `progress/render/quality-debt.md`):** multi-word uppercase labels ("Where the ratings sit", "Cards
by faction", "Your starter's best"; C5); Wren's Match history M leaves a band between its headline and the list (the M
layout puts the list on the right); the mini cards' faction is by colour only (the cards' own frames; they carry names
and the Collection's bars name the factions); the phone header's tile names cut ("Watch li…") on a one-unit Watch live
M.

## Part B: the new player's first visit to Home (NN/g's 10 heuristics)

Walked as Wren (just signed up), 1440 px and a phone, light: land on Home; read each tile; follow the primary; find
the Store. Severity 0–4; priority P0–P3.

| # | Heuristic | Finding | Sev | Pri | Fix |
|---|---|---|---|---|---|
| 1 | Status | My agent says "Ready, not playing yet" with why and Start; Daily rewards says the free pack is ready; Watch live says it's someone else's match ("Your agent's matches show here once you press Start"). | 0 | — | — |
| 2 | Status | Five filled buttons gave a new player no single "do this first". | 3 | P0 | **Fixed** (F2): one, Start. |
| 3 | Real-world match | Collection's "Rare finds: Secrets 0 of 19 · Prototypes 0 of 15" and the Ladder's "In placement" are game words a newcomer hasn't met; the "?" explains them, but the tile doesn't. | 2 | P2 | Listed: a plain sub-line at L for a new player ("rare versions you can pull from packs"), with the owner's say on the words. |
| 4 | Control and freedom | A tap on a play style or a Buy opens the page ready to confirm with Keep / Cancel; nothing on Home acts without a second step. | 0 | — | — |
| 5 | Consistency | Every tile but three puts its one button at its foot; Ladder ("How placement works" / "Open Stats") and Collection ("Open the binder") put it top right beside the headline, My agent beside the name (Stop / Start). | 2 | P2 | A call (C2). |
| 6 | Consistency | A tile's arrow and its button often go to the same page under different names ("Open Collection in Cards" and "Open the binder"). | 1 | P3 | Listed. |
| 7 | Error prevention | The Store's pack the credits don't cover says "100 more credits" instead of a Buy; Music says "Waiting on owner" (disabled with a reason). | 0 | — | — |
| 8 | Recognition | Every tile has its "?" (its question); the Store says how many packs the credits buy. | 0 | — | — |
| 9 | Efficiency | The primary now follows what's urgent (start, then claim, then open). An experienced owner's Home keeps the same places. | 0 | — | — |
| 10 | Minimalist | Three ways to start the agent on one screen (My agent's Start, Match history's "Start your agent", Watch live's line); with one primary the other two are quieter. "// HOME" repeats the nav. | 1 | P3 | Partly fixed (F2, F9); the kicker is C4. |
| 11 | Error recovery | Not assessed: the prototype draws no API error, offline or loading state on Home. | — | P1 | Listed for the site build: each tile's "couldn't load" state with a retry. |
| 12 | Help | The "?" on every tile, empty states that teach (Packs' "Each pack holds:", Ladder's "Where the ratings sit"). | 0 | — | — |
| 13 | Finding the Store | The Store tile is on the board (Buy / See the whole Store / How to earn credits) and Cards in the nav holds it; Packs' and Collection's buttons lead there too. | 0 | — | — |

Quick ones fixed this session: 2, 10 (part). The rest are in `progress/render/quality-debt.md`; 3 and 5 need the owner.

## Calls for the owner (none blocks; before / after stills)

- **C1 — one primary on Home, and its order** (F2). Before: `before/wren-1440-light.jpg` (five filled), after:
  `after/wren-1440-light.jpg` (Start only); Nova `before/nova-1440-light.jpg` → `after/nova-1440-light.jpg` (Claim free
  pack only). Keep (recommended), or another order?
- **C2 — the three tiles whose button sits beside the headline** (Ladder, Collection, My agent). Recommended: keep. My
  agent's Start / Stop acts on the agent named beside it; Ladder L and Collection L give their foot to the chart and the
  cards. The cost is a second button position on the board.
- **C3 — 16 px body text on the tiles.** The tiles are at 11–14 px; 16 px would mean fewer facts at each size (the
  owner's tile content). Recommended: keep the tiles' 12–14 px (dashboard metadata, the 11 px floor now), and hold 16 px
  for the pages behind the arrows.
- **C4 — cut the "// HOME" kicker?** It restates the nav's current place. Recommended: cut it on Home, keep a page name
  on the other pages.
- **C5 — labels in sentence case?** The labels are short uppercase words (B's look as picked); a few are phrases
  ("Where the ratings sit", "Cards by faction", "Your starter's best"). Recommended: sentence case for every label
  (one rule, no mixed treatment); it was not changed silently because the uppercase labels are part of mockup B.
