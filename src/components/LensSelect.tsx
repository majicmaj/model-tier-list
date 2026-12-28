import type { Lens, LensId } from '../lib/tiers'

export function LensSelect({ lenses, lens, onPick }: {
  lenses: Lens[]
  lens: Lens
  onPick: (id: LensId) => void
}) {
  return (
    <div className="lens-row" role="group" aria-label="Rank by"
      style={{ '--i': lenses.indexOf(lens), '--count': lenses.length } as React.CSSProperties}>
      <span className="lens-pill" aria-hidden="true" />
      {lenses.map(item => (
        <button key={item.id} className="lens-chip" aria-pressed={item === lens}
          onClick={() => onPick(item.id)}>
          {item.choice}
        </button>
      ))}
    </div>
  )
}
