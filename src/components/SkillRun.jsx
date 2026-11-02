/* Skill answers in chat and teammate chats (22 Oct 2026, model-invoked skills). SkillRunCard: the skill that ran (a chip that opens it),
   why Raya picked it (the words it matched, or that you named it), what it cost, then the result with a source on every line, and how
   many field changes wait in Approvals. SkillAskReply: 'Which company?' chips; a chip sends the company as the next line. */
import { useStore } from '../store'
import Icon from '../icons'
import { recordPath } from './Suggestion'
import { openApprovals } from './ReviewTable'
import { accountName, skillOf, useSkills } from '../data/skills'
import { rel } from '../time'
import '../styles/skills.css'

const srcLine = e => `${e.kind === 'email' ? 'Email' : 'Meeting'} from ${e.from}${e.title ? ', ' + e.title : ''} · ${rel(e.at)}`
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`

// Why this skill: the request's words it shared with the skill, or that the user named it.
const whyPicked = m => m.named ? 'You named it' : m.terms?.length ? `Matched “${m.terms.slice(0, 3).join(', ')}” in its description` : 'Matched its description'

function SkillUsed({ m }) {
  const { go } = useStore()
  const sk = skillOf(useSkills(), m.skillId)
  return (
    <div className="skill-run-card-used">
      <button className="skill-run-card-chip" onClick={() => go('/skills/' + m.skillId)} title="Open this skill"><Icon name="lightbulb" fill />{sk?.name || 'Skill'}</button>
      <span className="skill-run-card-why">{whyPicked(m)} · About {plural(m.cost, 'credit')}</span>
    </div>
  )
}

export function SkillRunCard({ m }) {
  const { go } = useStore()
  return (
    <div className="skill-run-card">
      <SkillUsed m={m} />
      <div className="skill-result skill-run-card-result">
        {(m.blocks || []).map((b, i) => (
          <section key={i} className={'skill-block' + (b.table ? ' tbl' : '')}>
            {b.score != null ? <div className="skill-score"><b>{b.score}</b><span>of 100</span></div> : null}
            <h3>{b.h}</h3>
            {b.items.map((it, j) => (
              <div key={j} className="skill-item">
                <p className={b.email ? 'skill-mail' : ''}>{it.t}{it.sub && <span className="crm-meta"> · {it.sub}</span>}</p>
                {it.e && <p className="skill-cite"><Icon name={it.e.kind === 'email' ? 'mail' : 'meet'} />{srcLine(it.e)}</p>}
              </div>
            ))}
          </section>
        ))}
      </div>
      <div className="row gap8 wrap skill-run-card-foot">
        {m.sugs > 0 && <button className="btn sm" onClick={openApprovals}><Icon name="spark" />{plural(m.sugs, 'field change')} in Approvals</button>}
        <button className="btn ghost sm" onClick={() => go(recordPath(m.object, m.recordId))}>Open {m.object === 'company' ? 'company' : 'deal'}<Icon name="right" /></button>
      </div>
    </div>
  )
}

export function SkillAskReply({ chat, m }) {
  const { send } = useStore()
  if (m.pickedId) return null
  return <div className="chat-chips">{(m.whatIds || []).map(id => <button key={id} className="btn" onClick={() => send(accountName(id), chat.id)}>{accountName(id)}</button>)}</div>
}
