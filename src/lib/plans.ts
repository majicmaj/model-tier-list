import { allowance, codingValue } from './allowances'
import snapshot from '../data/plans.json'
import type { BoardConfig } from '../Leaderboard'
import { agentData, rank, type Lens, type Model } from './tiers'

const score = (n: number) => n.toFixed(1)
export const monthly = (n: number) => n === 0 ? 'Free' : '$' + n + '/mo'

export const PLAN_LENSES: Lens[] = [
  {
    id: 'deal', choice: 'Coding / $', label: 'Pts × quota / $', higherBetter: true,
    include: m => m.price !== null && m.price > 0,
    get: codingValue,
    format: n => n.toFixed(2),
  },
  {
    id: 'free', choice: 'Free', label: 'Intelligence', higherBetter: true,
    include: m => m.price === 0,
    get: m => m.intelligence, format: score,
  },
  {
    id: 'intelligence', choice: 'Smartest', label: 'Intelligence', higherBetter: true,
    get: m => m.intelligence, format: score,
  },
  {
    id: 'features', choice: 'Features', label: 'Features', higherBetter: true,
    get: m => m.plan?.features ?? null, format: n => n + '/5',
  },
]

// Match the provider and full model label (including effort). A benchmark
// is a performance proxy, never evidence of included tasks or tool access.
function benchmarkFor(plan: typeof snapshot.models[number]) {
  // Fable has a separate cap. Hold the Claude Code model constant when
  // comparing the general weekly pool across paid tiers.
  const label = plan.company === 'Anthropic' ? 'Claude Opus 5.5 (Max)' : plan.modelLabel
  const runs = agentData.models.filter(run =>
    agentData.companies[run.company]?.name === plan.company &&
    run.modelLabel && run.modelLabel.toLowerCase() === label?.toLowerCase() &&
    run.intelligence !== null,
  )
  return runs.length === 1 ? runs[0] : null
}

export function codingModel(model: Model) {
  const run = model.plan?.benchmark
  return run ? { ...model, modelLabel: run.modelLabel } : model
}

// Each provider defines its own unit. Never compare across rows.
export function codingRows(lens: Lens, entries: Model[]) {
  const groups = new Map<string, Model[]>()
  for (const model of entries) {
    const tool = allowance(model)?.tool ?? 'No quota data'
    const group = groups.get(tool) ?? []
    group.push(model)
    groups.set(tool, group)
  }
  return ['Claude Code', 'Antigravity', 'Codex', 'No quota data'].flatMap(tool => {
    const models = groups.get(tool)
    if (!models) return []
    const { ranked, unranked } = rank(lens, models)
    unranked.sort((a, b) => a.price! - b.price!)
    return [{ tier: tool, models: [...ranked.map(r => r.model), ...unranked], ranked }]
  })
}

export function codingMetric(m: Model) {
  const limit = allowance(m)
  const index = m.plan?.benchmark?.intelligence
  const price = monthly(m.price!)
  if (!limit) return price
  const points = index == null ? 'No score' : score(index * 100) + ' pts'
  return [limit.summary, points, price].join('\n')
}

const entries: Model[] = snapshot.models.map(plan => ({
  ...plan, plan: { ...plan, benchmark: benchmarkFor(plan) }, shortName: plan.name, url: snapshot.source,
  releaseDate: null, reasoning: false, openWeights: false,
  speed: null, latency: null, context: null, value: null,
}))

export const plans: BoardConfig = {
  entries, makers: snapshot.companies, lenses: PLAN_LENSES,
  facts: [{ field: 'price', label: 'Price', icon: 'tag', format: monthly }],
  unrankedLabel: 'Plans without a score',
  edition: snapshot.edition, source: snapshot.source,
}
