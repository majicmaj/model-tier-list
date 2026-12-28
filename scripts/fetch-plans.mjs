import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT, extractBalanced, fetchFlightText, num, writeSnapshot } from './lib/aa.mjs'
import { AA_IDS, LOGOS, PLANS } from './lib/plan-list.mjs'
import { fetchLimits, mergeLimits } from './lib/plan-limits.mjs'
import { pickRun, planTasks } from './lib/plan-tasks.mjs'

const readData = file => JSON.parse(readFileSync(join(ROOT, 'src', 'data', file), 'utf8'))

async function aaPrices() {
  try {
    const text = await fetchFlightText('https://artificialanalysis.ai/agents/chatbots')
    const start = text.indexOf('"chatbots":[{"id"')
    if (start < 0) throw new Error('No AA plan list')
    const rows = JSON.parse(extractBalanced(text, text.indexOf('[', start), '[', ']'))
    return new Map(rows.map(r => [r.id, num(r.priceMonthly)]))
  } catch (error) {
    console.warn('[prices] AA unavailable, using listed prices:', error.message)
    return new Map()
  }
}

const now = Date.now()
const previous = Object.fromEntries(readData('plans.json').models.filter(m => m.limit).map(m => [m.slug, m.limit]))
const [prices, fresh] = await Promise.all([aaPrices(), fetchLimits()])
const limits = mergeLimits(fresh, previous, now)
const runs = readData('agents.json').models

const models = PLANS.flatMap(({ slug, name, company, price, runs: match }) => {
  const run = pickRun(runs.filter(r => r.modelLabel && match(r)))
  const limit = limits[slug]
  if (!run || !limit) {
    console.warn('[plans] left out', slug, run ? 'no limit' : 'no benchmark run')
    return []
  }
  const tasks = planTasks(limit, run)
  console.log('[plans]', slug, '$' + limit.weekly.toFixed(0) + '/wk', tasks.model, tasks.perWeek.toFixed(1), 'tasks/wk')
  return [{ slug, name, company, price: prices.get(AA_IDS[slug]) ?? price, ...tasks, source: limit.source, limit }]
})
if (models.length < PLANS.length / 2) throw new Error('Too few plans with data: ' + models.length)

const logo = file => ['svg', 'jpg', 'png'].map(ext => `/logos/${file}.${ext}`).find(p => existsSync(join(ROOT, 'public', p))) ?? null
const companies = Object.fromEntries(Object.entries(LOGOS).map(([name, file]) => [name, { name, logo: logo(file), color: null }]))
const fetchedAt = new Date(now).toISOString()
writeSnapshot('plans.json', { source: 'https://wokey.ai/coding-plan-comparison', fetchedAt, edition: fetchedAt.slice(0, 10), companies, models })
