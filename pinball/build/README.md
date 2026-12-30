# How Comet Rodeo gets its light

The game shows light that was worked out beforehand with Blender's path tracer. You only need this folder to change the machine or the hall; the game itself uses the finished files in `js/comet/data/`.

Needs Python with `bpy` (5.x), `numpy` and `pillow`, and Node with Playwright. `ART` is any empty folder.

1. `node build/export.cjs ART` draws all print (playfield, plastics, backglass) and writes the table's measurements.
2. `python build/textures.py ART` adds wood, wear, carpet and screens.
3. `python build/comet.py ART shot play,room 800 1000 64` takes a test photograph (optional).
4. `python build/bake.py ART prep` builds and unwraps everything. After this step all light has to be calculated again.
5. `python build/bake.py ART light PART LAYER SAMPLES WIDTH` for each pair, and `python build/bake.py ART env 64`:
   - `field` and `table` with `gi`, `hall`, `f0`, `f1`, `f2`
   - `hall` with `all`
6. `python build/pack.py ART js/comet/data` writes the files for the game.
