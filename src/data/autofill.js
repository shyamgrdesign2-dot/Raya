/* RFP and security questionnaire autofill (Proposed, 18 Oct 2026, after Rox Autofill, 82KLSJ1IlEQ @ 0:28 board, 0:37 knowledge table,
   0:57 'Index for Autofill', 1:31 column mapping, 2:14 review workspace, 2:28 comments, 2:47 Approved toggle).
   Knowledge: data.js DOCS (the documents Raya already answers from in chat) plus 2 documents written for this prototype.
   A document is used only once it is indexed for autofill (state.autofill.index[docId]).
   Confidence is derived from the evidence, never a made-up percentage: the share of the question's terms the best indexed page holds.
   High: the page holds every term (it answers word for word). Medium: it holds at least half. Low: no page does, and Raya leaves the
   answer empty instead of guessing. A human edit marks the answer 'Written by you'. */
import { DOCS, USERS, CURRENT_USER_ID } from '../data'

const KB_EXTRA = [
  { id: 'doc_0000000000RAYAKB0000000001', name: 'Raya product overview', kind: 'doc', app: 'Google Docs', pages: [
    { n: 1, title: 'Approvals', keys: ['approval', 'approve'], text: 'Agents draft emails and CRM updates. Nothing sends or writes without your approval.' },
    { n: 2, title: 'Connectors', keys: ['connector', 'integration', 'crm'], text: 'Raya connects to your CRM, email and calendar. Write-back sends writable CRM fields only.' },
  ] },
  { id: 'doc_0000000000RAYAKB0000000002', name: 'Data processing terms', kind: 'pdf', app: 'Google Drive', pages: [
    { n: 1, title: 'Retention', keys: ['retention', 'keep'], text: 'We keep customer data while the contract is active. After the contract ends, we delete it within 30 days.' },
  ] },
]
export const CATEGORY = { [DOCS[0].id]: 'Infosec', [DOCS[1].id]: 'Sales plan', [KB_EXTRA[0].id]: 'Product document', [KB_EXTRA[1].id]: 'Legal' }
export const KNOWLEDGE = [...DOCS, ...KB_EXTRA]
// The sample docs plus the docs you added in Knowledge base (knowledge.js, state.kb.docs). Defined here too, so autofill needs no import cycle.
const allDocs = state => [...KNOWLEDGE, ...(state?.kb?.docs || [])]
// Indexed by default: the security pack and the product overview. The other 2 wait for the opt-in.
const DEFAULT_INDEX = { [DOCS[0].id]: true, [KB_EXTRA[0].id]: true }
export const autofillOf = state => ({ index: DEFAULT_INDEX, docs: [], ...(state.autofill || {}) })
export const isIndexed = (state, id) => !!autofillOf(state).index[id]

// The built-in sample questionnaire. No file is read: the prototype does not parse uploads.
const SAMPLE = {
  name: 'Vendor security questionnaire (sample).xlsx', category: 'Infosec',
  sheets: [
    { name: 'Instructions', cols: ['A'], rows: [['Answer every question in column C.'], ['Add a note in column D when an answer needs context.'], ['Return the file to procurement by the due date.']] },
    { name: 'Questions', cols: ['A', 'B', 'C', 'D'], rows: [
      ['#', 'Question', 'Answer', 'Notes'],
      ['1', 'Is customer data encrypted in transit and at rest?', '', ''],
      ['2', 'Do you support single sign-on with SAML?', '', ''],
      ['3', 'Which identity providers can admins connect?', '', ''],
      ['4', "Can admins remove a user's access?", '', ''],
      ['5', 'Can we require SSO for every user?', '', ''],
      ['6', 'How long do you keep customer data after the contract ends?', '', ''],
      ['7', 'Where is customer data hosted?', '', ''],
      ['8', 'Can customers delete their data on request?', '', ''],
      ['9', 'Does the product send emails without approval?', '', ''],
      ['10', 'Do you have a SOC 2 Type II report?', '', ''],
      ['11', 'Do you run penetration tests every year?', '', ''],
    ] },
  ],
}

