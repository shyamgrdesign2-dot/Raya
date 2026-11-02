/* Masking before storage (Proposed, after the earlier live app's policy: "Passwords, one-time codes, and card or bank numbers are masked
   before storage"). Runs in this browser on text Raya stores from chat (Home and teammate chats), reminders and Vault edits.
   Pure. Imports nothing. The rules are a prototype: a security review decides the real ones (<TBD: security review>). */

const DOT = '•'
const dots = n => DOT.repeat(Math.max(4, Math.min(n, 8)))
const digitsIn = t => (t.match(/\d/g) || []).length

// A card number (13 to 19 digits, spaces or dashes allowed) keeps its last 4 digits.
const CARD = /\b\d(?:[ -]?\d){12,18}\b/g
// A bank account number: 6 to 18 digits after a bank word. IBANs: 2 letters, 2 digits, then 10 to 30 letters or digits.
const BANK = /\b((?:bank|account|acct|a\/c|iban|ifsc|routing|sort code)\b[^\d\n]{0,20})(\d(?:[ -]?\d){5,17})\b/gi
const IBAN = /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]){10,30}\b/g
// A one-time code: 4 to 8 digits after a code word ('my code is 482913', 'OTP: 1234').
const OTP = /\b((?:otp|one[- ]time(?: pass(?:word|code))?|passcode|verification code|security code|login code|2fa code|code|pin)\b[^\d\n]{0,20})(\d{4,8})\b/gi
// A password after a password word ('password is hunter2', 'pwd: x').
const PASSWORD = /\b((?:password|passwd|pwd|passphrase)\b\s*(?:is|was|:|=)?\s*)(\S+)/gi

/* mask(text) -> { text, masked }. masked counts what was hidden, by kind: { card, bank, code, password }. Nothing found: masked is null. */
export function mask(input) {
  if (typeof input !== 'string' || !input) return { text: input, masked: null }
  const hit = { card: 0, bank: 0, code: 0, password: 0 }
  let t = input.replace(PASSWORD, (_, lead, word) => { hit.password++; return lead + dots(word.length) })
  t = t.replace(BANK, (_, lead, num) => { hit.bank++; return lead + dots(digitsIn(num) - 4) + num.replace(/\D/g, '').slice(-4) })
  t = t.replace(IBAN, m => { hit.bank++; return m.slice(0, 2) + dots(m.length - 6) + m.replace(/\s/g, '').slice(-4) })
  t = t.replace(CARD, m => { hit.card++; return dots(digitsIn(m) - 4) + m.replace(/\D/g, '').slice(-4) })
  t = t.replace(OTP, (_, lead, code) => { hit.code++; return lead + dots(code.length) })
  const masked = Object.fromEntries(Object.entries(hit).filter(([, n]) => n))
  return { text: t, masked: Object.keys(masked).length ? masked : null }
}

const WORD = { card: ['card number', 'card numbers'], bank: ['bank number', 'bank numbers'], code: ['one-time code', 'one-time codes'], password: ['password', 'passwords'] }
// 'Raya masked a card number and a one-time code before saving.'
export function maskedLine(masked) {
  const parts = Object.entries(masked || {}).map(([k, n]) => `${n === 1 ? 'a' : n} ${WORD[k][n === 1 ? 0 : 1]}`)
  if (!parts.length) return ''
  return `Raya masked ${parts.length < 2 ? parts[0] : parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1)} before saving.`
}

// How many stored lines were masked in this browser: Home chats, teammate chats, reminders and the Vault.
export function maskedCount(s) {
  const lines = [
    ...(s.chats || []).flatMap(c => c.messages || []),
    ...(s.agents || []).flatMap(a => a.thread || []),
    ...Object.values(s.team || {}).flatMap(t => t?.thread || []),
    ...(s.reminders || []),
    ...Object.values(s.memory?.items || {}),
  ]
  return lines.filter(x => x && x.masked).length
}
