/* A chain of reasoning (11 Nov 2026): facts, then steps that cite them. Shared by reason.js and revops/Router.js, so every read in
   Raya has 1 shape. fact(id, text, src, at) returns the id, or null when there is no text. step(text, rule, from) is dropped when
   none of its facts exist: no fact, no step. Pure. */
export function chain() {
  const facts = [], steps = []
  return { facts, steps,
    fact: (id, text, src, at) => { if (text) facts.push({ id, text: String(text).replace(/([.!?]["”’']?)\.$/, '$1'), src, at: at || null }); return text ? id : null },
    step: (text, rule, from) => { const used = (from || []).filter(Boolean); if (used.length) steps.push({ text, rule, from: used }) } }
}
