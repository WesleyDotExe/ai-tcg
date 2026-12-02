# The LM-01 loop maker and the Music panel: the design review, Part A (render session 119)

The owner's checklist (`progress/render/design-review.md`, Part A), run on what this session built, as MUSIC.md's
"Rules it keeps" asks: the loop maker at 1440 px in light and dark, at 1280 and 1024 px and on a 390 px phone, and the
top bar's Music panel in both themes. Evidence in this folder: the stills (`maker-*.jpg`, `panel-*.jpg`), the squint and
greyscale stills (`maker-1440-{light,dark}-{squint,grey}.jpg`) and the measures in `check.txt`
(`render/season1/ci/loop-maker-check.mjs`).

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Grouping by space | pass | The five groups the mockup names (badge and knobs; the screen; the layer switches; the keys; Play and the slots) are separated by the case's 22 px gutters; inside each, 4-8 px. In the squint still the five read as blocks. |
| 2 | Hierarchy | pass | Squint: the eye lands on the screen's tempo (30 px) and the orange Play, then the key grid. One screen, one lit button. |
| 3 | No styling without meaning | pass | The grille is the case's one decoration (asked for by the owner); every other edge outlines a control. |
| 4 | Consistency | pass (after a fix) | Every switch and selector is the same raised glass key with a 1.5 px outline; picked options share one look (the screen's tint and a dark ring). Fixed: the disabled "Play this loop on the site" looked live (now outlined at half strength, no fill, like the panel's disabled chips). |
| 5 | Look-alikes behave alike | pass | Every raised key is a control; the screen, the badge and the grille are flat and not focusable. |
| 6 | Purposeful colour | pass | Orange only for Play, an on key, the playhead and a knob's pointer (the spec's four). The knob's arc and the switches' lit dot moved off orange to keep it there (call 2). One filled button (Play). |
| 7 | Non-text contrast | pass | Off key outline against the case 3:1 or more in both themes; on key against off key 3.39:1 light, 4.38:1 dark (measured from the pixels, `check.txt`). Focus ring the site's 2.5 px accent. |
| 8 | Text contrast | pass | The dark ink on the orange Play 4.94:1 light, 7.84:1 dark; the screen's text 6.98:1 or more on the screen; the panel on a solid fill (the see-through glass let tiles show through: fixed). |
| 9 | Not colour alone | pass | An on key is filled, pressed in and carries a dark bar; a switch shows On / Off in words; the playhead column is an outline; a picked option has a ring. Greyscale stills read the same. |
| 10 | One family | pass | The site's sans only. |
| 11 | Readable size | pass with a note | Labels 11-13 px (11 px floor measured at every size); the instrument has no body prose beyond one-line notes at 12 px, which the checklist allows as secondary. |
| 12 | Uppercase sparingly | pass | Only "LOOP MACHINE" under the badge (a model name). |
| 13 | Two weights | pass (after a fix) | 400 and 700 (the first build used 800 for the badge, the tempo and Play; the Home's design test caught it). |
| 14 | No pure black | pass | The ink and the screen's own ink. |
| 15 | Left-aligned | pass | Row names, slots and notes left-aligned; only the knob values centre under their knobs. |
| 16 | Line height | pass | Notes at 1.4. |

**Minors for `progress/render/quality-debt.md`:** the slot thumbnails are small and faint; the screen's status line
leaves an empty band when there is nothing to say; five empty slots repeat "Save the loop here".

**Not assessed:** how the knob's drag feels by hand, and the keys on a real phone (scripted only).
