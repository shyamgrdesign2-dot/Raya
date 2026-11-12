import { useEffect } from 'react'
import ModuleTabs from '../components/ModuleTabs'
import { hubTabs } from '../ia'
import { SLUG_OF } from '../crm'
import { useCs } from '../data/crmSettings'
import { RecordIndex } from './Crm'
import { Meetings } from './Meetings'

/* Companies (24 Oct 2026, sidebar IA; 9 Nov 2026, 1 list per object, src/ia.js): the module page for companies, people, leads and
   meetings, plus any custom object homed here (Renewals). Each object's list is a tab here and nowhere else (#/accounts?tab=<id>).
   The record page keeps its own tabs. */
export function AccountsHub({ tab }) {
  useCs()
  const tabs = hubTabs('accounts'), t = tabs.find(x => x.id === tab) || tabs[0]
  // Every tab opens at the top, so a tab never appears scrolled out of place (the main column is the scroll container).
  useEffect(() => { document.getElementById('main')?.scrollTo?.({ top: 0 }) }, [t.id])
  const row = <ModuleTabs nav="accounts" value={t.id} />
  // Same two rows as every module list: the title, then the tab bar. So the tabs stay in one place on every tab.
  if (!t.object) return <div className="accounts-hub">
    <div className="page-hero row gap8"><h1 className="grow">Companies</h1></div>
    <div className="crm-bar row gap8">{row}</div>
    <Meetings inHub />
  </div>
  // display: contents keeps the wrapper out of the layout; the class holds the phone header to one row (24 Oct 2026).
  return <div className="accounts-hub"><RecordIndex key={t.id} slug={SLUG_OF[t.object]} title="Companies" head={row} /></div>
}
