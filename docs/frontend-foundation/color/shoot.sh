#!/bin/sh
# Screenshots the board with headless Chrome. Usage: sh shoot.sh
cd "$(dirname "$0")"
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$C" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=$(mktemp -d) --window-size=1440,2400 --virtual-time-budget=4000 --screenshot="$PWD/directions.png" "file://$PWD/directions.html" 2>/dev/null
for d in jamun neel tamra; do
  "$C" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=$(mktemp -d) --window-size=1440,1250 --virtual-time-budget=4000 --screenshot="$PWD/shots/$d.png" "file://$PWD/directions-$d.html" 2>/dev/null
done
