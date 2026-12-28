import snapshot from '../data/plans.json'
import type { BoardConfig } from '../Leaderboard'
import type { Lens, Model, PlanFacts } from './tiers'

export const monthly = (n: number) => (n === 0 ? 'Free' : '$' + Math.round(n) + '/mo')

const WEEKS_PER_MONTH = 52 / 12
const tasks = (n: number) => (n < 5 ? n.toFixed(1).replace(/\.0$/, '') : String(Math.round(n)))

/** Estimated tasks solved in each window the plan has. */
export function windows(plan: PlanFacts): { label: string; value: string }[] {
  const rows = [
    { label: 'Per week', value: tasks(plan.perWeek) },
    { label: 'Per month', value: tasks(plan.perWeek * WEEKS_PER_MONTH) },
  ]
  if (plan.per5h) rows.unshift({ label: 'Per 5 hours', value: tasks(plan.per5h) })
  return rows
}


export const PLAN_LENSES: Lens[] = [
  {
    id: 'deal', choice: 'Best value', label: 'Tasks per $', higherBetter: true, halving: true,
    include: m => !!m.price,
    get: m => (m.price && m.plan ? (m.plan.perWeek * WEEKS_PER_MONTH) / m.price : null),
    format: tasks,
  },
  {
    id: 'most', choice: 'Most work', label: 'Tasks per week', higherBetter: true, halving: true,
    get: m => m.plan?.perWeek ?? null, format: tasks,
  },
]

const entries: Model[] = snapshot.models.map(({ slug, name, company, price, ...plan }) => ({
  slug, name, company, price, plan, shortName: name, url: plan.source,
  releaseDate: null, reasoning: false, openWeights: false,
  intelligence: null, speed: null, latency: null, context: null, value: null,
}))

export const plans: BoardConfig = {
  entries, makers: snapshot.companies, lenses: PLAN_LENSES, facts: [],
  unrankedLabel: 'Plans without a score',
  edition: snapshot.edition, source: snapshot.source,
}
