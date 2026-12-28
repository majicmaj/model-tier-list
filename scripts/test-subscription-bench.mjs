import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchTasks, taskSamples } from './lib/subscription-bench.mjs'

const now = Date.parse('2026-12-28')
const row = {
  era: 'current', cycle_id: 20, date: '2026-12-18', config_label: 'helium-medium',
  weekly_bucket: 'gemini-weekly', resolved_valid: 5, attempted_valid: 6, weekly_burn_pp: 1.3055852481297083,
}
const free = { ...row, cycle_id: 6, weekly_bucket: 'codex-30d', config_label: 'gpt-6-luna-high', weekly_burn_pp: 3 }
function feed(...rows) {
  return {
    meta: { generated_at: '2026-12-19', measured_cycle_count: rows.length },
    pools: {
      'gemini-weekly': { label: 'Gemini Weekly', subscription: 'Google AI Pro ($19.99/mo)', subscription_price_usd: 19.99 },
      'codex-30d': { label: 'Codex 30-Day', subscription: 'Codex Free ($0/mo)', subscription_price_usd: 0 },
    },
    measured_cycles: rows,
  }
}

test('weekly estimate uses unrounded measured successes and quota only', () => {
  const [paid, zero] = taskSamples(feed({ ...row, api_cost_usd: 10, tasks_per_month_attempted: 5000 }, free), now).samples
  assert.equal(paid.perWeek.toFixed(2), '382.97')
  assert.equal(paid.perDollar.toFixed(2), '19.16')
  assert.equal(zero.perWeek, null)
  assert.equal(zero.perDollar, null)
  assert.equal(zero.window, '30 days')
  assert.equal(taskSamples(feed({ ...row, resolved_valid: 0 }), now).samples[0].perWeek, 0)
})

test('retain same-day configs separately and ignore partial, older and legacy trials', () => {
  const entries = taskSamples(feed({ ...row, date: '2026-11-18' }, row, free,
    { ...free, config_label: 'other', cycle_id: 7 }, { ...row, attempted_valid: 5 }, { ...row, era: 'nov7' }), now)
  assert.deepEqual(entries.samples.map(r => r.id), [20, 6, 7])
})

test('reject stale, malformed and ambiguous measurements', () => {
  for (const patch of [{ resolved_valid: 7 }, { resolved_valid: -1 }, { weekly_burn_pp: 0 },
    { weekly_burn_pp: 110 }, { weekly_bucket: 'unknown' }, { date: '2026-12-30' }, { date: '2026-01-01' }]) {
    assert.throws(() => taskSamples(feed({ ...row, ...patch }), now))
  }
  assert.throws(() => taskSamples(feed(row, row), now))
  assert.throws(() => taskSamples(feed(row), Date.parse('2027-05-03')))
  const changed = feed(row)
  changed.pools['gemini-weekly'].subscription_price_usd = 1
  assert.throws(() => taskSamples(changed, now))
})

test('failure never fabricates a new check date', async () => {
  assert.equal(await fetchTasks(() => new Response('', { status: 503 }), now), null)
  assert.equal(await fetchTasks(() => Response.json({ projections: [] }), now), null)
  const checked = await fetchTasks(() => Response.json(feed(row)), now)
  assert.equal(Date.parse(checked.checkedAt), now)
})
test('reject ambiguous windows and non-string dates', () => {
  const data = feed(row)
  data.meta.generated_at = ['2026-12-19']
  assert.throws(() => taskSamples(data, now))
  for (const label of ['Formerly weekly, now monthly', 'Gemini Biweekly']) {
    const changed = feed(row)
    changed.pools['gemini-weekly'].label = label
    assert.throws(() => taskSamples(changed, now))
  }
})
