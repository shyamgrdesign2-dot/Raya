#!/usr/bin/env python3
"""Build docs/design-system.html: Raya's design reference, from the real tokens, the real CSS and real screens (8 Nov 2026).

Usage: python3 scripts/build-design-reference.py <tokens.json> <app.css> <shots-dir> [out.html] [states-dir]
  states-dir   PNGs and matrix.json from scripts/capture-states.mjs (the state matrix)
  tokens.json  every root token's resolved value (dump with the browser: getComputedStyle(document.documentElement))
  app.css      the built stylesheet (npx vite build; dist/assets/index-*.css), embedded so every specimen is the real component
  shots-dir    JPEGs of the running app: today, list, shell-chat, record, settings, sidebar, modal, menu
Nothing here restates a value by hand: colours, sizes and spacing come from tokens.json, component looks from app.css."""
import sys, json, re, base64, html, pathlib, datetime
ROOT = pathlib.Path(__file__).resolve().parent.parent
tokens = json.load(open(sys.argv[1])); css = open(sys.argv[2]).read(); shots = pathlib.Path(sys.argv[3])
out = pathlib.Path(sys.argv[4]) if len(sys.argv) > 4 else ROOT / 'docs' / 'design-system.html'
icons_js = (ROOT / 'src' / 'icons.generated.js').read_text()
ICONS = json.loads(re.search(r'export const ICONS = (\{.*?\})\n', icons_js, re.S).group(1))
esc = html.escape

FILLED = json.loads(re.search(r'export const FILLED = (\{.*?\})\n', icons_js, re.S).group(1)) if 'export const FILLED' in icons_js else {}
def icon(name, cls=''):  # the app's markup: both shapes, CSS shows the filled one when the control is on
    k = name if name in ICONS else 'dotsH'
    return (f'<span class="icon-glyph reg {cls}" aria-hidden="true"><svg class="icon-glyph-regular" viewBox="0 0 20 20" width="100%" height="100%">{ICONS[k]}</svg>'
            f'<svg class="icon-glyph-filled" viewBox="0 0 20 20" width="100%" height="100%">{FILLED.get(k, ICONS[k])}</svg></span>')
LOGO_DIR = ROOT / 'public' / 'logos'
def logo(file, alt):  # a brand's own mark from public/logos, embedded (pills, 9 Nov 2026)
    f = LOGO_DIR / file; mime = 'image/svg+xml' if f.suffix == '.svg' else 'image/png'
    return f'<img class="pill-logo" alt="{esc(alt)}" src="data:{mime};base64,{base64.b64encode(f.read_bytes()).decode()}">' if f.exists() else ''
def pill(label, mark='', kind='x'):  # the app's pill markup: a picked value (x) or a suggestion (add)
    if kind == 'add':
        return f'<button class="pill add" aria-label="Add {esc(label)}">{mark}<span class="truncate">{esc(label)}</span><span class="pill-plus" aria-hidden="true">{icon("plus")}</span></button>'
    return f'<span class="pill">{mark}<span class="truncate">{esc(label)}</span><button class="pill-x" aria-label="Remove {esc(label)}">{icon("x")}</button></span>'
PILL_HTML = ('<section class="ref-comp" data-component="pill"><h3>Pills</h3><p class="def">Picks several values from a long list: tools, skills, tags. Inspired by Peerlist\'s skills picker.</p>'
  '<ul class="rules"><li>32 tall, pill radius, 1px line, 14/500. A brand gets its own logo, 20px; anything else is text only.</li>'
  '<li>Picked: an x in a grey circle removes it. Suggested: a green + adds it, and the whole pill is the button.</li>'
  '<li>The picker shows the limit on the right: "Up to 10". At the limit, suggestions are disabled, never hidden.</li>'
  '<li>The 20px circles get a 40px hit area. Labels truncate; the full name is in the aria-label.</li>'
  '<li>Not for status: use a chip. Not for switching views: use a segmented control.</li></ul>'
  '<div class="ref-specimen col"><div class="pill-field"><div class="pill-field-head"><label for="ref-pill-q">Tools they use</label></div>'
  '<div class="pill-picker">' + pill('Salesforce', logo('salesforce.svg', '')) + pill('Outreach', logo('outreach.png', '')) + pill('Revenue operations')
  + '<input id="ref-pill-q" placeholder="Search tools, skills, roles"><span class="pill-field-limit">Up to 10</span></div>'
  '<div class="pill-suggest"><span>Suggested</span><div class="pill-row">' + pill('Slack', logo('slack.png', ''), 'add') + pill('Gmail', logo('gmail.png', ''), 'add')
  + pill('HubSpot', logo('hubspot.tile.png', ''), 'add') + pill('Forecasting', kind='add') + pill('Pipeline reviews', kind='add') + '</div></div></div></div></section>')
# Record grid, credits card and Form view (9 Nov 2026): the app's own markup and classes, so the specimen is the real component.
def _grid():
    cols = [('Name', 'fText', 220, ''), ('Stage', 'fSelect', 150, ''), ('Amount', 'amount', 130, 'type-currency'), ('Weighted amount', 'function', 160, 'type-currency'), ('Close date', 'calendar', 130, '')]
    rows = [('Acme Corp, Platform expansion', 'Negotiation', '$420,000', '$126,000', 'Nov 23, 2026'), ('Limon Industries, New logo', 'Proposal', '$1,200,000', '$360,000', 'Dec 12, 2026'),
            ('Northstar Bio, Pilot', 'Proposal', '$180,000', '$54,000', 'Nov 23, 2026')]
    w = 48 + sum(c[2] for c in cols)
    colg = '<col class="rt-col" style="--w:48px">' + ''.join(f'<col class="rt-col" style="--w:{c[2]}px">' for c in cols)
    head = '<th class="record-table-check"><input type="checkbox" aria-label="Select all"></th>' + ''.join(
        f'<th class="{"record-table-primary" if i == 0 else ""}"><button class="record-table-sort"><span class="rt-type">{icon(c[1])}</span><span class="truncate">{esc(c[0])}</span></button><span class="rt-resize"></span></th>' for i, c in enumerate(cols))
    body = ''
    for n, r in enumerate(rows):
        cells = ''.join((f'<td class="record-table-primary"><span class="record-table-title"><a href="#">{esc(v)}</a></span></td>' if i == 0
                         else f'<td class="{cols[i][3]}">' + (f'<span class="crm-field-pill">{esc(v)}</span>' if i == 1 else esc(v)) + '</td>') for i, v in enumerate(r))
        body += f'<tr{" class=picked" if n == 1 else ""}><td class="record-table-check"><span class="rt-num">{n + 1}</span><input type="checkbox"{" checked" if n == 1 else ""} aria-label="Select row"></td>{cells}</tr>'
    foot = ('<tr class="rt-add-row"><td colspan="6"><button class="rt-add-button">' + icon('plus') + 'New deal</button></td></tr>'
            '<tr><td class="record-table-check"></td><td>3 records</td><td></td><td class="type-currency">Sum <b>$1,800,000</b></td><td class="type-currency">Sum <b>$540,000</b></td><td></td></tr>')
    return (f'<div class="record-table-wrap" style="--rt-w:{w}px"><table class="record-table airtable-grid sel"><colgroup>{colg}</colgroup><thead><tr>{head}</tr></thead>'
            f'<tbody>{body}</tbody><tfoot>{foot}</tfoot></table></div>')
GRID_HTML = ('<section class="ref-comp" data-component="record-grid"><h3>Record grid <code>&lt;RecordTable&gt;</code></h3><p class="def">The CRM lists: every record of an object, editable in place. After Airtable\'s grid.</p>'
  '<ul class="rules"><li>32px rows and header, 14/20 text, 1px line on every cell. Header on the subtle fill, with the field type\'s icon.</li>'
  '<li>Number column: 16px inset plus a 32px slot. The number turns into the checkbox on hover or when picked (row 2).</li>'
  '<li>Name is frozen, with a stronger line after it. Expand and Edit appear in it on hover.</li>'
  '<li>The active cell is a 1px blue box. Columns resize from the header edge, 80 to 640px. A formula column (ƒx) is worked out, never edited.</li>'
  '<li>"+ New ..." in the footer, then totals per number, currency or numeric formula column.</li></ul>'
  '<div class="ref-specimen col">' + _grid() + '</div></section>')
CREDITS_HTML = ('<section class="ref-comp" data-component="credits-card"><h3>Credits card <code>&lt;PlanCard&gt;</code></h3><p class="def">Credits and plan in the sidebar foot.</p>'
  '<ul class="rules"><li>1 card: 1px edge, 12 radius, 8px inside and between parts.</li><li>"N credits" over the plan name opens Billing. Upgrade shows on Starter only.</li>'
  '<li>Collapsed sidebar: the wallet icon only.</li></ul>'
  '<div class="ref-specimen"><div class="side side-dark ref-side-specimen"><div class="credits-card"><button class="credits-card-main">' + icon('wallet') +
  '<span class="credits-card-text"><b class="truncate">83 credits</b><small class="truncate">Starter plan</small></span></button><button class="credits-card-up">Upgrade</button></div></div></div></section>')
