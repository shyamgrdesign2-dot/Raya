export function createUndoStack(now: () => number = Date.now) {
  const duration = 10 * 60 * 1000
  let entries: { deadline: number; run: () => void }[] = []

  function prune() {
    entries = entries.filter(entry => entry.deadline > now())
  }

  function register(run: () => void) {
    prune()
    const entry = { run, deadline: now() + duration }
    entries.push(entry)
    return () => undo(entry)
  }

  function undo(entry: (typeof entries)[number]) {
    prune()
    const index = entries.indexOf(entry)
    if (index < 0) return false
    entries.splice(index, 1)
    entry.run()
    return true
  }

  return {
    register,
    undoLast() {
      prune()
      const last = entries.at(-1)
      return last ? undo(last) : false
    },
    clear() { entries = [] },
  }
}
