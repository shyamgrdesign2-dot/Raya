import test from 'node:test'
import assert from 'node:assert/strict'
import { jobRunRevertPlan } from '../src/features/job-settings/run-model.js'

const user = 'job-owner'
const job = { id: 'job-1', ownerId: user }
const run = { kind: 'job', id: 'run-1', agentId: job.id, ownerId: user, draftIds: ['a', 'b'] }
const draft = id => ({ id, ownerId: user, agentId: job.id, status: 'pending' })
const state = { user: { Id: user }, agents: [job], runs: [run], drafts: [draft('a'), draft('b'), draft('unrelated')] }
const check = input => jobRunRevertPlan(input, job.id, run.id)

test('revert includes only the pending drafts recorded for the run', () => {
  assert.deepEqual(check(state), ['a', 'b'])
})

test('revert rejects mixed pending and sent drafts or unlinked legacy runs', () => {
  assert.deepEqual(check({ ...state, drafts: [draft('a'), { ...draft('b'), status: 'sent' }] }), [])
  assert.deepEqual(check({ ...state, runs: [{ ...run, draftIds: undefined }] }), [])
  assert.deepEqual(check({ ...state, runs: [{ ...run, revertedAt: '2026-12-08' }] }), [])
})

test('revert verifies ownership of the job, run, and every draft', () => {
  const different = 'another-user'
  assert.deepEqual(check({ ...state, user: { Id: different } }), [])
  assert.deepEqual(check({ ...state, agents: [{ ...job, ownerId: different }] }), [])
  assert.deepEqual(check({ ...state, drafts: [draft('a'), { ...draft('b'), ownerId: different }] }), [])
})
