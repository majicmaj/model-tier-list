import { fetchOtherLimits } from './other-limits.mjs'
import { fetchCodexLimits } from './codex-limits.mjs'
import { fetchProviderLimits } from './provider-sources.mjs'

const hosts = {
  OpenAI: ['developers.openai.com', 'help.openai.com', 'learn.chatgpt.com'],
  Anthropic: ['support.claude.com'],
  SpaceXAI: ['docs.grok.com'],
  Mistral: ['help.mistral.ai'],
  Google: ['antigravity.google', 'support.google.com'],
}

function matches(row, plan) {
  if (!plan || plan.price !== row.price || !plan.price || typeof row.detail !== 'string' || !row.detail.trim()) return false
  if (!URL.canParse(row.source)) return false
  const url = new URL(row.source)
  return url.protocol === 'https:' && hosts[plan.company]?.includes(url.hostname)
}

// Allowance failures never remove a plan or feed the benchmark calculation.
// Publish only claims verified this run. Never re-date a previous allowance.
export async function collectLimits(plans, readers = [fetchCodexLimits, () => fetchProviderLimits(), fetchOtherLimits]) {
  const results = await Promise.allSettled(readers.map(async read => read(plans)))
  const rows = []
  for (const result of results) {
    if (result.status === 'fulfilled' && Array.isArray(result.value)) rows.push(...result.value)
    else console.warn('[limits] unavailable:', result.reason?.message ?? 'invalid response')
  }
  const limits = {}
  for (const row of rows) {
    const plan = plans.find(p => p.slug === row?.slug)
    if (!matches(row, plan) || rows.filter(r => r?.slug === row.slug).length !== 1) {
      console.warn('[limits] rejected duplicate or mismatched plan:', row?.slug)
      continue
    }
    limits[row.slug] = { detail: row.detail, source: row.source }
    console.log('[limits]', row.slug, row.detail, row.source)
  }
  console.log('[limits] verified', Object.keys(limits).length, 'allowances')
  return limits
}
