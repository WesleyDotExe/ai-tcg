# Render session 124: the S1-01 packs — the design review, Part A

Scope: what this session touched: the S1-01 pack itself (four covers, at every size it is drawn), the covers sheet
(`output/pack-wrappers.html`), the pick page's chrome (the cover links) and the opening it leads into. Measured with
`ci/pack-wrapper-check.mjs` (`pack-wrapper-check/check.txt`) and the opening's review script
(`ci/pack-review.mjs`, `review/review-data.txt` with every screen's still, squint and greyscale), and by looking.

Stills: `pack-wrapper-check/cover-{cortex,aegis,swarm,null}-large.png` (the four packs at 250 px),
`pack-wrapper-check/wrappers-1440.jpg` and `wrappers-phone.jpg`, `pack-wrapper-check/pick-cortex-row.jpg`,
`review/desktop-1-pick-row.jpg`, and the tear in `regressions/pack-tear-check/`. Compare with the owner's
`art/packs/s1-01/mockup.png`.

| # | Item | Verdict | Evidence |
|---|---|---|---|
| 1 | Grouping by space | Pass | The logo, season line and lettering sit as one block in the top third (gaps 4-5 units), the emblem alone low right, as the mockup. |
| 2 | Hierarchy | Pass | On the pack: the art first (squint), then `hello, world` (the largest print, 15.6 cqw). On the page: the centre pack. |
| 3 | No styling without meaning | Pass, one change | The holographic sheen at 0.30 hazed the art (it lifted the blacks: `holo/holo.txt`); lowered to 0.16. The fade behind the print is what lets it read on any art. |
| 4 | Consistency | Pass | The cover links reuse the old design links' style (same 38 px pill); every pack is one markup in every place. |
| 5 | Look-alikes behave alike | Pass | The pack is a picture (`role="img"`); the cover links are links. |
| 6 | Purposeful colour | Pass | Colour on the pack is the art's; the print is cream and white, the cursor cream; the one filled control is unchanged. |
| 7 | Non-text contrast | Pass (one known) | Cover links 4.39-5.37:1 against the room (38 px tall); "Probability" 1.00 is the text-link button as on main (render 114, unchanged). The emblem has a dark halo and a faint ring so it holds on light art. |
| 8 | Text contrast | Pass | From the pixels on the four large packs at three light positions: logo 10.0:1 lowest, season line 6.2:1, lettering 7.6:1 (large). The blind-measure control fails as it should. |
| 9 | Not colour alone | Pass | Each cover's faction is named in the pack's accessible name and on the sheet; on the pack the emblem's shape says it. |
| 10 | One sans-serif family | Pass | The page's interface stays one family (`review-data.txt`: system-ui 100%). VT323, Audiowide and Space Grotesk are the pack's own print (the set lettering, the logo, the season line), as the item allows for card and pack lettering. |
| 11 | Readable size | Pass | Print 6.5 px or more wherever shown; the season line dropped under 150 px; the lettering 9.7 px on the 62 px Store pack. |
| 12 | Uppercase sparingly | Pass | Only "SEASON 1 · S1-01" (a short label, the mockup's) and the logo's word. |
| 13 | At most two weights | Pass | Pages: 400 and 700 (`review-data.txt`). |
| 14 | No pure black | Pass | The fade is #050510 at 86%; the room is unchanged. |
| 15 | Left-aligned body | Pass | Body text left; only the pack's single lines are centred. |
| 16 | Line height | Pass | Body 1.45-1.5 (unchanged). |

Motion: the cursor blinks on a live pack only (on and off every 1.06 s, in steps), still on every other pack and with
reduced motion (checked); the flash sampler runs on both pages are in `flash/`.

Found and fixed in this session: the sheen's haze over the art (3); the cover links at 32 px tall from a CSS change
of this session (restored to main's 38 px before the final run: 4.39-5.37:1 against the room, `review/review-data.txt`).
