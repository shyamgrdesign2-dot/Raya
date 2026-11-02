import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Logo, Modal } from './ui'
import Face from './Face'
import { TEAMMATE, teamPath } from '../teammates'

/* Slack mention (Proposed, 15 Oct 2026, after the Rox tour: mention it in a channel and it starts the work). Prototype only: a mock
   #deals channel. Sending the mention puts the ask and the draft in Deal Manager's chat, where the draft waits for approval. Nothing reaches
   Slack. */
const ASK = '@Raya draft a re-engagement note to Lena at Limon'
const DRAFT = 'Hi Lena, I know the proposal review slipped. Would a 20 minute call next week help, so we can walk through the forecasting case study before your board meeting?'

export function SlackMention({ onClose }) {
  const { dispatch, go } = useStore()
  const [text, setText] = useState(ASK)
  const [step, setStep] = useState('ready')
  const g = TEAMMATE.gagan
  const send = () => {
    if (!text.trim()) return
    setStep('sent')
    setTimeout(() => {
      dispatch({ type: 'teamSay', id: g.id, message: { role: 'user', text: `From Slack, #deals: ${text.replace(/^@Raya\s*/i, '')}` } })
      dispatch({ type: 'teamSay', id: g.id, message: { role: 'agent', demo: true, text: 'Here is the draft for Lena. It waits for your approval.', lines: [DRAFT] } })
      setStep('done')
    }, 1500)
  }
  return (
    <Modal title={<span className="row gap8"><Logo name="Slack" size={20} />#deals <small className="faint">Demo</small></span>} onClose={onClose} size="medium"
      foot={step === 'done' ? <><span className="grow" /><button className="btn primary" onClick={() => { onClose(); go(teamPath(g.id)) }}>Open {g.name}'s chat</button></> : null}>
      <div className="slk">
        <div className="slk-message"><span className="avatar">A</span><span className="grow"><b>Alex Morgan</b> <small className="faint">10:02</small><p>Limon hasn't replied in 3 weeks. Proposal review got cancelled.</p></span></div>
        {step !== 'ready' && <div className="slk-message"><span className="avatar">B</span><span className="grow"><b>Ben</b> <small className="faint">10:04</small><p>{text}</p></span></div>}
        {step === 'sent' && <p className="muted small row gap6"><span className="pulse" />Raya is reading the thread</p>}
        {step === 'done' && <div className="slk-message"><Face teammate={g} size={32} dot={false} /><span className="grow"><b>Raya</b> <small className="faint">10:04</small><p>On it. {g.name} read this thread and drafted a note to Lena. It waits for your approval in Raya.</p></span></div>}
        {step === 'ready' && <div className="row gap8"><input className="input grow" value={text} aria-label="Message #deals" onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /><button className="btn primary" onClick={send}><Icon name="send" />Send</button></div>}
      </div>
    </Modal>
  )
}
