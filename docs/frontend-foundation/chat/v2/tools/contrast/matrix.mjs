// Component x state matrix data. Keys: s=label, k=state keys covered, on=surface, bg, bd, tx, ic, tr=text req, br=boundary req ('d' decorative), why
const C=[]
const comp=(id,name,on,na,rows,note)=>C.push({id,name,on,na,rows,note})
const N='tone-neutral-',B='tone-brand-',A='tone-ai-',S='tone-success-',W='tone-warning-',E='tone-error-',X='tone-action-'
const cv='chat-canvas', cd='chat-card', ov='chat-overlay'
const F=(s,k,o)=>({s,k,...o})

comp('M1','User message bubble',cv,{warning:'a person\'s message never needs them',ai:'it is the person\'s own words',success:'sent is the default; no tick on every bubble',loading:'commit is same-frame (03 T0); nothing to wait on'},[
 F('Default (sent)',['default','readonly'],{bg:N+'soft',tx:'fg',br:'d',why:'Soft neutral fill marks "you" without a border; the agent turn has no container, so the two never read alike (01 §1.12 Claude rhythm).'}),
 F('Hover',['hover'],{bg:N+'soft',tx:'fg',ic:'fg-muted',br:'d',why:'Bubble does not change; Edit and Copy fade in below it as linear icon buttons (rule 15: actions on hover only).'}),
 F('Focus-visible',['focus'],{bg:N+'soft',bd:'ring',tx:'fg',br:3,why:'Bubbles are focusable for Edit (Up arrow); one 2px ring with 2px offset follows the 16px radius (rule 18).'}),
 F('Editing (active)',['selected','edited'],{bg:cd,bd:N+'edge',tx:'fg',br:3,why:'Turns into an input on the card surface with the control-line border so it reads as editable, not as a message.'}),
 F('Queued "Sends next"',['loading'],{bg:cv,bd:N+'edge',tx:'fg',ic:'fg-muted',br:3,why:'Dashed control-line outline and no fill: present but not sent yet (03 T1). The dash and the "Sends next" tag carry it, not colour.'}),
 F('Steer "Added to this run"',['ai'],{bg:N+'soft',tx:'fg',ic:A+'solid',br:'d',why:'Same bubble plus an AI status tag below; the tag, not the bubble, says Raya folded it into the live run.'}),
 F('Not sent (failed)',['error'],{bg:N+'soft',bd:E+'edge',tx:'fg',ic:E+'solid',br:3,why:'1px error edge plus "Not sent. Retry" in error-fg below. Text stays ink: the words are fine, the delivery failed.'}),
 F('Ask only stamp',['disabled'],{bg:N+'soft',tx:'fg',ic:'fg-muted',br:'d',why:'Neutral "Ask only" tag under the bubble; no colour change (mode is a fact, not a state).'}),
])
comp('M2','Agent turn header (one line)',cv,{disabled:'the line is always operable once the turn settles; while live it is a status, not a control',edited:'a person cannot edit a turn header'},[
 F('Working (live status)',['loading','ai'],{tx:'fg',ic:A+'edge',br:'d',why:'Status in full ink 13/500 so it is readable at a glance; the AI ring on the mark, not the text, says Raya is working (ref 1.1 Claude mark, 1.8 Linear plain activity text).'}),
 F('Live clock',['loading'],{tx:'fg-muted',br:'d',why:'Geist Mono, muted one step so the verb leads and the number supports (ref 2.5 Codex "Working for").'}),
 F('Waiting on time (rate, external)',['loading'],{tx:'fg-muted',ic:N+'solid',br:'d',why:'Muted: nothing for you to do; a mono countdown replaces motion (03 T6).'}),
 F('Waiting on you',['warning'],{tx:W+'fg',ic:W+'solid',br:'d',why:'Amber text plus the amber dot on the mark: the only place the line turns a hue, because it asks for the person (03 §8).'}),
 F('Streaming',['loading'],{tx:'fg-muted',ic:A+'edge',br:'d',why:'Status steps back to muted: the words being written are the progress (01 §1.3 Claude; ref 3.5 AI Elements Reasoning).'}),
 F('Done, collapsed (receipt)',['default','success','readonly'],{tx:'fg-muted',ic:N+'fg',br:'d',why:'"Updated Northstar Bio · 5.7s" in muted with the object in ink 500; quiet, one line (feedback 5; 01 §1.11 Claude collapse, 2.5 Codex receipt).'}),
 F('Hover (whole line is the disclosure)',['hover'],{bg:N+'subtle',tx:'fg',ic:'fg',br:'d',why:'A subtle row tint and the chevron chip darkening say the line opens; no underline (it is not a link).'}),
 F('Pressed',['pressed'],{bg:N+'soft',tx:'fg',ic:'fg',br:'d',why:'One step stronger tint for 100ms; the chip scales 0.94 (ref 5 approvals press).'}),
 F('Focus-visible',['focus'],{bd:'ring',tx:'fg',br:3,why:'Ring hugs the line button (radius 8), never the whole turn (rule 18, 26).'}),
 F('Expanded',['selected'],{bg:cv,tx:'fg',ic:'fg',br:'d',why:'Text returns to ink while open, chevron rotates 180, chip stays in its hover tone so "open" is visible without colour.'}),
 F('Error',['error'],{tx:E+'fg',ic:E+'solid',br:'d',why:'Reason sentence in error-fg with the red dot on the mark; no shake (ref 11.4, 11.5).'}),
 F('Partial',['warning'],{tx:'fg-muted',ic:W+'solid',br:'d',why:'"3 of 4 done" muted, "Calendar didn\'t answer" in warning-fg: what worked stays calm, the gap is marked.'}),
 F('Stopped',['default'],{tx:'fg-muted',ic:N+'solid',br:'d',why:'"Stopped after 2 of 3 steps" in muted; stopped is a choice, not a failure (01 §1.9 Claude stop; ref 11.6 Linear stop).'}),
 F('Offline (frozen)',['disabled'],{tx:'fg-muted',ic:N+'edge',br:'d',why:'Ring turns neutral, clock keeps counting with "Last update 14s ago" (03 T15).'}),
])
comp('M3','Working mark (BrandMark + AI ring)',cv,{hover:'not interactive',pressed:'not interactive',focus:'not focusable; the turn header is the control',selected:'n/a',edited:'n/a',disabled:'see offline under "loading"'},[
 F('Rest (Raya identity)',['default','readonly'],{el:'brand-mark',br:'d',why:'Green logo box, logo-exempt from contrast; the spark is identity, not status (PLAN P4, BrandMark only).'}),
 F('Working ring',['loading','ai'],{el:'brand-mark',bd:A+'edge',br:3,why:'The shared Raya loader uses the AI gradient on the 1.4s work cycle. The visible turn label describes the current step.'}),
 F('Waiting on you',['warning'],{el:W+'solid',br:3,why:'Spark stops; 6px amber dot top right with a 2px canvas ring (ref 1 pattern "waiting on you").'}),
 F('Done',['success'],{el:'brand-mark',br:'d',why:'Ring fades out (opacity 200ms), spark settles; nothing else changes: completion is the motion stopping (01 §1.11).'}),
 F('Error',['error'],{el:E+'solid',br:3,why:'Static spark, 6px error dot; the dot always sits next to the reason sentence.'}),
 F('Stopped or offline',['disabled'],{bd:N+'edge',el:'brand-mark',br:3,why:'Ring swaps to 1px control-line (neutral) and stays still; offline adds no dot.'}),
])
comp('M4','Disclosure chevron chip',cv,{loading:'the chip appears only after completion',success:'n/a',warning:'n/a',error:'n/a',ai:'n/a',edited:'n/a',disabled:'hidden when there is no detail'},[
 F('Default',['default'],{bg:N+'soft',ic:'fg-muted',br:'d',why:'20px soft tonal chip with a 12px linear chevron beside the duration: quiet but findable (feedback round 2). Identified by its icon (6.6:1 light, 8.5:1 dark) not its fill.'}),
 F('Hover',['hover'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'Fill one step deeper and icon to full ink, 100ms.'}),
 F('Pressed',['pressed'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'scale 0.94 for 100ms (ref 5 press).'}),
 F('Focus-visible',['focus'],{bg:N+'soft',bd:'ring',ic:'fg',br:3,why:'Focus lands on the whole line; the chip shows the ring only when the line is too long to ring (narrow panel).'}),
 F('Expanded',['selected','readonly'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'Chevron rotates 180deg (transform, 150ms) and keeps the deeper fill while open.'}),
])
comp('M5','Status line (rolling live text)',cv,{hover:'not interactive',pressed:'n/a',focus:'n/a',selected:'n/a',disabled:'n/a',edited:'n/a',ai:'the mark carries AI, the text stays ink',readonly:'becomes the receipt (M2)'},[
 F('Live (present tense)',['default','loading'],{tx:'fg',br:'d',why:'Verb plus object ("Reading the Northstar deal"), never a gerund alone. No shimmer (PLAN 2.1); swaps by opacity and 4px translate (ref 1 status line).'}),
 F('Count tick',['loading'],{tx:'fg-muted',br:'d',why:'Mono tabular count "12 of 30" one step muted; digits swap, never count up (ref 2 result count).'}),
 F('Stall (8s no event)',['warning'],{tx:'fg-muted',br:'d',why:'"Still waiting on Gmail" stays neutral at 8s; at 30s the Stop and Retry buttons appear (ref 11 stall).'}),
 F('Done (past tense)',['success'],{tx:'fg-muted',br:'d',why:'Tense flips "Reading" to "Read" at completion (ref 2.4 Linear tense change).'}),
 F('Error',['error'],{tx:E+'fg',br:'d',why:'Replaced by the reason sentence in error-fg.'}),
])
comp('M6','Work detail: step rail nodes',cv,{hover:'nodes are not targets; the row is (M7)',pressed:'n/a',focus:'see M7',selected:'see M7',edited:'n/a'},[
 F('Pending',['default'],{bd:N+'edge',tx:'fg-muted',br:3,why:'8px hollow ring in control-line; future steps are quiet and imperative ("Draft a nudge") (ref 2.2 AI Elements Tool pending).'}),
 F('Running',['loading','ai'],{bg:A+'subtle',bd:A+'solid',ic:A+'solid',tx:'fg',br:3,why:'AI-subtle disc holds the shared 16px work glint. The turn label and step name identify the running action.'}),
 F('Done',['success'],{bg:S+'soft',ic:S+'fg',tx:'fg-muted',br:'d',why:'Success-soft disc with a tick drawn in success-fg: tonal, not a bare tick (feedback round 2). Label flips to past tense and steps back to muted.'}),
 F('Failed',['error'],{bg:E+'soft',ic:E+'fg',tx:'fg',br:'d',why:'16px error-soft disc with an 8px bold cross; label stays ink and gets the reason in error-fg.'}),
 F('Skipped',['disabled'],{bd:N+'edge',ic:'fg-muted',tx:'fg-muted',br:3,why:'Dashed 1px control-line ring with a 8px skip arrow; the word "Skipped" follows the label.'}),
 F('Waiting on you',['warning'],{bg:W+'soft',ic:W+'fg',tx:'fg',br:'d',why:'16px warning-soft disc with a user glyph; label ink plus "Needs you" in warning-fg (03 T6 auth, T9).'}),
 F('Waiting on time',['loading'],{bg:N+'soft',ic:'fg-muted',tx:'fg-muted',br:'d',why:'Neutral disc with a clock glyph and a mono countdown: time, not you (03 T6 rate, external).'}),
 F('Stopped',['readonly'],{bg:N+'soft',ic:N+'solid',tx:'fg-muted',br:'d',why:'Neutral disc with a 6px rounded square: halted, nothing failed (03 T14).'}),
 F('Connector (future)',['default'],{el:N+'line',br:'d',why:'2px rail in the neutral line tone; decorative, state is on the node and the word.'}),
 F('Connector (done)',['success'],{el:S+'line',br:'d',why:'Segment above a finished node fills success-line by scaleY from the top, 200ms (ref 2 steps, transform only).'}),
 F('Connector (running)',['ai'],{el:A+'line',br:'d',why:'Segment into the running node in ai-line so the eye follows to "now".'}),
])
comp('M7','Work detail: step row and thinking summary',cv,{edited:'n/a',ai:'the running node carries AI'},[
 F('Row default',['default','readonly'],{tx:'fg-muted',ic:'fg-muted',br:'d',why:'13/20, one step down from prose and muted, so the eye drops to the answer (01 §1.12 Claude rhythm).'}),
 F('Row hover (expandable)',['hover'],{bg:N+'subtle',tx:'fg',ic:'fg',br:'d',why:'Rows with inputs or results get a subtle tint and a trailing chevron chip on hover only.'}),
 F('Row pressed',['pressed'],{bg:N+'soft',tx:'fg',br:'d',why:'One step deeper for 100ms.'}),
 F('Row focus-visible',['focus'],{bg:N+'subtle',bd:'ring',tx:'fg',br:3,why:'Ring sits inside the row with matched radius 6 (rule 18).'}),
 F('Row expanded',['selected'],{bg:N+'soft',tx:'fg',br:'d',why:'Query and results show in a nested well on the subtle tint; one row open at a time while live (ref 2 "only the live step is expanded").'}),
 F('Row running',['loading'],{tx:'fg',ic:'fg',br:'d',why:'The live row is ink 500 with its mono count; done rows go muted (ref 2.4 tense).'}),
 F('Row failed',['error'],{tx:E+'fg',ic:E+'solid',br:'d',why:'Reason inline in error-fg plus "Retry this step" link; other rows keep their state (ref 11.1).'}),
 F('Row disabled (not yet runnable)',['disabled'],{tx:'fg-subtle',br:'d',why:'Future steps blocked by an approval read "After you approve" in subtle ink.'}),
 F('Thinking summary',['ai','default'],{bd:N+'line',tx:'fg-muted',br:'d',why:'Labelled "Summary of Raya\'s reasoning", 13/20 muted with a hairline left rule (01 §1.4 Claude thinking block).'}),
 F('Warning row (connector needs you)',['warning'],{bg:W+'subtle',tx:'fg',ic:W+'solid',br:'d',why:'Warning-subtle row with "Reconnect" tonal button; only this row tints (03 T6 auth).'}),
 F('Success row (object produced)',['success'],{tx:'fg-muted',ic:S+'fg',br:'d',why:'Past tense plus a "View" link to the card below; the object lives in the card, not the trace (01 §1.5 Claude).'}),
])
comp('M8','Streaming prose and inline elements',cv,{selected:'text selection uses the system highlight',disabled:'n/a',warning:'n/a',success:'n/a',edited:'n/a'},[
 F('Streaming word',['loading','ai'],{tx:'fg',br:'d',why:'Each word fades in at final colour, 150ms opacity, no stagger, no caret, no blur (ref 3.1 Streamdown; 01 §1.6 Claude).'}),
 F('Final prose',['default','readonly'],{tx:'fg',br:'d',why:'15/24 on page, 14/22 in the panel; no container (01 §1.12).'}),
 F('Inline link',['default'],{tx:X+'fg',br:'d',why:'Action blue, 1px underline at 3px offset at rest so a link is not colour-only (WCAG 1.4.1).'}),
 F('Inline link hover',['hover'],{tx:X+'fg',br:'d',why:'One step deeper, underline 2px.'}),
 F('Inline link pressed',['pressed'],{tx:X+'fg',br:'d',why:'Same as hover; navigation is instant.'}),
 F('Inline link focus',['focus'],{bd:'ring',tx:X+'fg',br:3,why:'Standard ring hugging the text run.'}),
 F('Inline code',['default'],{bg:N+'soft',tx:'fg',br:'d',why:'Geist Mono 13 on the soft neutral, radius 4.'}),
 F('Just updated (retry patched a paragraph)',['ai'],{bg:A+'subtle',tx:'fg',br:'d',why:'AI-subtle wash fades out over 1200ms after an 800ms hold (ref 4 "field updated later").'}),
 F('Stopped tag',['error'],{bg:N+'soft',tx:'fg-muted',br:'d',why:'"Stopped here" neutral tag at the end of the partial paragraph (03 T14).'}),
])
const cite=(id,name,sub,fg,why)=>comp(id,name,cv,{disabled:'see Unavailable',success:'n/a',warning:'n/a',ai:'source records carry their own type',edited:'n/a',loading:'numbers arrive with the claim'},[
 F('Default',['default','readonly'],{bg:sub,tx:fg,br:'d',why}),
 F('Hover',['hover'],{bg:sub,tx:fg,br:'d',why:'The tint deepens and shows the source preview.'}),
 F('Pressed',['pressed'],{bg:sub,tx:fg,br:'d',why:'Opens the source document.'}),
 F('Focus-visible',['focus'],{bg:sub,bd:'ring',tx:fg,br:3,why:'Focus opens the preview. The focus ring follows the number pill.'}),
 F('Open preview',['selected'],{bg:sub,tx:fg,br:'d',why:'Source details show type, name, excerpt and date.'}),
 F('Unavailable',['disabled','error'],{bg:N+'soft',tx:'fg-subtle',br:'d',why:'Neutral text and an explanation when a source cannot be opened.'}),
])
cite('M9a','Inline number: CRM record or field','tone-brand-subtle','tone-brand-fg','Borderless 17px tonal number in 11px Geist Mono, brand tint for a Raya record.')
cite('M9b','Inline number: email','tone-action-subtle','tone-action-fg','The action tint identifies email correspondence.')
cite('M9c','Inline number: meeting or call','src-meeting-subtle','src-meeting-fg','Teal tint identifies conversation evidence.')
cite('M9d','Inline number: web page','tone-neutral-soft','tone-neutral-fg','Neutral tint on web references.')
cite('M9e','Inline number: file','src-file-subtle','src-file-fg','Clay tint identifies a workspace file.')
comp('M10','Citation hover card',ov,{pressed:'see links inside',disabled:'n/a',success:'n/a',warning:'n/a',edited:'n/a',ai:'n/a'},[
 F('Surface',['default'],{bg:ov,bd:N+'line',tx:'fg',br:'d',why:'Overlay elevation: hairline plus --shadow-md, 320 wide, arrow pointing at the chip (rule 21).'}),
 F('Type tile',['default'],{bg:N+'soft',ic:'fg-muted',br:'d',why:'Bulk type icon on a tonal tile in the type tint (rule 12, 23: no stroke on tiles).'}),
 F('Quote block',['default'],{bg:N+'soft',bd:N+'edge',tx:'fg',br:'d',why:'The exact passage, with a 2px left rule in the type colour; attribution and date in muted mono.'}),
 F('Meta line',['readonly'],{tx:'fg-muted',br:'d',why:'"Maya Reeves · email · Dec 3" one line, muted.'}),
 F('Open link',['hover','focus'],{tx:X+'fg',br:'d',why:'"Open email" in action blue with an arrow; hover underline.'}),
 F('Paging 1 / 3',['selected'],{tx:'fg-muted',ic:'fg-muted',br:'d',why:'Mono "1 / 3" with ghost arrows; arrow keys page (ref 6.1 Perplexity, 6.2).'}),
 F('Loading preview',['loading'],{bg:N+'soft',br:'d',why:'Two 10px bars pulse opacity 1 to 0.55 if the quote takes over 300ms (PLAN skeleton rule).'}),
 F('No access',['error'],{bg:N+'soft',tx:'fg-muted',ic:'fg-muted',br:'d',why:'"You don\'t have access to this email." in muted; no red, it is not a failure.'}),
])
comp('M11','CardShell: outer stroke and surface',cv,{pressed:'the card itself is not a button',disabled:'see read-only'},[
 F('AI-proposed (composing)',['loading','ai'],{bg:cd,bd:A+'edge',br:3,why:'1px static --ai-gradient stroke, rendered at final size with labelled empty slots (ref 4.1 A2UI, 4.4 Carbon AI presence, 4.7 Attio). No sweep: PALETTE forbids animated gradients.'}),
 F('AI-proposed (ready, awaiting decision)',['ai','warning','default'],{bg:cd,bd:A+'edge',br:3,why:'Gradient means "made by Raya, not yours yet"; the "Waiting on you" chip carries the state (ref 4.4 Carbon).'}),
 F('Data (neutral)',['default','readonly'],{bg:cd,bd:'border-strong',br:'d',why:'1px vertical neutral gradient, border-strong at top and bottom to border at mid-sides: framed, calm (02 §1 Doctor Agent stroke).'}),
 F('Hover',['hover'],{bg:cd,bd:'border-strong',br:'d',why:'--shadow-sm and the neutral stroke to border-strong, 100ms; AI stroke unchanged (PLAN card hover).'}),
 F('Focus-visible (A/E/R target)',['focus','selected'],{bg:cd,bd:'ring',br:3,why:'Card takes focus for its keys; the ring sits 2px outside the stroke so both stay visible (rule 18).'}),
 F('Applied',['success'],{bg:cd,bd:'border-strong',br:'d',why:'Gradient fades to the neutral stroke over 200ms: it is yours now (ref 4.4 Carbon, ref 5 approvals).'}),
 F('Edited by you',['edited'],{bg:cd,bd:'border-strong',br:'d',why:'Any human edit drops the AI stroke at once and adds "Edited by you"; Revert brings it back (ref 4.4 Carbon "Revert to AI").'}),
 F('Needs attention (non-AI ask)',['warning'],{bg:cd,bd:W+'edge',br:3,why:'1px vertical gradient warning-edge at top to warning-line at mid-sides: used for reconnect, credits and questions only.'}),
 F('Failed',['error'],{bg:cd,bd:E+'edge',br:3,why:'Same framing in the error hue, header band error-subtle; partial fields stay readable (ref 11 card failed mid-stream).'}),
 F('Rejected or stopped',['disabled'],{bg:cd,bd:'border',br:'d',why:'Plain hairline, body at 60% opacity, receipt line in the footer.'}),
 F('Read-only (history, demo)',['readonly'],{bg:cd,bd:'border-strong',br:'d',why:'Neutral stroke, no hover, footer shows the outcome line only.'}),
])
comp('M12','CardShell: header, tile, title and context',cd,{pressed:'the header is not a button; collapse is (M13)',disabled:'n/a',loading:'title and icon are known from card.open, so the header never skeletons'},[
 F('AI title',['ai','default'],{bg:A+'wash',tx:'fg',br:'d',why:'Faint AI wash shared by the card, with a hairline below the header.'}),
 F('AI context',['ai'],{bg:A+'wash',tx:'fg-muted',br:'d',why:'One muted context line uses slash separators. The footer owns provenance.'}),
 F('AI tile',['ai'],{bg:A+'soft',ic:A+'solid',br:'d',why:'36px tonal tile radius 8 with a solid 20px domain icon.'}),
 F('Neutral header',['default','readonly'],{bg:cd,tx:'fg',br:'d',why:'Data cards use a neutral wash, ink title and quiet context line.'}),
 F('Neutral tile',['default'],{bg:N+'soft',ic:'fg-muted',br:'d',why:'Bulk domain icon on the neutral tile.'}),
 F('Hover (collapsible header)',['hover'],{bg:N+'subtle',tx:'fg',br:'d',why:'Collapsible headers tint on hover; the chevron button is the target.'}),
 F('Focus-visible',['focus'],{bd:'ring',tx:'fg',br:3,why:'Ring on the collapse button, never on the band.'}),
 F('Collapsed',['selected'],{bg:A+'wash',tx:'fg',br:'d',why:'Header and the quiet context line remain. Body and footer collapse together.'}),
 F('Warning band',['warning'],{bg:W+'subtle',tx:'fg',ic:W+'solid',br:'d',why:'Attention cards use the warning tile, signature edge and quiet footer status.'}),
 F('Error band',['error'],{bg:E+'subtle',tx:'fg',ic:E+'solid',br:'d',why:'Failed cards use semantic error framing. The title stays ink.'}),
 F('Success (applied) header',['success'],{bg:cd,tx:'fg',ic:S+'fg',br:'d',why:'Card returns to the neutral wash. Applied is a footer status.'}),
 F('Edited header',['edited'],{bg:cd,tx:'fg',ic:'fg-muted',br:'d',why:'The card returns to neutral. The footer says "Edited by you".'}),
])
comp('M13','CardShell: header controls (overflow, collapse)',cd,{loading:'n/a',success:'n/a',warning:'n/a',error:'n/a',ai:'n/a',edited:'n/a'},[
 F('Default',['default'],{bg:N+'soft',ic:'fg-muted',br:'d',why:'32px tonal controls. Overflow uses vertical solid dots and collapse uses a linear chevron.'}),
 F('Hover',['hover'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'Stronger fill, ink icon, tooltip with arrow (rule 21).'}),
 F('Pressed',['pressed'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'scale 0.94.'}),
 F('Focus-visible',['focus'],{bg:N+'soft',bd:'ring',ic:'fg',br:3,why:'Ring follows radius 6.'}),
 F('Open (menu showing)',['selected'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'Holds the pressed tone while its menu is open.'}),
 F('Disabled',['disabled','readonly'],{bg:N+'subtle',ic:'fg-subtle',br:'d',why:'Only when the card is read-only; usually hidden instead.'}),
])
comp('M14','CardShell: footer zone',cd,{hover:'zones are not targets; their buttons are',pressed:'n/a',focus:'n/a',selected:'n/a',edited:'see meta "Edited 1 field"'},[
 F('Default (pending meta)',['default','ai'],{bg:cd,bd:N+'line',tx:'fg-muted',br:'d',why:'Same surface as the body, hairline on top (rule 22). The meta line carries selected count and one source disclosure. The CTA row has up to two buttons.'}),
 F('Still writing',['loading','disabled'],{bg:cd,bd:N+'line',tx:'fg-muted',br:'d',why:'CTAs visible but aria-disabled with "Still writing" (03 rule 7).'}),
 F('Applied receipt',['success'],{bg:cd,bd:N+'line',tx:S+'fg',ic:S+'fg',br:'d',why:'"Applied 2 fields · 12:41" as plain meta; Undo uses its arrow and a nested tag (ref 5.2 AI Elements Confirmation in-place swap).'}),
 F('Rejected receipt',['readonly'],{bg:cd,bd:N+'line',tx:'fg-muted',br:'d',why:'"Rejected. Nothing changed." muted, Undo for 8s.'}),
 F('Waiting on you',['warning'],{bg:cd,bd:N+'line',tx:W+'fg',br:'d',why:'Left meta reads "Waiting on you" only when the card is the last thing blocking; otherwise counts.'}),
 F('Failed',['error'],{bg:cd,bd:N+'line',tx:E+'fg',br:'d',why:'"Couldn\'t write Stage. HubSpot timed out." with Retry this card (outline).'}),
 F('Edited meta',['edited'],{bg:cd,bd:N+'line',tx:'fg-muted',br:'d',why:'"Edited 1 field" muted; the edited row carries the marker.'}),
])
comp('M15','Body block: field change table',cd,{pressed:'the row is not a button; its checkbox and actions are'},[
 F('Field label',['default'],{tx:'fg-muted',br:'d',why:'Five semantic columns keep field, current and proposed values on the same row.'}),
 F('Old value',['default','readonly'],{tx:'fg-muted',br:'d',why:'Muted with a 1px line-through in control-line; still readable (7.4:1+) so a wrong old value can be spotted (02 R5).'}),
 F('New value, AI-proposed',['ai','default'],{bg:A+'subtle',bd:A+'line',tx:'fg',ic:A+'solid',br:'d',why:'The proposed value in ink on an AI-subtle chip with a 6px ai-solid dot: data stays ink, provenance is the tint (rule 3).'}),
 F('Row hover',['hover'],{bg:N+'subtle',tx:'fg',br:'d',why:'Subtle tint; per-row accept and reject tonal icon buttons fade in (rule 15, 20).'}),
 F('Row focus-visible (J/K)',['focus'],{bg:N+'subtle',bd:'ring',tx:'fg',br:3,why:'Tinted row plus 2px leading accent in --ring inside the row (rule 18, 26).'}),
 F('Accepted (selected)',['selected'],{bg:B+'subtle',bd:B+'solid',tx:'fg',ic:B+'solid',br:3,why:'Brand-subtle fill with a 2px leading brand bar and a checked box; never an end-to-end outline (rule 26).'}),
 F('Rejected',['disabled'],{tx:'fg-muted',ic:'fg-muted',br:'d',why:'Row at 60% opacity, new value struck, "Won\'t change" in muted.'}),
 F('Edited by you',['edited'],{bg:N+'soft',tx:'fg',ic:'fg-muted',br:'d',why:'Value chip turns neutral with a user glyph: the AI marker is gone because a person owns it now (rule 3).'}),
 F('Applied',['success'],{tx:'fg',ic:S+'fg',br:'d',why:'Value in ink, bold tick in success-fg, "was $120,000" muted below.'}),
 F('Write failed',['error'],{bg:E+'subtle',tx:'fg',ic:E+'solid',br:'d',why:'Error-subtle row, reason in error-fg, Retry link.'}),
 F('Conflict (changed since)',['warning'],{bg:W+'subtle',tx:'fg',ic:W+'solid',br:'d',why:'"Changed by Dev 2m ago" in warning-fg; Approve shows both values.'}),
 F('Value streaming',['loading'],{bg:N+'soft',br:'d',why:'The shared micro loader occupies the value slot while the row arrives.'}),
 F('No permission',['readonly'],{tx:'fg-subtle',ic:'fg-subtle',br:'d',why:'Lock glyph, "View only", no actions.'}),
])
comp('M16','Body block: key and value, metric, timeline, checklist, quote',cd,{},[
 F('Key',['default'],{tx:'fg-muted',br:'d',why:'Muted 12/16 key; value in ink; numbers in Geist Mono tabular (02 R9).'}),
 F('Value',['default','readonly'],{tx:'fg',br:'d',why:'Ink 13/20 500.'}),
 F('Flagged value (good)',['success'],{tx:S+'fg',ic:S+'fg',br:'d',why:'Up arrow glyph plus word: colour only when meaning is known (02 K12).'}),
 F('Flagged value (risk)',['warning'],{tx:W+'fg',ic:W+'solid',br:'d',why:'Amber with arrow and word, e.g. "Usage down 22%".'}),
 F('Flagged value (critical)',['error'],{tx:E+'fg',ic:E+'solid',br:'d',why:'Red only for broken or overdue facts, with glyph.'}),
 F('AI-suggested value',['ai'],{bg:A+'subtle',bd:A+'line',tx:'fg',ic:A+'solid',br:'d',why:'Same AiValue chip as the diff row, with "Use 40" when it can be applied (rule 3).'}),
 F('Copy on hover',['hover','pressed'],{bg:N+'subtle',tx:'fg',ic:'fg-muted',br:'d',why:'Value row tints; copy icon button appears; click morphs to check.'}),
 F('Focus-visible',['focus'],{bd:'ring',tx:'fg',br:3,why:'Ring on the copy button.'}),
 F('Metric big number',['default'],{tx:'fg',br:'d',why:'Geist Mono 24/32 600.'}),
 F('Timeline past dot',['default'],{el:N+'solid',tx:'fg-muted',br:3,why:'6px neutral-solid dots on a hairline; time in muted mono.'}),
 F('Timeline now',['selected'],{el:'fg',tx:'fg',br:3,why:'8px ink dot with a 2px canvas ring and "Now".'}),
 F('Timeline next (AI-planned)',['ai'],{bd:A+'solid',tx:'fg-muted',br:3,why:'Hollow ai-solid ring: a step Raya plans to take.'}),
 F('Checklist unchecked',['default'],{bd:N+'edge',tx:'fg',br:3,why:'16px box, 1px control-line (3:1).'}),
 F('Checklist checked',['selected','success'],{el:B+'fill',ic:B+'on-fill',tx:'fg',br:3,why:'Brand fill with on-fill check; label stays ink (no strike, it is a choice not a todo).'}),
 F('Checklist disabled',['disabled'],{bg:N+'subtle',bd:N+'line',tx:'fg-subtle',br:'d',why:'Muted, with reason in the tooltip.'}),
 F('Checklist human-edited',['edited'],{el:B+'fill',ic:B+'on-fill',tx:'fg',br:3,why:'Same as checked plus "You" mono tag at the end.'}),
 F('Quote and evidence',['default','readonly'],{bg:N+'soft',bd:N+'edge',tx:'fg',br:'d',why:'Neutral-subtle well, 2px left rule in the source-type colour, attribution muted (02 quote primitive).'}),
 F('Quote highlighted (jumped to)',['ai'],{bg:A+'subtle',tx:'fg',br:'d',why:'AI-subtle tint fades over 1200ms after 800ms hold (ref 6 "click opens source with highlight").'}),
 F('Skeleton slot',['loading'],{bg:N+'soft',br:'d',why:'Bars in neutral-soft, never the AI hue (PLAN skeleton rule).'}),
])
comp('M17','Body block: record list and mini table',cd,{edited:'n/a in a list; edits happen on the record'},[
 F('Row default',['default','readonly'],{tx:'fg',ic:'fg-muted',br:'d',why:'40px rows: avatar or logo 24, name ink 500, one metric right-aligned mono muted.'}),
 F('Row hover',['hover'],{bg:N+'subtle',tx:'fg',br:'d',why:'Tint plus a trailing Open arrow (rule 15).'}),
 F('Row pressed',['pressed'],{bg:N+'soft',tx:'fg',br:'d',why:'Opens the peek to the left of the panel (09 SF7).'}),
 F('Row focus-visible',['focus'],{bg:N+'subtle',bd:'ring',tx:'fg',br:3,why:'Inner ring plus leading accent.'}),
 F('Row selected (add to list)',['selected'],{bg:B+'subtle',bd:B+'solid',tx:'fg',br:3,why:'Brand-subtle plus 2px leading bar; corner check on the avatar.'}),
 F('Row new (AI-found)',['ai'],{tx:'fg',ic:A+'solid',br:'d',why:'"New" AI tag after the name; no row tint.'}),
 F('Row no access',['disabled'],{tx:'fg-subtle',br:'d',why:'Lock glyph, no hover.'}),
 F('Table header',['default'],{bg:N+'soft',tx:'fg-muted',br:'d',why:'12/600 muted on neutral-soft; mono for numeric columns, right aligned.'}),
 F('Cell flagged',['warning','error'],{tx:W+'fg',ic:W+'solid',br:'d',why:'Only exceptions get colour plus glyph.'}),
 F('Row loading',['loading'],{bg:N+'soft',br:'d',why:'Skeleton rows equal to the mono total in the header (03 T8).'}),
 F('Row success (added)',['success'],{tx:'fg',ic:S+'fg',br:'d',why:'Tick after "Added" for the undo window.'}),
])
comp('M18','Body block: email draft',cd,{pressed:'n/a'},[
 F('Fields (To, Subject)',['default'],{tx:'fg',br:'d',why:'Label muted 12, values ink; recipient as an avatar chip.'}),
 F('Body, AI-written',['ai','default'],{bg:cd,bd:A+'line',tx:'fg',br:'d',why:'Plain ink body with a 2px ai-line left rule: the stroke and band already say AI; body stays readable (PALETTE AI cards).'}),
 F('Hover (editable)',['hover'],{bg:N+'subtle',tx:'fg',br:'d',why:'Tint plus an "Edit" ghost button on the body.'}),
 F('Editing (focus)',['focus','selected'],{bg:cd,bd:'ring',tx:'fg',br:3,why:'Inline editor with the standard ring; refine presets (Shorter, Warmer, Add next step) as AI chips under it (ref 7.5 Superhuman).'}),
 F('Edited by you',['edited'],{bg:cd,bd:N+'line',tx:'fg',br:'d',why:'Left rule goes neutral, "Edited by you" chip in header.'}),
 F('Writing (streaming)',['loading'],{bg:cd,tx:'fg',br:'d',why:'Body streams like prose; Send stays disabled "Still writing".'}),
 F('Sending window',['warning'],{bg:cd,tx:'fg',br:'d',why:'Body dims to 60%, footer "Sending to Maya Patel" with Undo and 10s ring (03 T10).'}),
 F('Sent',['success','readonly'],{tx:'fg-muted',ic:S+'fg',br:'d',why:'Read-only muted body, "Sent 12:41".'}),
 F('Send failed',['error'],{bg:E+'subtle',tx:'fg',ic:E+'solid',br:'d',why:'Banner block at top: "Gmail didn\'t send it." Retry.'}),
 F('Disabled (no mailbox)',['disabled'],{tx:'fg-subtle',br:'d',why:'"Connect Gmail to send" banner replaces Send.'}),
])
comp('M19','Body block: inline banner (partial, empty, notice)',cd,{pressed:'see its buttons',selected:'n/a',edited:'n/a'},[
 F('Info',['default'],{bg:X+'subtle',tx:'fg',ic:X+'solid',br:'d',why:'Tonal band, bulk icon on a slightly stronger tile, title 13/600, one line body (rule 14).'}),
 F('Partial (warning)',['warning'],{bg:W+'subtle',tx:'fg',ic:W+'solid',br:'d',why:'"Calendar didn\'t answer. Meetings after Dec 1 may be missing." plus Retry Calendar.'}),
 F('Error',['error'],{bg:E+'subtle',tx:'fg',ic:E+'solid',br:'d',why:'What failed plus the fix; never "Something went wrong" (03 T12).'}),
 F('Success',['success'],{bg:S+'subtle',tx:'fg',ic:S+'solid',br:'d',why:'Rare in cards; only for a bulk result.'}),
 F('AI note',['ai'],{bg:A+'subtle',tx:'fg',ic:A+'solid',br:'d',why:'"Raya inferred the amount from the order form."'}),
 F('Empty',['readonly','disabled'],{bg:N+'soft',tx:'fg-muted',ic:'fg-muted',br:'d',why:'"No meetings in the last 30 days." Neutral, no illustration.'}),
 F('Loading',['loading'],{bg:N+'soft',tx:'fg-muted',br:'d',why:'Only when a block is re-fetched: "Refreshing" with the skeleton pulse.'}),
 F('Dismiss hover',['hover'],{bg:N+'soft',ic:'fg',br:'d',why:'Linear close in a 28 hit area (rule 19).'}),
 F('Focus',['focus'],{bd:'ring',ic:'fg',br:3,why:'4px inner padding keeps the ring off the banner edge (rule 18).'}),
])
const cta=(id,name,rows,na)=>comp(id,name,cd,na,rows)
cta('M20','CTA: solid primary (Send, dialog confirm)',[
 F('Default',['default'],{bg:B+'fill',tx:B+'on-fill',ic:B+'on-fill',br:3,why:'The one solid per region (rule 1). Dark uses green-600 so the fill clears 3:1 on the card (fixes the under-3:1 gap found in 06 §6.4).'}),
 F('Hover',['hover'],{bg:B+'fill-hover',tx:B+'on-fill',br:'d',why:'One step darker in both modes (dark lands on --primary so white keeps 5.75:1); the rest state carries the 3:1 edge, 100ms.'}),
 F('Pressed',['pressed'],{bg:B+'fill-hover',tx:B+'on-fill',br:'d',why:'scale 0.97, 100ms (ref 5 button press).'}),
 F('Focus-visible',['focus'],{bg:B+'fill',bd:'ring',tx:B+'on-fill',br:3,why:'Ring 2px at 2px offset.'}),
 F('Disabled (empty)',['disabled'],{bg:N+'soft',tx:'fg-subtle',ic:'fg-subtle',br:'d',why:'aria-disabled with a reason tooltip; exempt from contrast but still 4.3:1+.'}),
 F('Loading',['loading'],{bg:B+'fill',tx:B+'on-fill',br:3,why:'Width-locked; 14px spinner after 300ms only (useDelayedFlag).'}),
 F('Done',['success'],{bg:B+'fill',ic:B+'on-fill',br:3,why:'Icon morphs to a check for 1200ms, then the button leaves with its card footer.'}),
],{selected:'buttons are not selectable',warning:'n/a',error:'errors show next to the button',ai:'AI actions use M25',edited:'n/a',readonly:'hidden when read-only'})
cta('M21','CTA: tonal primary (card commit: Apply, Approve, Send)',[
 F('Default',['default'],{bg:B+'subtle',bd:B+'edge',tx:B+'fg',ic:B+'solid',br:3,why:'Primary inside a card is tonal, not solid (rule 1; 02 R5): brand-subtle fill, 1px brand edge at 3:1+, label 13/600, bulk icon and kbd chip "A".'}),
 F('Hover',['hover'],{bg:B+'soft',bd:B+'edge',tx:B+'fg',ic:B+'solid',br:3,why:'Fill one step deeper; label still 5.4:1+.'}),
 F('Pressed',['pressed'],{bg:B+'soft',bd:B+'edge',tx:B+'fg',br:3,why:'scale 0.97.'}),
 F('Focus-visible',['focus'],{bg:B+'subtle',bd:'ring',tx:B+'fg',br:3,why:'Ring outside the edge.'}),
 F('Disabled ("Still writing")',['disabled'],{bg:N+'subtle',bd:N+'line',tx:'fg-subtle',br:'d',why:'Neutral and flat, reason on hover and focus.'}),
 F('Loading ("Applying")',['loading'],{bg:B+'subtle',bd:B+'edge',tx:B+'fg',br:3,why:'Label swaps to the present tense, spinner after 300ms, width locked.'}),
 F('Success',['success'],{tx:S+'fg',ic:S+'fg',br:'d',why:'The button leaves; the footer becomes the receipt (ref 5.2).'}),
],{selected:'n/a',warning:'n/a',error:'see the footer failed state',ai:'see M25',edited:'n/a',readonly:'hidden'})
cta('M22','CTA: outline secondary (Edit, Open record, Retry this card)',[
 F('Default',['default'],{bd:N+'edge',tx:'fg',ic:'fg',br:3,why:'Transparent fill, 1px control-line (4.84:1 light, 6.51:1 dark), ink label, linear icon.'}),
 F('Hover',['hover'],{bg:N+'subtle',bd:N+'edge',tx:'fg',br:3,why:'Neutral-subtle fill.'}),
 F('Pressed',['pressed'],{bg:N+'soft',bd:N+'edge',tx:'fg',br:3,why:'scale 0.97.'}),
 F('Focus-visible',['focus'],{bd:'ring',tx:'fg',br:3,why:'Ring.'}),
 F('Disabled',['disabled'],{bd:N+'line',tx:'fg-subtle',br:'d',why:'Hairline edge, subtle label.'}),
 F('Loading',['loading'],{bd:N+'edge',tx:'fg',br:3,why:'Spinner after 300ms.'}),
],{selected:'n/a',success:'n/a',warning:'n/a',error:'n/a',ai:'n/a',edited:'n/a',readonly:'hidden'})
cta('M23','CTA: link (sources and other low-emphasis text)',[
 F('Default',['default'],{tx:X+'fg',ic:X+'fg',br:'d',why:'Action blue with an arrow icon; destructive-adjacent links (Discard) are always underlined (rule 1).'}),
 F('Hover',['hover'],{tx:X+'fg',br:'d',why:'Underline appears (2px); colour holds so it stays 4.5:1 in both modes.'}),
 F('Pressed',['pressed'],{tx:X+'fg',br:'d',why:'No scale for text links.'}),
 F('Focus-visible',['focus'],{bd:'ring',tx:X+'fg',br:3,why:'Ring around the link box, radius 4.'}),
 F('Disabled',['disabled'],{tx:'fg-subtle',br:'d',why:'No underline, reason tooltip.'}),
],{selected:'n/a',loading:'navigation is instant',success:'n/a',warning:'n/a',error:'n/a',ai:'n/a',edited:'n/a',readonly:'shown in read-only'})
cta('M24','CTA: destructive (Reject in cards, Delete chat in dialogs)',[
 F('Tonal default (in cards)',['default'],{bg:E+'subtle',bd:E+'edge',tx:E+'fg',ic:E+'fg',br:3,why:'Reject is tonal error so it reads as a real choice, not grey text (feedback 3).'}),
 F('Tonal hover',['hover'],{bg:E+'soft',bd:E+'edge',tx:E+'fg',br:3,why:'Deeper fill.'}),
 F('Tonal pressed',['pressed'],{bg:E+'soft',bd:E+'edge',tx:E+'fg',br:3,why:'scale 0.97.'}),
 F('Focus-visible',['focus'],{bg:E+'subtle',bd:'ring',tx:E+'fg',br:3,why:'Same ring as every control (rule 18).'}),
 F('Solid (confirm dialog)',['error'],{bg:E+'fill',bd:E+'edge',tx:E+'on-fill',br:3,why:'Only in "Delete this chat?"; dark adds the 1px error edge because the fill alone is under 3:1 on the card.'}),
 F('Disabled',['disabled'],{bg:N+'subtle',bd:N+'line',tx:'fg-subtle',br:'d',why:'Flat neutral.'}),
 F('Loading',['loading'],{bg:E+'subtle',bd:E+'edge',tx:E+'fg',br:3,why:'"Rejecting" with spinner after 300ms.'}),
],{selected:'n/a',success:'n/a',warning:'n/a',ai:'n/a',edited:'n/a',readonly:'hidden'})
cta('M25','CTA: AI action (Draft with Raya, Ask why, Retry with fewer)',[
 F('Default',['default','ai'],{bg:A+'wash',bd:A+'edge',tx:A+'fg',ic:A+'solid',br:3,why:'Gradient fill plus 1px gradient stroke, ai-fg label, ai-mark glyph (rule 3; PALETTE AI actions).'}),
 F('Hover',['hover'],{bg:A+'soft',bd:A+'edge',tx:A+'fg',br:3,why:'Fill flattens to ai-soft so the hover reads.'}),
 F('Pressed',['pressed'],{bg:A+'soft',bd:A+'edge',tx:A+'fg',br:3,why:'scale 0.97.'}),
 F('Focus-visible',['focus'],{bg:A+'wash',bd:'ring',tx:A+'fg',br:3,why:'The ring stays --ring green, one ring everywhere (rule 18).'}),
 F('Disabled',['disabled'],{bg:N+'subtle',bd:N+'line',tx:'fg-subtle',br:'d',why:'Loses the gradient: no AI offer, no AI colour.'}),
 F('Loading',['loading'],{bg:A+'wash',bd:A+'edge',tx:A+'fg',br:3,why:'Label "Drafting" and a 14px ai-solid spinner after 300ms.'}),
 F('AI solid (Apply 3 suggestions)',['selected'],{bg:A+'fill',bd:A+'edge',tx:A+'on-fill',br:3,why:'AI-scoped confirm only; keeps the gradient stroke because the dark fill is under 3:1 alone.'}),
],{success:'turns into the result',warning:'n/a',error:'n/a',edited:'n/a',readonly:'hidden'})
comp('M26','Undo button with countdown tag',cd,{selected:'n/a',warning:'n/a',ai:'n/a',edited:'n/a'},[
 F('Default (counting)',['default','loading'],{bg:N+'subtle',bd:N+'edge',tx:'fg',ic:'fg',br:3,why:'A real md button: undo icon, "Undo", mono "8s", 17px nested tonal tag (feedback 3). Neutral: undo is safe, not an error.'}),
 F('Countdown tag',['loading'],{bg:S+'soft',tx:S+'fg',br:'d',why:'Nested tonal tag in Geist Mono. The count stays legible beside the Undo glyph.'}),
 F('Hover',['hover'],{bg:N+'soft',bd:N+'edge',tx:'fg',br:3,why:'Countdown pauses while hovered or focused, so it never expires under the pointer.'}),
 F('Pressed',['pressed'],{bg:N+'soft',bd:N+'edge',tx:'fg',br:3,why:'scale 0.97; card restores (reverse of the receipt swap).'}),
 F('Focus-visible',['focus'],{bg:N+'subtle',bd:'ring',tx:'fg',br:3,why:'Countdown pauses on focus too; Cmd Z works from anywhere in the thread.'}),
 F('Done ("Restored")',['success'],{tx:S+'fg',ic:S+'fg',br:'d',why:'Receipt reads "Restored" for 2s, then the card is back to awaiting.'}),
 F('Expired',['disabled','readonly'],{tx:'fg-muted',br:'d',why:'Button fades out; meta keeps the time "Applied 12:41".'}),
 F('Undo failed',['error'],{tx:E+'fg',ic:E+'solid',br:'d',why:'"Couldn\'t undo. Stage was changed in HubSpot." with Open record.'}),
])
const tag=(id,name,rows,na,on=cd)=>comp(id,name,on,na,rows)
tag('M27','Provenance and sources in the card footer',[
 F('Default',['default','ai'],{bg:cd,tx:'fg-muted',br:'d',why:'A quiet underlined disclosure combines author and source count once.'}),
 F('Hover',['hover'],{bg:cd,tx:'fg',br:'d',why:'Text deepens on hover and retains its underline.'}),
 F('Pressed',['pressed'],{bg:cd,tx:'fg',br:'d',why:'Press gives a short scale response.'}),
 F('Focus-visible',['focus'],{bg:cd,bd:'ring',tx:'fg-muted',br:3,why:'Standard focus ring follows the control.'}),
 F('Open',['selected'],{bg:cd,tx:'fg-muted',br:'d',why:'Disclosure opens the source details.'}),
 F('Edited by you (replaces it)',['edited'],{bg:N+'soft',bd:N+'line',tx:'fg-muted',ic:'fg-muted',br:'d',why:'A person\'s edit swaps provenance to "Edited by you" with a user glyph.'}),
 F('Read-only',['readonly'],{bg:cd,tx:'fg-muted',br:'d',why:'In exports the author appears as static footer text.'}),
],{loading:'n/a',success:'n/a',warning:'n/a',error:'n/a',disabled:'n/a'},cd)
const st=(s,k,h,why,icon)=>F(s,k,{bg:`tone-${h}-soft`,bd:`tone-${h}-line`,tx:`tone-${h}-fg`,ic:icon||`tone-${h}-solid`,br:'d',why})
tag('M28','Status chips (static)',[
 st('Working',['loading','ai'],'ai','AI-soft with a 6px ai-solid dot: "Working". Static; the mark is the motion.'),
 st('Waiting on you',['warning'],'warning','Amber with a 12px bulk user glyph: the one chip that asks for the person.'),
 st('Applied',['success'],'success','Emerald with a bold tick; success is a badge, never a fill (PALETTE usage).'),
 st('Sent',['success','readonly'],'success','Emerald, "Sent 12:41" mono time.'),
 F('Edited by you',['edited'],{bg:N+'soft',bd:N+'line',tx:'fg',ic:'fg-muted',br:'d',why:'Neutral with a user glyph and ink text: ownership is human, not a status hue.'}),
 st('Draft',['ai','default'],'ai','AI-soft "Draft": made by Raya, not sent.'),
 st('Failed',['error'],'error','Rose with a cross glyph.'),
 F('Stopped',['disabled'],{bg:N+'soft',bd:N+'line',tx:'fg-muted',ic:N+'solid',br:'d',why:'Neutral with a square glyph.'}),
 F('Skipped or rejected',['disabled','readonly'],{bg:N+'soft',bd:N+'line',tx:'fg-muted',br:'d',why:'Neutral; nothing went wrong.'}),
 F('Queued "Sends next"',['loading'],{bg:N+'soft',bd:N+'line',tx:'fg-muted',ic:'fg-muted',br:'d',why:'Neutral with a clock glyph, mono ordinal when more than one.'}),
 F('Offline "Sends when online"',['disabled'],{bg:N+'soft',bd:N+'line',tx:'fg-muted',br:'d',why:'Neutral; it will happen by itself.'}),
 F('Stale "As of 10:42"',['readonly'],{bg:N+'soft',bd:N+'line',tx:'fg-muted',br:'d',why:'Neutral with Refresh in the footer.'}),
],{default:'every chip is a state',hover:'static chips do not react (01 principle 7)',pressed:'static',focus:'not focusable',selected:'n/a'})
tag('M29','Suggestion follow-up chips',[
 F('Default',['default','ai'],{bg:A+'wash',bd:A+'edge',tx:A+'fg',ic:A+'solid',br:3,why:'Fully rounded pill with a subtle wash, 1px AI edge and a spark: AI-clickable reads as AI and as clickable (rule 3; ref 10.2 Shape of AI suggestions).'}),
 F('Hover',['hover'],{bg:A+'soft',bd:A+'edge',tx:A+'fg',br:3,why:'Flattens to ai-soft, 100ms (ref 10 suggestion hover).'}),
 F('Pressed',['pressed'],{bg:A+'soft',bd:A+'edge',tx:A+'fg',br:3,why:'scale 0.97, then fills the composer (never runs a write) and the chips leave.'}),
 F('Focus-visible',['focus'],{bg:A+'wash',bd:'ring',tx:A+'fg',br:3,why:'Ring; arrow keys move along the chip row.'}),
 F('Disabled (run live)',['disabled'],{bg:N+'soft',bd:N+'line',tx:'fg-subtle',br:'d',why:'Older turns\' chips go flat while a run is live, then hide.'}),
 F('Read-only (history)',['readonly'],{tx:'fg-muted',br:'d',why:'Not shown on older turns; only the latest turn keeps its chips.'}),
],{selected:'n/a',loading:'clicking fills the box instantly',success:'n/a',warning:'n/a',error:'n/a',edited:'n/a'},cv)
comp('M30','Message actions (copy, like, dislike, retry, versions)',cv,{warning:'n/a',ai:'n/a',edited:'n/a'},[
 F('Icon default',['default','readonly'],{ic:'fg-muted',br:'d',why:'28px ghost icon buttons, 16px linear icons in muted (7.5:1 light, 10.5:1 dark); visible on the latest turn, on hover for older ones (01 §1.9 Claude action bar).'}),
 F('Icon hover',['hover'],{bg:N+'soft',ic:'fg',br:'d',why:'Neutral-soft disc, ink icon, tooltip with arrow and kbd (rule 21).'}),
 F('Icon pressed',['pressed'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'scale 0.92 for 100ms.'}),
 F('Focus-visible',['focus'],{bd:'ring',ic:'fg',br:3,why:'Ring radius 8.'}),
 F('Copy: copied',['success'],{tx:S+'fg',ic:S+'fg',br:'d',why:'Copy morphs to a bold check plus "Copied" for 1500ms, then morphs back (rule 9).'}),
 F('Like: active',['selected'],{bg:B+'subtle',ic:B+'solid',br:'d',why:'Fills to bulk in brand green with a 1 to 1.2 to 1 pop; dislike clears (mutually exclusive) (rule 9).'}),
 F('Dislike: active',['selected'],{bg:N+'soft',ic:'fg',br:'d',why:'Fills to bulk in ink, not red (feedback is not an error); a reason popover opens below.'}),
 F('Retry: in progress',['loading'],{ic:'fg',tx:'fg-muted',br:'d',why:'Icon turns once per 800ms while the new turn starts, label "Retrying"; stops when the new mark appears.'}),
 F('Retry: done (versions)',['success'],{tx:'fg-muted',ic:'fg-muted',br:'d',why:'Mono "2 / 2" stepper with ghost arrows appears at full size (01 §1.9: avoid the tiny control).'}),
 F('Disabled (run live)',['disabled'],{ic:'fg-subtle',br:'d',why:'Retry disabled while this turn is live: "Stop first".'}),
 F('Copy failed',['error'],{ic:E+'solid',tx:E+'fg',br:'d',why:'Rare: "Couldn\'t copy" in error-fg for 1500ms.'}),
])
comp('M31','Turn notices: error, partial, stopped, stall, offline',cv,{pressed:'see buttons',selected:'n/a',edited:'n/a',ai:'n/a'},[
 F('Error notice',['error'],{bg:E+'subtle',tx:'fg',ic:E+'solid',br:'d',why:'Tonal banner in the turn: bulk icon on error-soft tile, "Gmail didn\'t answer. Nothing was sent." plus Try again (outline) and the fix (tonal) (ref 11.2 SAP, 11.3 MUI retryable).'}),
 F('Partial notice',['warning'],{bg:W+'subtle',tx:'fg',ic:W+'solid',br:'d',why:'"3 of 4 done. Calendar didn\'t answer." with Retry Calendar (ref 11.7 Shape of AI follow up).'}),
 F('Stopped notice',['default','readonly'],{bg:N+'soft',tx:'fg',ic:N+'solid',br:'d',why:'"Stopped. Nothing was sent." with Resume and Edit request (ref 11.6 Linear stop).'}),
 F('Stall notice (30s)',['loading'],{bg:N+'soft',tx:'fg',ic:'fg-muted',br:'d',why:'"Taking longer than usual." with Keep waiting and Stop; neutral (ref 11.4).'}),
 F('Offline strip',['disabled'],{bg:N+'soft',tx:'fg',ic:'fg-muted',br:'d',why:'Above the composer: "You\'re offline. Runs already started keep going." (03 T15).'}),
 F('Back online',['success'],{bg:S+'subtle',tx:'fg',ic:S+'solid',br:'d',why:'"Back online" for 2s, then leaves.'}),
 F('Hover on action',['hover'],{bg:N+'soft',tx:'fg',br:'d',why:'Buttons inside follow M21 to M24.'}),
 F('Focus',['focus'],{bd:'ring',tx:'fg',br:3,why:'Focus moves to Try again on error (ref 11.4).'}),
])
comp('M32','Approval row actions (per field accept and reject)',cd,{loading:'n/a',warning:'see M15 conflict',ai:'the row carries the AI marker',edited:'see M15',readonly:'hidden'},[
 F('Accept default',['default'],{bg:S+'subtle',bd:S+'edge',ic:S+'fg',br:3,why:'24px tonal success icon button with a plain bold tick (rule 20: no tick in a circle).'}),
 F('Reject default',['default'],{bg:N+'subtle',bd:N+'edge',ic:'fg',br:3,why:'24px tonal neutral icon button with a plain cross.'}),
 F('Hover',['hover'],{bg:S+'soft',bd:S+'edge',ic:S+'fg',br:3,why:'Deeper fill, tooltip "Accept field A".'}),
 F('Pressed',['pressed'],{bg:S+'soft',bd:S+'edge',ic:S+'fg',br:3,why:'scale 0.94.'}),
 F('Focus-visible',['focus'],{bd:'ring',ic:S+'fg',br:3,why:'Ring.'}),
 F('Accepted (on)',['selected','success'],{bg:S+'soft',bd:S+'edge',ic:S+'fg',br:3,why:'Stays pressed (aria-pressed), bulk check; the other clears.'}),
 F('Rejected (on)',['error'],{bg:N+'soft',bd:N+'edge',ic:'fg',br:3,why:'Cross stays pressed; row dims (M15).'}),
 F('Disabled',['disabled'],{bg:N+'subtle',bd:N+'line',ic:'fg-subtle',br:'d',why:'While the card is still writing.'}),
])
comp('M33','Utility pills: Jump to latest, 1 waiting, 1 queued',cv,{selected:'n/a',success:'n/a',error:'n/a',ai:'n/a',edited:'n/a',readonly:'n/a'},[
 F('Jump to latest',['default'],{bg:cd,bd:N+'edge',tx:'fg',ic:'fg',br:3,why:'Card pill, control-line edge, --shadow-md, mono "12 new lines" (ref 3 scroll follow).'}),
 F('Hover',['hover'],{bg:N+'subtle',bd:N+'edge',tx:'fg',br:3,why:'Subtle fill.'}),
 F('Pressed',['pressed'],{bg:N+'soft',bd:N+'edge',tx:'fg',br:3,why:'scale 0.97.'}),
 F('Focus',['focus'],{bd:'ring',tx:'fg',br:3,why:'Ring.'}),
 F('1 waiting',['warning'],{bg:W+'soft',bd:W+'edge',tx:W+'fg',ic:W+'solid',br:3,why:'Amber pill when an awaiting card is off screen (03 T9).'}),
 F('1 queued',['loading'],{bg:N+'soft',bd:N+'edge',tx:'fg-muted',br:3,why:'Neutral pill when the queued bubble is off screen.'}),
 F('Disabled',['disabled'],{tx:'fg-subtle',br:'d',why:'n/a in practice: pills hide instead.'}),
])
comp('M34','Tooltip (with arrow)',cv,{hover:'not interactive',pressed:'n/a',focus:'n/a',selected:'n/a',disabled:'n/a',loading:'n/a',success:'n/a',warning:'n/a',error:'n/a',ai:'n/a',edited:'n/a'},[
 F('Default',['default','readonly'],{bg:'inverse',tx:'inverse-fg',br:'d',why:'Inverse ink in light, raised with hairline in dark (rule 21); 12/500, kbd chips in Geist Mono.'}),
])
export default C
