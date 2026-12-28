import { fetchTasks } from './lib/subscription-bench.mjs'
import { readFileSync } from 'node:fs'
import { collectLimits } from './lib/limits.mjs'
import {
  downloadLogos, extractBalanced, fetchFlightText, logoName, num, originPath, writeSnapshot,
} from './lib/aa.mjs'

const source = 'https://artificialanalysis.ai/agents/chatbots'
const text = await fetchFlightText(source)
const start = text.indexOf('"chatbots":[{"id"')
if (start < 0) throw new Error('No AA chatbot plan list found')
const records = JSON.parse(extractBalanced(text, text.indexOf('[', start), '[', ']'))
const companies = {}
const logos = new Map()
const seen = new Set()

function plan(row) {
  const price = num(row.priceMonthly)
  if (!row.id || !row.name || seen.has(row.id) || price === null || price < 0) {
    throw new Error('Invalid or duplicate AA plan: ' + row.id)
  }
  seen.add(row.id)
  const file = logoName(row.logo)
  if (file && /^[\w.-]+$/.test(file)) logos.set(file, originPath(row.logo))
  const company = row.creatorName || row.name
  companies[company] = { name: company, logo: logos.has(file) ? '/logos/' + file : null, color: null }
  const name = /^(Plus|Premium|Super|Ultra)$/.test(row.name) ? company + ' ' + row.name : row.name
  return {
    slug: row.id, name, company, price,
    intelligence: num(row.intelligenceIndex),
    features: num(row.featuresScore),
    modelLabel: row.modelName || null,
    benefits: [
      row.supportsWebSearch && 'Web search',
      row.supportsDeepResearch && 'Deep research',
      row.supportsImageGeneration && 'Image creation',
      row.supportsVoiceConversation && 'Voice chat',
      row.supportsPdfInput && 'PDFs',
    ].filter(Boolean),
  }
}

const models = records.map(plan)
if (!models.some(m => m.price > 0 && m.intelligence !== null) ||
    !models.some(m => m.price === 0 && m.intelligence !== null) ||
    !models.some(m => m.features !== null)) throw new Error('Incomplete AA plan scores')
await downloadLogos(logos)
const [limits, freshTasks] = await Promise.all([collectLimits(models), fetchTasks()])
const prior = JSON.parse(readFileSync(new URL('../src/data/plans.json', import.meta.url), 'utf8'))
const previous = prior.limits ?? {}
const tasks = freshTasks ?? prior.tasks ?? null
for (const slug of new Set([...Object.keys(previous), ...Object.keys(limits)])) {
  if (JSON.stringify(previous[slug]) !== JSON.stringify(limits[slug])) {
    console.warn('[limits] changed', slug, previous[slug]?.detail ?? 'unknown', '->', limits[slug]?.detail ?? 'unknown')
  }
}
const fetchedAt = new Date().toISOString()
writeSnapshot('plans.json', { source, fetchedAt, edition: fetchedAt.slice(0, 10), companies, models, limits, tasks })