def _field(label, inner): return f'<label class="record-view-field"><span>{esc(label)}</span>{inner}</label>'
FORM_HTML = ('<section class="ref-comp" data-component="form-view"><h3>Form view <code>&lt;FormView&gt;</code></h3><p class="def">A view that adds records, beside Table and Board.</p>'
  '<ul class="rules"><li>A centred card up to 720px. Fields come from the view; formulas are never asked.</li><li>The name is required. Submit sits bottom right and stays off until it is filled.</li>'
  '<li>Submit creates the record the same way New does, with an Open link in the toast.</li></ul>'
  '<div class="ref-specimen col"><div class="form-view"><form class="form-view-card"><div class="form-view-head"><h2>New deal</h2><p class="muted">Each answer adds 1 deal to Deals. Fields marked required must be filled.</p></div>'
  + _field('Name (required)', '<input class="input" value="Quillmark, Pilot">') + _field('Amount', '<input class="input" value="45000">') + _field('Close date', '<input class="input" type="date" value="2026-12-15">')
  + '<div class="form-view-foot"><button class="btn primary lg" type="button">Submit</button></div></form>'
  '<aside class="form-view-fields"><div class="row gap8"><b class="grow">Fields on the form</b><button class="link-button" type="button">Edit</button></div><p class="muted small">3 of 8 fields. Formulas are worked out, so they are never asked.</p></aside></div></div></section>')
def img(name, alt):
    p = shots / f'{name}.jpg'
    return f'<img class="ref-shot" alt="{esc(alt)}" src="data:image/jpeg;base64,{base64.b64encode(p.read_bytes()).decode()}">' if p.exists() else ''
states_dir = pathlib.Path(sys.argv[5]) if len(sys.argv) > 5 else None
def png(p, alt):
    return f'<img alt="{esc(alt)}" src="data:image/png;base64,{base64.b64encode(p.read_bytes()).decode()}">' if p.exists() else '<span class="muted">not captured</span>'

# ---------- Icons: every glyph, Regular then Filled ----------
FILL_BY_DEFAULT = ['warn', 'checkCircle', 'verified', 'play', 'pause', 'spark']
icons_html = ''.join(f'<div class="ref-ic"><div class="ref-ic-pair">{icon(n)}{icon(n, "fill")}</div><code>{esc(n)}</code></div>' for n in sorted(ICONS, key=str.lower))

# ---------- State matrix: PNGs from scripts/capture-states.mjs ----------
STATE_DEF = {'rest': 'Nothing on it.', 'hover': 'Pointer over it.', 'active': 'Being pressed (mouse down).', 'focus': 'Typing focus: the darker neutral border.',
             'focus-visible': 'Keyboard focus: the 2px ring.', 'focus-within': 'Its inner input has focus; the box rings.', 'disabled': 'Cannot be used right now.',
             'pressed': 'A toggle button that is on (aria-pressed).', 'selected': 'The chosen option (aria-selected, .on).', 'current': 'The page you are on (aria-current).',
             'open': 'Its menu is open (aria-expanded).', 'error': 'Value is invalid (aria-invalid).', 'checked': 'Ticked.', 'on': 'Switched on (aria-checked).'}
matrix_html = ''
if states_dir and (states_dir / 'matrix.json').exists():
    for c in json.load(open(states_dir / 'matrix.json')):
        cells = ''.join(f'<figure class="ref-st">{png(states_dir / (c["id"] + "--" + s + ".png"), c["name"] + ", " + s)}<figcaption>{esc(s)}</figcaption></figure>' for s in c['states'])
        matrix_html += f'<h3>{esc(c["name"])}</h3><div class="ref-st-row">{cells}</div>'
    used = sorted({s for c in json.load(open(states_dir / 'matrix.json')) for s in c['states']}, key=list(STATE_DEF).index)
    state_defs = ''.join(f'<tr><td><code>{s}</code></td><td>{esc(STATE_DEF[s])}</td></tr>' for s in used)
else:
    state_defs = ''
def tok(n): return tokens.get(n, '')
def tok_table(names):
    rows = ''.join(f'<tr><td><code>{n}</code></td><td><code>{esc(tok(n))}</code></td></tr>' for n in names)
    return f'<table class="ref-table"><thead><tr><th>Token</th><th>Value</th></tr></thead><tbody>{rows}</tbody></table>'
def is_colour(v): return bool(re.match(r'^(#|rgba?\(|transparent$)', v.strip()))

# ---------- Colour ----------
ROLE = {'solid': 'Fill, icons and edges that mean something (selected, invalid)', 'text': 'Text on white or the tint; the fill on hover',
        'text-strong': 'Badge text; the fill while pressed', 'bg-subtle': 'Subtle tint: callouts, notices', 'bg': 'Badges, hover and selected on a tint',
        'border': 'Edge of a tinted surface', 'brand': 'Marks with no text: active tab line, live dots, meters'}
# 9 Nov 2026 colour cleanup: 6 roles per status family; Success is Primary; Secondary and Icon use the Neutral tokens.
FAMILIES = [
    ('Text', '--text-', {'default': 'Headings and body text', 'secondary': 'Supporting text and labels', 'muted': 'Captions, placeholders, icons',
      'muted-on-muted': 'Muted text on a selected or muted block', 'disabled': 'Disabled text, quiet icons', 'inverse': 'Text on dark and on every solid fill'}),
    ('Background', '--bg-', {'surface': 'The page, cards, panels, menus, modals', 'subtle': 'Fields, quiet blocks, hover on rows and ghost buttons',
      'selected': 'Selected, pressed, disabled, a muted block', 'inverse': 'Dark fills: toasts, tooltips, dark buttons'}),
    ('Border', '--border-', {'default': 'Dividers, field and card borders', 'hover': 'Border on hover, disabled icons', 'strong': 'Fields that must be found: checkbox, toggle',
      'focus': 'Keyboard focus ring'}),
    ('Primary (green, brand and success)', '--primary-', ROLE), ('Danger', '--danger-', ROLE), ('Warning', '--warning-', ROLE), ('Info', '--info-', ROLE),
    ('Sidebar (dark)', '--side-', {'bg': 'Sidebar background', 'bg-hover': 'Row hover, the current row, lines, the search field', 'text': 'Nav labels',
      'text-muted': 'Section labels, quiet text', 'icon': 'Nav icons', 'veil': 'Soft white wash on dark', 'veil-strong': 'Stronger white wash',
      'line-strong': 'Strong line on dark', 'info-bg': 'Status chip: running', 'warn': 'Status word: needs you', 'warn-bg': 'Status chip: needs you', 'success': 'Positive note on dark'}),
]
# Only the source tokens (src/tokens.js, via tokens.generated.css) and the described extras: old names the dark sidebar still re-points
# are aliases, not part of the system (9 Nov 2026).
SOURCE = set(re.findall(r'^\s*(--[\w-]+):', (ROOT / 'src' / 'styles' / 'tokens.generated.css').read_text(), re.M))
def colour_rows(prefix, desc):
    rows = []
    for n in sorted(k for k in tokens if k.startswith(prefix) and is_colour(tokens[k]) and (k in SOURCE or k[len(prefix):] in desc)):
        role = n[len(prefix):]
        d = desc.get(role) or ROLE.get(role, '')
        rows.append(f'<tr><td><span class="ref-swatch" style="background:var({n})"></span></td><td><code>{n}</code></td><td><code>{esc(tokens[n])}</code></td><td>{esc(d)}</td></tr>')
    return rows
colour_html = ''
for title, prefix, desc in FAMILIES:
    rows = colour_rows(prefix, desc)
    if rows: colour_html += f'<h3>{esc(title)}</h3><table class="ref-table ref-c"><thead><tr><th></th><th>Token</th><th>Value</th><th>Use it for</th></tr></thead><tbody>{"".join(rows)}</tbody></table>'
EXTRA = {'--scrim': 'Behind modals, drawers and search', '--glass': 'Frosted bar over content (drop zones, save bars)', '--ink-a08': 'Soft ink shade in shadows and edges',
         '--white': 'Pure white, never re-pointed', '--brand-linkedin': 'LinkedIn mark', '--mascot-outbound': 'Outbound agent mascot',
         '--face-skin-deep': 'Default avatar, dark', '--avatar-b': 'Default avatar, light'}
rows = [f'<tr><td><span class="ref-swatch" style="background:var({n})"></span></td><td><code>{n}</code></td><td><code>{esc(tok(n))}</code></td><td>{esc(d)}</td></tr>' for n, d in EXTRA.items() if tok(n)]
tints = sorted(k for k in tokens if k.startswith('--tint-'))
rows += [f'<tr><td><span class="ref-swatch" style="background:var({n})"></span></td><td><code>{n}</code></td><td><code>{tok(n)}</code></td><td>Face tile of the agent {n[7:].title()}: identity, 1 per agent</td></tr>' for n in tints]
colour_html += f'<h3>Overlays, brand and identity</h3><table class="ref-table ref-c"><thead><tr><th></th><th>Token</th><th>Value</th><th>Use it for</th></tr></thead><tbody>{"".join(rows)}</tbody></table>'
RAMPS = ['--gray-', '--green-', '--red-', '--amber-', '--blue-']
# The step each family fills with. Green fills with 400, the Peerlist green (10 Nov 2026).
RAMP_MARK = {'--green-400': 'Primary', '--red-500': 'Danger', '--amber-500': 'Warning', '--blue-500': 'Info'}
ramp_html = ''
for r in RAMPS:
    steps = sorted((k for k in tokens if k.startswith(r) and re.fullmatch(r'\d+', k[len(r):])), key=lambda k: int(k[len(r):]))
    if steps: ramp_html += '<div class="ref-ramp"><code>' + r.rstrip('-') + '</code>' + ''.join(f'<div class="ref-ramp-step"><span title="{k}: {tokens[k]}" style="background:var({k})"><small>{k[len(r):]}</small></span><code>{tokens[k]}</code>{"<em>" + RAMP_MARK[k] + "</em>" if k in RAMP_MARK else ""}</div>' for k in steps) + '</div>'

