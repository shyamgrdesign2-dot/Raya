/* Composer "+" menu seed (Proposed, 18 Oct 2026, after the Rox weekly review: "+" opens Add file(s), Saved prompts and Skills,
   QcB8AyMTFzg @ 12.75s; the Saved prompts library with [placeholders] and hover edit and delete, @ 13.00s and 13.50s).
   Every prompt routes to a job or answer that already exists (jobs.js RULES, assist.js insightAsk), so a filled prompt runs as typed.
   The prompt texts avoid 'every', 'weekly', 'daily' and 'schedule': jobs.js reads those as a request for a scheduled job. */

// Seed library. A user's own library replaces it in state.savedPrompts once they save, edit or delete 1.
export const SEED_PROMPTS = [
  { id: 'sp-review', title: 'Pipeline review', text: 'What changed across my companies this week and what should I do?' },
  { id: 'sp-forecast', title: 'Forecast risk', text: 'What are the biggest risks to the forecast this quarter?' },
  { id: 'sp-upsell', title: 'Upsell strategy', text: 'Write an upsell strategy brief for my next meeting with [Customer]' },
  { id: 'sp-preread', title: 'Company pre-read', text: 'Research [Company] and draft a first email to the best contact' },
  { id: 'sp-followup', title: 'Follow-up email', text: 'Draft a follow-up email to [Person] at [Company] about [Topic]' },
  { id: 'sp-moved', title: 'What moved today', text: 'What moved today?' },
]

/* Skills: what Raya can do now, 1 line each. A pick puts its prompt in the composer; nothing runs until Send. */
export const SKILLS = [
  { id: 'research', icon: 'search', title: 'Research a company', line: 'A brief, the best contact and a first email.', text: 'Research [Company] and draft a first email' },
  { id: 'review', icon: 'history', title: 'Pipeline review', line: 'What changed, ranked by urgency, with a next step each.', text: 'What changed across my companies this week and what should I do?' },
  { id: 'forecast', icon: 'flag', title: 'Forecast risk', line: 'Where the forecast is exposed, with the evidence.', text: 'What are the biggest risks to the forecast this quarter?' },
  { id: 'upsell', icon: 'signal', title: 'Upsell strategy brief', line: 'A pre-meeting plan for a customer, from their usage and deal.', text: 'Write an upsell strategy brief for my next meeting with [Customer]' },
  { id: 'signals', icon: 'news', title: 'Buying signals', line: 'Funding, hiring and leadership changes on your companies.', text: 'Show buying signals on target companies' },
  { id: 'triage', icon: 'inbox', title: 'Triage my inbox', line: 'Sorts your threads and drafts replies for your approval.', text: 'Triage my inbox' },
]

/* Add files: a simulated picker. Sample names only. Raya does not read them. */
export const SAMPLE_FILES = [
  { id: 'f1', name: 'Acme security pack.pdf', size: '1.2 MB', from: 'Google Drive' },
  { id: 'f2', name: 'Q4 territory plan.xlsx', size: '84 KB', from: 'Google Drive' },
  { id: 'f3', name: 'Brightline QBR notes.docx', size: '46 KB', from: 'This computer' },
  { id: 'f4', name: 'Discovery call checklist.pdf', size: '210 KB', from: 'This computer' },
]

// '[Customer]' parts of a prompt, in order, each once.
export const placeholdersOf = text => [...new Set([...(text || '').matchAll(/\[([^\]\n]{1,40})\]/g)].map(m => m[1].trim()).filter(Boolean))]
// The prompt with each [part] replaced by its value. Parts with no value stay as typed.
export const fillPrompt = (text, values) => (text || '').replace(/\[([^\]\n]{1,40})\]/g, (all, k) => (values[k.trim()] || '').trim() || all)
// A title from the first words of a prompt, for Save current prompt.
export const titleOf = text => { const w = (text || '').trim().replace(/\s+/g, ' ').split(' ').slice(0, 5).join(' ').replace(/[?.,:;]+$/, ''); return w ? w[0].toUpperCase() + w.slice(1) : 'New prompt' }
