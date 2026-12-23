import { UA } from './aa.mjs'

export async function readProvider(url, request, maxBytes, html = false) {
  const response = await request(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'en-US' },
    signal: AbortSignal.timeout(12000),
    cache: 'no-store',
    redirect: 'error',
  })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  if (Number(response.headers.get('age')) > 86400) throw new Error('Stale response')
  if (html && !response.headers.get('content-type')?.includes('text/html')) throw new Error('Expected HTML')
  let size = 0
  const chunks = []
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > maxBytes) throw new Error('Oversized page')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}
