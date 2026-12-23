import test from 'node:test'
import assert from 'node:assert/strict'
import { collectLimits } from './lib/limits.mjs'
import { readProvider } from './lib/read-provider.mjs'

const plans = [{ slug: 'one', price: 20, company: 'Google' }]
const row = { slug: 'one', price: 20, detail: 'weekly', source: 'https://antigravity.google/docs/plans/' }

test('source failure leaves other validated claims and plan prices intact', async () => {
  const limits = await collectLimits(plans, [() => { throw new Error('offline') }, () => [row]])
  assert.deepEqual(limits, { one: { detail: row.detail, source: row.source } })
  assert.equal(plans[0].price, 20)
})

test('suppress changed variants, duplicates and mismatched provider links', async () => {
  for (const rows of [[row, row], [{ ...row, price: 10 }], [{ ...row, slug: 'other' }],
    [{ ...row, source: 'https://help.openai.com/' }], [{ ...row, detail: '' }]]) {
    assert.deepEqual(await collectLimits(plans, [() => rows]), {})
  }
})

test('stale cached documents are rejected even on HTTP 200', async () => {
  const cached = () => new Response('outdated', { headers: { age: '90000' } })
  await assert.rejects(readProvider(row.source, cached, 100), /Stale/)
})
