#!/usr/bin/env bash
# strips of the imagined hills from above, for the figures of the report: bash tools/silt/figures.sh <work folder> [width] [samples]
cd "$(dirname "$0")/../.."
run() { SIZE=${W:-1520} SPP=${N:-140} ABOVE="$2" uv run --offline --no-project --python 3.13 --with 'bpy>=5,<5.3' python -I -X utf8 tools/silt/scene.py "$OUT" "$1" 2>&1 | grep -E "strip-|Error|error"; }
OUT=$1 W=$2 N=$3
run built "terraces:488,1392,680,y;dams:-88,1672,760,y;pool:-722,1700,380,y,41" &
run green "plants:208,1084,430,x;both:504,1232,430,y" &
wait
python -X utf8 -I tools/silt/figures.py "$OUT"
