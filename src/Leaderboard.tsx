import { codingMetric, codingModel, codingRows, monthly } from './lib/plans'
import { useMemo, useRef } from 'react'
import {
  bands,
  compoundPartial,
  compoundStars,
  compoundValues,
  displayName,
  isNew,
  multiEffortBases,
  rank,
  type Company,
  type CompoundDef,
  type FactDef,
  type Lens,
  type LensId,
  type Model,
  type StarMark,
} from './lib/tiers'
import { useFlip } from './hooks/useFlip'
import { useTip } from './hooks/useTip'
import { LensSelect } from './components/LensSelect'
import { Tile } from './components/Tile'
import { Tooltip, type TileInfo } from './components/Tooltip'

export interface BoardConfig {
  entries: Model[]
  makers: Record<string, Company>
  lenses: Lens[]
  compound?: CompoundDef
  facts: FactDef[]
  unrankedLabel: string
  edition: string
  source: string
}

function tileMetric(lens: Lens, model: Model) {
  if (lens.id === 'deal') return codingMetric(model)
  if (model.plan && model.price !== null) return monthly(model.price)
  if (lens.id === 'price' || lens.id === 'value') {
    const value = lens.get(model)
    if (value !== null) return lens.format(value) + '/task'
  }
}

export default function Leaderboard({
  config,
  lensId,
  onLens,
}: {
  config: BoardConfig
  lensId: LensId
  onLens: (id: LensId) => void
}) {
  const { entries: all, makers, lenses, compound, facts, unrankedLabel, edition } =
    config
  const lens = lenses.find((l) => l.id === lensId) ?? lenses[0]
  const entries = useMemo(() => {
    const included = lens.include ? all.filter(lens.include) : all
    return lens.id === 'deal' ? included.map(codingModel) : included
  }, [all, lens])
  const blended = lens.id === 'compound' && compound
  const values = useMemo(
    () => (blended ? compoundValues(compound, entries) : null),
    [blended, compound, entries],
  )
  const rows = useMemo(() => {
    if (lens.id === 'deal') return codingRows(lens, entries)
    const { ranked, unranked } = rank(lens, entries, values ?? undefined)
    const tiers = bands(lens, ranked).filter(tier => compound || !tier.empty)
    const groups = tiers.map(b => ({
      tier: String(b.tier), models: b.rows.map(r => r.model), ranked,
    }))
    if (unranked.length) groups.push({ tier: 'flat', models: unranked, ranked: [] })
    return groups
  }, [lens, entries, values, compound])
  const stars = useMemo(() => compound ? compoundStars(compound, entries) : new Map<string, StarMark[]>(), [compound, entries])
  const partial = useMemo(
    () => (blended ? compoundPartial(compound, entries) : new Set<string>()),
    [blended, compound, entries],
  )
  const multi = useMemo(() => multiEffortBases(entries), [entries])
  const { tip, tipEl, onHover, onLeave, onToggle, onTipEnter, onTipLeave } = useTip(lensId)
  const boardRef = useRef<HTMLDivElement>(null)
  const capture = useFlip(boardRef)

  const pick = (id: LensId) => {
    if (id === lensId) return
    capture()
    onLens(id)
  }

  const tipModel = tip ? entries.find(m => m.slug === tip.slug) : undefined
  const ranked = tipModel ? rows.find(b => b.models.includes(tipModel))?.ranked ?? [] : []
  const tipRow = ranked.find(r => r.model === tipModel)
  const tipInfo: TileInfo | null = tipRow
    ? { value: lens.format(tipRow.value), rank: tipRow.rank }
    : null

  // All hooks sit above this return, so an empty set cannot break hook order.
  if (!entries.length) {
    return <p className="empty">No data yet.</p>
  }

  return (
    <>
      <LensSelect lenses={lenses} lens={lens} onPick={pick} />
      <div ref={boardRef} className="tier-board" data-coding={lens.id === 'deal' || undefined}>
        <div className="board">
          {rows.map((b) => (
            <section key={b.tier} className="tier" aria-label={lens.id === 'deal' ? b.tier : b.tier === 'flat' ? unrankedLabel : `Tier ${b.tier}`}>
              {lens.id === 'deal' ? (
                <div className="tier-label coding-label">
                  {b.tier}
                  <span className="tier-range">{b.ranked.length ? 'vs Pro' : 'Unranked'}</span>
                </div>
              ) : (
                <div className={`tier-label tier-label-${b.tier}`} data-tier={b.tier}>
                  <span className="tier-letter">{b.tier === 'flat' ? '–' : b.tier}</span>
                  {b.tier === 'flat' && <span className="tier-range">No data</span>}
                </div>
              )}
              {!b.models.length ? (
                <div className="tiles" aria-hidden="true" />
              ) : (
                <div className="tiles">
                  {b.models.map((m) => (
                    <Tile
                      key={m.slug}
                      model={m}
                      metric={tileMetric(lens, m)}
                      makers={makers}
                      fresh={isNew(edition, m.added)}
                      partial={partial.has(m.slug)}
                      display={displayName(m, multi)}
                      marks={stars.get(m.slug) ?? []}
                      tipOpen={tip?.slug === m.slug}
                      onHover={onHover}
                      onLeave={onLeave}
                      onToggle={onToggle}
                    />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      </div>

      {tip && tipModel && (
        <Tooltip
          model={tipModel}
          makers={makers}
          lens={lens}
          info={tipInfo}
          pos={tip}
          total={ranked.length}
          marks={tipModel ? (stars.get(tipModel.slug) ?? []) : []}
          facts={facts}
          elRef={tipEl}
          onTipEnter={onTipEnter}
          onTipLeave={onTipLeave}
        />
      )}
    </>
  )
}
