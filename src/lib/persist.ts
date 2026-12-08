const metadataKey = '__rayaPersistence'
const byteWarning = 1_500_000
const byteLimit = 2_000_000
const day = 24 * 60 * 60 * 1000
const encoder = new TextEncoder()

type Store = Record<string, unknown>
type Revision = { rev: number; by: string }
type Snapshot<T> = Revision & { raw: string | null; state: T | null }

export type PersistenceIssue =
  | { kind: 'conflict'; rev: number }
  | { kind: 'quota'; removedRunLogs: number }
  | { kind: 'size-warning'; bytes: number }
  | { kind: 'error'; error: unknown }

interface StoreOptions<T> {
  key: string
  storage?: Storage
  tabId?: string
  onIssue: (issue: PersistenceIssue) => void
  // Replace clean state when this fires. A caller can omit it and implement an explicit reload prompt.
  onExternalChange?: (state: T | null) => void
  // Return a new state with one disposable run log removed, oldest first.
  pruneOldestLog?: (state: T) => T | undefined
}

function isObject(value: unknown): value is Store {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function snapshot<T extends Store>(raw: string | null): Snapshot<T> {
  if (raw === null) return { raw, state: null, rev: 0, by: '' }
  const value: unknown = JSON.parse(raw)
  if (!isObject(value)) throw new TypeError('Invalid Raya store')
  const { [metadataKey]: version, ...state } = value
  if (version === undefined) return { raw, state: state as T, rev: 0, by: '' }
  if (!isObject(version) || typeof version.rev !== 'number' || !Number.isSafeInteger(version.rev) || version.rev < 0 || typeof version.by !== 'string') {
    throw new TypeError('Invalid Raya store revision')
  }
  return { raw, state: state as T, rev: version.rev, by: version.by }
}

function isQuota(error: unknown) {
  return error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
}

export function createStorePersistence<T extends Store>(options: StoreOptions<T>) {
  const { key, onIssue, onExternalChange, pruneOldestLog } = options
  const storage = options.storage ?? window.localStorage
  const tabId = options.tabId ?? crypto.randomUUID()
  const read = () => snapshot<T>(storage.getItem(key))
  let baseline = read()
  let pending: T | undefined
  let timer: number | undefined
  let idle: number | undefined
  let blocked = false
  let disposed = false
  let channel: BroadcastChannel | undefined

  try {
    channel = new BroadcastChannel('raya')
  } catch {
    // The storage event remains available in browsers that restrict channels.
  }

  function cancelScheduledWrite() {
    if (timer !== undefined) window.clearTimeout(timer)
    if (idle !== undefined) window.cancelIdleCallback(idle)
    timer = undefined
    idle = undefined
  }

  function checkForExternalChange(next: Snapshot<T>) {
    if (next.raw === baseline.raw) return true
    if (blocked) return false
    cancelScheduledWrite()
    const competingCommit = next.rev === baseline.rev && baseline.by === tabId && next.by !== tabId
    if (pending !== undefined || competingCommit || !onExternalChange) {
      blocked = true
      if (pending === undefined && competingCommit) pending = baseline.state ?? undefined
      onIssue({ kind: 'conflict', rev: next.rev })
      return false
    }
    baseline = next
    onExternalChange(next.state)
    return false
  }

  function notifyExternalChange() {
    try {
      checkForExternalChange(read())
    } catch (error) {
      onIssue({ kind: 'error', error })
    }
  }

  function onBroadcast(event: MessageEvent<unknown>) {
    const data = event.data
    if (isObject(data) && data.key === key && data.by !== tabId) notifyExternalChange()
  }

  function onStorage(event: StorageEvent) {
    if (event.storageArea === storage && (event.key === key || event.key === null)) notifyExternalChange()
  }

  function flush() {
    cancelScheduledWrite()
    if (disposed || blocked) return false
    if (pending === undefined) return true

    try {
      if (!checkForExternalChange(read())) return false
      const revision = { rev: baseline.rev + 1, by: tabId }
      let state = pending
      let removedRunLogs = 0
      let previousSize = Infinity
      while (true) {
        const raw = JSON.stringify({ ...state, [metadataKey]: revision })
        const bytes = encoder.encode(raw).byteLength
        if (bytes >= previousSize) throw new Error('Removing an old run log did not free space')
        let failure: unknown
        try {
          if (bytes >= byteLimit) throw new DOMException('Raya store exceeds 2 MB', 'QuotaExceededError')
          storage.setItem(key, raw)
        } catch (error) {
          if (!isQuota(error)) throw error
          failure = error
        }
        if (failure === undefined) {
          baseline = { raw, state, ...revision }
          pending = undefined
          channel?.postMessage({ key, ...revision })
          if (removedRunLogs) onIssue({ kind: 'quota', removedRunLogs })
          if (bytes >= byteWarning) onIssue({ kind: 'size-warning', bytes })
          return true
        }
        const smaller = pruneOldestLog?.(state)
        if (!smaller) throw failure
        state = smaller
        previousSize = bytes
        removedRunLogs++
      }
    } catch (error) {
      onIssue({ kind: 'error', error })
      return false
    }
  }

  function schedule(state: T) {
    if (disposed) return
    pending = state
    if (blocked) return
    cancelScheduledWrite()
    timer = window.setTimeout(() => {
      timer = undefined
      if (typeof window.requestIdleCallback === 'function') {
        idle = window.requestIdleCallback(flush, { timeout: 1000 })
      } else {
        flush()
      }
    }, 250)
  }

  function loadLatest() {
    try {
      const latest = read()
      cancelScheduledWrite()
      pending = undefined
      blocked = false
      baseline = latest
      return latest.state
    } catch (error) {
      onIssue({ kind: 'error', error })
      throw error
    }
  }

  function onVisibility() {
    if (document.visibilityState === 'hidden') flush()
  }

  channel?.addEventListener('message', onBroadcast)
  window.addEventListener('storage', onStorage)
  window.addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', onVisibility)

  return {
    schedule,
    flush,
    // Loading the latest revision replaces the local queue after the user chooses Reload.
    loadLatest,
    dispose() {
      disposed = true
      cancelScheduledWrite()
      channel?.close()
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
    },
  }
}

type RecoveryValue = string | number | boolean | null | readonly string[]
type RecoveryFields = Record<string, RecoveryValue>
type RecoveryMeta = { baselineAt: string; route: string; label: string }
type RecoveryCopy<T> = RecoveryMeta & { v: 1; at: string; data: Partial<T> }

const privateField = /password|passcode|authorization|token|secret|^card$|cardnumber|cardexp|cardholder|creditcard|debitcard|paymentcard|cvv|cvc/i
const recoveryPrefix = (userId: string) => `raya:recover:v1:${encodeURIComponent(userId)}:`

function isRecoveryValue(value: unknown): value is RecoveryValue {
  return value === null || typeof value === 'string' || typeof value === 'boolean' ||
    (typeof value === 'number' && Number.isFinite(value)) ||
    (Array.isArray(value) && value.every(item => typeof item === 'string'))
}

export function createFormRecovery<T extends RecoveryFields>({
  userId,
  formKey,
  recordId,
  fields,
  storage = window.localStorage,
}: {
  userId: string
  formKey: string
  recordId: string
  fields: readonly (keyof T & string)[]
  storage?: Storage
}) {
  if (!userId || !formKey || !recordId) throw new TypeError('Recovery requires a user, form, and record')
  const key = recoveryPrefix(userId) + [formKey, recordId].map(encodeURIComponent).join(':')
  const included = fields.filter(field => !privateField.test(field.replace(/[^a-z0-9]/gi, '')))
  function safeFields(data: Store) {
    return Object.fromEntries(included.filter(field =>
      Object.hasOwn(data, field) && isRecoveryValue(data[field])).map(field => [field, data[field]])) as Partial<T>
  }

  return {
    write(data: Partial<T>, meta: RecoveryMeta) {
      const [path, fragment] = meta.route.split('#', 2)
      const fragmentPath = fragment?.startsWith('/') ? '#' + fragment.split('?', 1)[0] : ''
      const route = path.split('?', 1)[0] + fragmentPath
      const copy: RecoveryCopy<T> = {
        baselineAt: meta.baselineAt, label: meta.label, route, v: 1, at: new Date().toISOString(), data: safeFields(data),
      }
      storage.setItem(key, JSON.stringify(copy))
      return copy
    },
    read(currentBaselineAt?: string) {
      const raw = storage.getItem(key)
      if (raw === null) return null
      let copy: unknown
      try {
        copy = JSON.parse(raw)
      } catch {
        return null
      }
      if (!isObject(copy) || copy.v !== 1 || typeof copy.at !== 'string' ||
          typeof copy.baselineAt !== 'string' || typeof copy.route !== 'string' ||
          typeof copy.label !== 'string' || !isObject(copy.data)) return null
      const savedAt = Date.parse(copy.at)
      if (!Number.isFinite(savedAt)) return null
      if (Date.now() - savedAt >= day) {
        storage.removeItem(key)
        return null
      }
      return {
        ...copy,
        data: safeFields(copy.data),
        stale: currentBaselineAt !== undefined && Date.parse(currentBaselineAt) > Date.parse(copy.baselineAt),
      }
    },
    clear() {
      storage.removeItem(key)
    },
  }
}

export function clearUserRecovery(userId: string, storage = window.localStorage) {
  if (!userId) throw new TypeError('Recovery requires a user')
  const prefix = recoveryPrefix(userId)
  for (let index = storage.length - 1; index >= 0; index--) {
    const key = storage.key(index)
    if (key?.startsWith(prefix)) storage.removeItem(key)
  }
}
