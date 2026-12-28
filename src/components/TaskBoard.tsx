import snapshot from '../data/plans.json'
import { monthly } from '../lib/plans'
import { Mark } from './icons'

interface Sample {
  name: string
  date: string
  price: number
  window: string
  config: string
  solved: number
  tried: number
  used: number
  perWeek: number | null
  perDollar: number | null
  id: number
}

interface Evidence {
  generatedAt: string
  checkedAt: string
  samples: Sample[]
}

const data: Evidence | null = snapshot.tasks
const source = 'https://data-john.github.io/SubscriptionBench/'
const day = 86400000
const names: Record<string, string> = {
  'helium-medium': 'Gemini Helium · Medium',
  'gpt-6-luna-high': 'GPT-6 Luna · High',
  'gpt-6-luna-xhigh': 'GPT-6 Luna · Xhigh',
}
const logos: Record<string, string> = {
  'Codex Free': '/logos/openai.svg',
  'Google AI Pro': '/logos/google.svg',
}

function TaskTile({ run }: { run: Sample }) {
  const used = Number(run.used.toFixed(2))
  return (
    <article className="task-tile">
      <header>
        <Mark src={logos[run.name]} name={run.name} size={22} />
        <strong>{run.name}</strong>
        {run.price > 0 && <span>{monthly(run.price)}</span>}
      </header>
      <div>{names[run.config] ?? run.config}</div>
      <p><b>{run.solved}/{run.tried}</b> tasks solved</p>
      <div>{used || '<0.01'}% of {run.window === 'week' ? 'weekly' : '30-day'} quota used</div>
      {run.perWeek !== null && (
        <div className="task-estimate">
          <strong>Est. {Math.round(run.perWeek)} tasks/week</strong>
          {run.perDollar !== null && <div>≈ {run.perDollar.toFixed(2)} per $1 of monthly price</div>}
        </div>
      )}
      <time dateTime={run.date}>{run.date}</time>
    </article>
  )
}

function Results({ label, runs }: { label: string; runs: Sample[] }) {
  if (!runs.length) return null
  return (
    <section className="tier" aria-label={label}>
      <div className="tier-label tier-label-flat">{label}</div>
      <div className="task-tiles">
        {runs.map(r => <TaskTile key={r.id + r.config} run={r} />)}
      </div>
    </section>
  )
}

function recentRuns(evidence: Evidence | null, now: number) {
  if (!evidence) return []
  const age = now - Date.parse(evidence.checkedAt)
  if (!Number.isFinite(age) || age < -300000 || age > 3 * day) return []
  return evidence.samples.filter(r => now - Date.parse(r.date) <= 60 * day)
}

export function TaskBoard() {
  const runs = recentRuns(data, Date.now())
  return (
    <>
      <div className="tier-board task-board">
        <div className="board">
          <Results label="Paid" runs={runs.filter(r => r.price > 0)} />
          <Results label="Free" runs={runs.filter(r => !r.price)} />
          {!runs.length && <p className="empty">No recent task results.</p>}
        </div>
      </div>
      <footer className="colophon">
        <a href={source} target="_blank" rel="noreferrer">SubscriptionBench</a>
        {data && <> · <a href={source + 'data/benchmark_data.json'} target="_blank" rel="noreferrer">
          Data {data.generatedAt.slice(0, 10)}
        </a></>}
      </footer>
    </>
  )
}
