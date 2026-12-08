import { useEffect, useMemo, useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { Empty, Menu, Modal, MoreMenu, Select } from '../components/ui'
import { CardGrid, PreviewCard } from '../components/Cards'
import { Dashboard } from '../components/Charts'
import { ShareDialog } from '../components/Share'
import { PageHead } from '../components/PageHead'
import { ListCard, ListRow } from '../components/List'
import { ReportFoot } from '../components/Report'
import { ArtifactsCollection, ArtifactDetailHeader, ArtifactUnavailable } from '../features/artifacts'
import { roster, userName } from '../admin'
import { rel } from '../time'
import { ARTIFACT_VERSION, FRAME_CSS, FRAME_TOKENS, RECIPES, REFRESH, ROLES, WHY, accessLabel, accessOf, artifactOf, artifactsOf, audienceLine, kindLabel, generalOf, htmlOf, levelOf, logged, peopleOf, pipelineScorecard, recipeVer, replayPage, refreshDue, refreshPage, sharePatch, sourcePath, starterArtifacts, typeOf } from '../artifacts'

/* Artifacts (10 Nov 2026, src/artifacts.js). What Raya produced that people keep and share: pages written from a conversation,
   scorecards, published briefs and reports.
   #/artifacts lists the ones you can open. #/artifacts/<id> shows 1, or says why you cannot open it.
   Every recipe artifact is an interactive dashboard (components/Charts.jsx). Its card preview and its download are a still page of
   the same view, in a sandboxed frame with no scripts. Where it came from (the conversation), what it read (the connectors) and
   when its data was last read (refresh) are in Details, from the page's menu.
   Sharing has 3 levels (Only you, Named people, Everyone in your org) and no public link. Simulated: it is stored in this browser.
   Design system components: PageHead, PreviewCard, ListCard, ShareDialog, Segmented, Select, Menu, Empty. styles/artifact.css sizes the frame. */

const TONE = { me: '', people: 'paused', org: 'booked' }
const useArtifacts = () => {
  const { state, dispatch, getState } = useStore()
  const save = fn => dispatch({ type: 'set', key: 'published', value: fn(getState().published || {}) })
  return { state, save }
}

export function Artifacts({ id, modern = false }) {
  return id ? <ArtifactPage id={id} modern={modern} /> : <ArtifactList modern={modern} />
}

function ArtifactList({ modern }) {
  const { state, save } = useArtifacts()
  const { go, notify, newId, send, dispatch } = useStore()
  const [type, setType] = useState('')
  // First visit: Raya makes the starters you do not have yet, once (src/artifacts.js starterArtifacts). Once, so a starter you delete
  // stays deleted. 10 Nov 2026, later: it used to run only on an empty page, so 1 artifact of your own hid all 11. The tests switch this off
  // (raya_no_starters, set by tests/lib.mjs fresh) so each one starts from an empty page.
  useEffect(() => {
    // Apps (8 Dec 2026): templates are their own tab, so the new page no longer makes 11 apps in your name on first visit.
    if (modern || state.artifactStarters) return
    let off = false; try { off = !!localStorage.getItem('raya_no_starters') } catch {}
    if (off) return
    const made = starterArtifacts(state, newId)
    if (!Object.keys(made).length) return
    dispatch({ type: 'set', key: 'published', value: { ...(state.published || {}), ...made } }); dispatch({ type: 'set', key: 'artifactStarters', value: true })
  }, [])
  const all = artifactsOf(state).filter(a => accessOf(state, a).ok)
  const types = [...new Set(all.map(a => typeOf(a).label))].sort(), rows = all.filter(a => !type || typeOf(a).label === type)
  // A scorecard starts private. Its numbers are read now and saved with it, so they do not move after it is shared.
  const create = () => {
    const sc = pipelineScorecard(state), aid = newId('art')
    save(p => ({ ...p, [aid]: { v: ARTIFACT_VERSION, title: 'Pipeline scorecard', kind: 'scorecard', audience: 'me', people: [], at: sc.at, byId: state.user?.Id || null, data: sc } }))
    notify('Scorecard made. Only you can open it until you share it.')
    go('/artifacts/' + aid)
  }
  // A page starts as a conversation: the ask goes to chat, and Raya's reply carries the artifact.
  const ask = text => { dispatch({ type: 'set', key: 'sideChat', value: send(text) }) }
  const item = ([, r]) => ({ label: r.title(state, { accountId: null }).replace(': Company', ''), sub: `Ask Raya: "${r.ask}"`, icon: r.icon, onClick: () => ask(r.ask) })
  const recipes = Object.entries(RECIPES)
  const items = [...recipes.map(item), '-', { label: 'Pipeline scorecard', sub: '6 numbers, fixed when it is made', icon: 'metrics', onClick: create }]
  // Templates tab: every recipe (asks Raya) plus the scorecard (made at once, no AI cost).
  const templates = [
    ...recipes.filter(([k]) => k !== 'account').map(([k, r]) => ({ ...item([k, r]), sub: `${r.type}. Ask Raya: "${r.ask}"` })),
    { label: 'Pipeline scorecard', sub: 'Scorecard. 6 numbers, made now, no AI cost', icon: 'metrics', onClick: create },
  ]
  // The same actions as the open app, from the card's menu: open, download (pages), copy link, delete (yours).
  const removeApp = a => { const id = a.id, kept = a; save(p => { const n = { ...p }; delete n[id]; return n }); notify('App deleted.', { label: 'Undo', onClick: () => { const rest = { ...kept }; delete rest.id; save(p => ({ ...p, [id]: rest })); notify('App is back.') } }) }
  const copyApp = a => { navigator.clipboard?.writeText(window.location.origin + window.location.pathname + '#/artifacts/' + a.id); notify('Link copied.') }
  const downloadApp = a => { const url = URL.createObjectURL(new Blob([pageDoc(a)], { type: 'text/html' })), link = document.createElement('a'); link.href = url; link.download = a.title.replace(/[^\w]+/g, '-').toLowerCase() + '.html'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); notify('Downloaded. The file is a copy: anyone you send it to can read it.') }
  const actionsOf = a => {
    const acc = accessOf(state, a), mine = acc.ok && acc.role === 'owner', canEdit = acc.ok && (mine || acc.role === 'editor')
    return [
      { id: 'open', label: 'Open', icon: 'right', onSelect: () => go('/artifacts/' + a.id) },
      ...(a.kind === 'page' && a.html && canEdit ? [{ id: 'download', label: 'Download as a page', icon: 'download', onSelect: () => downloadApp(a) }] : []),
      { id: 'copy', label: 'Copy link', icon: 'link', onSelect: () => copyApp(a) },
      ...(mine ? [{ id: 'delete', label: 'Delete', icon: 'trash', theme: 'error', separate: true, onSelect: () => removeApp(a) }] : []),
    ]
  }
  if (modern) return <ArtifactsCollection state={state} artifacts={all} items={items} templates={templates} actionsOf={actionsOf} />
  const add = <Menu align="right" width={320} items={items} trigger={({ open, toggle }) => <button className="btn primary" aria-haspopup="menu" aria-expanded={open} onClick={toggle}><Icon name="plus" />New app<Icon name="chev" /></button>} />
  return (
    <>
      <PageHead hero title="Apps" desc="Made by you and your coworkers.">
        {types.length > 1 && <Select className="input select" aria-label="Type" value={type} onChange={e => setType(e.target.value)}><option value="">All types</option>{types.map(t => <option key={t}>{t}</option>)}</Select>}
        {add}
      </PageHead>
      <div className="page-body">
        {/* Cards that show the artifact itself (10 Nov 2026, Mothi: "make artifacts card style like attached image"). */}
        {rows.length ? <CardGrid wide label="Apps">
          {rows.map(a => <PreviewCard key={a.id} preview={<ArtifactThumb a={a} />} icon={typeOf(a).icon} title={a.title} sub={`${typeOf(a).label} · ${accessLabel(a)}`} time={rel(a.refresh?.lastAt || a.at)} onOpen={() => go('/artifacts/' + a.id)} />)}
        </CardGrid> : <Empty icon="file" title="No apps yet" body="Ask Raya for a page, or make a scorecard. Each one says who can open it." show>{add}</Empty>}
      </div>
    </>
  )
}
// The artifact's own page, small, on its card. It cannot be clicked, focused or read aloud: the card's button is the control.
function ArtifactThumb({ a }) {
  const doc = useMemo(() => pageDoc({ ...a, html: htmlOf(a) }), [a.html, a.data, a.title])
  return <iframe title="" tabIndex={-1} loading="lazy" sandbox="allow-same-origin" srcDoc={doc} />
}

