import { OBJECTS, display, getPath, isTrashed, localRecords, recordOf, titleOf } from '@/crm'
import { visibleAccounts } from '@/connect'
import { recordPath } from '@/components/Suggestion'
import type { PeekTarget } from '@/app/router/surfaces'

interface PeekField { key: string; label: string; value: string; relation: PeekTarget | null }
interface PeekSummary { title: string; object: string; href: string; fields: PeekField[] }
interface RecordField { key: string; label: string; primary?: boolean; target?: string }

export function peekSummary(state: Record<string, unknown>, target: PeekTarget): PeekSummary | null {
  const schema = Object.hasOwn(OBJECTS, target.object) ? OBJECTS[target.object as keyof typeof OBJECTS] : null
  const permitted = schema && !isTrashed(target.id) &&
    (target.object !== 'company' || [...visibleAccounts(state), ...localRecords('company')]
      .some((account: { Id: string }) => account.Id === target.id))
  const record = permitted ? recordOf(state, target.object, target.id) : null
  if (!record || !schema) return null
  return {
    title: titleOf(state, target.object, target.id),
    object: schema.one,
    href: recordPath(target.object, target.id),
    fields: (schema.fields as RecordField[]).flatMap(field => {
      if (field.primary) return []
      const raw = getPath(record, field.key)
      const value = display(field, raw)
      if (!value) return []
      const relation = 'target' in field && typeof field.target === 'string' && typeof raw === 'string' && raw
        ? { object: field.target, id: raw } : null
      return [{ label: field.label, key: field.key, value, relation }]
    }).slice(0, 8),
  }
}
