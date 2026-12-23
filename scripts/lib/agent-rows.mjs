import { extractBalanced } from './aa.mjs'

// Extra metadata such as harnessDefaultId may appear between fields.
// A partial copy is safe only when another copy of the same ID parses.
export function agentRows(text) {
  const candidates = text.matchAll(/\{"id":"([0-9a-f]{32})","isDefault":(?:true|false),/g)
  const pending = new Set()
  const seen = new Map()
  for (const match of candidates) {
    const id = match[1]
    if (seen.has(id)) continue
    pending.add(id)
    let row
    try {
      row = JSON.parse(extractBalanced(text, match.index, '{', '}'))
    } catch {
      continue
    }
    if (row.agentName === 'Agent Name') {
      pending.delete(id)
      continue
    }
    if (!row.agentName) continue
    if (!row.display?.model || !row.provider || !Object.hasOwn(row, 'indexScore')) continue
    const score = row.indexScore
    if (score !== null && (!Number.isFinite(score) || score < 0 || score > 1)) {
      throw new Error('Unexpected coding index scale: ' + id)
    }
    pending.delete(id)
    seen.set(id, row)
  }
  if (pending.size || !seen.size) throw new Error('Incomplete AA coding rows: ' + pending.size + ' unresolved')
  return [...seen.values()]
}
