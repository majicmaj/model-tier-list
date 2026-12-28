import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchProviderLimits } from './lib/provider-sources.mjs'

function html(body) {
  return new Response(body, { headers: { 'Content-Type': 'text/html' } })
}

const docs = {
  '11145838': 'Pro and Max plans have a five-hour session limit and a weekly limit. Max and Ultra plans also have a separate weekly limit for Fable. These limits are shared across Claude and Claude Code,',
  '11049741': 'Max is available for $100 per month. The Max plan includes five times the Pro plan&#x27;s usage every five hours and every week.',
  '17728952': "Ultra is available for $200 per month. The Ultra plan includes 10 times the Pro plan's usage every week. Verified Ultra accounts don't have a five-hour limit.",
  google: `
    <p>Free and Google AI Plus users receive benefits:</p>
    <li>Standard quota, refreshed weekly</li><li>A weekly rate limit</li>
    <p>Paid Google AI Pro subscribers receive benefits:</p>
    <li>Standard quota, refreshed every five hours until the weekly limit is reached</li><li>A higher weekly rate limit</li>
    <p>Google AI Ultra subscribers receive benefits:</p>
    <li>Standard quota, refreshed every five hours</li><li>The highest weekly rate limits</li>`,
}

function fetchFixture(changes = {}) {
  const pages = { ...docs, ...changes }
  return fetchProviderLimits(async url => {
    const key = url.match(/articles\/(\d+)/)?.[1] ?? 'google'
    const page = pages[key]
    return typeof page === 'string' ? html(page) : page
  })
}

test('six reviewed variants, with no Google multiplier inferred', async () => {
  const rows = await fetchFixture()
  assert.equal(rows.length, 6)
  assert.match(rows.find(row => row.slug === 'claude-max').detail, /5× Pro/)
  assert.equal(rows.find(row => row.slug === 'gemini-ultra').detail, 'Antigravity · 5h refresh, weekly cap')
})

test('changed terms fail closed without using old script content or another plan', async () => {
  const rows = await fetchFixture({
    '11049741': docs['11049741'].replace('five times', 'two times') + '<script>' + docs['11049741'] + '</script>',
    '17728952': docs['17728952'].replace('$200', '$250'),
    google: docs.google.replace('refreshed weekly', 'refreshed daily'),
  })
  assert.deepEqual(rows.map(r => r.slug), ['claude-pro', 'gemini-advanced', 'gemini-ultra'])
})

test('unavailable shared source suppresses all dependent Claude limits', async () => {
  const rows = await fetchFixture({ '11145838': new Response(null, { status: 503 }) })
  assert.deepEqual(rows.map(r => r.slug), ['gemini-plus', 'gemini-advanced', 'gemini-ultra'])
})

test('redesigned or missing pages do not yield stale limits', async () => {
  const rows = await fetchFixture({ google: '<html>quota page moved</html>', '11049741': '<html></html>' })
  assert.deepEqual(rows.map(r => r.slug), ['claude-pro', 'claude-ultra'])
})
test('Google table confirms only the quota in the matching plan row', async () => {
  const google = '<tr><td>Free and Google AI Plus</td><td>Weekly rate limit</td></tr>' +
    '<tr><td>Google AI Ultra</td><td>Daily</td></tr>'
  const rows = await fetchFixture({ google })
  assert.deepEqual(rows.filter(r => r.slug.startsWith('gemini')).map(r => r.slug), ['gemini-plus'])
})
