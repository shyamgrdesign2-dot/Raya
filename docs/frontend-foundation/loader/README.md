# Raya loader

Open [the loader workshop](raya-loader.html) in Chrome. Theme, motion, speed, and state controls update the contexts together. The demo also accepts `?theme=dark&state=waiting&motion=reduce&speed=slow`. See [the decision](02-decision.md) for motion timings.

## React

Import `RayaLoader`, `TextDots`, `LabelSweep`, and `StatusRoll` from the TSX files in `src/`. Each uses the same local CSS. Place them under the shared Raya palette and theme provider.

```tsx
<p role="status" aria-atomic="true">
  <RayaLoader size={24} state="working" />
  <StatusRoll
    label={statusLabel}
    labels={['Reading records', 'Checking sources', 'Preparing draft']}
  />
</p>
```

Pass `tone="current"` to a loader in a solid button. Leave `label` unset when nearby text already names the state. Use one live region for each operation. Keep raw progress in the live region and allow the presentation to update at its own pace. Feed `labels` the actual set of possible labels so the reserved width stays constant. Use `LabelSweep` only for transient loading copy.

## HTML prototypes

Add `src/raya-loader.css` and load the classic script `raya-loader.js`. Direct file URLs and local HTTP both work.

```js
const { createRayaLoader, setRayaLoaderState } = window.RayaLoader;
const mark = createRayaLoader({ size: 24, state: 'working' });
status.prepend(mark);
setRayaLoaderState(mark, 'done');
```

States are `working`, `done`, `error`, `waiting`, `paused`, and `stopped`. Sizes are 12, 16, 20, 24, 32, 48, 64, and 96px. For a handoff, set `done` when work succeeds, then swap the ready content once the 240ms settle finishes. With reduced motion, swap immediately. Reserve the content region's size in the caller.

Browser prototypes share the React stylesheet, class names and data attributes. Each implementation renders the same short span anatomy. The SVG masks and color behavior live in CSS.
