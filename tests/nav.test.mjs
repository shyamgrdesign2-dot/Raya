import assert from 'node:assert/strict'
import test from 'node:test'
import { buildNav } from '../src/app/nav/nav.config.ts'

test('core navigation keeps a stable order and unique IDs', () => {
  const items = buildNav()
  assert.equal(new Set(items.map(item => item.id)).size, items.length)
  assert.deepEqual(items.slice(0, 7).map(item => item.id), ['home', 'inbox', 'deals', 'companies', 'people', 'leads', 'events'])
  assert.ok(items.every(item => item.href.startsWith('/')))
  assert.ok(items.every(item => item.icon && item.label))
})

test('eligibility, counts and scoped dynamic navigation are populated', () => {
  const recentThreads = Array.from({ length: 10 }, (_, index) => ({
    id: 'thread-' + index,
    label: 'Thread ' + index,
    href: '/team-thread/' + index,
  }))
  const items = buildNav({
    needsAttention: 9,
    waitingAgents: 4,
    leads: false,
    customRecords: [{ id: 'contracts', label: 'Contracts', href: '/crm/contracts', icon: 'record' }],
    recentThreads,
  })
  assert.equal(items.find(item => item.id === 'inbox').badge, 9)
  assert.equal(items.find(item => item.id === 'agents').badge, 4)
  assert.equal(items.some(item => item.id === 'leads'), false)
  assert.equal(items.find(item => item.id === 'contracts').group, 'records')
  assert.equal(items.filter(item => item.group === 'threads').length, 9)
})
