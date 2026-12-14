import { useState } from 'react'
import type { BoardConfig } from '../Leaderboard'
import type { Board } from '../lib/tiers'
import './cost.css'

type Setup = { id: string; name: string; score: number; cost: number | null }
type Plan = { fee: string; tasks: string }
type Mode = 'cost' | 'subscription'

const usd = (n: number) => '$' + (n > 0 && n < 0.1 ? Number(n.toPrecision(3)) : n.toFixed(2))

function readPlan(key: string): Plan {
  try {
    const plan = JSON.parse(localStorage.getItem(key) || 'null')
    if (typeof plan?.fee === 'string' && typeof plan.tasks === 'string') return plan
  } catch { /* Storage may be disabled. */ }
  return { fee: '', tasks: '' }
}

function rate({ fee, tasks }: Plan) {
  const amount = Number(fee)
  const count = Number(tasks)
  if (!fee || !Number.isFinite(amount) || amount < 0 || !Number.isSafeInteger(count) || count < 1) return null
  return amount / count
}

function Plot({ rows, pair, scoreText, pick, axes }: {
  axes: { score: string; cost: string }
  rows: Setup[]
  pair: string[]
  scoreText: (score: number) => string
  pick: (id: string) => void
}) {
  const points = rows.flatMap(r => r.cost !== null && r.cost > 0 ? [{ ...r, cost: r.cost }] : [])
  if (!points.length) return null
  const logs = points.map(p => Math.log10(p.cost))
  const low = Math.floor(Math.min(...logs) * 2) / 2
  const high = Math.max(low + 1, Math.ceil(Math.max(...logs) * 2) / 2)
  const ceiling = Math.max(10, Math.ceil(Math.max(...points.map(p => p.score)) / 10) * 10)
  return (
    <figure className="chart">
      <figcaption>{axes.score}</figcaption>
      <div className="plot">
        {[0, 1, 2, 3, 4].map(i => (
          <div key={i}>
            <span className="grid-y" style={{ bottom: i * 25 + '%' }}>{scoreText(i * ceiling / 4)}</span>
            <span className="grid-x" style={{ left: i * 25 + '%' }}><span>{usd(10 ** (low + i * (high - low) / 4))}</span></span>
          </div>
        ))}
        {points.map(p => {
          const x = (Math.log10(p.cost) - low) / (high - low)
          const y = p.score / ceiling
          const slot = pair.indexOf(p.id)
          const label = [p.name, scoreText(p.score), usd(p.cost)].join(' · ')
          return (
            <div className="point" data-slot={slot} key={p.id}
              style={{ width: x * 100 + '%', height: y * 100 + '%' }}>
              <button aria-label={label} onClick={() => pick(p.id)}>
                <span style={{ [x > 0.5 ? 'right' : 'left']: 0 }}>{label}</span>
              </button>
            </div>
          )
        })}
      </div>
      <div>{axes.cost} per task (USD) · log scale</div>
    </figure>
  )
}

export function CostView({ config, page, view }: {
  config: BoardConfig
  page: Board
  view: Mode
}) {
  const personal = view === 'subscription'
  const harness = page === 'harnesses'
  const axes = {
    score: harness ? 'Coding score' : 'Intelligence Index',
    cost: personal ? 'Subscription cost' : 'API cost',
  }
  const key = (id: string) => 'plan:' + page + ':' + id
  const [plans, setPlans] = useState<Record<string, Plan>>(() =>
    Object.fromEntries(config.entries.map(m => [m.slug, readPlan(key(m.slug))])))
  const [temporary, setTemporary] = useState(false)
  const entries = config.entries.flatMap(m => m.intelligence === null ? [] : [{
    id: m.slug,
    name: [m.name, m.modelLabel].filter(Boolean).join(' · '),
    score: m.intelligence * (harness ? 100 : 1),
    cost: harness ? m.price : m.value,
  }]).sort((a, b) => b.score - a.score)
  const [pair, setPair] = useState(() => {
    const saved = entries.filter(r => rate(plans[r.id]) !== null)
    return [...new Set([...saved, ...entries].map(r => r.id))].slice(0, 2)
  })
  const rows = personal ? entries.map(r => ({ ...r, cost: rate(plans[r.id]) })) : entries
  const selected = pair.map(id => rows.find(r => r.id === id)!).filter(Boolean)
  const scoreText = (n: number) => n.toFixed(1) + (harness ? '%' : '')
  function edit(id: string, change: Partial<Plan>) {
    const plan = { ...plans[id], ...change }
    setPlans({ ...plans, [id]: plan })
    try {
      localStorage.setItem(key(id), JSON.stringify(plan))
    } catch { setTemporary(true) }
  }
  function pick(id: string) {
    if (!pair.includes(id)) setPair([pair[0], id])
  }
  if (!entries.length) return <p className="empty">No scores available.</p>
  return (
    <section className="cost">
      <h2>{personal ? 'Your subscription cost per task' : 'Score vs API cost per task'}</h2>
      <p>{personal
        ? 'Monthly fee allocated to each setup ÷ tasks completed that month. ' + (temporary ? 'Storage unavailable.' : 'Saved in this browser.')
        : harness ? 'Average API cost per coding task' : 'Weighted API cost per Intelligence Index task'}</p>
      <div className="pair">
        {selected.map((r, i) => (
          <div data-slot={i} key={i}>
            <div className="setup">
              <span aria-hidden="true">{r.name}</span>
              <select aria-label={(harness ? 'Harness and model ' : 'Model ') + (i + 1)} value={r.id}
              onChange={e => setPair(pair.map((id, j) => i === j ? e.target.value : id))}>
              {rows.map(o => <option key={o.id} value={o.id} disabled={pair[1 - i] === o.id}>{o.name}</option>)}
              </select>
            </div>
            {personal && <div className="inputs">
              <label>Monthly fee (USD)<input type="number" min="0" step="any" inputMode="decimal"
                value={plans[r.id].fee} onChange={e => edit(r.id, { fee: e.target.value })} /></label>
              <label>Completed tasks<input type="number" min="1" inputMode="numeric"
                value={plans[r.id].tasks} onChange={e => edit(r.id, { tasks: e.target.value })} /></label>
            </div>}
            <div className="reading" aria-live="polite">
              <strong>{r.cost === null ? '—' : usd(r.cost)}</strong> per task <span>{axes.score} · {scoreText(r.score)}</span>
            </div>
          </div>
        ))}
      </div>
      <Plot axes={axes} rows={personal ? selected : rows} pair={pair} scoreText={scoreText} pick={pick} />
      {(personal ? selected : rows).some(r => r.cost === 0) && <p>Zero costs are outside the log scale.</p>}
      {!personal && <table>
        <thead><tr><th>{harness ? 'Harness · Model' : 'Model'}</th><th>{axes.score}</th><th>API cost/task</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id} data-slot={pair.indexOf(r.id)}>
          <td><button onClick={() => pick(r.id)}>{r.name}</button></td>
          <td>{scoreText(r.score)}</td><td>{r.cost === null ? '—' : usd(r.cost)}</td>
        </tr>)}</tbody>
      </table>}
    </section>
  )
}
