export interface PeekTarget { object: string; id: string }

const peekToken = /^[\w.~-]+$/

export function readPeek(value: string | undefined): PeekTarget | null {
  if (!value) return null
  const [object, id, extra] = value.split(':')
  if (extra !== undefined || !object || !id || !peekToken.test(object) || !peekToken.test(id)) return null
  return { object, id }
}

export function readRecordScope(value: string | undefined): PeekTarget | null {
  return value?.startsWith('record:') ? readPeek(value.slice('record:'.length)) : null
}

export function locationWith(path: string, query: Record<string, string>, changes: Record<string, string | null>) {
  const next = new URLSearchParams(query)
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) next.delete(key)
    else next.set(key, value)
  }
  const search = next.toString()
  return search ? `${path}?${search}` : path
}
