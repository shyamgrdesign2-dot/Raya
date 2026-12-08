import { useId, useState } from 'react'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { RecordCombobox } from '@/components/patterns/record-controls'

/* Entry fields for the New record sheet (user, 8 Dec 2026). An amount is typed into a box with its currency as a prefix, rupees by
   default and switchable; a company is searched, and a name that is not there yet can be created right from the list. */
export const ENTRY_CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'Indian rupee' },
  { code: 'USD', symbol: '$', label: 'US dollar' },
  { code: 'EUR', symbol: '€', label: 'Euro' },
  { code: 'GBP', symbol: '£', label: 'British pound' },
]
export const DEFAULT_ENTRY_CURRENCY = 'INR'
const symbolOf = code => ENTRY_CURRENCIES.find(c => c.code === code)?.symbol ?? code

export function MoneyField({ label, value, currency = DEFAULT_ENTRY_CURRENCY, onChange, onCurrency }) {
  const id = useId()
  const locale = currency === 'INR' ? 'en-IN' : 'en-US'
  const [draft, setDraft] = useState(null) // the raw text while typing, so "12." keeps its point
  const shown = draft ?? (value == null || value === '' ? '' : new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value))
  return <div className="record-view-field" data-money-field="">
    <label htmlFor={id}>{label}</label>
    <InputGroup data-money-control="">
      <InputGroupAddon data-money-currency="">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="xs" aria-label={`Currency, ${currency}. Change`}>
            <span aria-hidden="true">{symbolOf(currency)}</span><Icon name="chev" size="xs" />
          </Button></DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup value={currency} onValueChange={onCurrency}>
              {ENTRY_CURRENCIES.map(c => <DropdownMenuRadioItem key={c.code} value={c.code}>
                <span data-money-symbol="">{c.symbol}</span>{c.label}
              </DropdownMenuRadioItem>)}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </InputGroupAddon>
      <InputGroupInput id={id} inputMode="decimal" placeholder="0" value={shown}
        onFocus={() => setDraft(value == null || value === '' ? '' : String(value))} onBlur={() => setDraft(null)}
        onChange={event => {
          const raw = event.target.value.replace(/[^\d.]/g, '')
          setDraft(raw)
          onChange(raw === '' ? null : Number(raw) || 0)
        }} />
    </InputGroup>
  </div>
}

export function CompanyField({ label, value, options, onChange, onCreate }) {
  return <div className="record-view-field" data-company-field="">
    <RecordCombobox label={label} value={value ?? null} options={options} onChange={onChange} onCreate={onCreate}
      placeholder="Search or add a company" />
  </div>
}
