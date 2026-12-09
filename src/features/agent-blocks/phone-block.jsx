/* Raya on your phone (client, seventh session; plan H): Slack and Telegram side by side, each with a QR code of its open link and
   "Open on this device". Everything Raya does in chat also works there. The QR is drawn from the code's own modules in currentColor,
   so it follows the theme. Hover or focus enlarges it for an easier scan.

     phone  { type:'phone', channels?:['slack','telegram'] }   (no action: linking is a store change, like the Connectors page) */
import { useMemo } from 'react'
import QRCode from 'qrcode'
import { Logo } from '@/components/ui'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store'
import { CHANNELS, CHANNEL_LINK, channelOf } from '@/account'

export function Qr({ text, label }) {
  const { size, path } = useMemo(() => {
    const m = QRCode.create(text, { errorCorrectionLevel: 'M' }).modules
    let d = ''
    for (let y = 0; y < m.size; y++) for (let x = 0; x < m.size; x++) if (m.get(x, y)) d += `M${x} ${y}h1v1h-1z`
    return { size: m.size, path: d }
  }, [text])
  return <svg data-qr="" viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={label} shapeRendering="crispEdges"><path d={path} fill="currentColor" /></svg>
}

export function PhoneBlock({ b }) {
  const { state, dispatch, notify } = useStore()
  const list = CHANNELS.filter(c => !b.channels || b.channels.includes(c.id))
  return <ul data-block="phone">{list.map(c => {
    const linked = channelOf(state, c.id).linked
    return <li key={c.id} data-phone-channel={c.id}>
      <div data-phone-head=""><Logo name={c.logo} size={20} /><b>{c.label}</b>{linked && <span data-block-tag="success">Linked</span>}</div>
      <button type="button" data-phone-qr="" aria-label={`QR code for Raya on ${c.label}. Scan with your phone camera.`}><Qr text={CHANNEL_LINK[c.id]} label={`QR code for ${c.label}`} /></button>
      <small>Scan with your phone camera</small>
      <Button size="sm" variant={linked ? 'tonal' : 'solid'} theme={linked ? 'neutral' : 'primary'} data-action-kind={linked ? 'neutral' : 'primary'}
        onClick={() => { dispatch({ type: 'channelHi', ch: c.id }); notify?.(`${linked ? 'Opened' : 'Linked'} ${c.label}. Raya said hi there. Messages are simulated.`) }}>
        {linked ? `Open ${c.label}` : 'Open on this device'}</Button>
    </li>
  })}</ul>
}
