import type { Model } from './tiers'

// Standard US plans checked 2026-12-22. Exclude temporary promotions,
// purchased credits and API budgets. A price change can mean a new variant.
interface Allowance {
  tool: string
  price: number
  multiple?: number
  summary: string
  detail: string
  source: string
}

const claude = 'https://support.claude.com/en/articles/'
const google = 'https://support.google.com/accounts/answer/16286513'
const refresh = '5h refresh, weekly cap'
const limits: Record<string, Allowance> = {
  'claude-pro': {
    tool: 'Claude Code', price: 20, multiple: 1, summary: '1× / week',
    detail: 'Pro baseline · 5h and weekly limits shared with Claude',
    source: claude + '11145838-use-claude-code-with-your-pro-max-or-ultra-plan',
  },
  'claude-max': {
    tool: 'Claude Code', price: 100, multiple: 5, summary: '5× / week',
    detail: '5× Pro per 5h and week · separate Fable cap',
    source: claude + '11049741-what-is-the-max-plan',
  },
  'claude-ultra': {
    tool: 'Claude Code', price: 200, multiple: 10, summary: '10× / week',
    detail: '10× Pro per week · no 5h cap if verified · separate Fable cap',
    source: claude + '17728952-what-is-the-ultra-plan',
  },
  'gemini-advanced': {
    tool: 'Antigravity', price: 19.99, multiple: 1, summary: '1× quota',
    detail: 'Pro baseline · ' + refresh, source: 'https://antigravity.google/docs/plans',
  },
  'gemini-ultra': {
    tool: 'Antigravity', price: 199.99, multiple: 20, summary: '20× quota',
    detail: '20× Pro quota · ' + refresh, source: google,
  },
  'chatgpt-plus': {
    tool: 'Codex', price: 20, summary: '~18–150 msgs/5h',
    detail: 'Estimated local messages on GPT-6.3 Astra · shared with cloud · weekly cap',
    source: 'https://developers.openai.com/codex/pricing/',
  },
  chatgpt: {
    tool: 'Codex', price: 200, summary: 'Weekly cap',
    detail: 'Shared weekly usage · no 5h cap · quantity unpublished',
    source: 'https://help.openai.com/en/articles/9793128-about-chatgpt-pro-tiers',
  },
}

export function allowance(m: Model): Allowance | undefined {
  const limit = limits[m.slug]
  if (limit?.price !== m.price) return
  if (m.slug === 'chatgpt-plus' && !m.modelLabel?.startsWith('GPT-6.3 Astra (')) return
  return limit
}

export function codingValue(m: Model) {
  const limit = allowance(m)
  const index = m.plan?.benchmark?.intelligence
  return limit?.multiple && index != null ? 100 * index / (limit.price / limit.multiple) : null
}
