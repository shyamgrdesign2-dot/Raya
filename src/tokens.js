/* Raya design tokens (23 Oct 2026): the 1 list of semantic colour, z-index and shadow tokens. scripts/build-tokens.mjs writes them as
   CSS variables (src/styles/tokens.generated.css), pages/Tokens.jsx shows them (#/tokens), tests/tokens.test.mjs checks every pair.
   Scales and the contrast method: see scripts/build-tokens.mjs (Stripe's accessible colour systems: 5 levels apart >= 4.5:1, 4 >= 3:1).

   Each colour token: [name, value, use, on?, min?]
     value  a scale step ('gray-500'), 'white', or another token ('--text-default')
     on     the background it must be readable on (a token or scale step); min the ratio it must reach there:
            4.5 text, 3 icons, large text and edges that carry meaning (WCAG 1.4.3 and 1.4.11). No 'on': decorative or a background.
   Families: Neutral (gray), Primary (green, also success), Sidebar, Danger (red), Warning (amber), Info (blue). */

/* 9 Nov 2026, colour cleanup (Mothi: "too many color tokens"): roles that always shared a value are 1 token now.
   Each status family has 6 roles. Its -text is also the fill on hover; -text-strong is the pressed fill and badge text.
   Text on any fill is --text-inverse. Success is Primary (same green). Secondary buttons use the Neutral tokens. */
// solid: the step a family fills with. Primary fills with 400, the Peerlist green (10 Nov 2026, Mothi); the others with 500.
const accent = (F, scale, label, solid = 500) => [
  [`--${F}-solid`, `${scale}-${solid}`, `${label} fill, icons and edges that mean something (selected, invalid)`, 'white', 3],
  [`--${F}-text`, `${scale}-600`, `${label} text on white or its own tint; the fill on hover`, `--${F}-bg-subtle`, 4.5],
  [`--${F}-text-strong`, `${scale}-700`, `Badge text; the fill while pressed`, `--${F}-bg`, 4.5],
  [`--${F}-bg-subtle`, `${scale}-50`, `Soft ${label.toLowerCase()} background: callouts, banners`],
  [`--${F}-bg`, `${scale}-100`, `Badges, hover and selected on a soft surface`],
  [`--${F}-border`, `${scale}-200`, `Edge of a soft ${label.toLowerCase()} surface`],
]

export const COLOR = {
  Neutral: [
    ['--bg-surface', 'white', 'The page, cards, panels, menus, dialogs'],
    ['--bg-subtle', 'gray-50', 'Inputs, quiet panels, hover on rows and ghost buttons'],
    ['--bg-selected', 'gray-100', 'Selected, pressed, disabled, a muted block'],
    ['--bg-inverse', 'gray-900', 'Toasts, tooltips, dark buttons'],
    ['--text-default', 'gray-900', 'Titles and body', '--bg-selected', 4.5],
    ['--text-secondary', 'gray-700', 'Secondary text and actions', '--bg-selected', 4.5],
    ['--text-muted', 'gray-500', 'Meta, captions, placeholders, icons (on white or subtle only)', '--bg-subtle', 4.5],
    ['--text-muted-on-muted', 'gray-600', 'Meta on a selected or muted fill', '--bg-selected', 4.5],
    ['--text-disabled', 'gray-400', 'Disabled text, quiet icons (exempt from contrast, WCAG 1.4.3)'],
    ['--text-inverse', 'white', 'Text on dark and on every solid fill', '--bg-inverse', 4.5],
    ['--border-default', 'gray-200', 'Every divider and card edge'],
    ['--border-hover', 'gray-300', 'An edge on hover, disabled icons'],
    ['--border-strong', 'gray-400', 'Fields that must be found: checkbox, radio, toggle track', '--bg-surface', 3],
    ['--border-focus', 'green-400', 'Keyboard focus ring', '--bg-surface', 3],
  ],
  Primary: [['--primary-brand', 'green-400', 'Peerlist green for marks with no text: active tab line, live dots, meters, logo', '--bg-surface', 3], ...accent('primary', 'green', 'Primary', 400)],
  // The sidebar alone is dark (Mothi, 23 Oct 2026). Its own tokens, so its pairs are tested like the rest.
  Sidebar: [
    ['--side-bg', 'gray-900', 'Sidebar background'],
    ['--side-bg-hover', 'gray-800', 'A row on hover, the current row, dividers, the search field'],
    ['--side-text', 'gray-100', 'Row labels', '--side-bg', 4.5],
    ['--side-text-muted', 'gray-300', 'Section labels, meta, shortcuts', '--side-bg-hover', 4.5],
    ['--side-icon', 'gray-400', 'Row icons', '--side-bg-hover', 3],
  ],
  Danger: accent('danger', 'red', 'Danger'),
  Warning: accent('warning', 'amber', 'Warning'),
  Info: accent('info', 'blue', 'Info'),
}

// Layers. Numbered as asked (z-1, z-2 ...), each with its job. 1 to 5 are inside a component; the rest stack the app.
export const Z = [
  ['--z-0', 0, 'Base'], ['--z-1', 1, 'Above a sibling inside a component'], ['--z-2', 2, 'Sticky table cells'], ['--z-3', 3, 'Sticky header cells'],
  ['--z-4', 4, 'A badge on a control'], ['--z-5', 5, 'Top of a component'], ['--z-10', 10, 'Sticky bars and headers'], ['--z-20', 20, 'Page header'],
  ['--z-30', 30, 'Sidebar and side panels'], ['--z-40', 40, 'Drawers and panels over the page'], ['--z-45', 45, 'Above a drawer (its save bar)'],
  ['--z-50', 50, 'Menus, popovers, dropdowns'], ['--z-60', 60, 'Approvals drawer, sheets'], ['--z-70', 70, 'Modals and the Welcome card'],
  ['--z-80', 80, 'Toasts'], ['--z-90', 90, 'Tooltips and hover cards'], ['--z-1000', 1000, 'Skip link and anything that must win'],
]

// Elevation. 1 shadow per level; the focus ring is its own token.
export const SHADOW = [
  ['--shadow-0', 'none', 'Flat'],
  ['--shadow-1', '0 1px 2px rgba(13, 16, 20, .06)', 'Resting cards and buttons'],
  ['--shadow-2', '0 4px 12px rgba(13, 16, 20, .08)', 'Hover lift, the composer'],
  ['--shadow-3', '0 8px 24px rgba(13, 16, 20, .12), 0 0 0 1px var(--border-default)', 'Menus, popovers, the Welcome card'],
  ['--shadow-4', '0 16px 48px rgba(13, 16, 20, .18)', 'Modals and drawers'],
  ['--shadow-btn-1', '0 1px 1px -.5px rgba(13, 16, 20, .03), 0 3px 3px -1.5px rgba(13, 16, 20, .03)', 'Default buttons at rest'],
  ['--shadow-btn-2', '0 3px 3px -1.5px rgba(13, 16, 20, .03), 0 6px 6px -3px rgba(13, 16, 20, .03), 0 12px 12px -6px rgba(13, 16, 20, .03)', 'Primary and secondary buttons, a default button on hover'],
  ['--shadow-focus', '0 0 0 3px var(--primary-bg)', 'Focus ring around inputs'],
]

export const allColor = () => Object.entries(COLOR).flatMap(([group, list]) => list.map(([name, value, use, on, min]) => ({ group, name, value, use, on, min })))
export const cssValue = v => v === 'white' ? 'var(--white)' : v.startsWith('--') ? `var(${v})` : `var(--${v})`
