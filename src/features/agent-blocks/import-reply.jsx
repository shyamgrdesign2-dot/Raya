/* Import from chat (plan C, 9 Dec 2026): Raya's reply to "import my contacts" (or the + menu's Import a list) is an import card.
   Deals become real deals (oppCreate, Undo removes them); people and companies are kept as an import list until those records
   have a store of their own. The result is kept on the chat (chat.imports[messageId]), so a refresh shows the same card. */
import { useStore } from '@/store'
import { STAGES } from '@/data'
import { appFor } from '@/connect'
import { AgentReply } from './agent-blocks'

const FIELDS = {
  deals: [
    { value: 'account', label: 'Company', match: 'company|account' }, { value: 'name', label: 'Deal name', match: 'deal|name' },
    { value: 'amount', label: 'Amount', match: 'value|amount' }, { value: 'stage', label: 'Stage', match: 'stage' }, { value: 'owner', label: 'Owner', match: 'owner' },
  ],
  people: [
    { value: 'name', label: 'Full name', match: 'name' }, { value: 'email', label: 'Email', match: 'mail' },
    { value: 'company', label: 'Company', match: 'company|account' }, { value: 'title', label: 'Job title', match: 'title|role' },
  ],
  companies: [
    { value: 'name', label: 'Company name', match: 'company|name' }, { value: 'domain', label: 'Website', match: 'site|domain|url' },
    { value: 'industry', label: 'Industry', match: 'industry|sector' }, { value: 'owner', label: 'Owner', match: 'owner' },
  ],
}
const SAMPLES = {
  people: { name: 'contacts.csv', columns: ['Name', 'Email', 'Company', 'Title'], rows: [
    ['Aisha Rahman', 'aisha@northstar.bio', 'Northstar Bio', 'VP Sales'], ['Leo Park', 'leo@limon.io', 'Limon Industries', 'COO'],
    ['Lina Ortiz', 'lina@brightline.health', 'Brightline Health', 'Head of RevOps'], ['Sam Ito', 'sam@helixdata.com', 'Helix Data', 'CRO'],
    ['Maya Chen', 'maya@quill.dev', 'Quill Labs', 'Founder'],
  ] },
  companies: { name: 'accounts.csv', columns: ['Company', 'Website', 'Industry', 'Owner'], rows: [
    ['Northstar Bio', 'northstar.bio', 'Biotech', 'Ben'], ['Limon Industries', 'limon.io', 'Manufacturing', 'Ben'],
    ['Helix Data', 'helixdata.com', 'Software', 'Ben'], ['Quill Labs', 'quill.dev', 'Software', 'Ben'],
  ] },
}

export function ImportReply({ chat, m }) {
  const { state, dispatch, newId, tempId, notify } = useStore()
  const object = m.object || 'deals'
  const done = chat.imports?.[m.id]
  const keep = value => dispatch({ type: 'chatPatch', id: chat.id, patch: { imports: { ...(chat.imports || {}), [m.id]: value } } })
  const onAction = (name, context = {}) => {
    if (context.op === 'later') return notify?.('Import it any time from the + in the chat.')
    if (context.op === 'run') {
      const f = context.file, col = field => f.columns.findIndex(c => context.mapping[c] === field)
      if (object === 'deals') {
        const [nameAt, acctAt, amtAt, stageAt] = ['name', 'account', 'amount', 'stage'].map(col)
        const close = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)
        const ids = f.rows.map(row => {
          const id = tempId ? tempId('Opportunity') : 'opp_' + Math.random().toString(36).slice(2)
          const stage = STAGES.find(x => stageAt >= 0 && new RegExp(x.split(/[\s/]/)[0], 'i').test(row[stageAt])) || STAGES[0]
          dispatch({ type: 'oppCreate', opp: { Id: id, Name: row[nameAt] || row[acctAt] || 'Imported deal', Amount: amtAt >= 0 ? Number(String(row[amtAt]).replace(/[^\d.]/g, '')) || 0 : 0, StageName: stage, CloseDate: close, NextStep: '', imported: true } })
          return id
        })
        return keep({ ids, count: ids.length })
      }
      const id = newId ? newId('imp') : 'imp_' + Date.now()
      dispatch({ type: 'importListAdd', id, object, rows: f.rows, columns: f.columns, mapping: context.mapping })
      return keep({ listId: id, count: f.rows.length })
    }
    if (context.op === 'undo' && done) {
      (done.ids || []).forEach(id => dispatch({ type: 'oppRemove', id }))
      if (done.listId) dispatch({ type: 'importListRemove', id: done.listId })
      return keep(undefined)
    }
  }
  // A connected CRM is offered as a source (read only).
  // The source named in the ask (+ menu > Import a list > From Google Drive) comes first.
  const apps = [m.from, appFor(state, 'crm')].filter((a, i, all) => a && all.indexOf(a) === i)
  const card = { type: 'card', icon: object === 'people' ? 'people' : object === 'companies' ? 'building' : 'deal', title: `Import ${object}`, sub: object === 'deals' ? 'They join your Deals.' : `Kept as an import list of ${object}.`,
    blocks: [{ type: 'import', object, apps, existing: (state.opps || []).map(o => String(o.Name || '').toLowerCase()), fields: FIELDS[object], ...(SAMPLES[object] ? { sampleFile: SAMPLES[object] } : {}),
      ...(done ? { result: { created: done.count, merged: 0, skipped: 0 } } : {}), action: { name: 'import' } }] }
  return <AgentReply items={[card]} onAction={onAction} />
}
