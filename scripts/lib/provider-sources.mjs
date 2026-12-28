import { readProvider } from './read-provider.mjs'

const claude = 'https://support.claude.com/en/articles/'
const shared = claude + '11145838-use-claude-code-with-your-pro-max-or-ultra-plan'
const max = claude + '11049741-what-is-the-max-plan'
const ultra = claude + '17728952-what-is-the-ultra-plan'
const google = 'https://antigravity.google/docs/plans/'

// Require an adjacent quota entry under the matching plan heading.
function googleQuota(heading, window) {
  const benefits = ' (?:\\([^()]{1,80}\\) )?receive (?:the following )?benefits: '
  const quota = '(?:The highest, most generous|A high, generous|A meaningful|Standard) quota, refreshed '
  const weekly = ' \\| (?:The highest|A higher|A) weekly rate limits? \\|'
  return new RegExp(heading + benefits + quota + window + weekly)
}

// Only emit a reviewed claim while the source still confirms its terms.
// Prices identify the AA plan variant, not prices extracted from help text.
const plans = [
  {
    slug: 'claude-pro', price: 20, source: shared,
    detail: '5h and weekly limits shared with Claude',
    evidence: 'Pro and Max plans have a five-hour session limit and a weekly limit.',
  },
  {
    slug: 'claude-max', price: 100, source: max,
    detail: '5× Pro per 5h and week · separate Fable cap',
    evidence: "The Max plan includes five times the Pro plan's usage every five hours and every week.",
  },
  {
    slug: 'claude-ultra', price: 200, source: ultra,
    detail: '10× Pro per week · no 5h cap if verified · separate Fable cap',
    evidence: "The Ultra plan includes 10 times the Pro plan's usage every week. Verified Ultra accounts don't have a five-hour limit.",
  },
  {
    slug: 'gemini-plus', price: 4.99, source: google,
    detail: 'Antigravity · weekly refresh',
    table: 'Free and Google AI Plus | Weekly rate limit |',
    evidence: googleQuota('Free and Google AI Plus users', 'weekly'),
  },
  {
    slug: 'gemini-advanced', price: 19.99, source: google,
    detail: 'Antigravity · 5h refresh, weekly cap',
    table: 'Paid Google AI Pro (and eligible premium-device trials) | Every 5 hours (up to a higher weekly limit) |',
    evidence: googleQuota('Paid Google AI Pro subscribers', 'every five hours until the weekly limit is reached'),
  },
  {
    slug: 'gemini-ultra', price: 199.99, source: google,
    detail: 'Antigravity · 5h refresh, weekly cap',
    table: 'Google AI Ultra | Every 5 hours (highest 5-hour and weekly limits) |',
    evidence: googleQuota('Google AI Ultra subscribers', 'every five hours'),
  },
]

async function readHelp(url, request) {
  return (await readProvider(url, request, 2_000_000, true))
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(?:li|td)>/gi, ' | ')
    .replace(/<!--[^]*?-->|<[^>]+>/g, ' ')
    .replace(/&#x27;|&#39;|&apos;|’/gi, "'")
    .replace(/\s+/g, ' ')
}

function confirmed(plan, pages) {
  const page = pages.get(plan.source)
  if (!page) return false
  if (plan.source === google) return plan.evidence.test(page) || page.includes(plan.table)
  if (!page.includes(plan.evidence)) return false
  const code = pages.get(shared)
  if (!code?.includes('These limits are shared across Claude and Claude Code,')) return false
  if (plan.source === shared) return true
  return code.includes('Max and Ultra plans also have a separate weekly limit for Fable.') &&
    page.includes('available for $' + plan.price + ' per month.')
}

export async function fetchProviderLimits(request = fetch) {
  const pages = new Map()
  const urls = new Set(plans.map(plan => plan.source))
  await Promise.all([...urls].map(async url => {
    try {
      pages.set(url, await readHelp(url, request))
    } catch (error) {
      console.warn('[limits]', url, error.message)
    }
  }))
  const limits = []
  for (const plan of plans) {
    if (!confirmed(plan, pages)) {
      console.warn('[limits] Unverified or changed terms, omitting', plan.slug, plan.source)
      continue
    }
    const { slug, price, detail, source } = plan
    limits.push({ slug, price, detail, source })
  }
  return limits
}
