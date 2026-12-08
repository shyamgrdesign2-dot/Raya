# Phase 0 plumbing

- Updated to React and React DOM 19.2.9 with the existing Vite 5.4.11 line. Added strict TypeScript 5.9.3 alongside legacy JSX and source aliases.
- Added Tailwind 4.3.5 with no preflight. The entry imports legacy styles in the measured order of the previous bundle. Lazy route CSS stays lazy. The automation canvas retains its original control styles in the vendor layer.
- Added the raya_ui and ?ui= flag reader and additive role-first browser selectors. No visual feature flags changed by default.
- The corrected isolated build and TypeScript checks passed. All 52 paired Chrome screenshots matched. The browser suite is still running against the staged build.
- Exact dependencies were staged with npm install scripts disabled. The working checkout remains on Shyam_Design.
