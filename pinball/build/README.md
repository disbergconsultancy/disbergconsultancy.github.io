# How the pinball machines get their light

The game shows light that was worked out beforehand with Blender's path tracer. You only need this folder to change a machine or the hall; the game itself uses the finished files in `js/<machine>/data/` and `js/hall/`.

Needs Python with `bpy` (5.x), `numpy` and `pillow`, and Node with Playwright. `WORK` is any empty folder. The machines are `comet`, `orbit` and `manor`.

    PY=python3 bash build/all.sh WORK comet          # steps 1 to 4, about half an hour on four idle cores
    PY=python3 bash build/all.sh WORK comet quick    # the same, but rough: about seven minutes
    python build/pack.py WORK js comet orbit manor   # step 5: the files for the game

What happens in there:

1. `export.cjs WORK MACHINE` draws all print (playfield, plastics, backglass; see `print-<machine>.js`) and writes the table's measurements. Every machine also stands in the hall next to the others, so run steps 1 and 2 for all three first; those pictures are kept in `WORK/hall`.
2. `textures.py WORK MACHINE` adds wood, wear, carpet and screens. The hall's own pictures are made with `comet`.
3. `scene.py WORK MACHINE shot play,room 800 1000 64` takes test photographs (optional).
4. `bake.py WORK MACHINE prep` builds and unwraps everything. After this all light of that machine has to be worked out again: `bake.py WORK MACHINE light PART LAYER SAMPLES WIDTH` and `bake.py WORK MACHINE env 64`. `field` and `table` have the layers `gi` (lamps of the machine), `hall`, and the flashers `f0`, `f1`, `f2`; `hall` has `all`.
5. `pack.py` writes scripts, so the game also runs straight from a folder.

Where things are: `kit.py` has the materials and basic shapes, `parts.py` what most machines have (ramps, bumpers, slingshots, flippers), `comet.py`, `orbit.py` and `manor.py` the rest of each table, `cabinet.py` the box they stand in, `hall.py` the arcade.

Two things that are easy to get wrong: nothing may stand where the ball runs, because the ball follows `js/<machine>/sim.js` and not these shapes; and an open sheet gets light on one side only, so use `face_up` for floors.
