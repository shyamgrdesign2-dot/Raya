import Icon from '../icons'
import { useStore } from '../store'
import { creditsOf, fmtCredits, planOf, withFrom } from '../billing'

/* Plan card in the rail (Proposed). Starter: the gradient upgrade card, See plans (from=rail_card) and the credits row
   (from=rail_credits, to Billing). On a paid plan: a quiet 'Pro plan · N credits left' row. Collapsed rail: a wallet icon
   (from=rail_icon). Each link carries ?back= so the page can return to where the user was. Credits are Demo (billing.js). */

export default function PlanCard() {
  const { state, go } = useStore()
  const n = fmtCredits(creditsOf(state)), plan = planOf(state), left = `${n} ${creditsOf(state) === 1 ? 'credit' : 'credits'} left`
  const paid = plan.id !== 'starter'
  // 1 row in the sidebar foot (18 Oct 2026): plan and credits open Billing; on Starter, Upgrade opens Plans. The gradient card is gone.
  // 9 Nov 2026 (Mothi: "it's not a component, spacing is bad"): 1 card, 1 border. Credits and plan on the left (opens Billing), Upgrade on
  // the right on Starter. No title tooltip: the card already says it. Collapsed rail: the wallet icon only.
  return (
    <div className="credits-card">
      <button className="credits-card-main" onClick={() => go(withFrom('/settings/billing', 'rail_credits'))} aria-label={`${plan.name} plan, ${left}. Credits and billing`}>
        <Icon name="wallet" />
        <span className="credits-card-text"><b className="truncate">{n} {creditsOf(state) === 1 ? 'credit' : 'credits'}</b><small className="truncate">{plan.name} plan</small></span>
      </button>
      {!paid && <button className="credits-card-up" onClick={() => go(withFrom('/settings/plans', 'rail_card'))}>Upgrade</button>}
    </div>
  )
}
