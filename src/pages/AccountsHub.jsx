import { useEffect } from 'react'
import { useStore } from '../store'
import { Tabs } from '../components/ui'
import { RecordIndex } from './Crm'
import { Meetings } from './Meetings'

/* Accounts (24 Oct 2026, sidebar IA): companies, people and meetings in one place. Companies and People are the records
   (#/accounts?tab=companies|people). Meetings is the meeting list (#/accounts?tab=meetings). The account record page keeps
   its own tabs. */
// Icons match the object tabs on #/crm (8 Nov 2026): the same tab row looked different on 2 screens.
const TABS = [{ id: 'companies', label: 'Companies', icon: 'accounts' }, { id: 'people', label: 'People', icon: 'people' }, { id: 'meetings', label: 'Meetings', icon: 'calendar' }]
export function AccountsHub({ tab = 'companies' }) {
  const { go } = useStore()
  const t = TABS.some(x => x.id === tab) ? tab : 'companies'
  // Every tab opens at the top, so a tab never appears scrolled out of place (the main column is the scroll container).
  useEffect(() => { document.getElementById('main')?.scrollTo?.({ top: 0 }) }, [t])
  const tabs = <Tabs tabs={TABS} value={t} onChange={id => go('/accounts?tab=' + id)} className="crm-tabs scroll-tabs" />
  // Same two rows as the records tabs: the title, then the tab bar. So the tabs stay in one place on every tab.
  if (t === 'meetings') return <div className="accounts-hub">
    <div className="page-hero row gap8"><h1 className="grow">Accounts</h1></div>
    <div className="crm-bar row gap8">{tabs}</div>
    <Meetings inHub />
  </div>
  // display: contents keeps the wrapper out of the layout; the class holds the phone header to one row (24 Oct 2026).
  return <div className="accounts-hub"><RecordIndex key={t} slug={t} title="Accounts" head={tabs} /></div>
}
