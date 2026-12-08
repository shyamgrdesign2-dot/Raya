import assert from 'node:assert/strict'
import test from 'node:test'
import { createUndoStack } from '../src/lib/undo.ts'

test('toast and keyboard consume the same entries exactly once in reverse order', () => {
  const undo = createUndoStack()
  const actions = []
  const first = undo.register(() => actions.push('first'))
  const second = undo.register(() => actions.push('second'))
  assert.equal(undo.undoLast(), true)
  assert.equal(second(), false)
  assert.equal(first(), true)
  assert.equal(undo.undoLast(), false)
  assert.deepEqual(actions, ['second', 'first'])
})

test('entries expire at ten minutes and clear when the workspace changes', () => {
  let now = 0
  const undo = createUndoStack(() => now)
  const expired = undo.register(() => assert.fail('Expired undo ran'))
  now = 600000
  assert.equal(expired(), false)
  const cleared = undo.register(() => assert.fail('Cleared undo ran'))
  undo.clear()
  assert.equal(cleared(), false)
})
