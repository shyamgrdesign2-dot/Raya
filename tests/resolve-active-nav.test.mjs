import assert from 'node:assert/strict'
import test from 'node:test'
import { buildNav, resolveActiveNav } from '../src/app/nav/nav.config.ts'
import { workspaceAlias } from '../src/app/router/workspace-aliases.ts'

test('deep links and filtered views light their closest eligible sidebar row', () => {
  const nav = buildNav({
    recentThreads: [{ id: 'recent', label: 'Recent thread', href: '/team-thread/t1' }],
    customRecords: [{ id: 'contracts', label: 'Contracts', href: '/crm/contracts', icon: 'record' }],
  })
  for (const [path, id] of [
    ['/', 'home'], ['#/home', 'home'], ['/today?tab=tasks', 'home'], ['/review', 'inbox'], ['/crm/deals/006RAYA00000001YDA', 'deals'],
    ['/accounts', 'companies'], ['/accounts?tab=people&q=maya', 'people'], ['/accounts?tab=leads', 'leads'], ['/accounts?tab=meetings', 'events'],
    ['/contacts', 'people'], ['/crm/leads/1', 'leads'], ['/crm/contracts/1', 'contracts'], ['/settings/profile/', 'settings'],
    ['/team-thread/t1', 'recent'], ['/team-thread/t12', 'threads'], ['/agents/new/custom', 'automations'],
    ['/signin', undefined], ['/ds/foundations', undefined], ['/unknown', undefined],
  ]) assert.equal(resolveActiveNav(path, nav)?.id, id, path)
})

test('flagged Tasks and Meetings resolve to Home independently', () => {
  const meetings = buildNav({ meetingsUnderHome: true })
  const tasks = buildNav({ tasksUnderHome: true })
  assert.equal(resolveActiveNav('/meetings/m3', meetings)?.id, 'home')
  assert.equal(resolveActiveNav('/accounts?tab=meetings&view=all', meetings)?.id, 'home')
  assert.equal(resolveActiveNav('/tasks?view=done', meetings)?.id, 'automations')
  assert.equal(resolveActiveNav('/meetings/m3', tasks)?.id, 'events')
  assert.equal(resolveActiveNav('/tasks?view=done', tasks)?.id, 'home')
})

test('workspace aliases preserve filters and keep unrelated modes independent', () => {
  const all = { decisions: true, agentActivity: true, automations: true, threads: true, shell: true }
  const off = { decisions: false, agentActivity: false, automations: false, threads: false, shell: false }
  const alias = (path, query, options = all) => workspaceAlias({ parts: path.split('/').filter(Boolean), query }, options)
  assert.equal(alias('/activity', { f: 'approved', q: 'Limon' }), '/inbox/decided?f=approved&q=Limon')
  assert.equal(alias('/inbox', { tab: 'decided', f: 'skipped' }), '/inbox/decided?f=skipped')
  assert.equal(alias('/inbox/decided', { f: 'sent' }, off), '/activity?f=sent')
  assert.equal(alias('/agents/runs', { q: 'Prospector' }), '/agents/activity?q=Prospector')
  assert.equal(alias('/agents/activity', { q: 'Prospector' }, off), '/agents/runs?q=Prospector')
  assert.equal(alias('/signals', { q: 'Expansion' }), '/automations/signals?q=Expansion')
  assert.equal(alias('/automations/signals', { q: 'Expansion' }, off), '/signals?q=Expansion')
  assert.equal(alias('/automations/templates', { group: 'signals' }, off), '/automations?templates=signals')
  assert.equal(alias('/chats', { tab: 'archived', q: 'Northstar Bio' }), '/threads/archived?q=Northstar+Bio')
  assert.equal(alias('/team-thread', {}), '/threads')
  assert.equal(alias('/team-thread/new', {}), null)
  assert.equal(alias('/threads/loops', {}, off), '/chats?tab=loops')
  assert.equal(alias('/activity', { f: 'approved' }, off), null)
  assert.equal(alias('/automations/new', { p: 'Set up follow-up' }), null)
})

test('the canonical Threads list is selected across its tabs and former entry point', () => {
  const nav = buildNav({ canonicalThreads: true })
  for (const route of ['/threads', '/threads/loops', '/threads/archived', '/chats']) {
    const item = resolveActiveNav(route, nav)
    assert.equal(item?.id, 'threads')
    assert.equal(item.href, '/threads')
  }
  assert.equal(resolveActiveNav('/inbox/decided', nav)?.id, 'inbox')
  assert.equal(resolveActiveNav('/agents/activity', nav)?.id, 'agents')
  assert.equal(resolveActiveNav('/automations/signals', nav)?.id, 'automations')
})
