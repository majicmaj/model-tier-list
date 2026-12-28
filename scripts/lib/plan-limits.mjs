// Reads each plan's usage limit, in USD at API prices, from its source.
// Every reader returns { slug: { weekly, fiveHour, source } }.
import { readProvider } from './read-provider.mjs'

const DAY = 86400000
const WEEKS = 52 / 12
const WOKEY = 'https://wokey.ai/'

export function median(values) {
  const v = [...values].sort((a, b) => a - b)
  const mid = v.length >> 1
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2
}

/** Table rows as trimmed cell text. */
export function tableRows(html) {
  return [...html.matchAll(/<tr\b[\s\S]*?<\/tr>/g)].map(([tr]) =>
    [...tr.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g)].map(([, cell]) =>
      cell.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()))
}

function findRow(rows, test, what) {
  const hits = rows.filter(test)
  if (hits.length !== 1) throw new Error(`Expected one row for ${what}, found ${hits.length}`)
  return hits[0]
}

function amount(text, what) {
  const n = Number(text?.match(/\d[\d,]*(?:\.\d+)?/)?.[0].replaceAll(',', ''))
  if (!(n > 0)) throw new Error('No amount for ' + what)
  return n
}

const WOKEY_PLANS = {
  'claude-pro': 'claude-pro', 'claude-max-5x': 'claude-max', 'claude-max-20x': 'claude-ultra',
  'chatgpt-plus-codex': 'chatgpt-plus', 'chatgpt-pro-100-codex': 'chatgpt-pro-100',
  'chatgpt-pro-200-codex': 'chatgpt-pro-200',
}

/** Median of the last three weekly readings: one odd week or promo cannot move a tier. */
export function readMeasured(json, now) {
  const out = {}
  for (const plan of json.data.plans) {
    const slug = WOKEY_PLANS[plan.slug]
    const recent = plan.history?.filter(h => now - Date.parse(h.periodEnd) < 45 * DAY && h.apiUsd > 0).slice(-3)
    if (!slug || plan.status !== 'published' || !recent?.length) continue
    const weekly = median(recent.map(h => h.apiUsd))
    const windows = plan.current?.fiveHourWindows
    const page = slug.startsWith('claude') ? 'claude-usage-limits' : 'codex-usage-limits'
    out[slug] = { weekly, fiveHour: windows > 0 ? weekly / windows : null, source: WOKEY + page }
  }
  return out
}

export function readAntigravity(html) {
  const rows = tableRows(html)
  const read = start => {
    const r = findRow(rows, c => c[0]?.startsWith(start) && c[0].includes('Neon') && c.length === 7, start)
    return { weekly: amount(r[3], start), fiveHour: amount(r[2], start), source: WOKEY + 'antigravity-limits' }
  }
  return { 'google-pro': read('Google AI Pro'), 'google-ultra': read('Google AI Ultra') }
}

/** GLM credits cost half outside 20 peak hours a week. */
export function readGlm(html) {
  const rows = tableRows(html)
  const value = findRow(rows, c => /^GLM-5\.3-Flash · coding session/.test(c[0]) && c[2]?.includes('$'), 'GLM value')[2].split('/')
  const lite = (amount(value[0], 'peak') * 20 + amount(value[1], 'off-peak') * 148) / 168 / WEEKS
  const credits = name => amount(findRow(rows, c => c[0] === name && c[1]?.startsWith('¥') && c.length === 6, name)[3], name)
  const plan = name => {
    const weekly = lite * credits(name) / credits('Lite')
    return { weekly, fiveHour: weekly / 5, source: WOKEY + 'glm-coding-plan-limits' }
  }
  return { 'glm-lite': plan('Lite'), 'glm-pro': plan('Pro'), 'glm-max': plan('Max') }
}

const COPILOT = 'https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing'
export function readCopilot(html) {
  if (!/1 AI credit = \$0\.01/.test(html.replace(/<[^>]+>/g, ''))) throw new Error('Copilot credit value changed')
  const rows = tableRows(html)
  const plan = name => {
    const r = findRow(rows, c => c[0] === name && c.length === 5, name)
    return { weekly: amount(r[4], name) / 100 / WEEKS, fiveHour: null, source: COPILOT }
  }
  return { 'copilot-pro': plan('Copilot Pro'), 'copilot-pro-plus': plan('Copilot Pro+'), 'copilot-max': plan('Copilot Max') }
}

