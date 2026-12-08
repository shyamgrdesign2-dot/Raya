import { useId, useMemo, useState } from 'react'
import { flags } from '@/app/flags'
import { WorkspaceCharacter, workspaceCharacterState } from '@/features/agent-characters/workspace-character'
import { STATE_WORDS, faceLabel } from '../teammates'
import { Logo } from './ui'

/* A teammate's face (Proposed), ported from ../mavis/tessy-ai-teammate-humans.html: big head, small bust in a black tee, thin dark
   outline, brown eyes. Original drawings, no real person's likeness. The tile colour carries the teammate; hair, glasses, beard or
   head covering carry who it is at 24px.
   state: 'resting' | 'working' | 'waiting' | 'done' | 'paused' (also 'active', the same as resting). The face shows it (working: eyes
   down; waiting: eyebrows up, leaning in; done: happy; paused: grey, eyes closed) and the presence dot under it says it in colour:
   green active or done, blue pulsing working now, yellow needs you, grey hollow paused. dot={false} hides the dot (a role in Explore
   no one does yet). words: what the tooltip and screen reader say after the name (default: the state's own words).
   The drawing is built as SVG markup from fixed shapes and the teammate's fixed traits, never from user text. */

const OL = 'var(--face-hair-brown)', TEE = 'var(--face-ink)', IRIS = 'var(--face-skin-deep)', PUPIL = 'var(--face-ink)', LIP = 'var(--face-lip)'
const X = (eyes, brows, mouth, o = {}) => ({ eyes, brows, mouth, ...o })
const STATE_FACE = {
  resting: X('open', 'neutral', 'smile'), working: X('narrow', 'focus', 'flat', { dir: 'down-right' }),
  waiting: X('wide', 'up', 'o'), done: X('happy', 'neutral', 'grin', { blush: 1 }), paused: X('closed', 'none', 'flat', { dir: 'center' }),
}
const DV = { 'up-left': [-1, -1], up: [0, -1], 'up-right': [1, -1], left: [-1, 0], center: [0, 0], right: [1, 0], 'down-left': [-1, 1], down: [0, 1], 'down-right': [1, 1] }
const ln = (w = 3) => `stroke="${OL}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`

