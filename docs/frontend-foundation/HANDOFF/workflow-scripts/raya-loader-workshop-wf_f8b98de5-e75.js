export const meta = {
  name: 'raya-loader-workshop',
  description: 'Design Raya signature morphing loader family (story loop, sizes, chat and text loaders) from user references; judge, build, critique',
  phases: [
    { title: 'Study', detail: 'read every reference and extract what makes each work' },
    { title: 'Explore', detail: '3 independent morphing loader directions with live prototypes' },
    { title: 'Judge', detail: 'pick and merge the strongest direction' },
    { title: 'Build', detail: 'full loader family: micro to hero, chat, text loaders' },
    { title: 'Critique', detail: 'frame-by-frame review and fix' },
  ],
}

const R = '/Users/shyamsundar/Documents/work-tp/raya-app'
const L = R + '/docs/frontend-foundation/loader'
const REFS = [
  'https://21st.dev/@abirmediagroup/components/glass-robot-loader',
  'https://21st.dev/@loading-ui/components/diamond',
  'https://21st.dev/@molecule-lab-rushil/components/morphing-square',
  'https://www.loading-ui.com/docs/components/morphing-infinity',
  'https://www.loading-ui.com/docs/components/text-dots',
  'https://www.loading-ui.com/docs/components/text-shimmer',
  'https://www.loading-ui.com/docs/components/wandering-eyes',
  'https://www.loading-ui.com/docs/components/comet-spinner',
]

const CTX = `
You are on Raya's loader workshop. Raya is an AI sales app whose AI teammates research accounts, draft emails and propose CRM changes. The product designer wants Raya's signature loader to be genuinely interesting, not a typical spinner: something MORPHING, with multiple states that tell a short story in a loop (an "accelerator" feel: gathering, thinking, resolving), short and fast, minimal yet characterful, and it must work at every size: tiny inline (12 to 16px in tags, chips, buttons), medium (20 to 32px in rows, cards, chat turn headers), large (48 to 96px for first load, long jobs, empty-to-working). Plus TEXT loaders for chat: animated three-dot text ("Thinking", "Reading 21 emails") and a restrained shimmer/sweep on a loading label (allowed ONLY for transient loading labels, never for content; must stay readable and respect reduced motion).
User references (study them for ideas, do NOT copy their code; Raya's loader must be original): ${REFS.join(' , ')}.
Brand: Raya's mark is a four-point spark (see src/icons.jsx name "spark" and the logo box in src/components/Shell.jsx). Brand green is the primary; AI work uses the AI gradient. Read the final palette at ${R}/docs/frontend-foundation/color/palette.css (use its tokens: --ai-gradient, --ai-solid, --ai-fg, --primary, neutrals) and the binding rules at ${R}/docs/frontend-foundation/build/USER-RULES.md (especially §34: the working mark is a magic comet orbiting the spark, never equalizer bars; the new loader may evolve that idea into a richer morphing story, but must keep "magic" and the spark at its heart). Fonts: Manrope and Geist Mono with system sans fallbacks (never serif). Motion: transform, opacity and SVG path/attribute morphs only (no layout thrash), 60fps, GPU friendly, prefers-reduced-motion alternative designed for every variant, light and dark.
No em dashes anywhere. Write only inside ${L}/. Do not touch src/, tests/ or package.json.`

const DOC = { type: 'object', properties: { file: { type: 'string' }, prototype: { type: 'string' }, summary: { type: 'array', items: { type: 'string' } } }, required: ['file', 'summary'] }

phase('Study')
const study = await agent(`${CTX}

TASK: Open every reference with WebFetch (and WebSearch if a page is client-rendered; also try the component's source or demo pages, e.g. GitHub links on the page) and document for each: what it looks like, the states it moves through, how the morph is built (SVG path morph, clip-path, rotation, scale, blur, gooey filter, dash offset, staggered dots), timing and easing, size behavior, and why it feels good or not. Also note 5 to 8 more excellent loaders from your knowledge (e.g. Apple's activity indicator, Linear's, Vercel's, Stripe's, Claude's working mark, Raycast, Arc) with the same analysis. Then write the design principles for a Raya loader (story loop structure, durations per beat, sizes, how it hands off to content, text loader rules). Write ${L}/01-references.md.`, { label: 'Reference study', phase: 'Study', schema: DOC })

