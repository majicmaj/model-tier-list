import { readProvider } from './read-provider.mjs'

const grokPrices = 'https://docs.grok.com/x-subscription/pricing'
const grokLimits = 'https://docs.grok.com/x-subscription/usage-limits'
const vibePrices = 'https://mistral.ai/pricing/'
const vibeLimits = 'https://help.mistral.ai/en/articles/698531-why-am-i-hitting-api-rate-limits-and-how-do-i-increase-them'

async function read(url, request) {
  return (await readProvider(url, request, 1_500_000)).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
}

const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

const tiers = [
  ['x-plus', 'Plus', 8, 'Base'],
  ['grok', 'Premium', 30, '4x'],
  ['grok-plus', 'Super', 100, '15x'],
  ['grok-heavy', 'Ultra', 200, '50x'],
]

async function grok(request) {
  const [pricing, usage] = await Promise.all([read(grokPrices, request), read(grokLimits, request)])
  if (!text(usage).includes('Each paid seat on The X Subscription receives a weekly pool for eligible first-party usage only across supported Grok and Grok Build surfaces.')) {
    throw new Error('Grok Build weekly scope changed')
  }
  const tables = pricing.match(/<table\b[^>]*>[\s\S]*?<\/table>/gi) ?? []
  const matches = tables.filter(table => text(table).startsWith('Plan Monthly Annual Included usage '))
  if (matches.length !== 1) throw new Error('Grok pricing table changed')
  const rows = [...matches[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(row =>
    [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(cell => text(cell[1])))
  // A changed base tier could change the meaning of every multiple.
  return tiers.map(([slug, name, price, multiple]) => {
    const found = rows.filter(row => row[0] === name)
    const row = found[0]
    if (found.length !== 1 || row.length !== 4 || row[1] !== '$' + price + '/mo' || row[3] !== multiple) {
      throw new Error('Grok ' + name + ' price or quota changed')
    }
    const amount = multiple === 'Base' ? 'Base' : multiple.replace('x', '× Plus')
    return { slug, price, detail: amount + ' · weekly pool shared by Grok and Grok Build (first-party only)', source: grokLimits }
  })
}

async function vibe(request) {
  const [pricing, usage] = await Promise.all([read(vibePrices, request), read(vibeLimits, request)])
  if (!text(pricing).includes('Pro Full access to Vibe for all-day coding and long-running tasks. $14.99 /mo ')) {
    throw new Error('Vibe Pro price changed')
  }
  if (!/Vibe Code CLI usage quota email.{0,100}This email is about your Vibe plan[’']s monthly budget ,? ?not your API rate limits\./.test(text(usage))) {
    throw new Error('Vibe Code budget window changed')
  }
  return [{ slug: 'mistral', price: 14.99, detail: 'Vibe Code CLI · monthly plan budget', source: vibeLimits }]
}

export async function fetchOtherLimits(_plans, request = fetch) {
  const results = await Promise.allSettled([grok(request), vibe(request)])
  return results.flatMap(result => {
    if (result.status === 'fulfilled') return result.value
    console.warn('[limits]', result.reason.message)
    return []
  })
}
