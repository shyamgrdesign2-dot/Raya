/* Raya design tokens (23 Oct 2026): the 1 list of semantic colour, z-index and shadow tokens. scripts/build-tokens.mjs writes them as
   CSS variables (src/styles/tokens.generated.css), pages/Tokens.jsx shows them (#/tokens), tests/tokens.test.mjs checks every pair.
   Scales and the contrast method: see scripts/build-tokens.mjs (Stripe's accessible colour systems: 5 levels apart >= 4.5:1, 4 >= 3:1).

   Each colour token: [name, value, use, on?, min?]
     value  a scale step ('gray-500'), 'white', or another token ('--text-default')
     on     the background it must be readable on (a token or scale step); min the ratio it must reach there:
            4.5 text, 3 icons, large text and edges that carry meaning (WCAG 1.4.3 and 1.4.11). No 'on': decorative or a background.
   Families: Neutral (gray), Primary (green), Secondary (neutral, Peerlist's white-and-ink buttons), Danger (red), Warning (amber),
   Info (blue), Success (green). */

const accent = (F, scale, label) => [
  [`--${F}-solid`, `${scale}-500`, `${label} fill: buttons and filled marks with white text`],
  [`--${F}-solid-hover`, `${scale}-600`, `${label} fill on hover`],
  [`--${F}-solid-pressed`, `${scale}-700`, `${label} fill while pressed`],
  [`--${F}-on-solid`, 'white', `Text and icons on the ${label.toLowerCase()} fill`, `--${F}-solid`, 4.5],
  [`--${F}-on-solid-hover`, 'white', `Text on the hover fill`, `--${F}-solid-hover`, 4.5],
  [`--${F}-text`, `${scale}-600`, `${label} text on white or its own tint`, 'white', 4.5],
  [`--${F}-text-on-subtle`, `${scale}-600`, `${label} text on its subtle background`, `--${F}-bg-subtle`, 4.5],
  [`--${F}-icon`, `${scale}-500`, `${label} icons`, 'white', 3],
  [`--${F}-bg-subtle`, `${scale}-50`, `Soft ${label.toLowerCase()} background: callouts, banners`],
  [`--${F}-bg-hover`, `${scale}-100`, `Soft background on hover`],
  [`--${F}-bg-selected`, `${scale}-100`, `A chosen option or card`],
  [`--${F}-border`, `${scale}-200`, `Edge of a soft ${label.toLowerCase()} surface`],
  [`--${F}-border-strong`, `${scale}-500`, `Edge that means something: selected, invalid`, 'white', 3],
  [`--${F}-badge-bg`, `${scale}-100`, `Badge background (1 level up, as Stripe does, so badges read apart)`],
  [`--${F}-badge-text`, `${scale}-700`, `Badge text`, `--${F}-badge-bg`, 4.5],
]

