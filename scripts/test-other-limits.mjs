import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchOtherLimits } from './lib/other-limits.mjs'

const table = [
  ['Plus', '$8/mo', 'Base'], ['Premium', '$30/mo', '4x'],
  ['Super', '$100/mo', '15x'], ['Ultra', '$200/mo', '50x'],
].map(([tier, price, usage]) =>
  `<tr><td>${tier}</td><td>${price}</td><td>annual</td><td>${usage}</td></tr>`).join('')
const pages = {
  '/x-subscription/pricing': '<table>Plan Monthly Annual Included usage ' + table + '</table>',
  '/x-subscription/usage-limits': 'Each paid seat on The X Subscription receives a weekly pool for eligible first-party usage only across supported Grok and Grok Build surfaces.',
  '/pricing/': 'Pro Full access to Vibe for all-day coding and long-running tasks. $14.99 /mo Excluding taxes',
  help: 'Vibe Code CLI usage quota email. This email is about your Vibe plan’s monthly budget , not your API rate limits.',
}

function read(transform = s => s) {
  return fetchOtherLimits([], async (url, options) => {
    assert.ok(options.signal)
    assert.equal(options.redirect, 'error')
    const page = pages[new URL(url).pathname] ?? pages.help
    return new Response(transform(page))
  })
}

test('Grok weekly multipliers and Vibe monthly budget require matching monthly prices', async () => {
  const limits = await read()
  assert.deepEqual(limits.map(l => [l.slug, l.price]), [
    ['x-plus', 8], ['grok', 30], ['grok-plus', 100], ['grok-heavy', 200], ['mistral', 14.99],
  ])
  assert.match(limits[2].detail, /15× Plus · weekly/)
  assert.match(limits[4].detail, /monthly/)
})

test('changed prices, caps, missing tables and windows fail independently', async () => {
  for (const word of ['$8/mo', '50x', '<table>', 'weekly pool']) {
    const rows = await read(s => s.replace(word, 'changed'))
    assert.deepEqual(rows.map(l => l.slug), ['mistral'])
  }
  for (const word of ['$14.99', 'monthly budget']) {
    const rows = await read(s => s.replace(word, 'changed'))
    assert.equal(rows.length, 4)
    assert.ok(rows.every(l => l.slug !== 'mistral'))
  }
})

test('network failures and oversize pages publish no claims', async () => {
  assert.deepEqual(await fetchOtherLimits([], async () => new Response('', { status: 503 })), [])
  assert.deepEqual(await read(s => s + ' '.repeat(1500001)), [])
})
