import snapshot from '../data/plans.json'
import type { BoardConfig } from '../Leaderboard'
import type { Lens, Model } from './tiers'

const score = (n: number) => n.toFixed(1)
export const monthly = (n: number) => n === 0 ? 'Free' : '$' + n + '/mo'

export const PLAN_LENSES: Lens[] = [
  {
    id: 'deal', choice: 'Best value', label: 'Score per $', higherBetter: true,
    include: m => m.price !== null && m.price > 0,
    get: m => m.price && m.intelligence !== null ? m.intelligence / m.price : null,
    format: n => n.toFixed(2),
    hint: 'Model score per dollar. Usage limits vary.',
  },
  {
    id: 'free', choice: 'Free', label: 'Intelligence', higherBetter: true,
    include: m => m.price === 0,
    get: m => m.intelligence, format: score,
    hint: 'Free plans, smartest first.',
  },
  {
    id: 'intelligence', choice: 'Smartest', label: 'Intelligence', higherBetter: true,
    get: m => m.intelligence, format: score,
    hint: 'Highest model scores, at any price.',
  },
  {
    id: 'features', choice: 'Features', label: 'Features', higherBetter: true,
    get: m => m.plan?.features ?? null, format: n => n + '/5',
    hint: 'Most built-in tools, from web search to voice chat.',
  },
]

const entries: Model[] = snapshot.models.map(plan => ({
  ...plan, plan, shortName: plan.name, url: snapshot.source,
  releaseDate: null, reasoning: false, openWeights: false,
  speed: null, latency: null, context: null, value: null,
}))

export const plans: BoardConfig = {
  entries, makers: snapshot.companies, lenses: PLAN_LENSES,
  facts: [{ field: 'price', label: 'Price', icon: 'tag', format: monthly }],
  unrankedLabel: 'Plans without a score',
  edition: snapshot.edition, source: snapshot.source,
}
