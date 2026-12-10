# One line, a cat and a crocodile: how it is built

Everything on screen is **one line**. The walker, the hills, the flowers, the cacti, the rocks,
the cat and the crocodile are not drawn on the line: they *are* the line, bent into shape.
This document explains how the engine keeps that promise, and what the first prototype taught us.

## The game

Keep going as far as you can. Jump the gaps, the rocks (sometimes two close together: one
jump clears both), the cacti, the cat (arched it needs a held jump, flat a tap) and the
crocodile (snapping jaws). Hills, with flowers or a cactus on them, are walked over; flowers
lie down as you pass. There is no score on screen: **progress is colour**. The background starts
black and fades through the `palette` in `shapes/objects.json` (Coolors' "ocean to ember",
coolors.co/palette/001219-005f73-0a9396-94d2bd-e9d8a6-ee9b00-ca6702-bb3e03-ae2012-9b2226),
one colour every 120 m, looping from the last back to the first. The line and card text turn
dark on light colours (`bgAt()` in `game/game.js`). Add `?palette=…` (the tail of a coolors
link) to the page address to try another palette. The distance is shown only on the card at the end.

## Lessons from the prototype

The prototype drew each kind of object its own way and patched the places where they met.
It looked right in the screenshots that were checked, and wrong in the ones that weren't.

1. **Objects were drawn on the line, not by it.** When a tree came near the walker it was
   drawn as a separate stroke and the ground ran on underneath it. Nothing in the code made
   that impossible, so it happened.
2. **Tracing a silhouette gives an outline, not a line.** An outline of a filled shape reads
   as a sticker standing on the line. A line-native object is a single stroke designed to
   leave the ground, do something, and come back.
3. **Special cases multiply.** "Route the jump around the tree" and "the shark is loose when
   it overlaps the walker" were each fixed by hand. Every new object would have needed more.
4. **Collision tables drift from the drawing.** Height profiles and probe points were tuned
   separately from what was drawn, so what killed you and what you saw could differ.
5. **Screenshots are not proof.** A reviewer judged frames that happened to look fine. The
   rules now run as a test on every frame of long random games.

## The rules

- The world is one curve per stretch of ground. Only a gap breaks it.
- Every object is a stroke that **starts and ends on the line** (ground shapes) or a **closed
  loop** that was pulled out of the line (flyers). Small accents (the walker's head, teeth,
  an eye) are the only other strokes.
- A failure stops the animation on the spot: the last frame holds (no wobble, no pose change),
  then the card comes up. No floating head, no speech balloon: less is more.
- **No two different things' lines ever cross.** Where that cannot be avoided, the thing
  yields (a flower lies down) or it is a collision (you hit it).
