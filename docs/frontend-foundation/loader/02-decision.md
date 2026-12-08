# Raya loader decision

The spark accelerator is the signature loader. It uses the two sparks from Raya's mark. The larger spark gathers and compresses, the smaller spark becomes a comet, and the comet lands back into the mark. Gathering contributes its single micro glint and the shape shifter contributes its restrained settle. The extra particles, glow and character eyes stay in exploration.

| Direction | Originality | Story | 12 to 16px | 64px | Brand fit | Speed | Reduced motion | Performance |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Spark accelerator | 9 | 9 | 8 | 9 | 10 | 9 | 9 | 8 |
| Gathering | 8 | 9 | 9 | 8 | 8 | 8 | 9 | 7 |
| Shape shifter | 9 | 8 | 7 | 9 | 7 | 8 | 8 | 6 |

The 600, 1000 and 800 capture files from A, B and C show the distinct middle beats. A reads as one recognizable orbit rather than several independent embellishments. At small sizes, B retains the strongest silhouette, so the final micro variant keeps the larger spark visible throughout.

## Working rhythm

One 1.4s loop, using the current 4.2.1 AI gradient and the approved neutral surfaces.

| Beat | Time | Motion |
|---|---:|---|
| Gather | 0 to 220ms | Spark compresses along one axis. The smaller spark fades as the comet leaves the mark. |
| Orbit | 220 to 1080ms | The tapered comet rotates clockwise with a single, eased acceleration. The core remains recognizable. |
| Land | 1080 to 1250ms | The track collapses toward the core and fades. The core reaches 0.96 scale and the small spark returns. |
| Settle | 1250 to 1400ms | The full mark returns to scale 1, matching the first frame. |

12 and 16px use the main spark and one sweep glint. 20, 24 and 32px use the orbital loop. 48, 64 and 96px use the same beats and let the tail carry a little more length. The primary button variant inherits its contrasting foreground.

## State and text

- Working uses the AI gradient on medium and larger marks. The on-fill variant inherits the text color.
- Done pulls the track into the core and settles with a 240ms scale pulse. The caller owns the content handoff and may swap content once the target is ready.
- Error, waiting, paused and stopped show a static spark paired with a visible label. Error uses the destructive foreground, waiting uses warning, and paused and stopped use muted foreground.
- Reduced motion uses a slow opacity pulse for the working mark and immediate persistent marks for held states. Dots and labels stay still.
- Three dots occupy a fixed 1.25em slot. Their opacity peaks 140ms apart, without moving the text baseline. The dots are decorative. Use one live region at the turn or job level.
- A sweep is reserved for the label of active work. The base text stays opaque throughout, with an AI stop tint as the sweep. Static color and forced-colors fallback preserve the label.
- Status labels crossfade over 160ms and update at most once per 1.2s. Their container reserves the longest supplied label to avoid a layout shift. The updates name actual progress stages.
