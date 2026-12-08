# Loader critique

## Owner review

The first full-page capture showed the side fade painting across the card body and covering labels. The stroke now uses a two-layer border mask with the fade in its background. See [before](shots/review-before-card-mask.png) and [after](shots/light-1440.png). The light and dark mobile captures confirmed the sizes and context labels fit the 390px layout.

The done state now lands the comet into the spark and hands off to a check tile in the workspace and pipeline examples. Reserved dimensions hold the mark, buttons and rotating status text in place. Held-state tags use semantic tones. The background job uses a neutral progress track in both themes.

- Desktop workbench: [light](shots/light-1440.png) and [dark](shots/dark-1440.png).
- Mobile workbench: [light](shots/light-390.png) and [dark](shots/dark-390.png).
- Working loop: [gather](shots/light-gather.png), [orbit](shots/light-orbit.png), [land](shots/light-land.png), [settle](shots/light-settle.png). The dark frame sequence uses the same captures with the `dark-` prefix. The comet is hidden at the loop boundary, so its reset is invisible.
- Held states: [done](shots/light-done.png), [waiting](shots/light-waiting.png), [paused](shots/light-paused.png), [stopped](shots/light-stopped.png), [error](shots/light-error.png). Both palettes are captured.
- Motion controls: [reduced](shots/dark-reduced.png) and [0.25× speed](shots/dark-slow.png). The reduced-motion DOM contains only the working opacity pulse. The orbit, glint and sweep are hidden.
- The label sweep keeps its base opaque. The light and dark endpoints have minimum text contrast of 8.42:1 and 10.98:1 respectively on the demo card. The working spark's solid gradient stops have minimum contrast of 3.55:1 in light scenes and 7.76:1 in dark scenes. The comet tail is decorative.

Headless Chrome checked 1440, 1280, 1024 and 390px in both themes for document overflow, control clipping, exact glyph sizes, nonempty scenes and local font readiness. State, motion and speed controls passed. The browser emitted no script or resource errors. The TypeScript 5.9.3 strict no-emit check passed for the four React files. Animation uses transform and opacity, with at most three moving layers per standard mark and one glint per micro mark.

## Independent review

Reviewed the final 1440px and 390px workbench captures in both themes, plus the landing frame and reduced-motion capture. The workbench and its context examples retain their labels and controls on mobile. The progress bar stays reserved for job completion, and the loader remains legible at chip scale. The signature stroke leaves the card content unobstructed. Working, held and success states stay distinct. No serious visual findings remain in the reviewed captures.