phase('Explore')
const DIRS = [
  { key: 'a', brief: 'Direction A, "Spark accelerator": the four-point spark itself morphs through a story loop, e.g. spark compresses into a dot, a comet launches and orbits accelerating, the orbit collapses back into the spark which blooms and settles. Use SVG path morphing between spark, diamond, circle, infinity or square forms.' },
  { key: 'b', brief: 'Direction B, "Gathering": particles or small marks are pulled in from around the spark (gathering signals), fuse into the spark (thinking), and a crisp glint resolves (answer). Think gooey merge, orbiting dots that converge, or a morphing infinity path the comet travels.' },
  { key: 'c', brief: 'Direction C, "Shape shifter": a single minimal glyph that morphs through a sequence of geometric states with character (square to diamond to spark to circle, with a comet trail on the transitions), playful but premium, with an optional "eyes"-style personality hint at large sizes only.' },
]
const explored = await parallel(DIRS.map(d => () => agent(`${CTX}

Read ${study ? study.file : L + '/01-references.md'} first.
TASK: ${d.brief}
Design the full story loop (beats with exact durations, total loop 1.2 to 2.4s), and how it scales: micro (12 to 16px: simplify to a readable 1 or 2 beat loop), medium (24px), large (64px with the full story). Define the "done" handoff (resolve and fade into content) and "error" and "waiting on you" variants (holds still, tints). Build ${L}/explore/${d.key}.html: self-contained, renders the loader at 12, 16, 24, 32, 64 and 96px, on light and dark surfaces, inside a tag chip ("Working"), inside a button ("Applying"), inside a chat turn header ("Reading the Northstar deal"), with play, pause, 0.25x speed and reduced-motion toggles, and a done/error/waiting switch. Screenshot it with headless Chrome at a few --virtual-time-budget values to capture different frames ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --hide-scrollbars --user-data-dir=$(mktemp -d) --window-size=1280,900 --virtual-time-budget=<ms> --screenshot=${L}/explore/${d.key}-<ms>.png "file://${L}/explore/${d.key}.html"). Look at the frames, refine until it is beautiful at every size. Write ${L}/explore/${d.key}.md with the spec.`, { label: 'Direction ' + d.key.toUpperCase(), phase: 'Explore', schema: DOC, effort: 'high' })))

phase('Judge')
const ok = explored.filter(Boolean)
const judge = await agent(`${CTX}

TASK: You are the judge. Open and screenshot each direction prototype: ${ok.map(x => x.prototype || x.file).join(', ')} (and their .md specs). Score each 1 to 10 on: originality (not a typical spinner, not a copy of a reference), story clarity (gathering, thinking, resolving reads in under 2s), legibility at 12 and 16px, beauty at 64px, brand fit (spark, magic, AI gradient, calm premium), speed feel, reduced-motion quality, performance. Pick the winner, list the best ideas to graft from the runners-up, and write the final loader specification ${L}/02-decision.md: the loop beats with durations and easings, per-size variants, states (working, done, error, waiting on you, paused, stopped), color use in light and dark, and the text loaders: (1) three-dot text loader spec (dots timing, baseline alignment, no layout shift, aria-live text), (2) restrained label sweep spec (where allowed, contrast at every frame, reduced motion), (3) rotating status text spec (how labels swap: vertical roll or crossfade, max one change per 1.2s).`, { label: 'Judge', phase: 'Judge', schema: DOC, effort: 'high' })

phase('Build')
const build = await agent(`${CTX}

Read ${L}/02-decision.md (source of truth) and the winning prototype.
TASK: Build the final loader family as ${L}/raya-loader.html: a polished showcase plus reusable code. Include (1) the signature loader at 12, 16, 20, 24, 32, 48, 64 and 96px, (2) every state (working, done handoff into content, error, waiting on you, paused, stopped) with a state switcher, (3) real contexts: tag chip "Working", primary button "Applying", tonal AI button, table row status cell, card header, chat turn header with rotating status text, a full chat "thinking" turn using the three-dot text loader, a loading label with the restrained sweep, a page first-load hero, a long background job card with progress, (4) light and dark, reduced motion, 0.25x speed controls. Also write the implementation as framework-ready files: ${L}/src/RayaLoader.tsx (a React component with size, state and label props, SVG plus CSS, no animation library), ${L}/src/raya-loader.css, ${L}/src/TextDots.tsx, ${L}/src/LabelSweep.tsx, ${L}/src/StatusRoll.tsx, each tiny and dependency free, with usage notes in ${L}/README.md. Screenshot frames of everything.`, { label: 'Build loader family', phase: 'Build', schema: DOC, effort: 'high' })

phase('Critique')
const crit = await agent(`${CTX}

TASK: Critic. Capture frame sequences of ${L}/raya-loader.html (several --virtual-time-budget values per state, light and dark, plus 0.25x) and judge frame by frame: smoothness (no jumps between beats, no snapping at loop restart), legibility at 12/16px, does the story read, does it feel fast, any layout shift in text loaders, contrast of every frame of the sweep label, reduced-motion quality, CPU cost (count animated nodes, avoid filters on many instances), and the house rules. Fix everything directly in the HTML and the src files, re-capture, and write ${L}/03-critique.md with before and after frames listed. Return the verdicts.`, { label: 'Loader critic', phase: 'Critique', schema: DOC, effort: 'high' })

return { study: study && study.summary, explored: ok.map(x => x.file), judge: judge && judge.summary, build: build && build.summary, crit: crit && crit.summary }
