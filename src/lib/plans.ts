import snapshot from '../data/plans.json'
import type { BoardConfig } from '../Leaderboard'
import { agentData, type Lens, type Model } from './tiers'

const score = (n: number) => n.toFixed(1)
export const monthly = (n: number) => n === 0 ? 'Free' : '$' + n + '/mo'

export const PLAN_LENSES: Lens[] = [
  {
    id: 'tasks', choice: 'Tasks', label: 'Tasks solved', higherBetter: true,
    get: () => null, format: String,
  },
  {
    id: 'deal', choice: 'Score / $', label: 'Benchmark / $', higherBetter: true,
    include: m => m.price !== null && m.price > 0,
    get: m => {
      const index = m.plan?.benchmark?.intelligence
      return m.price && index != null ? 100 * index / m.price : null
    },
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
  const runs = agentData.models.filter(run =>
    agentData.companies[run.company]?.name === plan.company &&
    run.modelLabel && run.modelLabel.toLowerCase() === plan.modelLabel?.toLowerCase() &&
    run.intelligence !== null && run.intelligence >= 0 && run.intelligence <= 1,
  )
  return runs.length === 1 ? runs[0] : null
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
