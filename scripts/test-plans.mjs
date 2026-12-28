import assert from 'node:assert/strict'
import test from 'node:test'
import { median, mergeLimits, readAntigravity, readCodexFree, readCopilot, readGlm, readGo, readJetBrains, readMeasured } from './lib/plan-limits.mjs'
import { PLANS } from './lib/plan-list.mjs'
import { pickRun, planTasks } from './lib/plan-tasks.mjs'

const run = (modelLabel, intelligence, price) => ({ modelLabel, intelligence, price })
const table = rows => rows.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('')
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} is not ${b}`)

test('tasks are limit / cost per task x solve rate', () => {
  const t = planTasks({ weekly: 200, fiveHour: 20 }, run('Claude Opus 5.6 (High)', 0.5, 2))
  assert.deepEqual(t, { perWeek: 50, per5h: 5, model: 'Claude Opus 5.6', solveRate: 0.5 })
  assert.equal(planTasks({ weekly: 200, fiveHour: null }, run('X (High)', 0.5, 2)).per5h, null)
})

test('high effort wins, near ties take the cheaper run', () => {
  const runs = [run('A (Max)', 0.6, 1), run('B (High)', 0.585, 2), run('C (High)', 0.58, 1.5), run('D (High)', 0.5, 0.1)]
  assert.equal(pickRun(runs).modelLabel, 'C (High)')
  assert.equal(pickRun([run('A (Max)', 0.6, 1)]).modelLabel, 'A (Max)')
  assert.equal(pickRun([run('A (Max)', 0.6, 9), run('A (Medium)', 0.4, 1)]).modelLabel, 'A (Medium)')
  assert.equal(pickRun([run('A (High)', 0.6, null)]), null)
})

test('plan slugs are unique', () => assert.equal(new Set(PLANS.map(p => p.slug)).size, PLANS.length))

test('measured limits use the median of three recent weeks', () => {
  const now = Date.parse('2026-12-28')
  const history = [['2026-12-14', 205], ['2026-12-21', 213], ['2026-12-28', 500]].map(([periodEnd, apiUsd]) => ({ periodEnd, apiUsd }))
  const plan = { slug: 'claude-pro', status: 'published', history, current: { fiveHourWindows: 8 } }
  const out = readMeasured({ data: { plans: [plan, { ...plan, slug: 'claude-max-5x', status: 'collecting' }] } }, now)
  assert.deepEqual(Object.keys(out), ['claude-pro'])
  near(out['claude-pro'].weekly, 213)
  assert.deepEqual(readMeasured({ data: { plans: [plan] } }, now + 60 * 86400000), {})
  assert.equal(median([1, 3]), 2)
})

test('page readers', () => {
  const google = readAntigravity(table([
    ['Google AI Pro (Neon / Hydrogen)', '$19.99', '$30', '$121 ($112–$127)', '4.0', '$526', '26×'],
    ['Google AI Pro (all Carbon)', '$19.99', '$10', '$40', '4.0', '$175', '9×'],
    ['Google AI Ultra $199.99 (Neon / Hydrogen)', '$199.99', '$600', '$2,190 ($1,990–$2,430)', '3.6', '$9,527', '48×'],
  ]))
  assert.deepEqual([google['google-pro'].weekly, google['google-ultra'].weekly], [121, 2190])
  const glm = readGlm(table([
    ['GLM-5.3-Flash · coding session (95.5% cache)', '150M / 300M', '$24 / $48', '$12 / $24'],
    ['Lite', '¥118', '2,000', '10,000', '5', '85'], ['Pro', '¥538', '12,000', '60,000', '5', '112'],
    ['Max', '¥1,078', '28,000', '140,000', '5', '130'],
  ]))
  near(glm['glm-pro'].weekly, glm['glm-lite'].weekly * 6)
  const copilot = '1 AI credit = $0.01 USD' + table([
    ['Copilot Pro', '$10', '1,000', '500', '1,500'], ['Copilot Pro+', '$39', '3,900', '3,100', '7,000'],
    ['Copilot Max', '$100', '10,000', '10,000', '20,000'],
  ])
  near(readCopilot(copilot)['copilot-pro-plus'].weekly, 70 * 12 / 52)
  assert.throws(() => readCopilot(copilot.replace('$0.01', '$0.02')), /credit value/)
  const go = readGo(table([['DeepSeek V4.1 Flash 1214 Fast New', '', '', 'Go: $20; Go Plus: $80'],
    ['DeepSeek V4.1 Flash 1214 New', '', '', '$100 $200 Go: $100; Go Plus: $200']]))
  near(go['opencode-go'].fiveHour, 20)
  near(readCodexFree({ measured_cycles: [{ weekly_bucket: 'codex-30d', era: 'current', implied_pool_usd_per_month: 3 }] })['chatgpt-free'].weekly, 0.7)
  const jetbrains = readJetBrains('Each AI credit equals $1' + table([
    ['AI Free', 'Free', '3 AI credits per 30-days'], ['AI Pro', '$10 USD', '10 AI credits per 30-days'],
    ['AI Ultimate', '$30 USD', '35 AI credits per 30-days'], ['AI Pro', '$20 USD', '20 AI credits per 30-days'],
  ]))
  near(jetbrains['jetbrains-pro'].weekly, 7 / 3)
  assert.throws(() => readJetBrains('Each AI credit equals $1' + table([['AI Pro', 'none']])))
})

test('a broken source keeps the last reading for 21 days', () => {
  const now = Date.parse('2026-12-28')
  const last = { weekly: 100, checkedAt: '2026-12-20T00:00:00Z' }
  assert.deepEqual(mergeLimits({}, { a: last }, now), { a: last })
  assert.deepEqual(mergeLimits({}, { a: last }, now + 30 * 86400000), {})
  assert.equal(mergeLimits({ a: { weekly: 900 } }, { a: last }, now).a, last)
  assert.equal(mergeLimits({ a: { weekly: 150 } }, { a: last }, now).a.weekly, 150)
})
