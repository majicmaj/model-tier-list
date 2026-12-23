import snapshot from '../data/plans.json'
import type { Model } from './tiers'

interface Limit {
  detail: string
  source: string
}

// Allow two missed daily runs. A stalled deployment must not show stale caps.
const expires = Date.parse(snapshot.fetchedAt) + 72 * 60 * 60 * 1000
const limits: Record<string, Limit> = snapshot.limits

export function allowance(model: Model): Limit | undefined {
  if (Date.now() < expires && Object.hasOwn(limits, model.slug)) return limits[model.slug]
}
