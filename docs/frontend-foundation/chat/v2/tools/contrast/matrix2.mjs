const C=[]
const comp=(id,name,on,na,rows)=>C.push({id,name,on,na,rows})
const N='tone-neutral-',B='tone-brand-',A='tone-ai-',S='tone-success-',W='tone-warning-',E='tone-error-',X='tone-action-'
const cv='chat-canvas', cd='chat-card', ov='chat-overlay'
const F=(s,k,o)=>({s,k,...o})
comp('K1','Composer container',cv,{pressed:'n/a',selected:'see "Recording"',success:'n/a'},[
 F('Rest, Agent',['default'],{bg:cd,bd:A+'edge',tx:'fg-muted',br:3,why:'Plain surface with a 1px AI outline. The focus shadow stays outside.'}),
 F('Hover',['hover'],{bg:cd,bd:N+'edge',tx:'fg-muted',br:3,why:'Border to control-line so the whole box reads as one target.'}),
 F('Focus-within, Agent',['focus','ai'],{bg:cd,bd:A+'edge',tx:'fg',br:3,why:'1px static --ai-gradient border plus a blurred all-sides bloom at 12% (opacity only): Raya may act (PALETTE gradient use; ref 12.1 Doctor Agent prefilled border, rebuilt static).'}),
 F('Focus-within, Ask only',['focus'],{bg:cd,bd:N+'edge',tx:'fg',br:3,why:'No gradient: Ask only changes nothing, so no AI presence (06 §5.1).'}),
 F('Prefilled by Raya',['ai','edited'],{bg:cd,bd:A+'edge',tx:'fg',br:3,why:'Gradient border without focus plus a "Suggested by Raya" tag in the context row; it stays until send even after edits (06 §5.5).'}),
 F('Agent working (live run)',['loading'],{bg:cd,bd:A+'edge',tx:'fg',br:3,why:'Stays enabled. The gradient border holds while Raya answers so presence lives on the composer edge, not an orb (ref 1.4 Apple edge glow; PALETTE "while Raya answers").'}),
 F('Drag over',['selected'],{bg:B+'subtle',bd:B+'edge',tx:B+'fg',br:3,why:'Dashed 1px brand edge, "Drop to attach" in brand-fg; no full-page overlay (03 C3).'}),
 F('Recording',['selected','loading'],{bg:cd,bd:N+'edge',tx:'fg',br:3,why:'Neutral edge: your voice is ink, not AI (06 §0.3). The tools row becomes the recording bar (K11).'}),
 F('Needs you (approval waiting)',['warning'],{bg:cd,bd:'input',tx:'fg-muted',br:'d',why:'Composer stays neutral; the "1 waiting" pill sits above it (M33).'}),
 F('Send failed',['error'],{bg:cd,bd:E+'edge',tx:'fg',br:3,why:'Text and chips restored, 1px error edge, "Not sent. Try again." under the box (06 §5.6).'}),
 F('Offline',['disabled'],{bg:cd,bd:'input',tx:'fg-muted',br:'d',why:'Fully usable; placeholder "Offline. Sends when you\'re back".'}),
 F('Read-only (demo)',['readonly'],{bg:N+'subtle',bd:N+'line',tx:'fg-subtle',br:'d',why:'Same layout, nothing focusable.'}),
])
comp('K2','Composer text',cd,{hover:'n/a',pressed:'n/a',focus:'see K1',disabled:'see K1 read-only',warning:'see K13 counter',error:'see K1'},[
 F('Placeholder',['default'],{tx:'fg-muted',br:'d',why:'"Ask about Northstar Bio" in muted (it is text, 4.5:1) (PALETTE usage).'}),
 F('Typed',['selected'],{tx:'fg',br:'d',why:'15/24 on page, 14/22 in the panel.'}),
 F('Interim dictation',['loading'],{tx:'fg-muted',br:'d',why:'Interim words muted, final words ink; the class flips instantly (ref 8.8 Granola grey until final).'}),
 F('Final dictation',['success'],{tx:'fg',br:'d',why:'Final words ink; new words enter with opacity and 4px rise (06 §6.3).'}),
 F('Landed transcript highlight',['edited'],{bg:N+'soft',tx:'fg',br:'d',why:'Neutral-soft behind text that just landed, fading over 1200ms (03 C5).'}),
 F('Prefilled by Raya',['ai'],{tx:'fg',br:'d',why:'Text stays ink; the border and tag carry provenance.'}),
 F('Mention token (record)',['readonly'],{bg:B+'subtle',bd:B+'line',tx:B+'fg',br:'d',why:'Atomic token in the same tint as a record citation, so "@Northstar Bio" and its citation look related.'}),
])
comp('K3','Attach button (paperclip, opens the context menu)',cd,{success:'n/a',warning:'n/a',ai:'n/a',edited:'n/a',loading:'uploads show on chips'},[
 F('Default',['default'],{bg:N+'soft',ic:'fg',br:'d',why:'32px round tonal button, 18px linear paperclip in ink (8.4:1 light, 10.3:1 dark): distinct from ghost icons, not a bare plus (feedback 8; ref 7.4 Raycast).'}),
 F('Hover',['hover'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'Deeper fill, tooltip "Attach and add context ⌘U".'}),
 F('Pressed',['pressed'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'scale 0.94.'}),
 F('Focus-visible',['focus'],{bg:N+'soft',bd:'ring',ic:'fg',br:3,why:'Ring.'}),
 F('Open',['selected'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'Paperclip swaps to bulk while the menu is open (rule 2).'}),
 F('Disabled (5 files)',['disabled','readonly'],{bg:N+'subtle',ic:'fg-subtle',br:'d',why:'Reason "5 files at most" in the tooltip.'}),
 F('Error (drop rejected)',['error'],{bg:E+'subtle',ic:E+'solid',br:'d',why:'Flashes error-subtle for 1200ms with the reason under the box.'}),
])
comp('K4','Mode segmented control (Agent | Ask only)',cd,{loading:'n/a',success:'n/a',warning:'n/a',error:'n/a',edited:'n/a'},[
 F('Track',['default'],{bg:N+'soft',bd:N+'line',br:'d',why:'28px track radius 8 with 2px inset; two segments with icon and label (feedback round 2: a segmented control, not a dropdown).'}),
 F('Agent selected',['selected','ai'],{bg:A+'wash',bd:A+'edge',tx:A+'fg',ic:A+'solid',br:3,why:'Thumb in the AI gradient fill with a 1px gradient stroke, bulk flash icon: Raya may act (rule 2, rule 3).'}),
 F('Ask only selected',['selected'],{bg:cd,bd:N+'edge',tx:'fg',ic:'fg',br:3,why:'Card-white thumb with a control-line edge and bulk message-question icon: neutral, nothing changes.'}),
 F('Unselected segment',['default'],{tx:'fg-muted',ic:'fg-muted',br:'d',why:'Muted label and linear icon.'}),
 F('Unselected hover',['hover'],{bg:N+'soft',tx:'fg',ic:'fg',br:'d',why:'Soft fill on the segment only.'}),
 F('Pressed',['pressed'],{bg:N+'soft-hover',tx:'fg',br:'d',why:'Thumb slides with transform (150ms --ease-standard).'}),
 F('Focus-visible',['focus'],{bd:'ring',tx:'fg',br:3,why:'Radio group: arrows move, ring on the group (rule 18).'}),
 F('Disabled (recording, read-only)',['disabled','readonly'],{bg:N+'subtle',tx:'fg-subtle',br:'d',why:'Temporarily hidden while recording. The input and recording footer provide status.'}),
])
comp('K5','Agent picker (teammate face, name, role)',cd,{loading:'n/a',success:'n/a',warning:'n/a',error:'n/a',edited:'n/a',ai:'faces carry identity; no AI tint on the trigger'},[
 F('Default',['default'],{bg:N+'soft',tx:'fg',ic:'fg-muted',br:'d',why:'Borderless tonal teammate pill holds a 20px face and the current name. The picker lists roles.'}),
 F('Hover',['hover'],{bg:N+'soft-hover',bd:N+'line',tx:'fg',ic:'fg',br:'d',why:'Deeper fill; tooltip "Choose who handles this ⌘."'}),
 F('Pressed',['pressed'],{bg:N+'soft-hover',tx:'fg',br:'d',why:'scale 0.97.'}),
 F('Focus-visible',['focus'],{bg:N+'soft',bd:'ring',tx:'fg',br:3,why:'Ring.'}),
 F('Open',['selected'],{bg:N+'soft-hover',tx:'fg',br:'d',why:'Open state deepens the tonal fill.'}),
 F('Locked (agent page)',['disabled','readonly'],{bg:N+'subtle',tx:'fg-muted',br:'d',why:'No chevron on an agent page; "Messages go to Sachin" tooltip.'}),
])
comp('K6','Mic split button (mic + voice options)',cd,{success:'n/a',warning:'n/a',ai:'n/a',edited:'n/a'},[
 F('Default',['default'],{bg:N+'soft',ic:'fg',br:'d',why:'32px tonal mic plus a 20px chevron segment: the mic has its own look, never a grey glyph (feedback 8).'}),
 F('Hover',['hover'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'Tooltip "Dictate ⌘⇧M".'}),
 F('Pressed',['pressed'],{bg:N+'soft-hover',ic:'fg',br:'d',why:'scale 0.94; then the bar morphs (K11).'}),
 F('Focus-visible',['focus'],{bd:'ring',ic:'fg',br:3,why:'Ring on each segment.'}),
 F('Arming (permission prompt)',['loading'],{bg:N+'soft',ic:'fg',tx:'fg-muted',br:'d',why:'"Allow the mic to dictate" under the box while the browser prompt is open.'}),
 F('Recording (active)',['selected'],{bg:E+'subtle',ic:E+'solid',br:'d',why:'The recording controls replace the entire normal composer footer.'}),
 F('Blocked',['error','disabled'],{bg:N+'subtle',ic:'fg-subtle',tx:E+'fg',br:'d',why:'Mic with a slash and "Mic is blocked. Allow it in site settings." No fake wave (06 C4b).'}),
 F('Read-only',['readonly'],{bg:N+'subtle',ic:'fg-subtle',br:'d',why:'Not focusable.'}),
])
comp('K7','Send, Stop, Queue',cd,{selected:'n/a',warning:'n/a',ai:'n/a',edited:'n/a'},[
 F('Empty',['disabled','default'],{bg:N+'soft',ic:'fg-subtle',br:'d',why:'aria-disabled with tooltip "Type a message"; arrow still 4.3:1 (06 §5.6).'}),
 F('Ready',['default'],{bg:B+'fill',ic:B+'on-fill',br:3,why:'Brand fill, arrow-up bold; dark uses green-600 so ready vs empty clears 3:1.'}),
 F('Hover',['hover'],{bg:B+'fill-hover',ic:B+'on-fill',br:'d',why:'Tooltip "Send ↵"; one step darker in both modes.'}),
 F('Pressed',['pressed'],{bg:B+'fill-hover',ic:B+'on-fill',br:'d',why:'scale 0.94, arrow springs up 2px (ref 7 send).'}),
 F('Focus-visible',['focus'],{bg:B+'fill',bd:'ring',ic:B+'on-fill',br:3,why:'Ring.'}),
 F('Stop (run live, box empty)',['loading'],{bg:N+'fill',ic:N+'on-fill',br:3,why:'Ink disc with a rounded square, same slot (01 §1.1 Claude send becomes stop).'}),
 F('Stop hover',['hover'],{bg:N+'fill-hover',ic:N+'on-fill',br:3,why:'Tooltip "Stop Esc".'}),
 F('Queue (run live, text typed)',['loading'],{bg:B+'fill',ic:B+'on-fill',br:3,why:'Send stays brand with a 10px clock badge; tooltip "Sends next ↵". A 28px Stop sits to its left.'}),
 F('Steer (planning or running)',['ai'],{bg:B+'fill',ic:B+'on-fill',br:3,why:'Tooltip "Add to this run ↵"; the sent bubble gets the AI steer tag (03 §6).'}),
 F('Sending (guard)',['success'],{bg:B+'fill',ic:B+'on-fill',br:3,why:'One frame only; the button is Stop by the next frame.'}),
 F('Error (send failed)',['error'],{bg:B+'fill',ic:B+'on-fill',br:3,why:'Button returns to Ready; the reason sits under the box.'}),
 F('Read-only',['readonly'],{bg:N+'subtle',ic:'fg-subtle',br:'d',why:'Inert.'}),
])
comp('K8','Scope chip (Asking about Northstar Bio)',cd,{loading:'n/a',success:'n/a',warning:'n/a',error:'n/a',ai:'scope is a fact, not AI'},[
 F('Default',['default'],{bg:X+'subtle',bd:X+'line',tx:X+'fg',ic:X+'solid',br:'d',why:'Info tonal: record glyph (bulk), short name, chevron when switchable; never reads as AI or as an action (06 §6.2).'}),
 F('Hover',['hover'],{bg:X+'soft',bd:X+'line',tx:X+'fg',br:'d',why:'Deeper fill.'}),
 F('Pressed',['pressed'],{bg:X+'soft',tx:X+'fg',br:'d',why:'Opens recent records plus search.'}),
 F('Focus-visible',['focus'],{bg:X+'subtle',bd:'ring',tx:X+'fg',br:3,why:'Ring.'}),
 F('Pinned',['selected'],{bg:X+'soft',bd:X+'edge',tx:X+'fg',ic:X+'solid',br:3,why:'Pin glyph bulk, edge strengthens: scope no longer follows the page.'}),
 F('Locked',['disabled','readonly'],{bg:X+'subtle',bd:X+'line',tx:X+'fg',br:'d',why:'No chevron; "Scope follows this page" on click.'}),
 F('Changed by navigation',['edited'],{bg:N+'soft',tx:X+'fg',br:'d',why:'Accent highlight fades over 1200ms behind the chip (09 T11).'}),
])
comp('K9','Attachment chip',cd,{selected:'n/a',ai:'n/a',edited:'n/a'},[
 F('Uploaded',['default','success'],{bg:N+'soft',bd:N+'line',tx:'fg',ic:'fg-muted',br:'d',why:'Neutral tonal chip (rule 17: never a white box with a grey border): type icon bulk, middle-truncated name, mono size.'}),
 F('Uploading',['loading'],{bg:N+'soft',bd:N+'line',tx:'fg',ic:B+'solid',br:'d',why:'14px determinate ring in brand-solid driven by real progress, only after 300ms; mono % after 10s (03 C3).'}),
 F('Hover',['hover'],{bg:N+'soft-hover',tx:'fg',ic:'fg',br:'d',why:'Remove button shows as a frosted disc (rule 19).'}),
 F('Pressed (remove)',['pressed'],{bg:N+'soft-hover',tx:'fg',br:'d',why:'Disc scales 0.94; chip leaves with opacity and scale, siblings FLIP (ref 7 chip removed).'}),
 F('Focus-visible',['focus'],{bg:N+'soft',bd:'ring',tx:'fg',br:3,why:'Ring; Backspace removes.'}),
 F('Too big or unreadable',['error'],{bg:E+'subtle',bd:E+'line',tx:E+'fg',ic:E+'solid',br:'d',why:'"Too big. Max 25 MB" inline on the chip.'}),
 F('Over the 5 file limit',['warning'],{bg:W+'subtle',bd:W+'line',tx:W+'fg',ic:W+'solid',br:'d',why:'"5 files at most"; the sixth is not added.'}),
 F('In a sent bubble',['readonly','disabled'],{bg:cd,bd:N+'line',tx:'fg',ic:'fg-muted',br:'d',why:'Sits above the bubble on the card surface; opens a preview.'}),
])
comp('K10','Skill, saved prompt and teammate tokens',cd,{loading:'n/a',success:'n/a',warning:'n/a',error:'n/a',edited:'n/a',selected:'n/a'},[
 F('Skill chip (armed)',['default','ai'],{bg:A+'subtle',bd:A+'line',tx:A+'fg',ic:A+'solid',br:'d',why:'A skill is an AI capability, so it wears the AI tint with the ai-mark (rule 3).'}),
 F('Teammate mention',['ai'],{bg:A+'subtle',bd:A+'line',tx:A+'fg',br:'d',why:'Face 16 plus name.'}),
 F('Saved prompt chip',['default'],{bg:N+'soft',bd:N+'line',tx:'fg',ic:'fg-muted',br:'d',why:'A person\'s saved text, so neutral.'}),
 F('Hover',['hover'],{bg:A+'soft',tx:A+'fg',br:'d',why:'Remove disc appears.'}),
 F('Pressed',['pressed'],{bg:A+'soft',tx:A+'fg',br:'d',why:'Opens the skill details.'}),
 F('Focus-visible',['focus'],{bd:'ring',tx:A+'fg',br:3,why:'Ring.'}),
 F('Disabled (skill unavailable)',['disabled','readonly'],{bg:N+'subtle',tx:'fg-subtle',br:'d',why:'"Needs Gmail" tooltip.'}),
])
comp('K11','Recording bar (Dictate and Talk)',cd,{edited:'n/a',ai:'your voice is ink; Raya\'s voice in Talk is K12'},[
 F('Bar surface',['default','loading'],{bg:N+'soft',tx:'fg',br:'d',why:'Neutral-subtle band replacing the tools row, radius 10, no outline (06 "box in a box" rule).'}),
 F('Live waveform bars',['loading'],{el:'fg',br:3,why:'Ink bars, 2.5px wide, scaleY from real RMS (ref 8.1 ElevenLabs live waveform, 12.3 VoiceRx analyser).'}),
 F('Silence and paused bars',['disabled'],{el:'fg-subtle',br:3,why:'Ease flat to a 12% floor line; paused bars dim to subtle (ref 8 silence, pause).'}),
 F('Recording dot and ring',['selected'],{el:E+'solid',tx:'fg',br:3,why:'6px dot with a pulsing ring (scale and opacity), always beside the word "Listening" (ref 12.4 VoiceRx ring).'}),
 F('Timer',['default'],{tx:'fg',br:'d',why:'Geist Mono tabular 0:07; stops while paused.'}),
 F('Pause and resume',['hover','pressed'],{bg:N+'soft',ic:'fg',br:'d',why:'28px tonal icon; pause bars morph to the mic glyph and back (rotate and scale crossfade, 150ms) (rule 9).'}),
 F('Paused label',['warning'],{tx:'fg-muted',ic:'fg-muted',br:'d',why:'"Paused" muted; nothing is wrong.'}),
 F('Cancel',['default'],{bg:N+'soft',ic:'fg',br:'d',why:'28px tonal neutral cross (rule 20); Esc. Discard restores the box exactly.'}),
 F('Done (Dictate)',['success'],{bg:B+'fill',ic:B+'on-fill',br:3,why:'Solid brand check: the one primary of the bar; Enter. Text is already in the box, nothing sends.'}),
 F('Focus-visible',['focus'],{bd:'ring',ic:'fg',br:3,why:'Ring on each control.'}),
 F('Mode switch Dictate or Talk',['selected'],{bg:cd,bd:N+'edge',tx:'fg',br:3,why:'Mini segmented control, neutral thumb; Talk shows its AI tint only once Raya speaks.'}),
 F('No speech (8s)',['warning'],{tx:'fg-muted',br:'d',why:'"Didn\'t catch that." in muted; the bar stays.'}),
 F('Mic lost mid-take',['error'],{bg:E+'subtle',tx:'fg',ic:E+'solid',br:'d',why:'"Mic disconnected. Your words so far are kept." with Resume.'}),
 F('Read-only',['readonly'],{tx:'fg-subtle',br:'d',why:'Never shown in demos.'}),
])
comp('K12','Talk mode: Raya speaking',cd,{hover:'see controls',pressed:'see controls',focus:'see controls',disabled:'n/a',edited:'n/a',readonly:'n/a'},[
 F('Listening to you',['default','selected'],{bg:N+'soft',tx:'fg',br:'d',why:'Same ink waveform as Dictate.'}),
 F('Sending your turn',['loading'],{bg:N+'soft',tx:'fg-muted',br:'d',why:'Bars collapse into a line that hands off to the turn mark.'}),
 F('Raya speaking',['ai'],{bg:A+'subtle',bd:A+'edge',tx:A+'fg',br:3,why:'Bars switch to the AI gradient and follow the reply audio level: your voice is ink, Raya\'s voice is AI (ref 1.2 Gemini direction, 8.6 ChatGPT voice in chat).'}),
 F('Waiting on you (approval)',['warning'],{bg:W+'subtle',tx:W+'fg',br:'d',why:'Talk never approves by voice: "Approve on screen to continue."'}),
 F('Turn done',['success'],{bg:N+'soft',tx:'fg-muted',br:'d',why:'Returns to listening after 600ms.'}),
 F('Error',['error'],{bg:E+'subtle',tx:'fg',ic:E+'solid',br:'d',why:'"Couldn\'t play the reply. It\'s in the thread."'}),
])
comp('K13','Counter, hint line, restored-draft strip',cd,{hover:'n/a',pressed:'n/a',focus:'see links',selected:'n/a',ai:'n/a',edited:'n/a',loading:'n/a'},[
 F('Hint line',['default'],{tx:'fg-muted',br:'d',why:'"Goes to Sachin, Outbound" 12/16 muted after 400ms idle (03 C2).'}),
 F('Counter near limit',['warning'],{tx:W+'fg',br:'d',why:'Mono "7,412 / 8,000" from 7,000 characters.'}),
 F('Counter over limit',['error'],{tx:E+'fg',br:'d',why:'"412 over. Shorten or attach as a file." Send aria-disabled.'}),
 F('Restored draft strip',['success','readonly'],{bg:N+'soft',tx:'fg',ic:'fg-muted',br:'d',why:'"Restored your draft" with a Discard link (underlined), 6s (08 recovery).'}),
 F('Disabled',['disabled'],{tx:'fg-subtle',br:'d',why:'Hidden in read-only.'}),
])
comp('K14','Menus: attach menu, agent menu, @ mentions, / commands',ov,{loading:'remote results append without moving the highlight',success:'n/a',warning:'n/a',error:'n/a',edited:'n/a'},[
 F('Surface',['default'],{bg:ov,bd:N+'line',tx:'fg',br:'d',why:'Overlay: hairline, --shadow-md, radius 12, 4px inset rows radius 8 (PLAN concentric radius).'}),
 F('Group header',['readonly'],{tx:'fg-muted',br:'d',why:'12/600 muted sentence case: "Records", "Teammates", "Skills".'}),
 F('Row default',['default'],{tx:'fg',ic:'fg-muted',br:'d',why:'Leading bulk icon on a 24px tonal tile (informative), name ink, one-line purpose muted.'}),
 F('Row active (keyboard or hover)',['hover','focus'],{bg:N+'soft',tx:'fg',ic:'fg',br:'d',why:'Tonal fill only; aria-activedescendant keeps focus in the textarea (06 §6.5).'}),
 F('Row pressed',['pressed'],{bg:N+'soft-hover',tx:'fg',br:'d',why:'Picks on pointer up.'}),
 F('Row current (agent menu)',['selected'],{bg:N+'soft',tx:'fg',ic:B+'solid',br:'d',why:'Check in brand-solid on the current teammate; never an outline (rule 26).'}),
 F('AI row (skills, "Ask Raya to find")',['ai'],{tx:A+'fg',ic:A+'solid',br:'d',why:'Skill rows carry the ai-mark and ai-fg name.'}),
 F('Action row ("Create new", "Manage prompts")',['default'],{tx:X+'fg',ic:X+'fg',br:'d',why:'Action blue with a leading icon, after a divider (rule 4).'}),
 F('Disabled row',['disabled'],{tx:'fg-subtle',ic:'fg-subtle',br:'d',why:'"Needs Gmail" as the purpose line.'}),
 F('Kbd chip',['readonly'],{bg:N+'soft',bd:N+'line',tx:'fg-muted',br:'d',why:'Geist Mono 11, radius 4.'}),
 F('Empty',['readonly'],{tx:'fg-muted',br:'d',why:'"No match for acm" plus "Ask Raya to find it" AI row.'}),
])
export default C