const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'is', 'are', 'do', 'does', 'you', 'your', 'we', 'our', 'can', 'which', 'what', 'where', 'how', 'with', 'for', 'of', 'to', 'in', 'on', 'at', 'by', 'it', 'its', 'have', 'has', 'be', 'any', 'their', 'this', 'that', 'there', 'after', 'from', 'as', 'if', 'they', 'when', 'who'])
const stem = w => w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w
const terms = t => String(t || '').toLowerCase().replace(/'s\b/g, '').replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(w => w.length > 1 && !STOP.has(w)).map(stem)

/* Answer 1 question from the indexed pages. Returns { answer, conf ('high' | 'medium' | 'low'), hits, total, sources: [{ docId, n }] }.
   The answer quotes, word for word, the best page's sentences that hold 2 or more of the question's terms. */
function answerQuestion(q, state) {
  const want = [...new Set(terms(q))]
  const scored = []
  for (const doc of allDocs(state)) {
    if (!isIndexed(state, doc.id)) continue
    for (const page of doc.pages) {
      const vocab = new Set(terms(page.title + ' ' + page.text + ' ' + page.keys.join(' ')))
      const hits = want.filter(w => vocab.has(w)).length
      if (hits) scored.push({ doc, page, hits })
    }
  }
  scored.sort((a, b) => b.hits - a.hits)
  const best = scored[0], total = want.length || 1
  const share = best ? best.hits / total : 0
  const conf = share >= 1 ? 'high' : share >= 0.5 ? 'medium' : 'low'
  if (conf === 'low') return { answer: '', conf, hits: best?.hits || 0, total, sources: [] }
  // Only sentences that hold 2 or more of the question's terms, so 1 shared word like 'data' does not pull in an unrelated line.
  const sentences = best.page.text.split(/(?<=\.)\s+/).filter(s => { const k = new Set(terms(s).filter(w => want.includes(w))).size; return k >= 2 || k * 2 >= total })
  const sources = scored.filter(x => x.hits / total >= 0.5).slice(0, 3).map(x => ({ docId: x.doc.id, n: x.page.n }))
  return { answer: sentences.join(' ') || best.page.text, conf, hits: best.hits, total, sources }
}
export const CONF_LABEL = { high: 'High', medium: 'Medium', low: 'Low', human: 'Written by you' }
export const confWhy = x => x.conf === 'human' ? 'You wrote or edited this answer.'
  : x.conf === 'low' ? 'No indexed page answers this. Write it, or ask an expert.'
  : `The best page holds ${x.hits} of ${x.total} terms in the question${x.conf === 'high' ? ': it answers word for word.' : '.'}`
export const pageOf = (docId, n, state) => { const d = allDocs(state).find(x => x.id === docId); return d ? { doc: d, page: d.pages.find(p => p.n === n) } : null }

// Who can be @mentioned in comments: the workspace's people, not you.
export const MENTIONABLE = USERS.filter(u => u.Id !== CURRENT_USER_ID)
// Status on the board: answered over time while processing, then waiting for human review, then completed.
export const ANSWER_MS = 450
export const answeredCount = (d, at = Date.now()) => d.status === 'processing' ? Math.min(d.questions.length, Math.floor((at - Date.parse(d.createdAt)) / ANSWER_MS)) : d.questions.length
export const statusOf = (d, at) => d.status === 'completed' ? 'completed' : answeredCount(d, at) < d.questions.length ? 'processing' : 'reviewing'

/* A questionnaire Raya starts from chat (store.jsx rfpStart, 18 Oct 2026). The prototype reads no file, so it is the built-in sample,
   mapped the way a person would: the Instructions sheet skipped, column B the questions, column C the answers. */
export const isRfpAsk = t => /\b(rfp|rfi|questionnaire|security review|vendor (assessment|review)|due diligence|infosec form)\b/i.test(t || '')
export function newQuestionnaire(state, { id, category, ownerId }) {
  const sh = SAMPLE.sheets[1], qi = sh.cols.indexOf('B')
  const questions = sh.rows.slice(1).map((r, i) => { const a = answerQuestion(r[qi], state); return { id: id + '_q' + (i + 1), q: r[qi], answer: a.answer, conf: a.conf, hits: a.hits, total: a.total, sources: a.sources, approved: false, comments: [] } })
  return { id, name: SAMPLE.name, category: category || SAMPLE.category, status: 'processing', createdAt: new Date().toISOString(), ownerId, mapping: { question: 'B', answer: 'C' }, questions }
}
