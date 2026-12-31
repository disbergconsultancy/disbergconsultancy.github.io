#!/bin/bash
# Build steps 1 to 4 for one machine: bash all.sh <work folder> <machine> [quick]. About half an hour on four cores; quick is a rough version of about seven minutes.
# Needs node with playwright, and python with bpy, numpy and pillow (set PY to that python). Then: python pack.py <work folder> <js folder> <machines...>
set -e; cd "$(dirname "$0")"; W=$1 M=$2 PY=${PY:-python3}; q() { [ "$MODE" = quick ] && echo $1 || echo $2; }; MODE=$3
node export.cjs $W $M; $PY textures.py $W $M; B="$PY bake.py $W $M"; $B prep
for p in "table gi $(q 8 48) 2048" "field gi $(q 10 40) 2048" "table hall $(q 6 28) 2048" "field hall $(q 8 24) 2048" "hall all $(q 4 16) $(q 1536 3072)" "field f0 $(q 6 16) 1024" "field f1 $(q 6 16) 1024" "field f2 $(q 6 16) 1024" "table f0 $(q 5 12) 1024" "table f1 $(q 5 12) 1024" "table f2 $(q 5 12) 1024"; do $B light $p; done
$B env $(q 12 64); echo finished $M
