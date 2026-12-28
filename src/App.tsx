import { plans } from './lib/plans'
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

const PAGES: Board[] = ['models', 'harnesses', 'plans']

const CONFIGS: Record<Board, BoardConfig> = {
  plans,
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
  const [{ page, lensId }, go] = useHashRoute()

  const { source, edition } = CONFIGS[page]
  const goPage = (p: Board) => {
    if (p === page) return
    go(p, twinLens(lensId, p))
  }
  const goLens = (id: LensId) => go(page, id)

  return (
    <main className="page">
      <h1 className="sr-only">AI tier list</h1>
      <header className="toolbar">
        <div
          className="pages"
          role="tablist"
          aria-label="Compare models, coding tools or plans"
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
              {p === 'models' ? 'Models' : p === 'plans' ? 'Plans' : 'Coding tools'}
            </button>
          ))}
        </div>
      </header>
      <Leaderboard key={page} config={CONFIGS[page]} lensId={lensId} onLens={goLens} />
      <footer className="colophon">
        <p>
          {page === 'plans' && (
            <>
              Limits:{' '}
              <a href={source} target="_blank" rel="noreferrer">Wokey</a>
              {' · Tasks: '}
            </>
          )}
          <a href={page === 'plans' ? agentData.source : source} target="_blank" rel="noreferrer">
            Artificial Analysis
          </a>{' '}
          · Updated {edition}
        </p>
      </footer>
    </main>
  )
}
