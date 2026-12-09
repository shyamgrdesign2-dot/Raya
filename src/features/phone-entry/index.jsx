/* Raya on your phone, outside the chat (client, seventh session): adoption of Slack and Telegram needs a standing, quiet entry,
   not only the onboarding card. Two surfaces, both gone once any channel is linked (the user has started a chat there) or dismissed:
   - PhoneStrip: the sidebar footer, one line with the channel marks; it opens a QR popover. A rail shows the marks alone.
   - PhoneBanner: a subtle pill at the bottom of an empty home, shown when the sidebar is closed (thread-shell CSS hides it when the
     sidebar is open, where the strip already shows). WhatsApp is listed as coming soon. */
import { Icon } from '@/components/icons'
import { Logo } from '@/components/ui'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useStore } from '@/store'
import { CHANNELS, linkedChannels } from '@/account'
import { PhoneBlock } from '@/features/agent-blocks/phone-block'
import './phone-entry.css'

export const phoneEntryShown = state => !linkedChannels(state).length && !state.phoneEntryHidden

function PhonePopover({ children, side = 'top', align = 'start' }) {
  return <Popover>
    <PopoverTrigger asChild>{children}</PopoverTrigger>
    <PopoverContent side={side} align={align} data-phone-pop="">
      <p data-phone-pop-title=""><b>Raya on your phone</b><small>Everything you do here also works in Slack and Telegram.</small></p>
      <PhoneBlock b={{ type: 'phone' }} />
      <p data-phone-soon=""><Icon name="chat" size="xs" />WhatsApp is coming soon</p>
    </PopoverContent>
  </Popover>
}

const Marks = () => <span data-phone-marks="" aria-hidden="true">{CHANNELS.map(c => <Logo key={c.id} name={c.logo} size={16} />)}</span>

export function PhoneStrip() {
  const { state, dispatch } = useStore()
  if (!phoneEntryShown(state)) return null
  return <div data-phone-strip="">
    <PhonePopover>
      <button type="button" data-phone-strip-open="" aria-label="Raya on your phone: show the Slack and Telegram QR codes" title="Scan to chat in Slack or Telegram">
        <Marks /><span data-phone-strip-text="">Raya on your phone</span>
      </button>
    </PhonePopover>
    <button type="button" data-phone-strip-close="" aria-label="Hide Raya on your phone" onClick={() => dispatch({ type: 'set', key: 'phoneEntryHidden', value: true })}>
      <Icon name="x" size="xs" /></button>
  </div>
}

export function PhoneBanner() {
  const { state, dispatch } = useStore()
  if (!phoneEntryShown(state)) return null
  return <div data-phone-banner="" role="note">
    <Marks /><span>Take Raya with you. Chat in <b>Slack</b> or <b>Telegram</b> from your phone.</span>
    <PhonePopover side="top" align="center"><button type="button" data-phone-banner-go="">Show QR code</button></PhonePopover>
    <button type="button" data-phone-banner-close="" aria-label="Hide" onClick={() => dispatch({ type: 'set', key: 'phoneEntryHidden', value: true })}><Icon name="x" size="xs" /></button>
  </div>
}