// The whole document for the frame, and for Download: today's tokens, the app's font faces, the frame stylesheet, then Raya's page.
function pageDoc(a) {
  const cs = getComputedStyle(document.documentElement)
  const vars = FRAME_TOKENS.map(t => `${t}:${cs.getPropertyValue(t).trim()}`).join(';')
  const faces = [...document.styleSheets].flatMap(sh => { try { return [...sh.cssRules] } catch { return [] } }).filter(r => r.constructor.name === 'CSSFontFaceRule').map(r => r.cssText).join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${a.title.replace(/[<&]/g, '')}</title><style>${faces}:root{${vars}}${FRAME_CSS}</style></head><body>${a.html}</body></html>`
}
function ArtifactPage({ id, modern }) {
  const { state, save } = useArtifacts()
  const { go, notify, dispatch } = useStore()
  const [sharing, setSharing] = useState(false)
  const a = artifactOf(state, id), acc = accessOf(state, a)
  const mine = acc.ok && acc.role === 'owner', canEdit = acc.ok && (acc.role === 'owner' || acc.role === 'editor')
  const [filter, setFilter] = useState({}), [details, setDetails] = useState(false), [replayed, setReplayed] = useState(null)
  const patch = p => save(all => ({ ...all, [id]: { ...all[id], ...p } }))
  const refresh = quiet => {
    const r = refreshPage(state, a)
    if (!r.ok) { if (!quiet) notify(r.why, r.need ? { label: 'Connectors', onClick: () => go('/connectors?cat=' + r.need) } : undefined); return }
    patch(r.patch); setReplayed(null); if (!quiet) notify(r.changed ? 'Refreshed. The numbers changed.' : 'Refreshed. Nothing changed.')
  }
  // A page set to refresh every day or week reads again when its owner opens it and it is due. Simulated: no server runs it overnight.
  useEffect(() => { if (mine && a.kind === 'page' && refreshDue(a)) refresh(true) }, [id, mine])
  // The breadcrumb's last item is the page title (1 h1), so the body does not repeat it.
  const crumb = <nav className="crm-breadcrumb grow" aria-label="Breadcrumb"><button className="link-button" onClick={() => go('/apps')}>Apps</button><Icon name="right" /><h1 className="artifact-crumb-title truncate" aria-current="page">{acc.ok ? a.title : 'No access'}</h1></nav>
  // No access says why, and shows nothing of the artifact: not its title, not its owner.
  if (!acc.ok && modern) return <ArtifactUnavailable reason={WHY[acc.why]} />
  if (!acc.ok) return (
    <>
      <div className="page-hero row gap8">{crumb}</div>
      <div className="page-body"><Empty icon="lock" title="You cannot open this" body={WHY[acc.why]} show><button className="btn" onClick={() => go('/apps')}>Back to Apps</button></Empty></div>
    </>
  )
  const src = sourcePath(a), chat = a.source?.chatId && (state.chats || []).find(c => c.id === a.source.chatId)
  const copy = () => { const url = window.location.origin + window.location.pathname + '#/artifacts/' + id; navigator.clipboard?.writeText(url); notify(levelOf(a) === 'me' ? 'Link copied. Only you can open it until you share it.' : `Link copied. It opens for: ${accessLabel(a).toLowerCase()}.`) }
  const remove = () => { const kept = a; save(p => { const n = { ...p }; delete n[id]; return n }); go('/apps'); notify('App deleted.', { label: 'Undo', onClick: () => { const rest = { ...kept }; delete rest.id; save(p => ({ ...p, [id]: rest })); notify('App is back.') } }) }
  const isPage = a.kind === 'page' && !!a.html, recipe = RECIPES[a.recipe], isDash = isPage && !!recipe?.view
  // A dashboard's filter is the viewer's own and is not saved: it slices the saved data, so everyone starts from the same numbers.
  // The page as 1 HTML file: styles inside, no script. It is a copy; who can open the artifact does not travel with the file.
  const download = () => { const url = URL.createObjectURL(new Blob([pageDoc(a)], { type: 'text/html' })), link = document.createElement('a'); link.href = url; link.download = a.title.replace(/[^\w]+/g, '-').toLowerCase() + '.html'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); notify('Downloaded. The file is a copy: anyone you send it to can read it.') }
  const orgName = state.workspace?.name || `${(state.user?.Name || 'Your').split(' ')[0]}'s workspace`
  // Each action shares the viewer's existing permission check in both layouts.
  const actions = [
    ...(isPage && canEdit ? [{ id: 'refresh', label: 'Refresh data', icon: 'refresh', onSelect: () => refresh(false) }] : []),
    { id: 'copy', label: 'Copy link', icon: 'link', onSelect: copy },
    ...(isPage && canEdit ? [{ id: 'download', label: 'Download as a page', icon: 'download', onSelect: download }] : []),
    ...(isPage ? [{ id: 'details', label: 'Details', icon: 'info', onSelect: () => setDetails(true) }] : []),
    ...(mine ? [{ id: 'delete', label: 'Delete', icon: 'trash', theme: 'error', separate: true, onSelect: remove }] : []),
  ]
  const legacyActions = actions.flatMap(({ separate, theme, onSelect, ...action }) => [
    ...(separate ? ['-'] : []), { ...action, danger: theme === 'error', onClick: onSelect },
  ])
  return (
    <>
      {modern ? <ArtifactDetailHeader artifact={a} state={state} actions={actions} onShare={mine ? () => setSharing(true) : undefined} />
        : <div className="page-hero row gap8">
          {crumb}
          <span className={'status ' + TONE[levelOf(a)]} title={audienceLine(state, a)}>{accessLabel(a)}</span>
          {mine && <button className="btn primary" onClick={() => setSharing(true)}><Icon name="people" />Share</button>}
          <MoreMenu label="More artifact actions" items={legacyActions} />
        </div>}
      <div className={modern ? undefined : 'page-body narrow'} data-artifact-viewer-body={modern ? '' : undefined}><div className="stack16">
        {isDash && <Dashboard spec={recipe.view(a.data, filter)} filters={recipe.filters?.(a.data) || []} value={filter} onFilter={(k, v) => setFilter(f => ({ ...f, [k]: v }))} />}
        {isPage ? (isDash ? null : <p className="muted">This artifact was made by an older version of Raya. Refresh it from the menu to see it.</p>)
          : a.kind === 'scorecard' && a.data ? (
            <ListCard label={a.title}>
              {a.data.rows.map(r => <ListRow key={r.key} title={r.label} onOpen={() => go(r.to)} sub={r.note} trail={<span className={'list-card-value' + (r.tone === 'warn' ? ' late' : '')}>{r.value}</span>} />)}
            </ListCard>
          ) : <ListCard label={a.title}><ListRow title={src ? 'Open the ' + kindLabel(a.kind).toLowerCase() : 'Published ' + kindLabel(a.kind).toLowerCase()} onOpen={src ? () => go(src) : undefined} sub={`Published ${rel(a.at)}. It shows what it said then.`} /></ListCard>}

        {!isPage && <p className="muted small">{kindLabel(a.kind)} by {userName(state, a.byId)}. Can open it: {audienceLine(state, a)}.</p>}
        <ReportFoot at={a.refresh?.lastAt || a.at}>{isPage ? 'An interactive dashboard over a saved copy of your data. Filters change the view, not the data.' : a.kind === 'scorecard' ? `Read ${a.data?.deals ?? 0} open deals. The numbers were fixed when it was made.` : 'Shared as it was when published.'}</ReportFoot>
      </div></div>
      {/* Where it came from, what it read, when, who can open it, and what happened to it. On demand, from the menu. */}
      {details && <Modal title="Details" onClose={() => setDetails(false)} size="medium" foot={<><span className="grow" /><button className="btn primary" onClick={() => setDetails(false)}>Done</button></>}>
        <ListCard label="Where this came from">
          <ListRow title="Conversation" sub={a.source?.starter ? `A starter Raya made for you. Ask "${a.source.prompt}" in chat to make your own.` : a.source?.prompt ? `You asked: "${a.source.prompt}"` : 'Not made from a conversation.'}
            trail={chat ? <button className="btn sm" onClick={() => { setDetails(false); dispatch({ type: 'set', key: 'sideChat', value: chat.id }) }}>Open chat</button> : null} />
          <ListRow title="Read from" sub={(a.connectors || []).map(c => `${c.app} (${c.label})`).join(', ') || 'Nothing.'}
            trail={<button className="btn ghost sm" onClick={() => { setDetails(false); go('/connectors') }}>Connectors</button>} />
          <ListRow title="Data" sub={`Last read ${rel(a.refresh?.lastAt || a.at)}. Read ${a.refresh?.runs || 1} ${(a.refresh?.runs || 1) === 1 ? 'time' : 'times'}.`}
            trail={canEdit ? <><Select className="input select" aria-label="Refresh" value={a.refresh?.policy || 'manual'} onChange={e => { patch({ refresh: { ...(a.refresh || {}), policy: e.target.value } }); notify(e.target.value === 'manual' ? 'It refreshes when you ask.' : `It refreshes ${e.target.value === 'daily' ? 'every day' : 'every week'}, when you open it.`) }}>{REFRESH.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
              <button className="btn sm" onClick={() => refresh(false)}><Icon name="refresh" />Refresh</button></> : <span className="list-card-value">{REFRESH.find(x => x[0] === (a.refresh?.policy || 'manual'))[1]}</span>} />
          <ListRow title="Sharing" sub={levelOf(a) === 'me' ? 'Only you can open it.' : `${accessLabel(a)}: ${audienceLine(state, a)}. They see the page as ${userName(state, a.byId)}'s access produced it.`} />
          {/* The record (10 Nov 2026, record.js): which recipe version made this page, a fingerprint of what it read and of the result,
             and Replay, which runs that version on the saved input and says whether the result is the same. */}
          {isPage && <ListRow title="Record" sub={replayed ? (replayed.ok ? (replayed.same ? `Replayed. Same result: ${replayed.output}.` : `Replayed. Different result: ${replayed.output}, expected ${replayed.want}.`) : replayed.why)
            : a.record ? `${RECIPES[a.recipe]?.type || 'Recipe'} recipe "${a.recipe}", version ${a.record.ver}. Input ${a.record.input}, result ${a.record.output}. ${(a.records || []).length} ${(a.records || []).length === 1 ? 'read' : 'reads'} on record.` : `Recipe "${a.recipe}", version ${recipeVer(a.recipe)}. Made before Raya kept inputs.`}
            trail={<button className="btn sm" onClick={() => setReplayed(replayPage(a))}><Icon name="history" />Replay</button>} />}
          <ListRow title="History" sub={(a.log || []).slice(-3).reverse().map(e => `${userName(state, e.byId)} ${e.what}, ${rel(e.at)}`).join('. ') || 'Nothing yet.'} />
        </ListCard>
      </Modal>}
      {sharing && <ShareDialog title={a.title} owner={{ id: a.byId, name: userName(state, a.byId), email: state.user?.Email || '' }} people={peopleOf(a)} roster={roster(state)} general={generalOf(a)} orgRole={a.orgRole || 'viewer'} orgName={orgName} roles={ROLES}
        onCopy={copy} onClose={() => setSharing(false)}
        onChange={n => { const p = sharePatch(n.people, n.general, n.orgRole); patch({ ...p, log: logged(a, p.audience === 'me' ? 'made private' : p.audience === 'org' ? 'shared with the org' : `shared with ${p.people.length} named`, state.user?.Id) }); notify('Access updated.') }} />}
    </>
  )
}
