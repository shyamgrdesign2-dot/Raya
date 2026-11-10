import { Logo } from './ui'
import Icon from '../icons'
import '../styles/org-tree.css'

/* Org tree (8 Nov 2026, Mothi: "copy the tabs section and green line for org structure", after the Peerlist resume page).
   1 organisation at the top (its logo, 24px), then each person or role hangs off it on an elbow line. A green line means the
   branch is live (on an open deal, or the role held now); grey means it is not. The line carries state, never decoration.
   items: [{ id, title, badge, meta, when, live, onOpen }]. meta is 1 quiet line under the title. when: a short date at the row's end
   (9 Nov 2026: last contacted, as Intercom lists each person's Last contacted). legend: what green means, shown
   only when an item is live. */
export default function OrgTree({ org, onOrg, items, label, legend }) {
  return (
    <div className="org-tree" aria-label={label || org}>
      {onOrg ? <button className="org-tree-org link-button" onClick={onOrg}><Logo name={org} size={24} /><span className="truncate">{org}</span></button>
        : <div className="org-tree-org"><Logo name={org} size={24} /><span className="truncate">{org}</span></div>}
      <ul className="org-tree-list">
        {items.map(x => <li key={x.id} className={'org-tree-item' + (x.live ? ' live' : '')}>
          {x.onOpen ? <button className="org-tree-title" onClick={x.onOpen}><b className="truncate">{x.title}</b>{x.live && <Icon name="verified" />}</button>
            : <span className="org-tree-title"><b className="truncate">{x.title}</b>{x.live && <Icon name="verified" />}</span>}
          {x.when && <span className="org-tree-when">{x.when}</span>}
          {(x.badge || x.meta) && <p className="org-tree-meta">{x.badge && <strong>{x.badge}</strong>}{x.badge && x.meta && ' · '}{x.meta}</p>}
        </li>)}
      </ul>
      {legend && items.some(x => x.live) && <p className="crm-meta org-tree-key">{legend}</p>}
    </div>
  )
}
