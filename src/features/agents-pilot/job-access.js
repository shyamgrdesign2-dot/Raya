export const canAccessJob = (job, userId) => Boolean(job && (
  job.visibility !== 'private' || !job.ownerId || job.ownerId === userId
))

export const visibleJobs = state => (state.agents || []).filter(job => canAccessJob(job, state.user?.Id))
