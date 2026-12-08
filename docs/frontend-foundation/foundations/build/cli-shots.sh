#!/bin/zsh
cd /Users/shyamsundar/Documents/work-tp/raya-app/docs/frontend-foundation/foundations
rm -f shots/*.png
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
F="file:///Users/shyamsundar/Documents/work-tp/raya-app/docs/frontend-foundation/foundations/index.html"
for t in light dark; do for s in overview color typography spacing radius motion icons theming components; do
  "$C" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=$(mktemp -d) --window-size=1440,1000 --virtual-time-budget=4000 --screenshot=shots/$s-$t.png "$F?theme=$t#$s" >/dev/null 2>&1
done; done
ls shots | wc -l