function blobFill(circles, c) {
  return circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${ln()}/>`).join('') + circles.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r - 1.6}" fill="${c}"/>`).join('')
}
function hairBack(a) {
  const c = a.hc
  switch (a.hair) {
    case 'long': return `<path d="M44 98C40 42 70 32 100 32C130 32 160 42 156 98L158 168C138 176 62 176 42 168Z" fill="${c}" ${ln()}/>`
    case 'ponytail': return `<path d="M136 52C176 44 182 98 164 134C158 112 160 84 140 70Z" fill="${c}" ${ln()}/>`
    case 'bun': return `<circle cx="100" cy="36" r="20" fill="${c}" ${ln()}/>`
    case 'bob': return `<path d="M42 124C38 54 62 36 100 36C138 36 162 54 158 124C158 136 150 142 142 140V104H58V140C50 142 42 136 42 124Z" fill="${c}" ${ln()}/>`
    case 'afro': return `<circle cx="100" cy="82" r="64" fill="${c}" ${ln()}/>`
    case 'hijab': return `<path d="M36 104C34 36 68 22 100 22C132 22 166 36 164 104C166 148 152 168 128 174H72C48 168 34 148 36 104Z" fill="${c}" ${ln()}/>`
    default: return ''
  }
}
function hairFront(a) {
  const c = a.hc
  switch (a.hair) {
    case 'short': return `<path d="M48 94C42 50 68 34 102 34C136 34 158 52 152 94C148 76 140 66 126 62C108 70 84 70 64 72C56 78 50 86 48 94Z" fill="${c}" ${ln()}/>`
    case 'neat': return `<path d="M48 90C46 52 70 38 100 38C130 38 154 52 152 90C142 72 124 64 100 64C76 64 58 72 48 90Z" fill="${c}" ${ln()}/>`
    case 'ponytail': return `<path d="M48 92C44 50 70 36 100 36C130 36 156 50 152 92C146 70 128 60 104 58C80 60 56 70 48 92Z" fill="${c}" ${ln()}/>`
    case 'curly': return blobFill([[54, 74, 15], [62, 55, 17], [80, 42, 18], [100, 38, 19], [120, 42, 18], [138, 55, 17], [146, 74, 15]], c)
    case 'afro': return blobFill([[60, 62, 16], [78, 50, 16], [100, 46, 17], [122, 50, 16], [140, 62, 16]], c)
    case 'long': return `<path d="M48 106C44 46 70 36 100 36C130 36 156 46 152 106C148 78 132 60 104 54L100 60L96 54C68 60 52 78 48 106Z" fill="${c}" ${ln()}/>`
    case 'bun': return `<path d="M48 90C48 52 72 40 100 40C128 40 152 52 152 90C142 72 124 62 100 62C76 62 58 72 48 90Z" fill="${c}" ${ln()}/>`
    case 'bob': return `<path d="M46 90C44 50 68 36 100 36C132 36 156 50 154 90C140 80 120 76 100 76C80 76 60 80 46 90Z" fill="${c}" ${ln()}/>`
    case 'bald': return `<path d="M48 100C48 90 51 84 55 81L58 102Z" fill="${c}"/><path d="M152 100C152 90 149 84 145 81L142 102Z" fill="${c}"/>`
    case 'turban': return `<path d="M44 90C40 40 70 26 100 26C130 26 160 40 156 90C146 74 128 64 100 64C72 64 54 74 44 90Z" fill="${c}" ${ln()}/>`
    default: return ''
  }
}
function beard(a) {
  if (!a.beard) return ''
  const c = a.bc || (a.hair === 'turban' ? 'var(--face-ink)' : a.hc)
  const full = 'M50 106C50 152 76 170 100 170C124 170 150 152 150 106C144 128 130 138 116 136C110 132 90 132 84 136C70 138 56 128 50 106Z'
  const short = 'M54 112C56 148 78 162 100 162C122 162 144 148 146 112C138 132 124 140 114 138C106 134 94 134 86 138C76 140 62 132 54 112Z'
  const mo = `<path d="M84 121C92 115 108 115 116 121C108 125 92 125 84 121Z" fill="${c}"/>`
  if (a.beard === 'stubble') return `<path d="${short}" fill="${c}" opacity=".3"/>`
  return `<path d="${a.beard === 'full' ? full : short}" fill="${c}"/>${mo}<ellipse cx="100" cy="129" rx="11" ry="6" fill="${a.skin}"/>`
}
function eye(x, y, k, ix = 0, iy = 0) {
  const irisAt = r => `<circle cx="${x + ix}" cy="${y + iy + 1}" r="${r}" fill="${IRIS}"/><circle cx="${x + ix}" cy="${y + iy + 1}" r="${r * 0.52}" fill="${PUPIL}"/><circle cx="${x + ix + 2.4}" cy="${y + iy - 2}" r="${r * 0.34}" fill="var(--white)"/><circle cx="${x + ix - 2}" cy="${y + iy + 3.4}" r="1" fill="var(--white)"/>`
  switch (k) {
    case 'open': return `<ellipse cx="${x}" cy="${y}" rx="11" ry="12" fill="var(--white)" ${ln(2.2)}/>${irisAt(7.6)}`
    case 'wide': return `<ellipse cx="${x}" cy="${y}" rx="12.5" ry="14" fill="var(--white)" ${ln(2.2)}/>${irisAt(8.2)}`
    case 'narrow': return `<ellipse cx="${x}" cy="${y + 1}" rx="11" ry="7" fill="var(--white)" ${ln(2.2)}/><circle cx="${x + ix}" cy="${y + 1 + iy * 0.4}" r="5.6" fill="${IRIS}"/><circle cx="${x + ix}" cy="${y + 1 + iy * 0.4}" r="2.4" fill="${PUPIL}"/>`
    case 'half': return `<path d="M${x - 11} ${y - 1}A11 11 0 0 0 ${x + 11} ${y - 1}Z" fill="var(--white)" ${ln(2.2)}/><circle cx="${x}" cy="${y + 3.5}" r="4.2" fill="${IRIS}"/><path d="M${x - 10.5} ${y - 1}H${x + 10.5}" fill="none" ${ln(3)}/>`
    case 'closed': return `<path d="M${x - 9} ${y}Q${x} ${y + 7} ${x + 9} ${y}" fill="none" ${ln(3.2)}/>`
    case 'happy': return `<path d="M${x - 9} ${y + 4}Q${x} ${y - 8} ${x + 9} ${y + 4}" fill="none" ${ln(3.4)}/>`
    case 'star': return `<path d="M${x} ${y - 11}L${x + 3.4} ${y - 3.6}L${x + 11} ${y - 3}L${x + 5.2} ${y + 2.4}L${x + 7} ${y + 10}L${x} ${y + 6}L${x - 7} ${y + 10}L${x - 5.2} ${y + 2.4}L${x - 11} ${y - 3}L${x - 3.4} ${y - 3.6}Z" fill="var(--face-cf7c531)" ${ln(1.6)}/>`
    default: return ''
  }
}
function brows(a, k) {
  if (k === 'none') return ''
  const c = a.hc === 'var(--face-grey)' ? 'var(--gray-500)' : (['bald', 'turban', 'hijab'].includes(a.hair) ? OL : a.hc)
  const by = 80, L = 79, R = 121
  const seg = (x, t) => t === 'up' ? `M${x - 8} ${by - 5}Q${x} ${by - 9} ${x + 8} ${by - 5}` : `M${x - 8} ${by}Q${x} ${by - 3} ${x + 8} ${by}`
  let d = ''
  if (k === 'neutral' || k === 'up') d = seg(L, k) + seg(R, k)
  if (k === 'focus') d = `M${L - 8} ${by - 3}L${L + 7} ${by + 2}M${R + 8} ${by - 3}L${R - 7} ${by + 2}`
  if (k === 'worried') d = `M${L - 8} ${by + 2}L${L + 7} ${by - 4}M${R + 8} ${by + 2}L${R - 7} ${by - 4}`
  if (k === 'one') d = seg(L, 'up') + seg(R, 'neutral')
  return `<path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`
}
function mouth(k) {
  switch (k) {
    case 'smile': return `<path d="M91 127Q100 134 109 127" fill="none" ${ln(2.6)}/>`
    case 'small': return `<path d="M95 128Q100 131 105 128" fill="none" ${ln(2.6)}/>`
    case 'grin': return `<path d="M88 124Q100 143 112 124Z" fill="${LIP}" ${ln(2.2)}/><path d="M91 125.5Q100 128 109 125.5" fill="none" stroke="var(--white)" stroke-width="3" stroke-linecap="round"/><path d="M95 135Q100 131 105 135Q100 138 95 135Z" fill="var(--red-400)"/>`
    case 'flat': return `<path d="M94 129H106" fill="none" ${ln(2.6)}/>`
    case 'o': return `<ellipse cx="100" cy="130" rx="4" ry="5" fill="${LIP}" ${ln(1.8)}/>`
    case 'smirk': return `<path d="M93 129Q102 133 109 125" fill="none" ${ln(2.6)}/>`
    default: return ''
  }
}

