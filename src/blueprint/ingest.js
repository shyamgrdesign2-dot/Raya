/* A sheet in, a proposal out (11 Nov 2026, "ingest my data"). The rows of a CSV become blueprint items: the fields the sheet has that
   Raya lacks, and 1 import. Nothing is added by this file. Pure.
   readSheet(name, rows, known): rows is the parsed sheet (rows of cells, the first row the headers). known: { person, company, deal }
   as [{ key, label }], the fields Raya has. Returns { object, isNew, because, columns, count, items }.
   Which list the rows belong to is decided by the headers, and the row says which header decided it:
     an Email column: people.  Amount or Stage: deals.  Website or Domain: companies.  None of these: a new list named after the sheet.
   A column's type is read from its values, never assumed: every value must fit (all emails, all numbers, all dates). A column with
   5 or fewer distinct values across 6 or more rows is a select with those values. Anything else is text. */
const slug = t => String(t || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
const same = (a, b) => slug(a) === slug(b)
const ALIAS = { person: { Name: ['name', 'full_name', 'contact', 'contact_name'], Email: ['email', 'e_mail', 'work_email'], Title: ['title', 'role', 'job_title', 'position'], MailingCity: ['city', 'location'] },
  company: { Name: ['name', 'company', 'account', 'company_name'], Website: ['website', 'domain', 'url'], Industry: ['industry', 'sector'], NumberOfEmployees: ['employees', 'headcount', 'size', 'team_size'] },
  deal: { Name: ['name', 'deal', 'deal_name', 'opportunity'], Amount: ['amount', 'value', 'deal_value', 'arr'], CloseDate: ['close_date', 'closing', 'expected_close'], NextStep: ['next_step'], StageName: ['stage'] } }
const LIST = { person: 'People', company: 'Companies', deal: 'Deals' }
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v) || /^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}$/.test(v)
const isNum = v => /^[$€£₹]?\s?-?[\d,]+(\.\d+)?\s?[kKmM%]?$/.test(v)

function typeOf(header, values) {
  const v = values.filter(x => x !== ''), all = fn => v.length > 0 && v.every(fn), distinct = [...new Set(v)]
  if (all(x => /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(x))) return { type: 'email' }
  if (all(x => /^(https?:\/\/|www\.)/i.test(x))) return { type: 'url' }
  if (all(isDate)) return { type: 'date' }
  if (all(isNum)) return { type: v.some(x => /[$€£₹]/.test(x)) || /amount|price|value|revenue|\bmrr\b|\barr\b|spend|fee/i.test(header) ? 'currency' : 'number' }
  if (v.length >= 6 && distinct.length <= 5 && distinct.length < v.length) return { type: 'select', options: distinct }
  return { type: 'text' }
}
const toValue = (type, v) => v === '' ? null : type === 'number' || type === 'currency' ? Number(String(v).replace(/[^\d.-]/g, '')) * (/k$/i.test(v) ? 1e3 : /m$/i.test(v) ? 1e6 : 1) : v

export function readSheet(name, rows, known = {}) {
  const [head = [], ...body] = (rows || []).filter(r => r.some(c => String(c).trim() !== '')), headers = head.map(h => String(h).trim()), data = body.map(r => headers.map((_, i) => String(r[i] ?? '').trim()))
  if (!headers.length || !data.length) return { problem: 'That needs a header row and at least 1 row under it.' }
  const has = re => headers.find(h => re.test(slug(h)))
  const by = has(/^(e_?mail|work_email)$/) ? ['person', has(/^(e_?mail|work_email)$/)] : has(/^(amount|stage|deal_value)$/) ? ['deal', has(/^(amount|stage|deal_value)$/)] : has(/^(website|domain)$/) ? ['company', has(/^(website|domain)$/)] : null
  const label = String(name || 'Imported rows').replace(/\.(csv|tsv|txt)$/i, '').replace(/[_-]+/g, ' ').trim().replace(/^\w/, c => c.toUpperCase()) || 'Imported rows'
  const object = by ? by[0] : slug(label).replace(/_/g, '-'), isNew = !by, mine = known[object] || []
  const columns = headers.map((h, i) => { const t = typeOf(h, data.map(r => r[i]))
    const match = isNew ? null : Object.entries(ALIAS[object]).find(([, names]) => names.includes(slug(h)))?.[0] || mine.find(x => same(x.label, h) || x.key === 'x_' + slug(h))?.key || null
    // fresh: not a field Raya came with. It is proposed as a field, and stays in the table once added.
    return { header: h, ...t, key: match || (isNew ? (i === 0 ? 'name' : slug(h)) : 'x_' + slug(h)), match, fresh: !match || match.startsWith('x_') } })
  const records = data.map(r => Object.fromEntries(columns.map((c, i) => [c.key, toValue(c.type, r[i])]).filter(([, v]) => v != null)))
  const because = by ? `It has a column called ${by[1]}, so these are ${LIST[object].toLowerCase()}.` : `No Email, Amount, Stage or Website column, so this is its own list, named after the sheet.`
  const field = c => ({ key: c.key, label: c.header, type: c.type, ...(c.options ? { options: c.options } : {}), def: `From the ${c.header} column of ${label}.`, autonomy: 'off', ...(c.key === 'name' ? { primary: true } : {}) })
  const items = []
  if (isNew) items.push({ id: 'object:' + object, kind: 'object', title: label, detail: `A new list with ${columns.map(c => c.header).join(', ')}.`, why: because, cmd: { name: 'addObject', object: { id: object, label, one: label.replace(/s$/, ''), icon: 'sheet', def: `Rows brought in from ${label}.`, fields: columns.map(field) } } })
  else for (const c of columns.filter(c => c.fresh)) items.push({ id: `field:${object}.${c.key}`, kind: 'field', title: `${c.header} on ${LIST[object].toLowerCase()}`, detail: `A ${c.type} field${c.options ? `: ${c.options.join(', ')}` : ''}. Read from the column's values.`, why: `${LIST[object]} has no ${c.header} field.`, cmd: { name: 'addField', object, field: field(c) } })
  items.push({ id: 'import:' + object, kind: 'import', title: `${records.length} ${records.length === 1 ? 'row' : 'rows'} into ${isNew ? label : LIST[object]}`, detail: columns.map(c => `${c.header} to ${c.fresh ? 'a new field' : 'the field Raya has'}`).slice(0, 4).join('. ') + (columns.length > 4 ? `. And ${columns.length - 4} more.` : '.'), why: because, cmd: { name: 'importRows', object, rows: records } })
  return { object, isNew, label, because, columns, count: records.length, items }
}
