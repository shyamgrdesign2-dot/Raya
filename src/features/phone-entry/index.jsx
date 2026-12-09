/* Raya on your phone, outside the chat (client, seventh session): adoption of Slack and Telegram needs a standing, quiet entry,
   not only the onboarding card. Two surfaces, both gone once any channel is linked (the user has started a chat there) or dismissed:
   - PhoneStrip: above the sidebar footer, a card with both QR codes until folded, then one line that opens a QR popover.
   - PhoneBanner: a subtle pill at the bottom of an empty home, shown when the sidebar is closed (thread-shell CSS hides it when the
     sidebar is open, where the strip already shows). WhatsApp is listed as coming soon. */
import { WorkspaceCharacter } from '@/features/agent-characters/workspace-character'
import { Icon } from '@/components/icons'
import { Logo } from '@/components/ui'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useStore } from '@/store'
import { CHANNELS, CHANNEL_LINK, linkedChannels } from '@/account'
import { PhoneBlock, Qr } from '@/features/agent-blocks/phone-block'
import './phone-entry.css'

export const phoneEntryShown = state => !linkedChannels(state).length && !state.phoneEntryHidden

function PhonePopover({ children, side = 'top', align = 'start' }) {
  return <Popover>
    <PopoverTrigger asChild>{children}</PopoverTrigger>
    <PopoverContent side={side} align={align} data-phone-pop="">
      {/* Seventh session (client): Raya herself greets, and the reason to scan reads big and centred. */}
      <header data-phone-pop-title=""><WorkspaceCharacter size={40} animated /><b>Raya on your phone</b>
        <span>Everything you do here, you can do from <strong>Slack</strong> or <strong>Telegram</strong>: ask, get briefs, approve changes. Scan with your phone camera to start.</span></header>
      <PhoneBlock b={{ type: 'phone' }} />
      <p data-phone-soon=""><Logo name="WhatsApp" size={20} /><span data-phone-soon-text=""><b>WhatsApp</b></span><span data-block-tag="neutral">Coming soon</span></p>
    </PopoverContent>
  </Popover>
}

const Marks = () => <span data-phone-marks="" aria-hidden="true">{CHANNELS.map(c => <Logo key={c.id} name={c.logo} size={16} />)}</span>

// Sidebar entry (client, seventh session): a card with both QR codes until the user folds it, then one line. No close. Once a
// channel is linked it stays as quick links (client: "an option for quick opening instead of removing it"): a linked channel opens
// on a click, one still to link shows its QR. Folding is kept (state.phoneEntryFolded).
export function PhoneStrip() {
  const { state, dispatch, notify } = useStore()
  const linked = linkedChannels(state)
  const fold = value => dispatch({ type: 'set', key: 'phoneEntryFolded', value })
  if (linked.length) return <div data-phone-strip="" data-folded="" data-linked="">
    <span data-phone-strip-text="">Open Raya in</span>
    <span data-phone-quick="">{CHANNELS.map(c => linked.includes(c.id)
      ? <button key={c.id} type="button" aria-label={`Open Raya in ${c.label}`} title={`Open in ${c.label}`}
          onClick={() => { dispatch({ type: 'channelHi', ch: c.id }); notify?.(`Opened ${c.label}. Messages are simulated.`) }}><Logo name={c.logo} size={16} /></button>
      : <PhonePopover key={c.id}><button type="button" data-unlinked="" aria-label={`Link ${c.label}: show its QR code`} title={`Link ${c.label}`}><Logo name={c.logo} size={16} /></button></PhonePopover>)}</span>
  </div>
  if (state.phoneEntryFolded) return <div data-phone-strip="" data-folded="">
    <PhonePopover>
      <button type="button" data-phone-strip-open="" aria-label="Raya on your phone: show the Slack and Telegram QR codes" title="Scan to chat in Slack or Telegram">
        <Marks /><span data-phone-strip-text="">Raya on your phone</span>
      </button>
    </PhonePopover>
    <button type="button" data-phone-strip-fold="" aria-label="Expand Raya on your phone" aria-expanded="false" onClick={() => fold(false)}><Icon name="chev" size="xs" /></button>
  </div>
  return <section data-phone-strip="" data-open="" aria-label="Raya on your phone">
    <header>
      <Marks /><b>Raya on your phone</b>
      <button type="button" data-phone-strip-fold="" aria-label="Collapse Raya on your phone" aria-expanded="true" onClick={() => fold(true)}><Icon name="chev" size="xs" /></button>
    </header>
    <p><b>Scan</b> with your <b>phone</b> to use Raya in <b>Slack</b> or <b>Telegram</b>. Everything you do here works there.</p>
    <ul data-phone-mini="">{CHANNELS.map(c => <li key={c.id}>
      <PhonePopover><button type="button" aria-label={`Show the ${c.label} QR code larger`}><Qr text={CHANNEL_LINK[c.id]} label={`QR code for ${c.label}`} logo={c.logo} /></button></PhonePopover>
      <span>{c.label}</span>
    </li>)}</ul>
  </section>
}

export function PhoneBanner() {
  const { state, dispatch } = useStore()
  if (!phoneEntryShown(state)) return null
  return <div data-phone-banner="" role="note">
    <Marks /><span>Use Raya from your phone. Everything you do here works in <b>Slack</b> and <b>Telegram</b>.</span>
    <PhonePopover side="top" align="center"><button type="button" data-phone-banner-go="">Show QR code</button></PhonePopover>
    <button type="button" data-phone-banner-close="" aria-label="Hide" onClick={() => dispatch({ type: 'set', key: 'phoneEntryHidden', value: true })}><Icon name="x" size="xs" /></button>
  </div>
}