// The inner SVG markup. cid: a clip-path id unique on the page.
function faceMarkup(a, state = 'resting', cid = 'fc', face) {
  const f = { ...(STATE_FACE[state] || STATE_FACE.resting), ...(face || {}) }
  const [dx, dy] = DV[f.dir || 'center']
  const tilt = state === 'waiting' && !face ? -5 : 0
  const hijab = a.hair === 'hijab'
  const earL = dx > 0 ? '' : `<ellipse cx="49" cy="104" rx="10" ry="12" fill="${a.skin}" ${ln()}/><path d="M47 99Q52 104 48 110" fill="none" ${ln(2)}/>`
  const earR = dx < 0 ? '' : `<ellipse cx="151" cy="104" rx="10" ry="12" fill="${a.skin}" ${ln()}/><path d="M153 99Q148 104 152 110" fill="none" ${ln(2)}/>`
  const HP = hijab ? '<ellipse cx="100" cy="100" rx="43" ry="49"/>' : '<path d="M48 96C48 60 72 40 100 40C128 40 152 60 152 96C152 136 130 154 100 154C70 154 48 136 48 96Z"/>'
  const head = (hijab ? '' : earL + earR) + HP.replace('/>', ` fill="${a.skin}" ${ln()}/>`)
  const ix = dx * 3, iy = dy * 2.5
  const eyes = f.eyes === 'wink' ? eye(79, 100, 'open', ix, iy) + eye(121, 100, 'happy') : eye(79, 100, f.eyes, ix, iy) + eye(121, 100, f.eyes, ix, iy)
  const glasses = a.glasses ? `<g fill="var(--white)" fill-opacity=".08" stroke="var(--face-ink)" stroke-width="4.5" stroke-linejoin="round"><rect x="61" y="85" width="36" height="29" rx="8"/><rect x="103" y="85" width="36" height="29" rx="8"/></g><path d="M97 97Q100 94 103 97M61 95H50M139 95H150" fill="none" stroke="var(--face-ink)" stroke-width="4.5" stroke-linecap="round"/>` : ''
  const blush = `<g fill="var(--face-blush)" opacity="${f.blush > 1 ? 0.55 : f.blush ? 0.38 : 0.22}"><ellipse cx="66" cy="118" rx="8" ry="5"/><ellipse cx="134" cy="118" rx="8" ry="5"/></g>`
  const nose = `<path d="M97 113Q100 116 103 113" fill="none" ${ln(2.2)}/>`
  return `<path d="M42 202C44 178 64 164 84 162H116C136 164 156 178 158 202Z" fill="${TEE}" ${ln()}/>`
    + `<path d="M88 138H112V160Q100 168 88 160Z" fill="${a.skin}" ${ln(2.6)}/>`
    + `<g transform="translate(${dx * 2} ${dy * 2}) rotate(${dx * 3 + tilt} 100 150)">${hairBack(a)}${head}`
    + `<g transform="translate(${dx * 3} ${dy * 1.5})">${hairFront(a)}</g>`
    + `<clipPath id="${cid}">${HP}</clipPath><g clip-path="url(#${cid})"><g transform="translate(${dx * 5} ${dy * 4})">${beard(a)}${blush}${nose}${mouth(f.mouth)}</g></g>`
    + `<g transform="translate(${dx * 6} ${dy * 4})">${eyes}${glasses}${brows(a, f.brows)}</g></g>`
}

