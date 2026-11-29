# Render session 107: the hardening pass (the design review's Part A on the Home and the pack opening) and the owner's 2026-11-30 decisions

Every 5th render session is a hardening pass (render 102 was the last). This one runs `progress/render/design-review.md`
Part A on its default scope, the Season 1 Home (Nova and Wren, light and dark, 1440 px and a phone, plus all S / M / L)
and the pack opening (pick row, picked pack, deck, a plain face, a Gold hit, the Zero-Day terminal, the summary; desktop
and phone). It also lands the owner's two 2026-11-30 entries, which the owner said go in "with the next session that
touches the tile" (the Card showcase) and decide the open question left from render 106 (rating-only play). Both
change what's already built to the owner's word; no new tile, page or surface was added (Part C).

- `home-before/`: main's Home at a77e1f1 (`render/season1/ci/design-review.mjs`), `home-after/`: this branch.
- `packs-before/`: the opening (`render/season1/ci/pack-review.mjs`). The opening's code is unchanged this session, so
  the one run is both before and after.

## The owner's 2026-11-30 decisions, built

1. **"Card showcase"** (was "Your agent's cards"; owner point 7). Its job is showing off the owner's chosen cards: the
   question in the spec is now "Which of my cards am I showing off, and how many do I own?", and L's line no longer
   calls it the agent's deck pool.
2. **1 card at S, 3 at M, 6 at L** (point 2): no set-completion ring in L's sixth slot, no "Open the binder" / "Open
   packs" on the tile (the arrow opens the binder; the Packs tile opens packs). Every card one size, as built.
3. **The header shows the total cards owned, "49 cards"** (point 5), not one set's "49/124"; its title gives the copies
   ("49 different cards, 105 copies in all"). A set's progress is the binder's.
4. **Pins, up to six** (points 1 and 6): `showcaseCards` puts the owner's pinned cards first, in their order, up to
   `PIN_MAX` (6), skipping a pin no longer held; then the fallback (best finish, rarity, newest). A pinned card's slot
   says ", pinned" to screen readers. `collection.pinned` (card ids) is a **Season 1 field** the owner API doesn't send;
   two new states (`pinned-two`, `pinned-max`: eight pins sent, one not held, six lead) exercise it. L's line says it:
   "Your best finishes first. Pin up to 6 cards in the binder to choose what shows here." / "Your 2 pinned cards
   first, then your best finishes. Pin up to 6 in the binder." / a new player's "Starter cards for now. The 3 packs
   waiting add more."
5. **Rating-only play after the day's rewards** (render 106's call 4, decided "allow it"): "Done for today" offers 15
   / 30 / 60 min "for rating only" under Start (15 chosen, so one tap never commits an hour; "until rewards are done"
   is not offered, they are). The reason reads "Today's rewards are all earned. Start plays on for rating only, no
   credits." (M: "Rewards done; play on for rating."). Agent's Play time section offers the same three with what it
   means ("no more credits today, and its rating moves as normal"). `render/season1/src/playTime.ts`
   (`RATING_ONLY_CHOICES`, `startChoices`, `ratingOnly`). Season 0 unchanged.

## Measured (review-data.txt, before -> after)

| Screen | <12 px text | <14 px | weights | controls < 3:1 | text min | primaries |
|---|---|---|---|---|---|---|
| Nova 1440 light | 19% -> 19% | 75% -> 75% | 2 | 0 | 4.83 | 1 |
| Wren 1440 light | 21% -> 21% | 78% -> 78% | 2 | 0 | 5.20 | 1 |
| Wren phone light | 13% -> 12% | 78% -> 80% | 2 | 0 | 5.41 | 1 |
| Wren phone dark | 13% -> 12% | 78% -> 80% | 2 | 0 | 7.10 -> 6.28 | 1 |
| Nova all-L | 20% -> 21% | 79% -> 79% | 2 | 0 | 4.96 | 1 |

