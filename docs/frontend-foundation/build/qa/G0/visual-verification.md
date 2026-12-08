# Gate G0 visual verification

The original and migrated builds match in all 52 paired screenshots. Captures covered thirteen routes at 1440 × 900 and 390 × 844 in light and dark. The harness used the same clock and seed, waited for lazy routes, and hid the blinking caret during capture.

The earlier stored baseline was captured before the meeting brief appeared in the sidebar. Its screenshots and unpinned color, layout and density data contain that content difference. The initial layer migration also exposed a real difference in the automation canvas buttons. The final build restores the original vendor fill and separators above the legacy button reset. The computed canvas control values and its four final screenshots match the untouched build.

See [pixel comparison](pixel-diff.txt) and [capture manifest](manifest.json). The full regression suite runs separately.
