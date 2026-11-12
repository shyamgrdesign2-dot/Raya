/* What Raya learns about a business before it asks anything (11 Nov 2026, Mothi, from the call with Suraj Sharma: "just by signing
   up with business email fetch the company domain and understand the business with web research agent and show the summary in
   onboarding"). The sign-up email gives the domain. A research agent reads the company's own pages and returns short facts, each with
   the page it came from. The onboarding shows them, asks if they are right, and only then uses them.
   Honest scope: this prototype has no backend, so it cannot open a website. research() returns a sample result for the demo's own
   domain and null for every other one, and every sample fact is marked as a sample on screen. The shape is what a real research
   agent would return, so the onboarding does not change when one is wired in:
     { domain, sample, facts: [{ text, page }] }
   A personal address (gmail and the like) has no company site: domainOf returns null and Raya asks.
   Pure. */
const PERSONAL = ['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'yahoo.com', 'icloud.com', 'me.com', 'proton.me', 'protonmail.com', 'aol.com']
export const domainOf = email => { const d = String(email || '').split('@')[1]?.toLowerCase().trim() || ''; return !d || !d.includes('.') || PERSONAL.includes(d) ? null : d }

// Stand-in pages for the demo workspace. Written to read like a SaaS company's own site; none of it was fetched.
const SAMPLES = {
  'raya.ai': [
    { text: 'Pipeline software for B2B revenue teams.', page: 'homepage' },
    { text: 'Takes demo requests from every page.', page: 'homepage' },
    { text: 'Per seat plans, billed yearly.', page: 'pricing page' },
    { text: 'A free trial on every plan.', page: 'pricing page' },
    { text: 'Hiring account executives.', page: 'careers page' },
  ],
}
export const research = domain => SAMPLES[domain] ? { domain, sample: true, facts: SAMPLES[domain] } : null
// The facts as 1 description, so the same reader that reads a typed description reads the research.
export const researchText = r => r.facts.map(f => f.text).join(' ')
// The page a quoted phrase came from, for "from 'per seat' on the pricing page".
export const pageOf = (r, phrase) => r?.facts.find(f => f.text.toLowerCase().includes(String(phrase).toLowerCase()))?.page || null
