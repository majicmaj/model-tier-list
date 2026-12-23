import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchCodexLimits } from './lib/codex-limits.mjs'

const plans = [
  { company: 'OpenAI', slug: 'chatgpt-plus', name: 'ChatGPT Plus', modelLabel: 'Example (max)', price: 20 },
  { company: 'OpenAI', slug: 'chatgpt', name: 'ChatGPT Pro', price: 200 },
  { company: 'OpenAI', slug: 'chatgpt-go', name: 'ChatGPT Go', price: 8 },
]
const row = '<tr><td>Example</td><td>15-75</td><td>25-99</td></tr>'
const plus = [
  '<PricingCard name="Plus" price="$20" interval="/month">',
  'The estimates below show local messages per five-hour period for Plus and Standard Business.',
  '<TableWrapper><tr><th>Model</th><th>Plus</th><th>Standard Business</th></tr>',
  '<tr><td>Example Pro</td><td>1-20</td><td>5-30</td></tr>',
  row,
  "<tfoot>Local messages and cloud chats share your plan's usage allowance.</tfoot></TableWrapper>",
].join('\n')
const pro = [
  '<p>All three tiers include a weekly usage allowance shared across ChatGPT and Codex.',
  'There’s no five-hour limit on that allowance.</p><div><table>',
  '<tr><th>Plan</th><th>Monthly price (USD)</th><th>Included weekly usage</th><th>Ultrafast</th></tr>',
  '<tr><td>Pro 200</td><td><a>$200</a></td><td>More than Pro 100</td><td>Yes</td></tr></table>',
].join('\n')

function run(plusText = plus, proText = pro) {
  return fetchCodexLimits(plans, async url => new Response(url.endsWith('.md') ? plusText : proText))
}

test('matches exact model and Plus column, accepts changed estimates and omits Go', async () => {
  const results = await run()
  assert.deepEqual(results.map(r => r.slug), ['chatgpt-plus', 'chatgpt'])
  assert.match(results[0].detail, /~15–75 local messages \/ 5h/)
  assert.match(results[1].detail, /Weekly.*no 5h cap/)
  const updated = await run(plus.replace('15-75', '30-1,200'))
  assert.match(updated[0].detail, /~30–1,200/)
})

test('unknown, ambiguous or invalid Plus estimates leave Pro intact', async () => {
  for (const changed of [
    plus.replace(row, ''), plus.replace(row, row + row), plus.replace('15-75', '85-12'),
    plus.replace('15-75', '5 tasks'), plus.replace('five-hour', 'weekly'),
    plus.replace('$20', '$25'), plus.replace('<th>Plus', '<th>Free'),
  ]) {
    assert.deepEqual((await run(changed)).map(r => r.slug), ['chatgpt'])
  }
})

test('unverified Pro variant or time window leaves Plus intact', async () => {
  for (const changed of [pro.replace('$200', '$500'), pro.replace('weekly', 'monthly'), '']) {
    assert.deepEqual((await run(plus, changed)).map(r => r.slug), ['chatgpt-plus'])
  }
})

test('timeout, HTTP error and oversized response suppress limits', async () => {
  const results = await fetchCodexLimits(plans, async (url, options) => {
    assert.ok(options.signal instanceof AbortSignal)
    if (url.endsWith('.md')) throw new Error('timeout')
    return new Response(pro, { status: 503 })
  })
  assert.deepEqual(results, [])
  assert.deepEqual(await run(plus + ' '.repeat(1000001), ''), [])
})
