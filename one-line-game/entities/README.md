# Entities: things made from illustrations

Every file here is **one line**, made with Line Studio (`../studio.html`) from a silhouette.

- **Grounded** (`data-floating="0"`, e.g. `tree.svg`): the path starts and ends on the
  dashed ground guide. The game splices it into the ground line, so it grows out of the line.
- **Floating** (`data-floating="1"`, e.g. `bird.svg`): the path is a closed loop drawn on its own.
  The game makes the part above the middle beat like wings.

Keep the path's `id="line"`. You can edit the path in any vector editor.

## entities.json

```json
{ "name": "tree", "file": "tree.svg", "role": "obstacle", "height": 120, "weight": 0.2 }
{ "name": "bird", "file": "bird.svg", "role": "flyer", "height": 44, "altitude": [120, 145], "weight": 0.16 }
```

- `height`: the size in the game. The walker's torso is 80.
- `altitude`: the flyer's height above the ground, picked at random in this range.
- `weight`: how often it turns up. A shark is 0.55 and a gap is 0.22.

To add a thing: make it in Line Studio, download the SVG into this folder, and paste the
entry Studio copies into `entities.json`. The walker jumps grounded things and has to jump
over or past flyers.
