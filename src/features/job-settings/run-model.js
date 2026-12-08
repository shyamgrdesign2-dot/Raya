export function jobRunRevertPlan(state, jobId, runId) {
  const userId = state.user?.Id
  const job = state.agents?.find(item => item.id === jobId)
  const run = state.runs?.find(item => item.kind === 'job' && item.id === runId && item.agentId === jobId)
  if (!userId || !job || !run || run.revertedAt || run.ownerId !== userId || (job.ownerId && job.ownerId !== userId)) return []
  if (!Array.isArray(run.draftIds) || !run.draftIds.length) return []
  const drafts = run.draftIds.map(id => state.drafts?.find(item => item.id === id))
  if (!drafts.every(draft => draft?.status === 'pending' && draft.ownerId === userId && draft.agentId === jobId)) return []
  return run.draftIds
}
