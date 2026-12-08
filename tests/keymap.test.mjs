import assert from 'node:assert/strict'
import test from 'node:test'
import { goShortcuts, isAskShortcut, matchGoShortcut } from '../src/app/nav/keymap.ts'

test('navigation hints and sequences use the same stable keys', () => {
  assert.equal(new Set(goShortcuts.map(item => item.key)).size, goShortcuts.length)
  assert.equal(matchGoShortcut('D', 350)?.href, '/pipeline')
  assert.equal(matchGoShortcut('T', 350)?.href, '/tasks')
  assert.equal(matchGoShortcut('M', 350)?.href, '/meetings')
  assert.equal(matchGoShortcut('K', 1200), undefined)
  assert.equal(matchGoShortcut(',', 1)?.href, '/settings')
})

test('Ask uses the platform shortcut and ignores repeats and extra modifiers', () => {
  const press = patch => ({ key: 'j', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, repeat: false, ...patch })
  assert.equal(isAskShortcut(press({ metaKey: true }), true), true)
  assert.equal(isAskShortcut(press({ ctrlKey: true }), false), false)
  assert.equal(isAskShortcut(press({ key: ' ', ctrlKey: true, shiftKey: true }), false), true)
  assert.equal(isAskShortcut(press({ metaKey: true, repeat: true }), true), false)
  assert.equal(isAskShortcut(press({ metaKey: true, altKey: true }), true), false)
})
