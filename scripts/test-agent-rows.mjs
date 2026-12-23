import assert from 'node:assert/strict'
import test from 'node:test'
import { agentRows } from './lib/agent-rows.mjs'

const row = {
  id: 'a'.repeat(32), isDefault: true, isHighlighted: true, agentName: 'Codex',
  provider: 'openai', display: { model: 'Example (max)' }, indexScore: 0.55,
}

test('older and new AA payloads yield one scored run per id', () => {
  const old = JSON.stringify(row)
  const updated = old.replace('"isHighlighted"', '"harnessDefaultId":null,"isHighlighted"')
  assert.deepEqual(agentRows(old), [row])
  assert.equal(agentRows(updated + old).length, 1)
  assert.equal(agentRows(updated)[0].indexScore, 0.55)
})

test('reject incomplete runs and changed score units', () => {
  assert.throws(() => agentRows('missing'))
  assert.throws(() => agentRows(JSON.stringify([row, { ...row, id: 'b'.repeat(32), display: {} }])))
  assert.throws(() => agentRows(JSON.stringify({ ...row, indexScore: 55 })))
})

test('ignore a header placeholder without losing real runs', () => {
  const placeholder = { ...row, id: 'b'.repeat(32), agentName: 'Agent Name' }
  assert.deepEqual(agentRows(JSON.stringify([placeholder, row])), [row])
  assert.throws(() => agentRows(JSON.stringify([placeholder])))
})
