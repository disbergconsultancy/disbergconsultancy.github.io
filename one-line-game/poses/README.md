# One Line: pose drawings

The walker's animation comes from the SVG files in this folder. Edit them in any
vector editor (Figma, Inkscape, Illustrator), save, and reload the game.

## Files

- `poses.json`: the walk cycle in order. `hold` is how many frames (at `fps`)
  each drawing is held before it morphs into the next one. The cycle loops.
- One SVG per drawing. The game also uses two drawings by name: `knee` while
  jumping and `settle` after a crash, so keep those names.

## What each SVG must contain (keep the ids)

| id | what it is |
|---|---|
| `line` | The body, as **one path**. It starts on the ground, traces the figure and ends on the ground. The game splices it into the ground line. |
| `neck-back`, `neck-front` | Two small circles placed on `line` at the open neck corners. They tell the game which parts of two drawings correspond when it morphs between them. |
| `head` | An ellipse. A `rotate()` transform tilts it. |
| `antenna`, `eye` | Paths, drawn as they are. |
| `dome` | Optional extra stroke (the folded leg in `sit`). It flattens away when morphing to drawings that lack one. |
| `ground` | A guide only. The ground is at y = 575. |

## Scale

The canvas is 640 × 640. 315 px is the torso height (ground to neck), which the
game maps to 80 world units, so keep new drawings about that size. Draw the
figure facing right.

## Tips

- Put a still frame from your reference on a locked layer under the drawing and
  trace over it. Delete that layer before saving.
- Any path commands work (curves, arcs, straight lines). The game samples the
  path itself, so anchor-point count doesn't matter.
- To add a drawing: copy an SVG, edit it, and add it to `poses.json` where it
  belongs in the cycle.

## Viewing locally

The game loads these files with `fetch`, so open it from a web server, not by
double-clicking `index.html`. For example, run this in the repository folder:

    python3 -m http.server

then open `http://localhost:8000/one-line-game/`. On GitHub Pages it works as is.