- **What you see is what you hit.** Collisions are tested on the drawn line itself, accents
  included (a crocodile's teeth, the walker's head, a cat's tail). Tethers also keep a small clearance
  from them.

## The parts

| File | What it does |
| --- | --- |
| `engine/geom.js` | Polylines: resampling, crossings, curves, noise, smoothing. |
| `engine/shape.js` | Loads a shape SVG: keyframes, matching pins, accents, morphing, rising. |
| `engine/compose.js` | **The line composer.** Builds the frame's line from the ground, terrain and objects. |
| `engine/draw.js` | Strokes the composed line with a little hand-drawn drift. |
| `engine/lineify.js` | Traces a silhouette image into a first-draft stroke (used by Studio). |
| `game/game.js` | The rules: physics, spawning from `shapes/objects.json`, who hits what. |
| `shapes/*.svg` | Every object, the walker included, in one format. |
| `studio.html` | Line Studio: draw or trace a new thing, see it in the real game, play with it. |
| `tests/check.cjs` | Plays long random games and fails on any broken rule. |

### How a frame is composed (`compose()`)

1. **Ground**: a run of points from the left edge to the right, broken at gaps.
2. **Terrain** (hills) is spliced in first. Ground plus terrain is the **host**: the surface
   things stand on and the walker walks on.
3. **Objects** are placed at their x and **sheared** onto the host, so a tree on a slope
   stands on the slope. Each one replaces the stretch of host between its two anchors.
4. **Elastic objects** (the jumping walker, a bird leaving the line) are a body in the air
   joined to the host by two **tethers**. The tethers land outside anything below (its
   accents included: a cat's tail) and bend over it, so the line goes round a tree instead of
   through it. When only one side is pushed clear, the other tether follows it. When no clear
   route exists (a cat arching up under a walker that is coming down), the tether counts as
   part of the walker: the crossing is a hit, never a line drawn through something.
5. **Yielding objects** (flowers) flatten as anything else comes near and vanish into the
   line when it overlaps them, so nothing has to cross them.
6. Every point carries its **owner**. `hit(id)` returns whatever crosses that owner's line;
   `crossings()` lists every crossing (the test requires none).

### The shape format

```xml
<svg data-ground="575" data-origin-x="320" data-unit="0.254">   <!-- ground shapes -->
<svg data-closed="1" data-origin-x="…" data-origin-y="…">       <!-- loops (flyers) -->
  <g data-key="stand" data-hold="2">          <!-- one layer per keyframe -->
    <path class="line" d="…"/>               <!-- THE stroke: ground to ground -->
    <circle class="pin" cx="…" cy="…" r="6"/>  <!-- optional: points that must match across keys -->
    <ellipse class="accent" data-id="head" …/> <!-- optional extra strokes -->
  </g>
</svg>
```

- y is the ground line; the stroke's first and last points sit on it.
- Keyframes are matched by arc length between pins, so pins keep parts in step (the walker's
  neck corners) and stay sharp.
- An accent missing from a keyframe collapses to a point, or onto the ground with
  `data-collapse="ground"`. A ground-collapsed accent pops up or down over a
  tenth of the morph instead of growing through a thin sliver.
- `data-hold` is in frames at the object's `fps`; a key morphs into the next over the last 60%
  of its hold. `data-morph="1"` marks a pass-through drawing (a breakdown): it morphs over its
  whole hold, so the motion flows A → breakdown → B without stopping on it.
- The walker has 12 drawings: the 6 poses traced from the video (the source holds only 6 per
  step), held at the video's beats (stand 2, lean 1, knee 3, reach 4, sit 4, settle 2), plus 6
  breakdowns at 0.5 frame each. In the breakdowns the upper body leads the feet and the body
  bobs. Keep long holds on the signature poses: they are the walk's rhythm.
- Size: `data-unit` world units per SVG unit, or `height` in `objects.json`. The walker's
  torso is 80 units.

### Objects (`shapes/objects.json`)

| Field | Meaning |
| --- | --- |
| `role` | `obstacle` (jump it), `terrain` (walk over it), `decor` (lies down as you pass), `flyer` (pulled out of the line, flies at you), `gap` |
| `weight` | How often it turns up |
| `height`, `scale` | Size in world units, and a random range around it |
| `enter: "rise"` | It is pushed up through the line as it comes on screen |
| `fps`, `sequence` | How its keyframes play, e.g. the crocodile's snap |
| `swim` | It moves towards the walker |
| `altitude` | Flyers' height. They fly above the walker: walk under them, never jump into them |
| `carries` | Terrain that sometimes has something standing on it |
| `pair` | Chance that a second, smaller one follows close behind (rocks) |

## Why flyers fly high (none in this game, but the engine supports them)

A jumping walker is joined to the ground by the line on both sides, which encloses the space
under him. Anything that passed under him would have to cross the line. So in this world
nothing can: flyers (the old bird) flew at 300-325, above head height and above a short jump (head about 225),
but within reach of a held jump (head about 300). Jumping into one ends the walk. The spawner
leaves room after each bird, so its pass never coincides with something that needs a high jump.

## Making a new thing

Open **Line Studio** (`studio.html`). Draw from the line and back to it next to the grey
walker, or trace a silhouette as a first draft. Add keyframes to animate it. The right side
is the real game using it, with checks: one stroke, no crossings, can be cleared. Then
**Play with it** (it is stored in your browser and joins the game) or **Download SVG** and
add it to `shapes/objects.json`.

## Testing

```
node one-line-game/tests/check.cjs 120     # seconds of random play
```

It fails if any frame has more strokes than gaps allow, an object that could not be spliced
in, or two different things' lines crossing.

## Home-screen app

The game installs as a home-screen web app ("Add to Home Screen" in Safari):
`manifest.webmanifest`, the icon in `icons/` (the walker's stand pose on the ground line,
`icon.svg` rendered to PNGs; `icon-maskable.svg` has extra margin), iOS meta tags and safe-area
padding in `index.html`, and `sw.js`, which caches every file the game needs so it plays offline.
`sw.js` serves from the cache and refreshes in the background, so an update shows up on the
next launch; add new game files to its `FILES` list and bump `VERSION` when the file list changes.
Caveat is bundled in `fonts/` (SIL Open Font License, `fonts/OFL.txt`) instead of loading from
Google, so nothing comes from another site.