// Sizes with a class in styles/teammate-faces.css (the face and its dot).
const FACE_SIZES = [16, 18, 20, 24, 28, 32, 40, 48, 56, 64, 96]
// The dot's colour class per state. 'active' and 'resting' read the same.
const dotOf = state => state === 'working' ? 'working' : state === 'waiting' ? 'waiting' : state === 'paused' ? 'paused' : 'active'

/* Gravatar (22 Oct 2026): every teammate shows the Gravatar for <id>@raya.ai, SHA-256 hashed below. No account sits behind these
   addresses, so Gravatar serves its generated default (GRAVATAR_STYLE). The drawn faces above stay for a switch back (FACE_MODE). */
const FACE_MODE = 'gravatar' // 'gravatar' | 'drawn'
const GRAVATAR_STYLE = 'identicon' // Gravatar defaults: identicon, retro, robohash, wavatar, monsterid, mp
const GRAVATAR = {
  gagan: 'e5e0d4d94a560475a1b02b9493404678f7f2a7293d9ba34be58d5cabe6113599', neel: '7415e09fa93bb3dfcb852b41a29d3defda1e82a4ec06bd48eb29b432dd557ce7',
  tara: 'f574c9f350c74a2e5f06d1e0fdc6b1a22df62f67767b84e7c36ccd2162be13b2', sachin: 'ac30ca2aece717781ad2147364fceea69a0ac06e90b7cde858a63ecc662a3021',
  vad: 'de04f7cd11ef7e02fb1402e44ec8bfdb52a5e13a7830bff0d112774678310801', isha: '60bc4b52bb59d515aa2529aa9996c3a9ca561f38a85b6a7ac971784d06b66f0f',
  kabir: '089873590c6034baa0504acccc140618e0d0d9ee2796d6e66d3bc973202bb8bb', meera: 'ce0c52d186a3fae2f3b530ea4aa3b6efb2eef7294a3298b33ca69b8d8d5e09cf',
  arjun: 'ba66fe6daa8e73347b767bc4a2f7f6056b64ddf85f3b02a77ae8767775d7573b', zoya: 'f6951d77c34bb09afacbf550f55b4cf5c54212ac9e389cbeb201d4a32c58f4ff',
  rohan: '526c6e123733488be62cb1affbc466690d16af012baef16b01f8e237d7a39841', naina: '26171f85eaa5d81d80fc3bfb66e22095608e417b7bb26a3b8b66922b61b8788a',
}
const gravatarUrl = (id, size) => GRAVATAR[id] && `https://gravatar.com/avatar/${GRAVATAR[id]}?d=${GRAVATAR_STYLE}&s=${Math.min(512, size * 2)}`