The opening (`packs-before/review-data.txt`): one family and two weights on every screen; text 6.18:1 or more against
the mean everywhere; no control under 3:1 except under the Zero-Day takeover (1.04:1, the page covered on purpose).

## Part A checks

| # | Check | Home | Opening |
|---|---|---|---|
| 1 | Grouping by space | pass | pass |
| 2 | Hierarchy | **fail before** (finding 1), pass after | pass |
| 3 | No styling without meaning | pass | pass |
| 4 | Consistency | pass | pass |
| 5 | Look-alikes behave alike | pass | pass |
| 6 | Purposeful colour, one primary | pass (1 on every board) | pass |
| 7 | Non-text contrast | pass (0 controls under 3:1) | pass (the takeover aside) |
| 8 | Text contrast | pass (4.81:1 lowest) | pass (6.18:1 lowest against the mean) |
| 9 | Not colour alone | pass (pills, W / L letters, "Live"); a pinned card is marked for screen readers and in L's line, not on the card itself (finding 4) | pass |
| 10 | One family | pass | pass |
| 11 | Readable size | **fail, known** (tile text 11-14 px, the owner's C3 at render 99) | minor, known (summary chips 10-11 px on card art) |
| 12 | Uppercase sparingly | pass | pass (one short run, the finish chip) |
| 13 | Two weights | pass | pass |
| 14 | No pure black | pass | n/a (dark room) |
| 15 | Left-aligned body | pass | pass |
| 16 | Line height ~1.5 | pass (prose 1.45) | pass |

## Findings, and what was done

| # | Finding | Evidence | Effect | Severity | Fix |
|---|---|---|---|---|---|
| 1 | A new player's Match history S on a phone: "No match yet" at 28 px over three lines, the largest type on the phone's Home, in the column beside My agent's Start | `home-before/wren-phone-*.jpg` | The eye lands on a status, not the loop's first step (Start); checklist 2 | major (on the new player's main path) | `.hi-s.new .banner .bw` 20 px, two lines; the line under it ("Start your agent: its first match lands here.") is for screen readers at S (it was cut by the box at a phone's unit; the button under it says the same). `home-after/wren-phone-*.jpg` |
| 2 | The cut line itself: once the word shrank, S's small line showed and ran out of the banner ("Its first match lands") | layout probe at 390 px | A sentence cut mid-way (checklist 5) | major | as 1; the history states check now reads only lines on screen for "cut" |
| 3 | A band across the page under the first screen in every full-page still | `home-before/*.jpg` at ~815 px (phone) / ~900 px (1440) | none on a real screen | not an issue | The html background is `background-attachment: fixed`; a full-page capture paints it only over the first viewport. Measured: html 1300 px tall, background fixed, no element ends there. Left as it is; noted so a later review doesn't chase it |
| 4 | A pinned card looks like any other card on the tile | `season1-collection-tile-s107/` | An owner can't see which cards they pinned without the binder | minor | Not changed: a mark on the card face is a look the owner hasn't chosen. **Call 2** |

Nothing else rose to a blocker or major. The Store (render 100's tile) still has a left half that is only words at M
on Nova's board: it is next session's tile (Store and Packs from the sheet), not changed here.

## The checks run (all on this branch)

- render suite 1324 of 1324 (season1 235), typecheck clean
- `season1-home-grid-s107/` 182 PASS, 0 FAIL, fit 128 of 128
- `season1-collection-tile-s107/` 146 PASS (new: the name, 1 / 3 / 6, the total in the header, no ring or button, pins
  lead in order); `season1-agent-tile-s107/` 156; `season1-history-tile-s107/` 59; ladder 82; store 74; packs 52; daily
  64; notif 58
- `season1-play-time-s107/` 17 PASS (new: done for today offers 15 / 30 / 60 rating only at every size, inside the tile)
- `season1-tile-sheet-s107/` 37 PASS (the rule now 1 / 3 / 6; a board preview measures a card by its slot, since a
  face's text misreads at the preview's CSS zoom); `season1-play-style-s107/` 21 PASS
