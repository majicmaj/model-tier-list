import { readProvider } from './read-provider.mjs'

const pricing = 'https://learn.chatgpt.com/docs/pricing'
const tiers = 'https://help.openai.com/en/articles/9793128-about-chatgpt-pro-tiers'

async function download(url, request) {
  return (await readProvider(url, request, 1_000_000)).replace(/\s+/g, ' ')
}

function cells(row) {
  return [...row.matchAll(/<t[hd]\b[^>]*>(.*?)<\/t[hd]>/g)]
    .map(m => m[1].replace(/<[^>]+>/g, '').trim())
}

function tableRows(table, expected) {
  const rows = [...table.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/g)].map(m => cells(m[1]))
  if (rows.shift()?.join('|') !== expected) throw new Error('unexpected table headers')
  return rows
}

// Use the model-specific Plus column. Business estimates, credit prices and
// API rates are not interchangeable with included local messages.
function plusDetail(text, plan) {
  const card = text.match(/<PricingCard name="Plus" [^>]*>/)?.[0]
  if (!card?.includes('price="$' + plan.price + '" interval="/month"')) return
  const table = text.match(/The estimates below show local messages per five-hour period for Plus and [^<]*<TableWrapper\b[^>]*>(.*?)<\/TableWrapper>/)?.[1]
  if (!table?.includes("Local messages and cloud chats share your plan's usage allowance.")) return
  const model = plan.modelLabel?.replace(/ \((max|xhigh|high|medium|low)\)$/i, '')
  const rows = tableRows(table.split('<tfoot>')[0], 'Model|Plus|Standard Business')
  const matches = rows.filter(row => row[0] === model)
  if (matches.length !== 1 || matches[0].length !== 3) return
  const range = matches[0][1].match(/^([1-9]\d{0,2}(?:,\d{3})?)\s*[-–]\s*([1-9]\d{0,2}(?:,\d{3})?)$/)
  if (!range || Number(range[1].replace(',', '')) > Number(range[2].replace(',', ''))) return
  return '~' + range[1] + '–' + range[2] + ' local messages / 5h · shared with cloud'
}

function proDetail(text, plan) {
  const table = text.match(/All three tiers include a weekly usage allowance shared across ChatGPT and Codex\. There[’']s no five-hour limit on that allowance\.<\/p>\s*<div[^>]*><table>(.*?)<\/table>/)?.[1]
  if (!table) return
  const rows = tableRows(table, 'Plan|Monthly price (USD)|Included weekly usage|Ultrafast')
  const matches = rows.filter(row => row[0] === 'Pro ' + plan.price && row[1] === '$' + plan.price)
  if (matches.length !== 1) return
  return 'Weekly allowance shared with ChatGPT · no 5h cap'
}

async function check(plan, source, parse, request) {
  try {
    const url = source === pricing ? pricing + '.md' : source
    const detail = parse(await download(url, request), plan)
    if (!detail) throw new Error('plan, model or source format changed')
    return { slug: plan.slug, price: plan.price, detail, source }
  } catch (error) {
    console.warn('[Codex] ' + plan.slug + ' skipped: ' + error.message)
    return null
  }
}

// Go has Codex access but no published model-specific usage table.
export async function fetchCodexLimits(plans, request = fetch) {
  const jobs = []
  for (const [slug, name, source, parse] of [
    ['chatgpt-plus', 'ChatGPT Plus', pricing, plusDetail],
    ['chatgpt', 'ChatGPT Pro', tiers, proDetail],
  ]) {
    const plan = plans.find(p => p.slug === slug && p.company === 'OpenAI' && p.name === name)
    if (plan) jobs.push(check(plan, source, parse, request))
    else console.warn('[Codex] missing plan ' + slug)
  }
  return (await Promise.all(jobs)).filter(Boolean)
}