export default function Face(props) {
  if (!props.teammate) return null
  return flags.shell && flags.pages.agents ? <CharacterFace {...props} /> : <LegacyFace {...props} />
}

function CharacterFace({ teammate, size = 32, state = 'resting', dot = true, words, title = true, className = '' }) {
  const stateKey = state === 'active' ? 'resting' : state
  const label = faceLabel(teammate, words ?? (dot ? STATE_WORDS[stateKey] : null))
  const dimension = FACE_SIZES.includes(size) ? size : 32
  return (
    <span className={`face face-size-${dimension}${className ? ' ' + className : ''}`} role="img" aria-label={label}
      title={title ? label : undefined}>
      <WorkspaceCharacter id={teammate.id} state={workspaceCharacterState(stateKey)} size={dimension} />
      {dot && <i className={'face-dot ' + dotOf(stateKey)} aria-hidden="true" />}
    </span>
  )
}

function LegacyFace({ teammate: t, size = 32, state = 'resting', dot = true, words, title = true, className = '' }) {
  const raw = useId(), cid = 'fc' + raw.replace(/[^a-zA-Z0-9]/g, '')
  const s = state === 'active' ? 'resting' : state
  const candidate = t && FACE_MODE === 'gravatar' ? gravatarUrl(t.id, size) : null
  const [failedSource, setFailedSource] = useState(null)
  const src = candidate === failedSource ? null : candidate
  const markup = useMemo(() => t && !src ? faceMarkup(t, s, cid) : '', [t?.id, s, cid, src])
  if (!t) return null
  const label = faceLabel(t, words ?? (dot ? STATE_WORDS[s] : null))
  return (
    <span className={'face face-size-' + (FACE_SIZES.includes(size) ? size : 32) + (s === 'paused' ? ' is-paused' : '') + (className ? ' ' + className : '')} role="img" aria-label={label} title={title ? label : undefined}
>
      <span className={'face-tile teammate-tint-' + t.id}>
        {src ? <img src={src} alt="" width={size} height={size} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailedSource(src)} />
          : <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: markup }} />}
      </span>
      {dot && <i className={'face-dot ' + dotOf(s)} aria-hidden="true" />}
    </span>
  )
}

/* A dot on its own, for a job (a row in a list, a pill) or a connector logo. state: a Face state, or 'connected' | 'attention'.
   The words go to the tooltip and the screen reader, so colour is never the only signal. */
export function StateDot({ state, words, className = '' }) {
  const cls = state === 'connected' ? 'active' : state === 'attention' ? 'waiting' : dotOf(state)
  return <i className={'state-dot ' + cls + (className ? ' ' + className : '')} role="img" aria-label={words} title={words} />
}

// A connector logo with its dot: green connected, yellow ('attention') expired or waiting on admin, none when not connected.
export function LogoDot({ name, size = 24, state, words }) {
  return <span className="logo-dot"><Logo name={name} size={size} />{state && <StateDot state={state} words={words} />}</span>
}

/* Stacked faces (Proposed, team threads): up to max faces overlapping, each with its own presence dot, then '+N'. mates: [{ t, state, words }].
   label: what the group reads to a screen reader ('Renewals Manager, Deal Manager and Outbound Prospector'). */
export function FaceStack({ mates, size = 24, max = 3, dot = true, label }) {
  const shown = mates.slice(0, max), more = mates.length - shown.length
  return (
    <span className={'face-stack s' + size} role="group" aria-label={label}>
      {shown.map(m => <Face key={m.t.id} teammate={m.t} size={size} state={m.state || 'resting'} words={m.words} dot={dot} />)}
      {more > 0 && <span className="face-more" aria-hidden="true">+{more}</span>}
    </span>
  )
}
