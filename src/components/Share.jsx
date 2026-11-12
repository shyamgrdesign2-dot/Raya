import Icon from '../icons'
import { Avatar, Modal, Select } from './ui'
import { ListCard, ListRow } from './List'

/* Share dialog (design system, 10 Nov 2026, Mothi: "design share component exactly like google drive"). Drive's layout, top to bottom:
   Add people, People with access (the owner first, then each person with a role), General access (Restricted or the whole org,
   with a role), and a foot with Copy link on the left and Done on the right. Every change applies at once, as in Drive.
   It knows nothing about artifacts: any shareable thing can use it.
     title     what is being shared            owner     { id, name, email }
     people    [{ id, role }]                  roster    [{ Id, Name, Email }], the org's people
     general   'restricted' | 'org'            orgRole   the role everyone in the org gets
     orgName   the workspace's name            roles     [[id, label]], lowest first
     onChange({ people, general, orgRole })    onCopy()  copies the link    onClose()
   There is no "Anyone with the link" option: nothing here is public. */
export function ShareDialog({ title, owner, people, roster, general, orgRole = 'viewer', orgName, roles, onChange, onCopy, onClose }) {
  const set = p => onChange({ people, general, orgRole, ...p })
  const has = id => id === owner.id || people.some(x => x.id === id)
  const left = roster.filter(u => !has(u.Id))
  const person = id => roster.find(u => u.Id === id) || { Name: 'Someone', Email: '' }
  const roleOptions = roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)
  return (
    <Modal title={`Share "${title}"`} onClose={onClose} size="medium"
      foot={<><button className="btn" onClick={onCopy}><Icon name="link" />Copy link</button><span className="grow" /><button className="btn primary" onClick={onClose}>Done</button></>}>
      <div className="stack16">
        <Select className="input select" aria-label="Add people" value="" disabled={!left.length} onChange={e => e.target.value && set({ people: [...people, { id: e.target.value, role: roles[0][0] }] })}>
          <option value="">{left.length ? 'Add people' : 'Everyone in your org has been added'}</option>
          {left.map(u => <option key={u.Id} value={u.Id}>{u.Name}</option>)}
        </Select>
        <section className="stack8" aria-label="People with access">
          <h4 className="sub">People with access</h4>
          <ListCard label="People with access">
            <ListRow lead={<Avatar name={owner.name} />} title={`${owner.name} (you)`} sub={owner.email} trail={<span className="list-card-value">Owner</span>} />
            {people.map(x => { const u = person(x.id); return (
              <ListRow key={x.id} lead={<Avatar name={u.Name} />} title={u.Name} sub={u.Email}
                trail={<Select className="input select" aria-label={`Role for ${u.Name}`} value={x.role} onChange={e => set({ people: e.target.value === 'remove' ? people.filter(y => y.id !== x.id) : people.map(y => y.id === x.id ? { ...y, role: e.target.value } : y) })}>
                  {roleOptions}<option value="remove">Remove access</option></Select>} />) })}
          </ListCard>
        </section>
        <section className="stack8" aria-label="General access">
          <h4 className="sub">General access</h4>
          <ListCard label="General access">
            <ListRow lead={<span className="share-scope" aria-hidden="true"><Icon name={general === 'org' ? 'building' : 'lock'} /></span>}
              title={<Select className="input select" aria-label="General access" value={general} onChange={e => set({ general: e.target.value })}><option value="restricted">Restricted</option><option value="org">{orgName}</option></Select>}
              sub={general === 'org' ? `Anyone in ${orgName} with the link can open it. Nobody outside can.` : 'Only people with access can open it with the link.'}
              trail={general === 'org' ? <Select className="input select" aria-label="Role for everyone in the org" value={orgRole} onChange={e => set({ orgRole: e.target.value })}>{roleOptions}</Select> : null} />
          </ListCard>
        </section>
      </div>
    </Modal>
  )
}
