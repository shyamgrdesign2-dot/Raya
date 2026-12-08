const databaseName = 'raya-imports'
const bucket = 'drafts'
const retention = 7 * 864e5

async function request(mode, run) {
  const database = await new Promise((resolve, reject) => {
    const opening = indexedDB.open(databaseName, 1)
    opening.onupgradeneeded = () => opening.result.createObjectStore(bucket)
    opening.onsuccess = () => resolve(opening.result)
    opening.onerror = () => reject(opening.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(bucket, mode)
      const operation = run(transaction.objectStore(bucket))
      transaction.oncomplete = () => resolve(operation.result)
      transaction.onabort = () => reject(transaction.error)
      transaction.onerror = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

export async function readImportDraft(key) {
  const draft = await request('readonly', store => store.get(key))
  if (!draft || Date.now() - draft.savedAt < retention) return draft
  await deleteImportDraft(key)
  return undefined
}

export function writeImportDraft(key, draft) {
  return request('readwrite', store => store.put({ ...draft, savedAt: Date.now() }, key))
}

export function deleteImportDraft(key) {
  return request('readwrite', store => store.delete(key))
}
