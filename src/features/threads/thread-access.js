export function canAccessThreadChat(entry, userId) {
  return Boolean(entry && (!entry.ownerId || entry.ownerId === userId))
}
