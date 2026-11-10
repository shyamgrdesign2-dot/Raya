# Cleanup and performance plan

10 Nov 2026. Mothi: "drop all dead css, js, jquery, unused any files including images, packages and remove from codebase, everything has to be oops modular and class should have very specific definitions. optimize further for load time, lcp, etc. to make it buttery smooth like spotify frontend".

Nothing in this plan is done yet. It is the audit and the order of work.

## What the audit measured

### Code and packages

| Check | Result |
|---|---|
| jQuery | Not used anywhere |
| Runtime packages | 2: react, react-dom. Both used |
| Dev packages | 6. Each is used by a build script or a test (icons, logos, axe) |
| Unreachable JS files | 0. The code-hygiene test already fails on any file not reachable from main.jsx |
| Unused exports, imports, locals | 0. Same test |
| Dead pages still in the build | Opportunities.jsx (704 lines, routed then redirected), Records.jsx (old People page) |
| Unreferenced public files | Geist fonts (3 files, 188KB, unused since today), cashfree.png, off.json. To confirm: no dynamic path builds their names |

### CSS

| Check | Result |
|---|---|
| Files | 76 |
| Size (comments stripped) | 640KB |
| Rules | 5,690 |
| Rules whose classes no JS uses | 109 (9KB). 77 of them in tokens-page.generated.css |
| Global override layers | About 10 files restyle the same elements in turn: styles.css, linear.css, devrev.css, system.css, theme.css, light.css, controls.css, focus.css, geometry.css, content-area.css |

The dead CSS is small. The weight is the override layers: a button's look is the sum of up to 6 files, and the last file to load wins.

### Production build

| Asset | Size | Gzip |
|---|---|---|
| Main JS (loads before anything shows) | 1,285KB | 418KB |
| CSS (1 file, blocks first paint) | 558KB | 81KB |
| Largest page chunk (Settings) | 83KB | 23KB |

The main JS holds the store (195KB source), the seed data (120KB), all icons (108KB), jobs (78KB) and the shared record views.

### Speed, today (production build)

| Page | Desktop LCP | Phone LCP | Phone blocking time | Layout shift |
|---|---|---|---|---|
| Home | 0.49s | 1.17s | 359ms | 0 |
| Company | 0.33s | 1.60s | 367ms | 0 |
| Deals | 0.37s | 1.34s | 251ms | 0 |

Phone: about 2Mbps, 150ms latency, CPU 4 times slower. Google rates LCP under 2.5s good, blocking time under 200ms good. Layout shift is already 0.

So load is already good. The weak number is blocking time on a slow phone: 1.3MB of JS to parse before the first click works.

## Plan

### Step 0: a restore point

Commit the current work first. This plan deletes and moves a lot of files, and today's work is uncommitted. Mothi's call.

### Step 1: delete what is dead

- Geist font files, and any public file no code reaches.
- The 109 dead CSS rules.
- Records.jsx.
- Opportunities.jsx, after moving its 3 features that live nowhere else onto the deal page: Log a call, Found in email, admin stage approvals.
- The old ImportContacts modal, after pointing its 2 callers at the Import page.

Done when code-hygiene passes and every suite passes.

### Step 2: make the first click fast

Target: phone blocking time under 200ms, main JS under 150KB gzip.

- Split the seed data and the demo agent jobs out of the main bundle. They load after the first paint.
- Load icons by name in chunks, not all 129 in the main bundle.
- Prefetch a page's chunk when its sidebar row is hovered or focused, so the click feels instant.
- Inline the CSS the shell needs for its first paint. Load the rest per page.

Measured with the same script, before and after, on the same 3 pages.

### Step 3: 1 definition per class

Target: each class is styled in 1 file, the file of the component that owns it.

- Tokens in 1 file: colour, type, space, radius, line.
- 1 stylesheet per component, named for it, with every class prefixed by the component: record-hero, record-hero-stat.
- The 10 override layers fold into those files, 1 component at a time. A screenshot test per page guards each fold.
- Cascade layers (@layer tokens, base, components, pages) make the order explicit, so no file wins by loading last.

### Step 4: modular code

- 1 job per module. store.jsx (195KB) splits by domain: deals, events, CRM records, chat, agents, admin.
- Pages hold layout; components hold behaviour; data modules hold no JSX.
- React components are functions, not classes. "OOP modular" here means 1 responsibility per module and clear boundaries, not class inheritance, which React does not use.

## Order and checks

Steps 1 and 2 are small and measurable. Steps 3 and 4 are large: each moves most of the codebase. Each step ends with every suite green and the speed script run again.

## Not in scope

- Matching another product's look. Smoothness here means fast first paint, instant route changes, no layout shift and 60fps interactions.
