# Render session 120: the optional Music tile, the design review's Part A (short)

The tile at S, M and L on the Season 1 Home at 1440 px (both themes, Nova and Wren), at 1280 px (L's half bar) and on
a phone; the Edit board row; the board with Music added at L (with squint and greyscale stills). Measures are in
`check.txt` and `fit.txt`; this note is what was looked at and what changed because of it.

| Check (progress/render/design-review.md, Part A) | Result |
|---|---|
| One primary action per view | Holds: the tile has no filled button at any size (tested); in the squint still the board's one filled button ("Claim free pack") is still the strongest action. |
| Hierarchy at a glance (squint) | What plays (its name, 15–16 px bold, the still level beside it) reads first; at L the lit keys read next, then the controls. |
| Not by colour alone | An on key is filled and carries a dark bar; the picked choice is filled and white-lettered; the tried state says "tried" in words. |
| Contrast (from the pixels) | Text 4.77:1 or more in light, 4.5:1 or more in dark after the fix (the picked chip's blue deepened); an off key's outline 4.36:1 (light) / 6.25:1 (dark) on the glass; on against off 3.40 / 6.29:1. |
| Targets | Every button 24 px or more except the keys (20 px, 24 px apart: WCAG 2.5.8's spacing) and the header's shared "?" and arrow (the Home's, the same on every tile). |
| Type | No text under 11 px; one family, two weights. |
| Labels | Sentence case; plain words ("Plays on the site", "Tried, not saved.", "Undo tries", "Keep it in the loop maker"). |
| Empty space | M's choices sit at the tile's foot under their name (the band had pooled under them); L's Open the loop maker at its foot. |
| Consistency | The site's glass and blue (not the loop maker's orange); the header's arrow drawn as the other tiles' links (it had drawn as a grey button). |

Found and fixed in this pass: M drawn in half its width (the Home's M grid), L's half bar at 1440 px and its overflow at
1280 px, the step numbers outside the grid, the picked chip at 4.3:1 / 3.2:1, the arrow's grey button, M's empty band.

Left (in `progress/render/quality-debt.md`): five saved slots shorten the choices' names to a letter or two at 1280 px;
no playhead on the tile; the board isn't remembered across a reload in the prototype.
