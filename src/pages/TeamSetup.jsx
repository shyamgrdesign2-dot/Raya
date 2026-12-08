import { useState } from 'react'
import Icon from '../icons'
import { useStore } from '../store'
import { isAdmin, leadWrite } from '../admin'
import { METHODS } from '../revops/schema'
import { periodLabel, periodOf, periodsNear } from '../revops/periods'
import { dealTotals } from '../teamSetup'
import { Segmented, Select, SettingsSection, Toggle, money } from '../components/ui'
import { ListCard, ListRow } from '../components/List'
import DataTable from '../components/DataTable'
import { EntityList, useEditor, useRevOps } from '../components/RevOps'
import { Reasoning } from '../components/Reasoning'
import { TeamChat } from '../components/TeamChat'
import { AskAdminNote } from './Admin'
import { now, rel } from '../time'

/* Settings > People and approvals: the sales team, territories, quotas and lead routing (11 Nov 2026, at Mothi's ask).
   Each page is the chat for its job, then tables whose columns are the schema's fields (components/RevOps.jsx). The rules live in
   src/revops; this file only adds the columns worked out from the model (who covers a territory, the deals closing in a period). Admins only: the reducer checks the role again (admin.js admTeam). */
const n = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`
const none = text => <span className="muted">{text}</span>

// On the team page, under the chat: teams, then every member with team, territories and today's quota.
export function TeamLists() {
  const { state } = useStore(), { model } = useRevOps()
  if (!isAdmin(state)) return null
  const members = model.list('member'), book = model.quotas
  return <>
    <EntityList kind="team" id="set-teams" title="Teams" why="A team groups members. A routing rule can send leads to a team, and a team's quota is the sum of its members'." empty="No team yet. Ask above, or add one here."
      extra={[{ k: 'size', label: 'Members', w: 110, cell: t => n(members.filter(x => x.teamId === t.id).length, 'member') }]} />
    <EntityList kind="member" id="set-team-list" title="Sales team" why="Everyone who can own a lead or carry a quota. People who sign in are here already."
      cells={{ name: m => m.name + (m.userId ? '' : ' (added here)') }}
      extra={[{ k: 'quota', label: 'Quota today', w: 160, cell: m => { const q = book.current(m.id, now()); return q ? `${money(q.amount)} · ${periodLabel(q.period)}` : none('No quota') } }]} />
  </>
}

function Territories() {
  const { model, ctx } = useRevOps(), map = model.territories, tally = map.tally(ctx.subjects), placed = Object.values(tally).reduce((k, v) => k + v, 0)
  return <>
    <EntityList kind="territory" id="set-territories" title="Territories" why={<>A lead falls in a territory when every rule holds. The most specific territory wins. <strong data-emph="">{placed} of {n(ctx.subjects.length, 'lead')}</strong> fall in one.</>}
      empty="No territory yet. Name one and say which leads fall in it."
      extra={[{ k: 'cover', label: 'Covered by', w: 220, cell: t => { const c = map.cover(t.id); return c.members.length ? c.members.map(x => x.name).join(', ') + (c.via.id !== t.id ? `, through ${c.via.name}` : '') : none('Nobody covers it') } },
        { k: 'leads', label: 'Leads', w: 100, cell: t => n(tally[t.id] || 0, 'lead') }]} />
    <TeamChat scope="territories" />
  </>
}

function Quotas() {
  const { state } = useStore(), { model } = useRevOps(), ed = useEditor('quota'), [period, setPeriod] = useState(periodOf(now()))
  const book = model.quotas, totals = dealTotals(state, period), members = model.list('member'), teams = model.list('team'), when = periodLabel(period)
  const set = (r, has) => <button className="btn sm" onClick={() => ed.edit({ ownerId: r.id, period, amount: book.get(r.id, period) })}>{has ? 'Change' : 'Set'}</button>
  const amount = v => v ? money(v) : none('No quota'), name = { k: 'name', label: 'Name', w: 220, cell: r => <span className="truncate">{r.name}</span> }
  return <>
    <SettingsSection id="set-quotas" title="Quotas" why={<><strong data-emph="">{members.filter(m => book.member(m.id, period)).length} of {n(members.length, 'member')}</strong> have a quota for {when}. A number that is not set stays empty: Raya does not split a year or guess.</>}
      action={<Segmented label="Period" value={period} onChange={setPeriod} opts={periodsNear(now()).map(p => ({ id: p, label: periodLabel(p) }))} />}>
      <div className="stack16">
        <DataTable id="rev-quota-members" plain rows={members} rowKey={m => m.id} first={name} columns={[
          { k: 'team', label: 'Team', w: 160, cell: m => <span className="truncate">{model.label(m.teamId) || none('No team')}</span> },
          { k: 'deals', label: `Deals closing in ${when}`, w: 260, cell: m => { const t = totals[m.id]; return <span className="truncate">{t ? [t.won && `${money(t.won)} won`, t.open && `${money(t.open)} open`].filter(Boolean).join(', ') : none('None')}</span> } },
          { k: 'quota', label: 'Quota', w: 170, num: true, cell: m => { const q = book.member(m.id, period); return q && !book.get(m.id, period) ? `${money(q)} from 4 quarters` : amount(q) } },
          { k: 'set', label: '', w: 100, cell: m => set(m, book.get(m.id, period)) }]} />
        {teams.length > 0 && <DataTable id="rev-quota-teams" plain rows={teams} rowKey={t => t.id} first={{ ...name, label: 'Team' }} columns={[
          { k: 'how', label: 'From', w: 420, cell: t => { const x = book.team(t.id, period); return <span className="truncate">{x.own ? 'Set on the team' : x.amount ? `The sum of its ${n(x.of, 'member')}` : x.of ? `${x.set} of ${n(x.of, 'member')} have a quota, so there is no total` : 'No members'}</span> } },
          { k: 'quota', label: 'Quota', w: 170, num: true, cell: t => amount(book.team(t.id, period).amount) },
          { k: 'set', label: '', w: 100, cell: t => set(t, book.team(t.id, period).own) }]} />}
      </div>
      {ed.modal}
    </SettingsSection>
    <TeamChat scope="quotas" />
  </>
}

function Routing() {
  const { state } = useStore(), { model, ctx, run } = useRevOps(), router = model.router, [why, setWhy] = useState(null)
  const rules = model.list('rule'), members = model.list('member'), waiting = ctx.subjects.filter(s => !router.of(s.id)), fallback = model.data.settings.fallbackId
  // The dry run of "Route": the same call the command makes, so the list shows exactly what will happen, turn by turn.
  const plan = router.assign(waiting, now()).decisions, ready = plan.filter(d => d.memberId), routed = router.log.sort((x, y) => String(y.at).localeCompare(String(x.at)))
  const move = (r, dir) => ({ label: dir < 0 ? 'Move up' : 'Move down', icon: dir < 0 ? 'up' : 'down', disabled: dir < 0 ? r.order <= 1 : r.order >= rules.length, onClick: () => run({ name: 'moveRule', fields: { id: r.id, dir } }, true) })
  const wrote = routed.filter(x => leadWrite(state, x).written).length
  return <>
    {/* What lead routing is (user, 8 Dec 2026: "somewhere you need to explain what this lead routing is"). */}
    <SettingsSection id="set-routing-how" title="How lead routing works" why="When a new lead comes in, Raya decides which teammate owns it. You set the rules once.">
      <ol data-routing-how="">
        <li><b>1. A lead arrives</b><span>From a form, an event, an import or a website visit.</span></li>
        <li><b>2. Rules run from the top</b><span>The first rule that matches, and has someone free, wins. Round robin takes turns.</span></li>
        <li><b>3. No match goes to the fallback</b><span>Pick who catches leftovers, or leave them unassigned.</span></li>
        <li><b>4. You route them</b><span>Nothing moves until you press Route. Every owner change has Why, history and Undo.</span></li>
      </ol>
    </SettingsSection>
    <EntityList kind="rule" id="set-rules" title="Routing rules" why="Rules run from the top. The first that applies, and has someone to give the lead to, wins."
      empty="No rule yet. Without a rule or a fallback, a new lead stays unassigned." fresh={{ when: [], method: 'roundRobin', on: true }} menu={r => [move(r, -1), move(r, 1), '-']}
      cells={{ name: r => `${r.order}. ${r.name}`, method: r => model.locate(r.toId, ['member']) ? none('1 person') : METHODS[r.method],
        on: r => <Toggle on={r.on} label={`${r.name} is on`} onChange={() => run({ name: 'saveRule', fields: { id: r.id, on: !r.on } }, true)} /> }} />
    <SettingsSection id="set-fallback" title="Leads no rule claims" why={fallback ? `They go to ${model.label(fallback)}.` : 'They stay unassigned. Pick someone to catch them, or leave it empty.'}
      action={<Select className="input select" aria-label="Fallback" value={fallback || ''} onChange={e => run({ name: 'setFallback', fields: { memberId: e.target.value } }, true)}>
        <option value="">Nobody</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</Select>} />
    <SettingsSection id="set-route" title="Leads to route" why={waiting.length ? `${ready.length} of ${n(waiting.length, 'lead')} have someone to go to. Nothing moves until you route them.` : 'Every lead on record is routed.'}
      action={<button className="btn primary sm" disabled={!ready.length} onClick={() => run({ name: 'routeLeads', fields: { ids: waiting.map(s => s.id) } })}><Icon name="flow" />Route {n(ready.length, 'lead')}</button>}>
      {/* A ranked list: leads are routed in this order, and round robin takes its turns down it. */}
      <ListCard label="Leads to route" ranked empty={{ title: 'Nothing waits.', body: 'A new lead shows here with who would get it and why.' }}>
        {waiting.map((s, i) => { const d = plan[i], open = why === s.id
          return <ListRow key={s.id} title={<span className="list-card-title text truncate">{s.name}</span>} meta={s.company}
            sub={d.memberId ? `${model.label(d.memberId)} · ${d.next.why}` : d.steps[d.steps.length - 1].text}
            trail={<button className="btn ghost sm" aria-expanded={open} onClick={() => setWhy(open ? null : s.id)}>Why</button>}
            detail={open && <Reasoning bare r={d} title="Who gets this lead" open />} /> })}
      </ListCard>
    </SettingsSection>
    {routed.length > 0 && <SettingsSection id="set-routed" title="Routed" why={<><strong data-emph="">{n(routed.length, 'lead')} routed</strong>. {wrote} of them {wrote === 1 ? 'has' : 'have'} the owner written to Salesforce. Each write is in the audit log, with Undo.</>}>
      <DataTable id="rev-routed" plain rows={routed} rowKey={x => x.id} first={{ k: 'name', label: 'Lead', w: 200, cell: x => <span className="truncate">{x.name}</span> }} columns={[
        { k: 'owner', label: 'Owner', w: 160, cell: x => <span className="truncate">{model.label(x.memberId) || none('Removed')}</span> },
        { k: 'why', label: 'Why', w: 360, cell: x => <span className="truncate" title={x.why}>{x.why}</span> },
        { k: 'crm', label: 'Salesforce', w: 300, cell: x => { const w = leadWrite(state, x); return <span className={'truncate' + (w.written ? '' : ' muted')} title={w.text}>{w.text}</span> } },
        { k: 'at', label: 'When', w: 110, cell: x => rel(x.at) },
        { k: 'undo', label: '', w: 110, cell: x => <button className="btn ghost sm" onClick={() => run({ name: 'unrouteLead', fields: { id: x.id } })}>Unassign</button> }]} />
    </SettingsSection>}
    <TeamChat scope="routing" />
  </>
}

const PAGE = { territories: Territories, quotas: Quotas, routing: Routing }
export const TEAM_SETUP_IDS = Object.keys(PAGE)
export function TeamSetupPage({ id }) {
  const { state } = useStore(), Page = PAGE[id]
  return isAdmin(state) ? <Page /> : <AskAdminNote />
}