# ---------- Type, space, radius, shadow, z, sizes ----------
# Text styles (10 Nov 2026): every size, line height and weight the guide allows, by name. tests/code-hygiene.test.mjs holds the CSS to it.
STYLES = [  # name, size token, weight token, extra css, use
    ('Title', 'h1', 'semibold', 'letter-spacing:var(--ls-h1)', 'Page titles, big numbers'),
    ('Heading', 'h2', 'semibold', '', 'Section, card and modal titles'),
    ('Lead', 'lead', 'regular', '', 'Lead text, composer text'),
    ('Body strong', 'h4', 'semibold', '', 'Buttons, small headings, emphasis in a sentence'),
    ('Label', 'body', 'medium', '', 'Form labels, the name in a row, the active nav row'),
    ('Body', 'body', 'regular', '', 'Body, rows, inputs, descriptions, property values'),
    ('Caption strong', 'caption', 'medium', '', 'Chips, counts, badges'),
    ('Caption', 'caption', 'regular', '', 'Timestamps, helper lines, sub lines'),
    ('Eyebrow', 'overline', 'medium', 'letter-spacing:var(--ls-caps);text-transform:uppercase', 'A short label above a group'),
    ('Tab label', 'caption', 'semibold', 'text-transform:uppercase', 'Line tabs only: the 1 place 12 takes 600'),
    ('Code', 'body', 'regular', 'font-family:var(--font-mono)', 'Code blocks, keys, formulas'),
    ('Code small', 'caption', 'regular', 'font-family:var(--font-mono)', 'Token names, inline code'),
]
def _style_row(name, s, w, extra, use):
    more = ''.join(f' <code>{t}</code>' for t in re.findall(r'--[\w-]+', extra))
    return (f'<tr><td><span style="font-size:var(--fs-{s});line-height:var(--lh-{s});font-weight:var(--fw-{w}){";" + extra if extra else ""}">Close more deals</span></td><td>{name}</td>'
            f'<td>{tok("--fs-" + s).replace("px", "")}/{tok("--lh-" + s).replace("px", "")}</td><td>{tok("--fw-" + w)}</td><td><code>--fs-{s}</code> <code>--lh-{s}</code> <code>--fw-{w}</code>{more}</td><td>{use}</td></tr>')
styles_html = ''.join(_style_row(*r) for r in STYLES)
TYPE = [('display', 'Big numbers'), ('h1', 'Page titles'), ('h2', 'Section titles'), ('h3', 'Card and modal titles'), ('h4', 'Small headings'), ('lead', 'Lead text, composer text'),
        ('body', 'Body, rows, labels, buttons, inputs, nav'), ('small', 'Secondary lines'), ('caption', 'Captions, badges, helper lines'), ('overline', 'Eyebrows')]
type_html = ''.join(f'<tr><td><code>--fs-{n}</code> {tok("--fs-"+n)}</td><td><code>--lh-{n}</code> {tok("--lh-"+n)}</td><td>{d}</td></tr>' for n, d in TYPE if tok('--fs-' + n))
weights = ''.join(f'<span class="ref-chipline" style="font-weight:var({k})"><code>{k}</code> {tok(k)}</span>' for k in ['--fw-regular', '--fw-medium', '--fw-semibold'] if tok(k))
type_section = f'''<h2 id="type">Type</h2>
<p class="def">Plus Jakarta Sans. 4 sizes, 3 weights, {len(STYLES)} text styles. A size always comes with its line height. Text that fits none of these styles is a bug.</p>
<ul class="rules"><li>Every rule names its size, line height, weight, family and tracking by token. No raw values, no inline styles.</li><li>12 takes 400 or 500. 14 takes 400, 500 or 600. 16 takes 400 or 600. 20 takes 600.</li><li>Outside the scale: initials in avatars, logo tiles, icon glyphs.</li><li>Checked by <code>tests/code-hygiene.test.mjs</code> in the CSS and by <code>tests/system.test.mjs</code> on every screen.</li></ul>
<h3>Text styles</h3>
<table class="ref-table ref-type"><thead><tr><th>Sample</th><th>Style</th><th>Size / line</th><th>Weight</th><th>Tokens</th><th>Use</th></tr></thead><tbody>{styles_html}</tbody></table>
<h3>Size and line height tokens</h3><p class="def">Named by role. Several roles share 1 size, so a role can move without touching the others.</p>
<table class="ref-table"><thead><tr><th>Size</th><th>Line height</th><th>Use</th></tr></thead><tbody>{type_html}</tbody></table>
<h3>Weights</h3><div class="ref-gap">{weights}</div>
<h3>Family and tracking</h3>
{tok_table(['--font', '--font-mono', '--ls-h1', '--ls-display', '--ls-caps'])}
'''
spaces = sorted((k for k in tokens if re.fullmatch(r'--s-\d+', k)), key=lambda k: int(k[4:]))
space_html = ''.join(f'<div class="ref-space"><code>{k}</code><span style="width:var({k})"></span><small>{tok(k)}</small></div>' for k in spaces)
radii = sorted((k for k in tokens if re.fullmatch(r'--radius-(\d+|pill)', k)), key=lambda k: 9999 if k.endswith('pill') else int(k.split('-')[-1]))
radius_html = ''.join(f'<div class="ref-radius"><span style="border-radius:var({k})"></span><code>{k}</code><small>{tok(k)}</small></div>' for k in radii)
SHADOWS = [('--shadow-0', 'Flat'), ('--shadow-btn-1', 'Default button'), ('--shadow-btn-2', 'Primary and secondary button, button hover'), ('--shadow-1', 'Resting card'), ('--shadow-2', 'Raised card, hover'), ('--shadow-3', 'Menu, popover'), ('--shadow-4', 'Modal, drawer'), ('--shadow-pop', 'Popups'), ('--shadow-focus', 'Focus halo')]
shadow_html = ''.join(f'<div class="ref-shadow"><span style="box-shadow:var({k})"></span><code>{k}</code><small>{d}</small></div>' for k, d in SHADOWS if tok(k))
zs = sorted((k for k in tokens if re.fullmatch(r'--z-\d+', k)), key=lambda k: int(tok(k) or 0))
z_html = ' '.join(f'<span class="ref-chipline"><code>{k}</code> {tok(k)}</span>' for k in zs)
SIZES = [('--ds-h', 'Every control and hit area: buttons, fields, tabs, dropdowns'), ('--ds-h-lg', 'Large controls'), ('--bar-h', 'Header line of the page, sidebar and chat (56 + 1px line)'),
         ('--icon-sm', 'Icons inside controls and beside text'), ('--icon-md', 'Same as small (kept for older rules)'), ('--icon-lg', 'Sidebar nav icons, lead icons of rows and cards'),
         ('--icon-xl', 'Empty states, feature tiles'), ('--w-read', 'Reading column: Today, chats, prompts'), ('--ds-read', 'Wide reading pages: a meeting, a skill'),
         ('--w-wide', 'Wide content: skill library'), ('--ds-form', 'Form column')]
size_html = ''.join(f'<tr><td><code>{k}</code></td><td>{tok(k)}</td><td>{d}</td></tr>' for k, d in SIZES if tok(k))

