import { monthly } from './lib/plans'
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
  type Ranked,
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

function tileMetric(lens: Lens, row: Ranked) {
  if (row.model.plan && row.model.price !== null) return monthly(row.model.price)
  if (lens.id === 'price' || lens.id === 'value') return lens.format(row.value) + '/task'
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
  const entries = useMemo(() => lens.include ? all.filter(lens.include) : all, [all, lens])
  const blended = lens.id === 'compound' && compound
  const values = useMemo(
    () => (blended ? compoundValues(compound, entries) : null),
    [blended, compound, entries],
  )
  const { ranked, unranked } = useMemo(
    () => rank(lens, entries, values ?? undefined),
    [lens, entries, values],
  )
  const rows = useMemo(() => {
    const tiers = bands(lens, ranked)
    return compound ? tiers : tiers.filter(tier => !tier.empty)
  }, [lens, ranked, compound])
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

  const tipModel: Model | undefined = tip
    ? (ranked.find((r) => r.model.slug === tip.slug)?.model ??
      unranked.find((m) => m.slug === tip.slug))
    : undefined
  const tipRow: Ranked | undefined = tip
    ? ranked.find((r) => r.model.slug === tip.slug)
    : undefined
  const tipInfo: TileInfo | null = tipRow
    ? {
        value: lens.format(tipRow.value),
        rank: tipRow.rank,
      }
    : null

  // All hooks sit above this return, so an empty set cannot break hook order.
  if (!entries.length) {
    return <p className="empty">No data yet.</p>
  }

  return (
    <>
      <LensSelect lenses={lenses} lens={lens} onPick={pick} />
      {lens.hint && <p className="plan-hint">{lens.hint}</p>}
      <div ref={boardRef} className="tier-board">
        <div className="board">
          {rows.map((b) => (
            <section key={b.tier} className="tier" aria-label={`Tier ${b.tier}`}>
              <div className={`tier-label tier-label-${b.tier}`} data-tier={b.tier}>
                <span className="tier-letter">{b.tier}</span>
              </div>
              {b.empty ? (
                <div className="tiles" aria-hidden="true" />
              ) : (
                <div className="tiles">
                  {b.rows.map((r) => (
                    <Tile
                      key={r.model.slug}
                      model={r.model}
                      metric={tileMetric(lens, r)}
                      makers={makers}
                      fresh={isNew(edition, r.model.added)}
                      partial={partial.has(r.model.slug)}
                      display={displayName(r.model, multi)}
                      marks={stars.get(r.model.slug) ?? []}
                      tipOpen={tip?.slug === r.model.slug}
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

        {unranked.length > 0 && (
          <section className="tier tier-flat" aria-label={unrankedLabel}>
            <div className="tier-label tier-label-flat" data-tier="flat">
              <span className="tier-letter">–</span>
              <span className="tier-range">No data</span>
            </div>
            <div className="tiles">
              {unranked.map((m) => (
                <Tile
                  key={m.slug}
                  model={m}
                  metric={m.plan && m.price !== null ? monthly(m.price) : undefined}
                  makers={makers}
                  fresh={isNew(edition, m.added)}
                  partial={false}
                  display={displayName(m, multi)}
                  marks={stars.get(m.slug) ?? []}
                  tipOpen={tip?.slug === m.slug}
                  onHover={onHover}
                  onLeave={onLeave}
                  onToggle={onToggle}
                />
              ))}
            </div>
          </section>
        )}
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