const GO = 'https://opencode.ai/console/go'
export function readGo(html) {
  const r = findRow(tableRows(html), c => /^DeepSeek V4\.1 Flash \d+( New)?$/.test(c[0]), 'OpenCode DeepSeek')
  const caps = r.at(-1).match(/Go: \$([\d.]+); Go Plus: \$([\d.]+)/)
  if (!caps) throw new Error('OpenCode limits changed')
  const plan = month => ({ weekly: month / WEEKS, fiveHour: month / 5, source: GO })
  return { 'opencode-go': plan(Number(caps[1])), 'opencode-go-plus': plan(Number(caps[2])) }
}

const JETBRAINS = 'https://www.jetbrains.com/help/ai-assistant/licensing-and-subscriptions.html'
export function readJetBrains(html) {
  if (!/Each AI credit equals \$1/.test(html.replace(/<[^>]+>/g, ''))) throw new Error('JetBrains credit value changed')
  const rows = tableRows(html)
  // The first table is for individuals, the second for organizations.
  const plan = name => {
    const r = rows.find(c => c[0] === name && /AI credits per 30-days/.test(c[2]))
    return { weekly: amount(r?.[2], name) * 7 / 30, fiveHour: null, source: JETBRAINS }
  }
  return { 'jetbrains-free': plan('AI Free'), 'jetbrains-pro': plan('AI Pro'), 'jetbrains-ultimate': plan('AI Ultimate') }
}

/** The free Codex pool refills every 30 days; the feed repeats the month as a week. */
export function readCodexFree(json) {
  const pools = json.measured_cycles
    .filter(c => c.weekly_bucket === 'codex-30d' && c.era === 'current' && c.implied_pool_usd_per_month > 0)
    .map(c => c.implied_pool_usd_per_month)
  if (!pools.length) throw new Error('No Codex Free cycles')
  return { 'chatgpt-free': { weekly: median(pools) * 7 / 30, fiveHour: null, source: 'https://data-john.github.io/SubscriptionBench/' } }
}

const SOURCES = [
  [WOKEY + 'api/usage-limits', t => readMeasured(JSON.parse(t), Date.now())],
  [WOKEY + 'antigravity-limits', readAntigravity],
  [WOKEY + 'glm-coding-plan-limits', readGlm],
  [COPILOT, readCopilot],
  [GO, readGo],
  [JETBRAINS, readJetBrains],
  ['https://data-john.github.io/SubscriptionBench/data/benchmark_data.json', t => readCodexFree(JSON.parse(t))],
]

/** A failed source leaves its plans out here; mergeLimits then keeps the last good reading. */
export async function fetchLimits(request = fetch) {
  const results = await Promise.allSettled(SOURCES.map(async ([url, read]) => read(await readProvider(url, request, 3000000))))
  results.forEach((r, i) => r.status === 'rejected' && console.warn('[limits] failed', SOURCES[i][0], r.reason.message))
  return Object.assign({}, ...results.filter(r => r.status === 'fulfilled').map(r => r.value))
}

/** Keep the previous reading for 21 days when a source breaks or jumps more than 4x. */
export function mergeLimits(fresh, previous, now) {
  const out = {}
  for (const slug of new Set([...Object.keys(fresh), ...Object.keys(previous)])) {
    const next = fresh[slug]
    const last = previous[slug]
    const usable = last?.weekly > 0 && now - Date.parse(last.checkedAt) < 21 * DAY
    const jump = usable && next && Math.max(next.weekly / last.weekly, last.weekly / next.weekly) > 4
    if (jump) console.warn('[limits] rejected jump', slug, last.weekly, '->', next.weekly)
    if (next && !jump) out[slug] = { ...next, checkedAt: new Date(now).toISOString() }
    else if (usable) out[slug] = last
  }
  return out
}