# ---------- Page ----------
today = datetime.date.today().strftime('%-d %b %Y')
C = lambda s: s  # readability
SPEC = {"rules": ["Tokens only. No raw values in rules, no inline styles. Enforced by tests/system.test.mjs.", "4px grid. Heights 24, 32, 40, 48, 56. Icons 16, 20, 24.", "1 green primary per view. Space separates; max 3 lines per screen outside data tables.", "Field focus: --field-focus-border, never green. Keyboard focus on buttons and links: 2px --border-focus.", "Counts read \"• 3\", never \"(3)\"."], "components": [{"id": "button", "name": "Button", "component": "", "use": "The main action, or a quiet one beside it.", "rules": ["32 tall, 12 radius, 14/600, 16 side padding.", "Primary: Peerlist green fill (--primary-solid), an edge 1 step darker (--green-500), white text. Hover darkens the edge and lifts the shadow. 1 per view.", "Secondary: dark fill, white text. The second action beside a primary.", "Default: white, 1px line. Ghost in toolbars. Danger red, in a confirm only.", "Soft shadow: --shadow-btn-1 on default, --shadow-btn-2 on primary, secondary and on hover. None when pressed, disabled or ghost.", "Crowded header: quiet buttons go icon-only."], "tokens": ["--btn-h", "--btn-px", "--btn-fw", "--btn-shadow", "--btn-shadow-hover", "--shadow-btn-1", "--shadow-btn-2"]}, {"id": "icon-button", "name": "Icon button", "component": "", "use": "An action shown as an icon.", "rules": ["32 × 32, 16px icon.", "aria-label and tooltip, always."], "tokens": []}, {"id": "tabs", "name": "Tabs", "component": "<Tabs>", "use": "Switches sections of a page.", "rules": ["Line by default: 12/600 capitals, 24 apart, green text, 1px underline on the rule.", "Count \"• 3\"; 0 shows none. 1 row; overflow scrolls.", "variant=\"pill\" only for a small switch, like a code language."], "tokens": ["--tab-line-gap", "--tab-line-h", "--tab-line-fs", "--tab-line-text", "--tab-line-text-on", "--tab-line-underline", "--tab-line-underline-w", "--tab-line-rule"]}, {"id": "segmented", "name": "Segmented control", "component": "", "use": "Switches a view or filter: Table or Board.", "rules": ["2 to 4 options, 32 tall.", "Not for page sections: use Tabs."], "tokens": []}, {"id": "section-label", "name": "Section label", "component": "<SectionLabel>", "use": "Starts a section: icon, name, count, hairline.", "rules": ["Replaces boxed or underlined headings.", "Its line is exempt from the 3-line rule."], "tokens": []}, {"id": "settings-section", "name": "Settings section", "component": "<SettingsSection>", "use": "Every block on a settings page.", "rules": ["Header: title, 1 line why, its own action. Body: fields.", "<SectionSave>: plain until changed, then green with Discard.", "tone=\"danger\": last on the page, outline button.", "Required: red * after the label. IDs: <CopyField>."], "tokens": []}, {"id": "field", "name": "Field", "component": "", "use": "Typing a value.", "rules": ["32 tall, 8 radius, 14px.", "With an icon: 1 box, bare input inside.", "Label above, helper below. Placeholder: a real example."], "tokens": []}, {"id": "dropdown", "name": "Dropdown", "component": "<Select>", "use": "Picking 1 value.", "rules": ["The app menu, never the OS one.", "Placeholder is never a pickable row.", "In a cell: opens at once, a pick saves, Escape cancels."], "tokens": []}, {"id": "checkbox", "name": "Checkbox and toggle", "component": "", "use": "Checkbox: pick items. Toggle: a setting that applies at once.", "rules": ["Checkbox 16px with the Fluent tick, on every screen.", "A row that acts as a checkbox: .check-box inside.", "Options in a row: .check-group, 24 apart."], "tokens": ["--check-size", "--check-radius", "--check-border", "--check-on-bg", "--check-mark"]}, {"id": "chip", "name": "Chips and status", "component": "", "use": "Labels a value: stage, source, health.", "rules": ["Status uses its family tint.", "Counts: 12px on a 20px pill."], "tokens": []}, {"id": "record-grid", "name": "Record grid", "component": "<RecordTable>", "use": "The CRM lists, editable in place.", "rules": ["32px rows, 1px line on every cell, type icon in the header.", "Number turns into the checkbox; Name frozen.", "Columns resize; formulas never edited."], "tokens": []}, {"id": "credits-card", "name": "Credits card", "component": "<PlanCard>", "use": "Credits and plan in the sidebar foot.", "rules": ["1 card, 1px edge, 8px inside.", "Upgrade on Starter only."], "tokens": []}, {"id": "form-view", "name": "Form view", "component": "<FormView>", "use": "A view that adds records.", "rules": ["Fields from the view; formulas never asked.", "Submit creates like New."], "tokens": []}, {"id": "pill", "name": "Pills", "component": "", "use": "Picks several values from a long list: tools, skills, tags.", "rules": ["32 tall, pill radius, 14/500. Brands get their logo.", "Picked: x removes. Suggested: green + adds.", "Limit on the right: Up to 10."], "tokens": []}, {"id": "org-tree", "name": "Org tree", "component": "<OrgTree>", "use": "People at a company, or a person's role.", "rules": ["Green: live (open deal, current role). Live first.", "The legend says what green means."], "tokens": ["--tree-line", "--tree-line-on", "--tree-line-w", "--tree-indent", "--tree-elbow-r"]}, {"id": "filter-sheet", "name": "Filter sheet", "component": "<FilterSheet>", "use": "Filters a record list.", "rules": ["Pick-1 fields: checkbox groups, \"is any of\".", "Nothing applies until Apply. Cancel keeps the list."], "tokens": []}, {"id": "table-empty", "name": "Empty table", "component": "<TableEmpty>", "use": "A table with no rows.", "rules": ["Header stays. 1 line why, 1 line what next.", "Filtered: \"No deals match.\" Else: \"No deals yet.\""], "tokens": []}, {"id": "card", "name": "Card and empty state", "component": "", "use": "A card holds 1 thing. An empty state says what will appear.", "rules": ["Card: 1px line, 12 radius, 16 padding, no inner lines.", "Empty: 24px icon, 1 line, 1 action."], "tokens": []}, {"id": "page-skeleton", "name": "Loading skeleton", "component": "PageSkeleton", "use": "The outline of a page while it loads.", "rules": ["A title bar, then 3 blocks: a 40 circle, a darker name bar, 4 bars at 75%, 33%, 100%, 83%.", "Bars 8 tall, pill radius, Neutral 200. Name and title bars Neutral 300.", "Pulse to half opacity, 2s loop. Still under reduced motion.", "A move to another section by click or key holds it for 400ms. Redirects, pasted links and Back skip the hold."], "tokens": ["--gray-200", "--gray-300", "--radius-pill", "--w-read"]}, {"id": "route-progress", "name": "Route bar", "component": "RouteProgress", "use": "Says a page change is under way.", "rules": ["2px, brand green, fixed to the top of the window.", "Trickles to 80%, then fills and fades in 250ms.", "Runs on a page change that follows a click or key press. Hidden under reduced motion.", "No glow."], "tokens": ["--primary-brand", "--line-2", "--z-1000"]}, {"id": "menu", "name": "Menu", "component": "<Menu>", "use": "Actions or choices from a trigger.", "rules": ["--shadow-3, 32px items.", "Pick-1: a tick column. Escape returns focus."], "tokens": []}, {"id": "modal", "name": "Modal", "component": "<Modal>", "use": "A task that needs focus.", "rules": ["Widths 440, 520, 640.", "Primary last, on the right.", "Destructive: say what happens, in numbers."], "tokens": []}, {"id": "toast", "name": "Toast", "component": "", "use": "Confirms what happened.", "rules": ["1 line, bottom centre.", "With Undo: 5 seconds. Else 2."], "tokens": []}], "states": {"email_draft": ["saved", "pending", "sent", "skipped"], "crm_update": ["pending", "applied", "skipped"]}}
SPEC['tokens'] = tokens
spec_json = json.dumps(SPEC, ensure_ascii=False).replace('</', '<\\/')
page = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Raya design system</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Work+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>{css}</style>
<style>
/* Reference page chrome only. Every specimen below uses the app's own classes and the CSS above. */
html, body {{ height: auto !important; overflow: auto !important; background: var(--bg-canvas) }}
body {{ margin: 0; font-family: var(--font); color: var(--text-default) }}
.ref {{ max-width: 1120px; margin: 0 auto; padding: 48px 40px 96px }}
.ref-nav {{ position: sticky; top: 0; z-index: 50; background: var(--bg-surface); border-bottom: 1px solid var(--border-default) }}
.ref-nav div {{ max-width: 1120px; margin: 0 auto; padding: 12px 40px; display: flex; gap: 16px; flex-wrap: wrap; font-size: var(--fs-body); line-height: var(--lh-body) }}
.ref-nav a {{ color: var(--text-secondary); text-decoration: none }} .ref-nav a:hover {{ color: var(--text-default) }}
.ref h1 {{ font-size: var(--fs-h1); line-height: var(--lh-h1); font-weight: var(--fw-semibold); margin: 0 0 8px }} .ref > p.lead {{ color: var(--text-secondary); max-width: 720px; margin: 0 0 40px; font-size: var(--fs-lead); line-height: var(--lh-lead) }}
.ref h2 {{ font-size: var(--fs-h1); line-height: var(--lh-h1); margin: 64px 0 8px; padding-top: 16px }} .ref h3 {{ font-size: var(--fs-lead); line-height: var(--lh-lead); margin: 32px 0 12px }}
.ref p.def {{ color: var(--text-secondary); max-width: 760px; font-size: var(--fs-body); line-height: var(--lh-body); margin: 0 0 16px }}
.ref ul.rules {{ margin: 0 0 16px; padding-left: 20px; color: var(--text-secondary); font-size: var(--fs-body); line-height: var(--lh-body); max-width: 760px }} .ref ul.rules li {{ margin: 4px 0 }}
.ref code {{ font-family: var(--font-mono); font-size: var(--fs-caption); line-height: var(--lh-caption); color: var(--text-default) }}
.ref-table {{ width: 100%; border-collapse: collapse; font-size: var(--fs-body); line-height: var(--lh-body); background: var(--bg-surface); border-radius: 12px; overflow: hidden; box-shadow: 0 0 0 1px var(--border-default) }}
.ref-table th {{ text-align: left; font-weight: var(--fw-semibold); color: var(--text-secondary); background: var(--bg-subtle); padding: 8px 12px }}
.ref-type th, .ref-type td:nth-child(-n+4) {{ white-space: nowrap }} .ref-c {{ table-layout: fixed }} .ref-c th:first-child {{ width: 56px }} .ref-c th:nth-child(2) {{ width: 34% }} .ref-c th:nth-child(3) {{ width: 22% }}
.ref-table td {{ overflow-wrap: anywhere; padding: 8px 12px; border-top: 1px solid var(--border-default); vertical-align: middle }}
.ref-swatch {{ display: inline-block; width: 32px; height: 24px; border-radius: 6px; box-shadow: inset 0 0 0 1px rgba(13,16,20,.12) }}
.ref-ramp {{ display: grid; grid-template-columns: 140px repeat(11, 1fr); gap: 4px; align-items: stretch; margin: 4px 0 }}
.ref-ramp span {{ height: 40px; border-radius: 6px; display: flex; align-items: flex-end; padding: 4px; box-shadow: inset 0 0 0 1px rgba(13,16,20,.08) }}
.ref-ramp-step {{ display: flex; flex-direction: column; gap: 4px; min-width: 0 }} .ref-ramp-step code {{ color: var(--text-secondary) }} .ref-ramp-step em {{ font-style: normal; font-size: var(--fs-caption); line-height: var(--lh-caption); font-weight: var(--fw-medium); color: var(--text-default) }}
.ref-ramp {{ align-items: start; margin: 12px 0 }}
.ref-ramp small {{ font-size: var(--fs-caption); line-height: var(--lh-caption); background: rgba(255,255,255,.85); border-radius: 4px; padding: 0 4px }}
.ref-specimen {{ background: var(--bg-surface); border-radius: 12px; box-shadow: 0 0 0 1px var(--border-default); padding: 24px; display: flex; flex-wrap: wrap; gap: 16px; align-items: center; margin: 0 0 12px }}
.ref-specimen.col {{ flex-direction: column; align-items: stretch }} .ref-specimen.dark {{ background: var(--side-bg) }}
.ref-specimen .menu, .ref-specimen .modal, .ref-specimen .toast {{ position: static !important; transform: none !important; opacity: 1 !important; visibility: visible !important; pointer-events: auto }}
.ref-specimen .menu {{ width: 240px; max-height: none }} .ref-specimen .toast {{ display: inline-flex }}
.ref-space {{ display: grid; grid-template-columns: 80px 1fr 60px; align-items: center; gap: 12px; margin: 4px 0 }} .ref-space span {{ height: 16px; background: var(--primary-bg, #b7f5c3); border-radius: 4px; display: block }}
.ref-grid {{ display: flex; flex-wrap: wrap; gap: 16px }}
.ref-radius, .ref-shadow {{ display: flex; flex-direction: column; gap: 4px; align-items: flex-start; width: 120px; font-size: var(--fs-caption); line-height: var(--lh-caption) }}
.ref-radius span {{ width: 72px; height: 48px; background: var(--bg-subtle); border: 1px solid var(--border-default); display: block }}
.ref-shadow span {{ width: 96px; height: 56px; background: var(--bg-surface); border-radius: 12px; display: block; margin-bottom: 8px }}
.ref-chipline {{ display: inline-flex; gap: 6px; align-items: center; padding: 4px 8px; margin: 4px; background: var(--bg-surface); border-radius: 8px; box-shadow: 0 0 0 1px var(--border-default); font-size: var(--fs-body); line-height: var(--lh-body) }}
.ref-shot {{ width: 100%; border-radius: 12px; box-shadow: 0 0 0 1px var(--border-default), var(--shadow-2); display: block; margin: 0 0 12px }}
.ref-two {{ display: grid; grid-template-columns: 260px 1fr; gap: 24px; align-items: start }}
.ref-layout {{ position: relative; background: var(--bg-surface); border-radius: 12px; box-shadow: 0 0 0 1px var(--border-default); padding: 0 40px; height: 160px; display: grid; grid-template-columns: repeat(12, 1fr); gap: 16px; margin: 0 0 12px }}
.ref-layout span {{ background: rgba(5,166,77,.10); border-left: 1px dashed rgba(5,166,77,.5); border-right: 1px dashed rgba(5,166,77,.5) }}
.ref-layout::before, .ref-layout::after {{ content: '40 margin'; position: absolute; top: 0; bottom: 0; width: 40px; background: rgba(26,102,240,.08); font-size: var(--fs-caption); line-height: var(--lh-caption); writing-mode: vertical-rl; display: flex; align-items: center; justify-content: center; color: var(--info-text) }}
.ref-layout::before {{ left: 0 }} .ref-layout::after {{ right: 0 }}
.ref-rows {{ background: var(--bg-surface); border-radius: 12px; box-shadow: 0 0 0 1px var(--border-default); overflow: hidden; font-size: var(--fs-body); line-height: var(--lh-body) }}
.ref-rows div {{ display: flex; align-items: center; justify-content: space-between; padding: 0 16px; border-top: 1px dashed var(--border-default) }} .ref-rows div:first-child {{ border-top: 0 }}
.ref-rows b {{ font-weight: var(--fw-medium) }} .ref-rows small {{ color: var(--text-muted) }}
.ref-icons {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 8px }}
.ref-ic {{ background: var(--bg-surface); border-radius: 8px; box-shadow: 0 0 0 1px var(--border-default); padding: 12px 8px 8px; display: flex; flex-direction: column; align-items: center; gap: 8px }}
.ref-ic-pair {{ display: flex; gap: 16px; color: var(--icon-default) }} .ref-ic-pair .icon-glyph {{ width: 20px; height: 20px }}
.ref-ic code {{ font-size: var(--fs-caption); line-height: var(--lh-caption); color: var(--text-secondary) }}
.ref-sizes .icon-glyph {{ color: var(--icon-default); width: var(--sz) !important; height: var(--sz) !important }}
.ref-st-row {{ display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 8px }}
.ref-st {{ margin: 0; background: var(--bg-surface); border-radius: 8px; box-shadow: 0 0 0 1px var(--border-default); overflow: hidden }}
.ref-st img {{ display: block; height: 64px; width: auto }} .ref-st figcaption {{ font-size: var(--fs-caption); line-height: var(--lh-caption); color: var(--text-secondary); padding: 4px 8px; border-top: 1px solid var(--border-default) }}
.ref-store {{ table-layout: fixed }} .ref-store th:nth-child(1) {{ width: 26% }} .ref-store th:nth-child(2) {{ width: 24% }} .ref-store th:nth-child(3) {{ width: 20% }} .ref-store code {{ overflow-wrap: normal; word-break: keep-all }}
.ref .ref-specimen .set-block-title, .ref .ref-specimen .section-label-title {{ margin: 0; padding: 0; font-size: inherit }} .ref .ref-specimen .set-block-title {{ font-size: var(--fs-lead); line-height: var(--lh-lead) }}
.ref-rows .r57 {{ height: 57px }} .ref-rows .r49 {{ height: 49px }} .ref-rows .r48 {{ height: 48px }} .ref-rows .r40 {{ height: 40px }} .ref-rows .r56 {{ height: 56px }} .ref-rows .r32 {{ height: 32px }}
.ref-sizes .sz16 {{ --sz: 16px }} .ref-sizes .sz20 {{ --sz: 20px }} .ref-sizes .sz24 {{ --sz: 24px }} .ref-gap {{ margin-top: 12px }} .ref-w320 {{ width: 320px }}
.ref .form-view-head h2 {{ margin: 0 0 4px; padding: 0; border: 0; font-size: var(--fs-lead); line-height: var(--lh-lead) }}
.ref-side-specimen {{ width: 240px; padding: 8px; background: var(--side-bg); border-radius: 12px }}
.ref-comp {{ margin: 0 0 32px }} .ref-comp h3 code {{ font-size: var(--fs-caption); line-height: var(--lh-caption); color: var(--text-secondary); font-weight: var(--fw-regular); margin-left: 4px }} .ref-comp .ref-table {{ margin-top: 12px }}
.ref-flow {{ display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: var(--fs-body); line-height: var(--lh-body); margin: 0 0 12px }}
.ref-flow span.n {{ background: var(--bg-surface); box-shadow: 0 0 0 1px var(--border-default); border-radius: 999px; padding: 4px 12px }} .ref-flow span.a {{ color: var(--text-muted) }}
@media (max-width: 800px) {{ .ref {{ padding: 32px 16px 64px }} .ref-two {{ grid-template-columns: 1fr }} .ref-ramp {{ grid-template-columns: 90px repeat(11, 1fr) }} }}
</style></head>
<body><nav class="ref-nav"><div><b>Raya design system</b>
<a href="#colour">Colour</a><a href="#type">Type</a><a href="#space">Spacing</a><a href="#layout">Rows and columns</a><a href="#radius">Radius</a><a href="#shadow">Shadows</a>
<a href="#lines">Divider lines</a><a href="#icons">Icons</a><a href="#states">States</a><a href="#components">Components</a><a href="#overlays">Menus, modals, toasts</a><a href="#shell">Product shell</a><a href="#sidebar">Sidebar</a><a href="#data">App state</a></div></nav>
<main class="ref">
<h1>Raya design system</h1>
<p class="lead">Every token and component in the app, from the real CSS. {len(tokens)} tokens. Built {today}. Rebuild: <code>scripts/build-design-reference.py</code>. For LLMs: JSON in <code>#design-spec</code>.</p>
<ul class="rules"><li>Tokens only. No raw values in rules, no inline styles. Enforced by tests/system.test.mjs.</li><li>4px grid. Heights 24, 32, 40, 48, 56. Icons 16, 20, 24.</li><li>1 green primary per view. Space separates; max 3 lines per screen outside data tables.</li><li>Field focus: --field-focus-border, never green. Keyboard focus on buttons and links: 2px --border-focus.</li><li>Counts read "• 3", never "(3)".</li></ul>

<h2 id="colour">Colour</h2>
<p class="def">Pick by role: text, background, border. Add a family (primary, danger, warning, info) only when colour means something. 6 roles per family; success is primary. Primary green is the Peerlist green: every green fill (buttons, toggles, checkboxes, radios, send) uses <code>--primary-solid</code>, <code>#05A64D</code>, with <code>--green-500</code> on hover. Green text uses <code>--primary-text</code>.</p>
{colour_html}
<h3>Ramps</h3><p class="def">Raw steps 50 to 900, 1 scale per hue. Tokens use them. A rule uses a step only for a colour that must not follow the dark sidebar. The named step is the one its family fills with: green 400 is the primary green.</p>{ramp_html}

{type_section}
<h2 id="space">Spacing</h2>
<p class="def"><code>--s-N</code> = N × 4px. In a component 4 to 8. Between items 12 to 16. Between sections 24 to 40.</p>
{space_html}

<h2 id="layout">Rows and columns</h2>
<p class="def">Sidebar 240, page on 12 columns, chat 400. Narrow windows shrink columns, never margins.</p>
<div class="ref-layout">{''.join('<span></span>' for _ in range(12))}</div>
<table class="ref-table"><thead><tr><th>Columns</th><th>Value</th><th>Rule</th></tr></thead><tbody>
<tr><td>Page margin</td><td><code>--ds-margin</code> {tok('--ds-margin')}</td><td>Titles, tabs, toolbars, card grids and the first table column start on it. 16px at 900px wide and below.</td></tr>
<tr><td>Gutter</td><td><code>--ds-gutter</code> {tok('--ds-gutter')}</td><td>Between columns, cards and tiles, across and down.</td></tr>
<tr><td>Grid</td><td>12 columns</td><td>Skill cards span 4 (6 under 1100px, 12 under 700px). Tiles span 4, wide tiles 8.</td></tr>
<tr><td>Table inset</td><td><code>--ds-table-x</code> {tok('--ds-table-x')}</td><td>List tables run edge to edge; checkbox column 16 in, so the Name column lands on the margin.</td></tr>
<tr><td>Sidebar</td><td>240px</td><td>Fixed; collapses to an icon strip.</td></tr>
<tr><td>Chat panel</td><td>400px</td><td>Right of the page. Under 1500px wide, pages with 2 or 3 columns take their narrow form; under 900px the panel covers the page.</td></tr>
<tr><td>Reading column</td><td><code>--w-read</code> {tok('--w-read')}</td><td>Today, chats, prompt pages. Centred.</td></tr>
<tr><td>Wide reading</td><td><code>--ds-read</code> {tok('--ds-read')}</td><td>A meeting, a skill. Settings column 672px.</td></tr>
<tr><td>Modal widths</td><td>440, 520, 640</td><td>Small, medium, large.</td></tr></tbody></table>
<h3>Rows</h3>
<div class="ref-rows">
<div class="r57"><b>Page header</b><small>56 + 1 line. Aligns sidebar, page, chat.</small></div>
<div class="r49"><b>Object tabs</b><small>48 + 1 line.</small></div>
<div class="r48"><b>Views, Filter</b><small>48 each.</small></div>
<div class="r40"><b>Table row</b><small>40.</small></div>
<div class="r56"><b>Settings row</b><small>56.</small></div>
<div class="r32"><b>Control, nav row, menu item</b><small>32.</small></div></div>

<h2 id="radius">Radius</h2>
<p class="def">2 only: 12 for every box, pill for chips, toggles, avatars and dots. Checkbox 4px, the 1 exception.</p>
<div class="ref-grid">{radius_html}</div>

<h2 id="shadow">Shadows and layers</h2>
<p class="def">Cards flat. Buttons <code>--shadow-btn-1</code> and <code>--shadow-btn-2</code>. Menus <code>--shadow-3</code>. Modals <code>--shadow-4</code> over the scrim.</p>
<div class="ref-grid">{shadow_html}</div><h3>Layers</h3><div>{z_html}</div>

<h2 id="icons">Icons</h2>
<p class="def">{len(ICONS)} Fluent icons, 20px grid. Left regular, right filled.</p>
<ul class="rules"><li>16 in controls and tables. 20 in sidebar and headers. 24 in empty states.</li>
<li>Filled only when its control is on. Always filled: {', '.join(f'<code>{n}</code>' for n in FILL_BY_DEFAULT)}.</li>
<li>Icon-only button: aria-label and tooltip. Brands: real logo.</li></ul>
<div class="ref-specimen ref-sizes">{''.join(f'<span class="ref-chipline sz{s}">{icon("opps")}{s}px</span>' for s in (16, 20, 24))}</div>
<div class="ref-icons">{icons_html}</div>

<h2 id="states">States</h2>
<ul class="rules"><li>Hover: fields and cards <code>--border-hover</code>. Buttons and rows <code>--bg-hover</code>.</li>
<li>Field focus, open dropdown: <code>--field-focus-border</code>. No green, no halo.</li>
<li>Keyboard focus on buttons, links, tabs: 2px <code>--border-focus</code>.</li>
<li>Error: pink border plus 1 line with the fix. Disabled: muted, not-allowed.</li></ul>
<div class="ref-specimen"><input class="input" placeholder="Hover, then click"><label class="crm-search">{icon('search')}<input placeholder="Search deals"></label><button class="btn">Hover me</button><button class="btn" disabled>Disabled</button></div>
<h3>State matrix</h3>
<p class="def">Captured from the real CSS (<code>scripts/capture-states.mjs</code>).</p>
<table class="ref-table"><thead><tr><th>State</th><th>Means</th></tr></thead><tbody>{state_defs}</tbody></table>
{matrix_html}

<h2 id="components">Components</h2>
<p class="def">Each: use, rules, live specimen, tokens.</p>
<section class="ref-comp" data-component="button"><h3>Button</h3><p class="def">The main action, or a quiet one beside it.</p><ul class="rules"><li>32 tall, 12 radius, 14/600, 16 side padding. After Peerlist, 10 Nov 2026.</li><li>Primary: Peerlist green fill (<code>--primary-solid</code>), an edge 1 step darker (<code>--green-500</code>), white text. Hover darkens the edge and lifts the shadow. 1 per view.</li><li>Secondary: dark fill, white text. The second action beside a primary.</li><li>Default: white, 1px line. Ghost in toolbars. Danger red, in a confirm only.</li><li>Soft shadow: <code>--shadow-btn-1</code> on default, <code>--shadow-btn-2</code> on primary, secondary and on hover. None when pressed, disabled or ghost.</li><li>Crowded header: quiet buttons go icon-only.</li></ul><div class="ref-specimen"><button class="btn primary">{icon('plus')}New deal</button><button class="btn secondary">Log in</button><button class="btn">{icon('upload')}Import</button><button class="btn ghost">Save view</button><button class="btn danger fill">Delete</button><button class="btn primary" disabled>Disabled</button></div></section>
<section class="ref-comp" data-component="icon-button"><h3>Icon button</h3><p class="def">An action shown as an icon.</p><ul class="rules"><li>32 × 32, 16px icon.</li><li>aria-label and tooltip, always.</li></ul><div class="ref-specimen"><button class="icon-button" aria-label="Filter">{icon('filter')}</button><button class="icon-button" aria-label="More">{icon('dotsH')}</button><button class="icon-button" aria-label="Close">{icon('x')}</button></div></section>
<section class="ref-comp" data-component="tabs"><h3>Tabs <code>&lt;Tabs&gt;</code></h3><p class="def">Switches sections of a page.</p><ul class="rules"><li>Line by default: 12/600 capitals, 24 apart, green text, 1px underline on the rule.</li><li>Count "• 3"; 0 shows none. 1 row; overflow scrolls.</li><li><code>variant="pill"</code> only for a small switch, like a code language.</li></ul><div class="ref-specimen col"><div class="tabs tabs-line" role="tablist"><button class="tab on" role="tab" aria-selected="true">Overview</button><button class="tab" role="tab">Emails<span class="tab-count">3</span></button><button class="tab" role="tab">Meetings<span class="tab-count">1</span></button><button class="tab" role="tab">Tasks</button></div></div>{tok_table(['--tab-line-gap', '--tab-line-h', '--tab-line-fs', '--tab-line-text', '--tab-line-text-on', '--tab-line-underline', '--tab-line-underline-w', '--tab-line-rule'])}</section>
<section class="ref-comp" data-component="segmented"><h3>Segmented control</h3><p class="def">Switches a view or filter: Table or Board.</p><ul class="rules"><li>2 to 4 options, 32 tall.</li><li>Not for page sections: use Tabs.</li></ul><div class="ref-specimen"><div class="seg" role="group"><button class="on" aria-pressed="true">{icon('column')}Table</button><button aria-pressed="false">{icon('pipeline')}Board</button></div></div></section>
<section class="ref-comp" data-component="section-label"><h3>Section label <code>&lt;SectionLabel&gt;</code></h3><p class="def">Starts a section: icon, name, count, hairline.</p><ul class="rules"><li>Replaces boxed or underlined headings.</li><li>Its line is exempt from the 3-line rule.</li></ul><div class="ref-specimen col"><div class="section-label"><h2 class="section-label-title">{icon('people')}People<span class="section-label-count">3</span></h2><span class="section-label-rule"></span></div></div></section>
<section class="ref-comp" data-component="settings-section"><h3>Settings section <code>&lt;SettingsSection&gt;</code></h3><p class="def">Every block on a settings page.</p><ul class="rules"><li>Header: title, 1 line why, its own action. Body: fields.</li><li><code>&lt;SectionSave&gt;</code>: plain until changed, then green with Discard.</li><li><code>tone="danger"</code>: last on the page, outline button.</li><li>Required: red * after the label. IDs: <code>&lt;CopyField&gt;</code>.</li></ul><div class="ref-specimen col">
<section class="set-block"><header class="set-block-head"><div class="set-block-text"><h2 class="set-block-title">Workspace</h2><p class="set-block-why">How your team sees this workspace, and where receipts go.</p></div><div class="set-block-action"><span class="row gap8"><button class="btn sm">Discard</button><button class="btn sm primary">Save</button></span></div></header>
<div class="set-block-body"><div class="set-block-grid"><label class="set-field"><b>Workspace name<span class="set-required">*</span></b><span class="set-input"><input class="input" value="Ben's workspace"></span></label><label class="set-field"><b>Billing email<span class="set-required">*</span></b><span class="set-input"><input class="input" value="ben@raya.ai"></span></label></div>
<div class="set-field copy-field"><b>Your user ID</b><small class="muted">Support asks for this.</small><span class="set-input copy-field-box"><span class="copy-field-value">005RAYA00000001YDA</span><button class="icon-button" aria-label="Copy">{icon('copy')}</button></span></div></div></section>
<section class="set-block head-only"><header class="set-block-head"><div class="set-block-text"><h2 class="set-block-title">Download my data</h2><p class="set-block-why">What Raya remembers about you, as 1 file.</p></div><div class="set-block-action"><button class="btn sm">{icon('download')}Download</button></div></header></section>
<section class="set-block head-only danger"><header class="set-block-head"><div class="set-block-text"><h2 class="set-block-title">Delete account</h2><p class="set-block-why">Removes your account and everything Raya remembers. This cannot be undone.</p></div><div class="set-block-action"><button class="btn sm danger">Delete account</button></div></header></section>
</div></section>
<section class="ref-comp" data-component="field"><h3>Field</h3><p class="def">Typing a value.</p><ul class="rules"><li>32 tall, 8 radius, 14px.</li><li>With an icon: 1 box, bare input inside.</li><li>Label above, helper below. Placeholder: a real example.</li></ul><div class="ref-specimen col"><input class="input" placeholder="Acme Corp"><label class="crm-search">{icon('search')}<input placeholder="Search companies"></label></div></section>
<section class="ref-comp" data-component="dropdown"><h3>Dropdown <code>&lt;Select&gt;</code></h3><p class="def">Picking 1 value.</p><ul class="rules"><li>The app menu, never the OS one.</li><li>Placeholder is never a pickable row.</li><li>In a cell: opens at once, a pick saves, Escape cancels.</li></ul><div class="ref-specimen"><button class="select-button input" aria-haspopup="menu"><span class="select-value is-placeholder">Choose</span>{icon('chev')}</button><button class="select-button" aria-haspopup="menu"><span class="select-preformatted">Group</span><span class="select-value">None</span>{icon('chev')}</button></div></section>
<section class="ref-comp" data-component="checkbox"><h3>Checkbox and toggle</h3><p class="def">Checkbox: pick items. Toggle: a setting that applies at once.</p><ul class="rules"><li>Checkbox 16px with the Fluent tick, on every screen.</li><li>A row that acts as a checkbox: <code>.check-box</code> inside.</li><li>Options in a row: <code>.check-group</code>, 24 apart.</li></ul><div class="ref-specimen"><input type="checkbox"><input type="checkbox" checked><button class="toggle" role="switch" aria-checked="false"><i></i></button><button class="toggle on" role="switch" aria-checked="true"><i></i></button></div>{tok_table(['--check-size', '--check-radius', '--check-border', '--check-on-bg', '--check-mark'])}</section>
<section class="ref-comp" data-component="chip"><h3>Chips and status</h3><p class="def">Labels a value: stage, source, health.</p><ul class="rules"><li>Status uses its family tint.</li><li>Counts: 12px on a 20px pill.</li></ul><div class="ref-specimen"><span class="chip">Negotiation</span><span class="crm-field-pill tone-good">Healthy</span><span class="crm-field-pill tone-bad">At risk</span><span class="status active">Live</span></div></section>
{PILL_HTML}
{GRID_HTML}
{CREDITS_HTML}
{FORM_HTML}
<section class="ref-comp" data-component="org-tree"><h3>Org tree <code>&lt;OrgTree&gt;</code></h3><p class="def">People at a company, or a person's role.</p><ul class="rules"><li>Green: live (open deal, current role). Live first.</li><li>The legend says what green means.</li></ul><div class="ref-specimen col"><div class="org-tree"><div class="org-tree-org"><span class="logo-tile logo-size-24 logo-letter">A</span><span class="truncate">Acme Corp</span></div><ul class="org-tree-list">
<li class="org-tree-item live"><button class="org-tree-title"><b class="truncate">Ron Blankfield</b>{icon('verified','fill')}</button><p class="org-tree-meta"><strong>Chief Revenue Officer</strong> · Champion on Platform expansion</p></li>
<li class="org-tree-item live"><button class="org-tree-title"><b class="truncate">Priya Natarajan</b>{icon('verified','fill')}</button><p class="org-tree-meta"><strong>VP Sales Operations</strong> · Decision Maker on Platform expansion</p></li>
<li class="org-tree-item"><button class="org-tree-title"><b class="truncate">Dan Okafor</b></button><p class="org-tree-meta"><strong>CFO</strong></p></li></ul>
<p class="crm-meta org-tree-key">Green: on an open deal.</p></div></div>
{tok_table(['--tree-line', '--tree-line-on', '--tree-line-w', '--tree-indent', '--tree-elbow-r'])}</section>
<section class="ref-comp" data-component="filter-sheet"><h3>Filter sheet <code>&lt;FilterSheet&gt;</code></h3><p class="def">Filters a record list.</p><ul class="rules"><li>Pick-1 fields: checkbox groups, "is any of".</li><li>Nothing applies until Apply. Cancel keeps the list.</li></ul><div class="ref-specimen"><div class="modal modal-size-medium" role="dialog"><div class="modal-head"><h3>Filter by</h3><button class="icon-button" aria-label="Close">{icon('x')}</button></div><div class="modal-body">
<section class="filter-sheet-group"><div class="section-label"><h4 class="section-label-title">Stage<span class="section-label-count">1</span></h4><span class="section-label-rule"></span></div><div class="filter-sheet-grid"><label class="filter-sheet-option"><input type="checkbox"><span class="crm-field-pill">Discovery</span></label><label class="filter-sheet-option"><input type="checkbox" checked><span class="crm-field-pill">Proposal</span></label><label class="filter-sheet-option"><input type="checkbox"><span class="crm-field-pill">Negotiation</span></label></div></section>
<section class="filter-sheet-group"><div class="section-label"><h4 class="section-label-title">Health</h4><span class="section-label-rule"></span></div><div class="filter-sheet-grid"><label class="filter-sheet-option"><input type="checkbox"><span class="crm-field-pill tone-good">Healthy</span></label><label class="filter-sheet-option"><input type="checkbox"><span class="crm-field-pill">Watch</span></label><label class="filter-sheet-option"><input type="checkbox"><span class="crm-field-pill tone-bad">At risk</span></label></div></section>
</div><div class="modal-foot"><div class="filter-sheet-foot"><button class="btn lg">Cancel</button><button class="btn primary lg">Apply filters</button></div></div></div></div></section>
<section class="ref-comp" data-component="table-empty"><h3>Empty table <code>&lt;TableEmpty&gt;</code></h3><p class="def">A table with no rows.</p><ul class="rules"><li>Header stays. 1 line why, 1 line what next.</li><li>Filtered: "No deals match." Else: "No deals yet."</li></ul><div class="ref-specimen col"><table class="ref-table"><thead><tr><th>Name</th><th>Company</th><th>Stage</th><th>Amount</th></tr></thead><tbody><tr class="table-empty-row"><td colspan="4"><div class="table-empty"><span class="table-empty-icon">{icon('filter')}</span><p class="table-empty-title">No deals match.</p><p class="table-empty-body">Remove a filter or clear the search to see more.</p></div></td></tr></tbody></table></div></section>
<section class="ref-comp" data-component="card"><h3>Card and empty state</h3><p class="def">A card holds 1 thing. An empty state says what will appear.</p><ul class="rules"><li>Card: 1px line, 12 radius, 16 padding, no inner lines.</li><li>Empty: 24px icon, 1 line, 1 action.</li></ul><div class="ref-specimen"><div class="card ref-w320"><b>Acme Corp, Platform expansion</b><p class="muted small">Negotiation · $420,000</p></div><div class="empty">{icon('calendar')}<h3>No meetings today</h3><p class="muted">Meetings with your accounts show here.</p></div></div></section>
<section class="ref-comp" data-component="page-skeleton"><h3>Loading skeleton <code>&lt;PageSkeleton&gt;</code></h3><p class="def">The outline of a page while it loads. After Peerlist, 10 Nov 2026.</p><ul class="rules"><li>A title bar, then 3 blocks: a 40 circle, a darker name bar, 4 bars at 75%, 33%, 100%, 83%.</li><li>Bars 8 tall, pill radius, Neutral 200. Name and title bars Neutral 300.</li><li>Pulse to half opacity, 2s loop. Still under reduced motion.</li><li>Moving to another section by click or key holds it for 400ms. Redirects, pasted links and Back skip the hold.</li><li>A first code load fades it in after 200ms, so a fast load never flashes it.</li></ul><div class="ref-specimen col"><div class="page-skeleton is-instant" style="width: 100%"><div class="page-skeleton-hero"><span class="sk sk-title"></span><span class="grow"></span><span class="sk sk-btn"></span></div><div class="page-skeleton-blocks"><div class="page-skeleton-block"><span class="sk sk-avatar"></span><div class="page-skeleton-lines"><span class="sk sk-name"></span><span class="sk sk-line"></span><span class="sk sk-line"></span><span class="sk sk-line"></span><span class="sk sk-line"></span></div></div><div class="page-skeleton-block"><span class="sk sk-avatar"></span><div class="page-skeleton-lines"><span class="sk sk-name"></span><span class="sk sk-line"></span><span class="sk sk-line"></span><span class="sk sk-line"></span><span class="sk sk-line"></span></div></div><div class="page-skeleton-block"><span class="sk sk-avatar"></span><div class="page-skeleton-lines"><span class="sk sk-name"></span><span class="sk sk-line"></span><span class="sk sk-line"></span><span class="sk sk-line"></span><span class="sk sk-line"></span></div></div></div></div></div></section>
<section class="ref-comp" data-component="route-progress"><h3>Route bar <code>&lt;RouteProgress&gt;</code></h3><p class="def">Says a page change is under way. After Peerlist, 10 Nov 2026.</p><ul class="rules"><li>2px, brand green, fixed to the top of the window, above everything.</li><li>Trickles to 80% while the route loads, then fills and fades in 250ms.</li><li>Runs on a page change that follows a click or key press. Hidden under reduced motion.</li><li>No glow. Shadows are for popovers and modals.</li></ul><div class="ref-specimen col"><div style="position: relative; transform: translateZ(0); width: 100%; height: var(--s-4)"><div class="route-progress"><span class="route-progress-bar"></span></div></div><p class="muted small">Shown at 80%.</p></div></section>

<h2 id="overlays">Menus, modals, toasts</h2>
<section class="ref-comp" data-component="menu"><h3>Menu <code>&lt;Menu&gt;</code></h3><p class="def">Actions or choices from a trigger.</p><ul class="rules"><li><code>--shadow-3</code>, 32px items.</li><li>Pick-1: a tick column. Escape returns focus.</li></ul><div class="ref-specimen"><div class="menu" role="menu"><button class="menu-item on" role="menuitemradio" aria-checked="true"><span class="menu-check">{icon('check')}</span><span class="grow">None</span></button><button class="menu-item" role="menuitemradio"><span class="menu-check"></span><span class="grow">Company</span></button><button class="menu-item" role="menuitemradio"><span class="menu-check"></span><span class="grow">Stage</span></button></div></div></section>
<section class="ref-comp" data-component="modal"><h3>Modal <code>&lt;Modal&gt;</code></h3><p class="def">A task that needs focus.</p><ul class="rules"><li>Widths 440, 520, 640.</li><li>Primary last, on the right.</li><li>Destructive: say what happens, in numbers.</li></ul><div class="ref-specimen"><div class="modal modal-size-small" role="dialog"><div class="modal-head"><h3>Delete Renewal risk</h3><button class="icon-button" aria-label="Close">{icon('x')}</button></div><div class="modal-body"><p class="muted">Agents stop using this skill. Past runs stay in Activity. This cannot be undone.</p></div><div class="modal-foot"><span class="grow"></span><button class="btn">Back</button><button class="btn danger fill">Delete skill</button></div></div></div></section>
<section class="ref-comp" data-component="toast"><h3>Toast</h3><p class="def">Confirms what happened.</p><ul class="rules"><li>1 line, bottom centre.</li><li>With Undo: 5 seconds. Else 2.</li></ul><div class="ref-specimen"><div class="toast show act" role="status">Task done.<button class="toast-button">Undo</button></div></div></section>

<h2 id="shell">Product shell</h2>
<p class="def">Sidebar 240, page, chat 400. Header lines meet at 57.</p>
{img('shell-chat', 'Pipeline with the chat panel open')}
{img('list', 'Record list: header, object tabs, views, Filter, table')}
<h3>Record page</h3>
<p class="def">Title, line tabs, main column, Properties panel.</p>
{img('record', 'Company record')}
<h3>Settings</h3>
<p class="def">Settings sidebar, section name, line tabs, settings sections.</p>
{img('settings', 'Settings')}

<h2 id="sidebar">Sidebar</h2>
<div class="ref-two"><div>{img('sidebar', 'The dark sidebar')}</div><div>
<ul class="rules"><li><code>--side-*</code> tokens.</li><li>Rows 32, icons 20, labels 14.</li><li>Collapsed: 56px icon strip.</li><li>G then a letter: go to a page. ?: shortcuts.</li></ul></div></div>

<h2 id="data">App state</h2>
<p class="def">Where state lives and what survives a reload.</p>
<table class="ref-table ref-store"><thead><tr><th>Store</th><th>Holds</th><th>Saved under</th><th>How screens read it</th></tr></thead><tbody>
<tr><td>Main store, <code>src/store.jsx</code></td><td>Records, drafts, review items, agents, runs, chats, threads, connections, billing, the signed-in user, UI flags like the open chat</td><td><code>raya_state_v1</code>, 1 blob</td><td><code>useStore()</code>: a React context over 1 <code>useReducer</code> with 118 actions. Every change is a dispatched action, never a direct write.</td></tr>
<tr><td>Skills, <code>src/data/skills.js</code></td><td>Skills and their edits</td><td><code>raya.skills.v1</code></td><td rowspan="4">Small external stores read with <code>useSyncExternalStore</code>, so a page re-renders only when its own slice changes.</td></tr>
<tr><td>Automations, <code>src/data/automations.js</code></td><td>Automation flows</td><td><code>raya.automations.v1</code></td></tr>
<tr><td>CRM views, <code>src/data/crmViews.js</code></td><td>Saved views, columns, filters, local record edits</td><td><code>raya.crm.local.v1</code></td></tr>
<tr><td>Meetings, <code>src/data/meetings.js</code></td><td>Recording choice per meeting</td><td><code>raya_meet_record</code></td></tr>
<tr><td>CRM settings, <code>src/data/crmSettings.js</code></td><td>The 4 CRM settings pages</td><td>Not saved</td><td>Lives in the module, so it survives moving between settings pages in 1 session; a reload resets it.</td></tr>
</tbody></table>
<h3>Remembered per browser</h3>
<table class="ref-table"><thead><tr><th>Key</th><th>Remembers</th></tr></thead><tbody>
<tr><td><code>raya_side_mini</code></td><td>Sidebar collapsed to the icon strip</td></tr>
<tr><td><code>raya_recents_folded</code></td><td>Recents section folded</td></tr>
<tr><td><code>raya_notif_seen</code></td><td>Which notifications you have seen (the count badge)</td></tr>
<tr><td><code>raya_journey_view</code></td><td>Journeys shown as board or list</td></tr>
<tr><td><code>raya_rp_props</code></td><td>Properties panel open or collapsed on record pages</td></tr>
<tr><td><code>raya.imports.v1</code></td><td>Import history</td></tr></tbody></table>
<ul class="rules"><li>Storage blocked: defaults, never a crash.</li><li>Not saved: runs in flight, the Connect sheet, a reply being typed.</li><li>No secrets in state.</li></ul>
<h3>Draft to done</h3>
<p class="def">Agents propose, you approve. Autopilot skips approval.</p>
<div class="ref-flow"><b>Email</b><span class="n">saved</span><span class="a">→</span><span class="n">pending</span><span class="a">→</span><span class="n">sent</span><span class="a">or</span><span class="n">skipped</span></div>
<div class="ref-flow"><b>CRM update</b><span class="n">pending</span><span class="a">→</span><span class="n">applied</span><span class="a">or</span><span class="n">skipped</span></div>
<script type="application/json" id="design-spec">{spec_json}</script>
</main></body></html>'''
# No inline styles in the reference either: each specimen's style="" (now a var(--token)) becomes a class in 1 stylesheet.
_rules = {}
def _cls(m):
    css = m.group(1)
    k = _rules.setdefault(css, f'rs{len(_rules)}')
    return f' data-rs="{k}"'
_main = page.index('<main')
page = page[:_main] + re.sub(r' style="([^"]*)"', _cls, page[_main:])
page = page.replace('</head>', '<style>' + ''.join(f'[data-rs="{k}"] {{ {css} }}' for css, k in _rules.items()) + '</style></head>', 1)
out.write_text(page)
print(f'{out} written: {len(page)//1024} KB, {len(tokens)} tokens')
