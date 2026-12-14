import { CostView } from './components/CostView'
import Leaderboard, { type BoardConfig } from './Leaderboard'
import { useHashRoute } from './hooks/useHashRoute'
import {
  HARNESS_COMPOUND,
  HARNESS_FACTS,
  HLENSES,
  LENSES,
  MODEL_COMPOUND,
  MODEL_FACTS,
  agentData,
  data,
  twinLens,
  type Board,
  type LensId,
} from './lib/tiers'

const PAGES: Board[] = ['models', 'harnesses']

const CONFIGS: Record<Board, BoardConfig> = {
  models: {
    entries: data.models,
    makers: data.companies,
    lenses: LENSES,
    compound: MODEL_COMPOUND,
    facts: MODEL_FACTS,
    unrankedLabel: 'Unranked models',
    edition: data.edition,
    source: data.source,
  },
  harnesses: {
    entries: agentData.models,
    makers: agentData.companies,
    lenses: HLENSES,
    compound: HARNESS_COMPOUND,
    facts: HARNESS_FACTS,
    unrankedLabel: 'Unranked harnesses',
    edition: agentData.edition,
    source: agentData.source,
  },
}

export default function App() {
  const [{ page, lensId, view }, go] = useHashRoute()

  const { source, edition } = CONFIGS[page]
  const goPage = (p: Board) => {
    if (p === page) return
    go(p, twinLens(lensId, p))
  }
  const goLens = (id: LensId) => go(page, id)

  return (
    <main className="page">
      <h1 className="sr-only">Model and Harness Tier List</h1>
      <header className="toolbar">
        <div
          className="pages"
          role="tablist"
          aria-label="Compare models or coding harnesses"
          style={{ '--i': PAGES.indexOf(page) } as React.CSSProperties}
        >
          <span className="pages-pill" aria-hidden="true" />
          {PAGES.map((p) => (
            <button
              key={p}
              role="tab"
              aria-selected={page === p}
              className={`page-tab${page === p ? ' is-on' : ''}`}
              onClick={() => goPage(p)}
            >
              {p === 'models' ? 'Models' : 'Coding harnesses'}
            </button>
          ))}
        </div>
        <div className="views" role="group" aria-label="Rankings and cost comparisons">
          <button aria-pressed={view === 'tiers'} onClick={() => go(page, lensId, 'tiers')}>Tier rankings</button>
          <button aria-pressed={view === 'cost'} onClick={() => go(page, lensId, 'cost')}>API cost</button>
          <button aria-pressed={view === 'subscription'} onClick={() => go(page, lensId, 'subscription')}>Subscription cost</button>
        </div>
      </header>
      <div key={page} className="board-cross">
        {view === 'tiers' ? (
          <Leaderboard config={CONFIGS[page]} lensId={lensId} onLens={goLens} />
        ) : (
          <CostView page={page} config={CONFIGS[page]} view={view} />
        )}
      </div>
      <footer className="colophon">
        <p>
          <a href={source} target="_blank" rel="noreferrer">
            Artificial Analysis
          </a>{' '}
          · Updated {edition}
        </p>
      </footer>
    </main>
  )
}
