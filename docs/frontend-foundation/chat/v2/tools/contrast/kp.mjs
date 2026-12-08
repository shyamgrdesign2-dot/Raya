import * as t from './tokens.mjs'
const P=[
['Prose','fg','chat-canvas'],['Card title','heading','chat-card'],['Bubble text','fg','tone-neutral-soft'],['Tooltip text','inverse-fg','inverse'],['Receipt line','fg-muted','chat-canvas'],['Chevron chip glyph','fg-muted','tone-neutral-soft'],['Working ring (worst stop)','tone-ai-edge','chat-canvas'],['Needs-you dot','tone-warning-solid','chat-canvas'],['Error dot','tone-error-solid','chat-canvas'],
['Step pending ring','tone-neutral-edge','chat-canvas'],['Step running ring','tone-ai-solid','tone-ai-subtle'],['Step done tick','tone-success-fg','tone-success-soft'],['Step failed cross','tone-error-fg','tone-error-soft'],['Step waiting glyph','tone-warning-fg','tone-warning-soft'],
['Card AI stroke','tone-ai-edge','chat-canvas'],['Card title on AI band','heading','tone-ai-wash'],['Card meta on AI band','fg-muted','tone-ai-wash'],['AI tile glyph','tone-ai-solid','tone-ai-soft'],
['Solid primary label','tone-brand-on-fill','tone-brand-fill'],['Solid primary hover label','tone-brand-on-fill','tone-brand-fill-hover'],['Solid primary fill vs card','tone-brand-fill','chat-card'],['Solid primary fill vs canvas','tone-brand-fill','chat-canvas'],
['Tonal primary label','tone-brand-fg','tone-brand-subtle'],['Tonal primary hover label','tone-brand-fg','tone-brand-soft'],['Tonal primary edge','tone-brand-edge','chat-card'],
['Outline label','fg','chat-card'],['Outline edge','tone-neutral-edge','chat-card'],['Link','tone-action-fg','chat-card'],
['Destructive tonal label','tone-error-fg','tone-error-subtle'],['Destructive edge','tone-error-edge','chat-card'],['Destructive solid label','tone-error-on-fill','tone-error-fill'],
['AI action label','tone-ai-fg','tone-ai-wash'],['AI action stroke','tone-ai-edge','chat-card'],['AI solid label','tone-ai-on-fill','tone-ai-fill'],
['Ghost icon','fg-muted','chat-canvas'],
['Undo label','fg','tone-neutral-subtle'],['Undo edge','tone-neutral-edge','chat-card'],['Undo ring arc','tone-neutral-solid','chat-card'],
['Provenance label (gradient text, worst stop)','tone-ai-fg-grad','tone-ai-wash'],['Provenance stroke','tone-ai-edge','chat-card'],
['Status Working','tone-ai-fg','tone-ai-soft'],['Status Waiting on you','tone-warning-fg','tone-warning-soft'],['Status Applied','tone-success-fg','tone-success-soft'],['Status Failed','tone-error-fg','tone-error-soft'],['Status Edited by you','fg','tone-neutral-soft'],['Status neutral','fg-muted','tone-neutral-soft'],['AI value marker (ink value)','fg','tone-ai-subtle'],
['Cite record','tone-brand-fg','tone-brand-subtle'],['Cite email','tone-action-fg','tone-action-subtle'],['Cite meeting','src-meeting-fg','src-meeting-subtle'],['Cite web','tone-neutral-fg','tone-neutral-soft'],['Cite file','src-file-fg','src-file-subtle'],['Cite hover edge (worst type)','src-meeting-fg','chat-canvas'],
['Suggestion label','tone-ai-fg','tone-ai-wash'],['Suggestion stroke','tone-ai-edge','chat-canvas'],
['Like active','tone-brand-solid','tone-brand-subtle'],['Copied','tone-success-fg','chat-canvas'],
['Composer focus border','tone-ai-edge','chat-canvas'],['Placeholder','fg-muted','chat-card'],['Paperclip glyph','fg','tone-neutral-soft'],['Agent segment label','tone-ai-fg','tone-ai-wash'],['Ask only segment label','fg','chat-card'],['Send glyph','tone-brand-on-fill','tone-brand-fill'],['Stop glyph','tone-neutral-on-fill','tone-neutral-fill'],['Scope chip','tone-action-fg','tone-action-subtle'],['Wave bars','fg','tone-neutral-soft'],['Recording dot','tone-error-solid','tone-neutral-soft'],['Focus ring on canvas','ring','chat-canvas'],['Focus ring on card','ring','chat-card']]
const f=x=>x>=10?x.toFixed(1):x.toFixed(2)
const out=['| Element | Pair | Light (WCAG, APCA Lc) | Dark (WCAG, APCA Lc) |','|---|---|---|---|']
for(const [n,a,b] of P) out.push(`| ${n} | \`${a}\` on \`${b}\` | ${f(t.ratio(a,b,'l'))}, Lc ${t.lc(a,b,'l').toFixed(0)} | ${f(t.ratio(a,b,'d'))}, Lc ${t.lc(a,b,'d').toFixed(0)} |`)
console.log(out.join('\n'))
