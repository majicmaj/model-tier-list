import { readProvider } from './read-provider.mjs'

const url = 'https://data-john.github.io/SubscriptionBench/data/benchmark_data.json'
const day = 86400000

// SubscriptionBench calls even the 30-day meter weekly_burn_pp. Determine
// the unit from the pool itself, and never convert one window into another.
function poolInfo(id, pool) {
  const window = id.endsWith('-weekly') ? 'week' : id.endsWith('-30d') ? '30 days' : null
  if (!window || !pool || typeof pool.subscription !== 'string') return null
  const match = pool.subscription.match(/^(.{1,60}) \(\$(\d+(?:\.\d{1,2})?)\/mo\)$/)
  const price = pool.subscription_price_usd
  if (!match || Number(match[2]) !== price || price < 0) return null
  if (typeof pool.label !== 'string') return null
  const label = pool.label.replace(/ \((Primary|Free Tier)\)$/, '')
  if (window === 'week' && !/^[\w -]+ Weekly$/i.test(label)) return null
  if (window === '30 days' && !/^[\w -]+ 30-Day$/i.test(label)) return null
  return { name: match[1], price, window }
}

function sample(row, plan) {
  const { resolved_valid: solved, attempted_valid: tried, weekly_burn_pp: used } = row
  if (row.era !== 'current' || tried !== 6) return null
  if (!Number.isInteger(solved) || solved < 0 || solved > tried) return null
  if (!Number.isFinite(used) || used <= 0 || used > 100) return null
  if (typeof row.config_label !== 'string' || !/^[\w.-]{1,80}$/.test(row.config_label)) return null
  if (!Number.isSafeInteger(row.cycle_id) || row.cycle_id < 1) return null
  const perWeek = plan.window === 'week' ? solved * 100 / used : null
  const perDollar = perWeek !== null && plan.price ? perWeek / plan.price : null
  if (perWeek !== null && !Number.isFinite(perWeek)) return null
  return {
    ...plan, date: row.date, config: row.config_label, id: row.cycle_id,
    solved, tried, used, perWeek, perDollar,
  }
}

function readSample(row, pools, generated, now) {
  const pool = row?.weekly_bucket
  if (typeof pool !== 'string' || !Object.hasOwn(pools, pool)) return null
  const plan = poolInfo(pool, pools[pool])
  if (!plan) return null
  const date = Date.parse(row.date)
  if (!Number.isFinite(date) || date > generated || now - date > 60 * day) return null
  if (new Date(date).toISOString().slice(0, 10) !== row.date) return null
  return sample(row, plan)
}

// Keep every configuration from the latest qualifying day. Never combine
// different models, quota pools or test dates into a single plan score.
export function taskSamples(data, now) {
  if (typeof data.meta?.generated_at !== 'string') throw new Error('Invalid feed timestamp')
  const generated = Date.parse(data.meta?.generated_at)
  const rows = data.measured_cycles
  if (!Array.isArray(rows) || rows.length !== data.meta?.measured_cycle_count) throw new Error('Cycle count changed')
  if (!Number.isFinite(generated) || generated > now || now - generated > 60 * day) throw new Error('Stale feed')
  const latest = new Map()
  for (const row of rows) {
    const result = readSample(row, data.pools, generated, now)
    if (!result) continue
    const key = result.name
    const group = latest.get(key) ?? []
    if (!group.length || result.date > group[0].date) latest.set(key, [result])
    else if (result.date === group[0].date) group.push(result)
  }
  const samples = [...latest.values()].flat()
  const ids = new Set(samples.map(r => r.id + ':' + r.config))
  if (ids.size !== samples.length) throw new Error('Duplicate task sample')
  if (!samples.length) throw new Error('No recent complete six-task samples')
  return { generatedAt: data.meta.generated_at, samples }
}

export async function fetchTasks(request = fetch, now = Date.now()) {
  try {
    const data = JSON.parse(await readProvider(url, request, 2000000))
    const result = taskSamples(data, now)
    console.log('[SubscriptionBench]', result.generatedAt, result.samples.length, 'complete samples selected')
    return { ...result, checkedAt: new Date(now).toISOString() }
  } catch (error) {
    console.warn('[SubscriptionBench] unavailable:', error.message)
    return null
  }
}
