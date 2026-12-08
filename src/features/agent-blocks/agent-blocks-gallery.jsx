import { useState } from 'react'
import { AgentReply } from './agent-blocks'
import { AGENT_BLOCK_EXAMPLES } from './examples'

/* Design system page: every agent reply permutation, drawn from data only. The list grows with every case the PRD names, so the
   picker is a vertical list, not a segmented track. The JSON beside the reply is exactly what an agent emits. */
export function AgentBlocksGallery() {
  const [at, setAt] = useState(AGENT_BLOCK_EXAMPLES[0].id)
  const [last, setLast] = useState('')
  const example = AGENT_BLOCK_EXAMPLES.find(item => item.id === at)
  return <section aria-labelledby="agent-blocks-title" data-agent-blocks-gallery="">
    <h2 id="agent-blocks-title">Agent blocks</h2>
    <div data-agent-blocks-stage="">
      <nav aria-label="Examples" data-agent-blocks-list="">
        {AGENT_BLOCK_EXAMPLES.map(item => <button key={item.id} type="button" aria-current={item.id === at || undefined}
          onClick={() => { setAt(item.id); setLast('') }}>{item.label}</button>)}
      </nav>
      <AgentReply key={at} items={example.items} onAction={(name, context) => setLast(`${name} ${JSON.stringify(context)}`)} />
      <pre aria-label="What the agent emits">{JSON.stringify(example.items, null, 2)}</pre>
    </div>
    <p role="status">{last ? `Action sent: ${last}` : 'Use a control to see the action it sends.'}</p>
  </section>
}