export const COLOR = {
  Neutral: [
    ['--bg-canvas', 'white', 'The page'],
    ['--bg-surface', 'white', 'Cards, panels, menus, dialogs, the sidebar'],
    ['--bg-subtle', 'gray-50', 'Inputs, the composer, quiet panels, table footers'],
    ['--bg-muted', 'gray-100', 'A tinted block that holds content'],
    ['--bg-hover', 'gray-50', 'Hover on rows, menu items, ghost buttons'],
    ['--bg-pressed', 'gray-100', 'Pressed'],
    ['--bg-selected', 'gray-100', 'Selected tab, segment, nav row, chip'],
    ['--bg-disabled', 'gray-100', 'Disabled control'],
    ['--bg-inverse', 'gray-900', 'Toasts, tooltips, a slide preview'],
    ['--text-default', 'gray-900', 'Titles and body', '--bg-canvas', 4.5],
    ['--text-default-on-muted', 'gray-900', 'Body on a muted or selected fill', '--bg-muted', 4.5],
    ['--text-secondary', 'gray-700', 'Secondary text and actions', '--bg-canvas', 4.5],
    ['--text-muted', 'gray-500', 'Meta, captions, placeholders (on white or subtle only)', '--bg-subtle', 4.5],
    ['--text-muted-on-muted', 'gray-600', 'Meta on a muted, hover-less or selected fill', '--bg-muted', 4.5],
    ['--text-disabled', 'gray-400', 'Disabled text (exempt from contrast, WCAG 1.4.3)'],
    ['--text-inverse', 'white', 'Text on the inverse background', '--bg-inverse', 4.5],
    ['--text-link', 'green-600', 'Inline links in running text', '--bg-canvas', 4.5],
    ['--icon-default', 'gray-500', 'Icons', '--bg-canvas', 3],
    ['--icon-muted', 'gray-400', 'Quiet icons on white or subtle', '--bg-subtle', 3],
    ['--icon-disabled', 'gray-300', 'Disabled icons (exempt)'],
    ['--border-default', 'gray-200', 'Every divider and card edge (Peerlist has 1 line colour)'],
    ['--border-hover', 'gray-300', 'An edge on hover'],
    ['--border-strong', 'gray-400', 'Form fields that must be found: checkbox, radio, toggle track', '--bg-canvas', 3],
    ['--border-disabled', 'gray-200', 'Disabled control edge'],
    ['--border-focus', 'green-400', 'Keyboard focus ring', '--bg-canvas', 3],
    ['--border-selected', 'green-500', 'A chosen option or card', '--bg-canvas', 3],
  ],
  Primary: [['--primary-brand', 'green-400', 'Peerlist green for marks with no text: active tab line, live dots, meters, logo', '--bg-canvas', 3], ...accent('primary', 'green', 'Primary')],
  Secondary: [
    ['--secondary-bg', 'white', 'Secondary button'],
    ['--secondary-bg-hover', 'gray-50', 'Secondary button on hover'],
    ['--secondary-bg-pressed', 'gray-100', 'Secondary button pressed'],
    ['--secondary-border', 'gray-200', 'Secondary button edge'],
    ['--secondary-border-hover', 'gray-300', 'Secondary button edge on hover'],
    ['--secondary-text', 'gray-900', 'Secondary button text', '--secondary-bg', 4.5],
    ['--secondary-text-hover', 'gray-900', 'Secondary button text on hover', '--secondary-bg-pressed', 4.5],
    ['--ghost-text', 'gray-700', 'Ghost button text', '--bg-hover', 4.5],
  ],
  // The sidebar alone is dark (Mothi, 23 Oct 2026). Its own family, so its pairs are tested like the rest.
  Sidebar: [
    ['--side-bg', 'gray-900', 'Sidebar background'],
    ['--side-bg-hover', 'gray-800', 'A row on hover'],
    ['--side-bg-selected', 'gray-800', 'The current page row'],
    ['--side-border', 'gray-800', 'Dividers inside the sidebar'],
    ['--side-text', 'gray-100', 'Row labels', '--side-bg', 4.5],
    ['--side-text-strong', 'white', 'The current page, the workspace name', '--side-bg-selected', 4.5],
    ['--side-text-muted', 'gray-300', 'Section labels, meta, shortcuts', '--side-bg', 4.5],
    ['--side-text-muted-on-hover', 'gray-300', 'Meta on a hovered or current row', '--side-bg-hover', 4.5],
    ['--side-icon', 'gray-400', 'Row icons', '--side-bg-hover', 3],
    ['--side-icon-active', 'green-400', 'The current page icon (Peerlist green)', '--side-bg-selected', 3],
    ['--side-input-bg', 'gray-800', 'The search field in Settings'],
    ['--side-input-text', 'gray-100', 'Search text', '--side-input-bg', 4.5],
  ],
  Danger: accent('danger', 'red', 'Danger'),
  Warning: accent('warning', 'amber', 'Warning'),
  Info: accent('info', 'blue', 'Info'),
  Success: accent('success', 'green', 'Success'),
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
  ['--shadow-focus', '0 0 0 3px var(--primary-bg-hover)', 'Focus ring around inputs'],
]

export const allColor = () => Object.entries(COLOR).flatMap(([group, list]) => list.map(([name, value, use, on, min]) => ({ group, name, value, use, on, min })))
export const cssValue = v => v === 'white' ? 'var(--white)' : v.startsWith('--') ? `var(${v})` : `var(--${v})`
