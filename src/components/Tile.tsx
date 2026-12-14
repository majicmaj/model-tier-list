import {
  type Company,
  type DisplayName,
  type Model,
  type StarMark,
} from '../lib/tiers'
import { Logo, Mark } from './icons'

export function Tile({
  metric,
  model,
  makers,
  fresh,
  partial,
  display,
  marks,
  tipOpen,
  onHover,
  onLeave,
  onToggle,
}: {
  model: Model
  makers: Record<string, Company>
  fresh: boolean
  partial: boolean
  display: DisplayName
  marks: StarMark[]
  metric?: string
  tipOpen: boolean
  onHover: (slug: string, anchor: HTMLElement) => void
  onLeave: () => void
  onToggle: (slug: string, anchor: HTMLElement) => void
}) {
  const twin = !!model.modelMakers?.length && model.modelMakers[0] !== model.company
  const label = [model.name, model.modelLabel, metric, fresh && 'New this week',
    partial && 'Partial score', ...marks.map(mark => mark.label)].filter(Boolean).join(', ')
  return (
    <button
      type="button"
      data-slug={model.slug}
      data-plan={model.plan ? true : undefined}
      className={`tile${tipOpen ? ' is-open' : ''}`}
      aria-label={label}
      aria-describedby={tipOpen ? `tip-${model.slug}` : undefined}
      onMouseEnter={(e) => onHover(model.slug, e.currentTarget)}
      onMouseLeave={onLeave}
      onFocus={(e) => onHover(model.slug, e.currentTarget)}
      onBlur={onLeave}
      onClick={(e) => onToggle(model.slug, e.currentTarget)}
    >
      {fresh && <span className="tile-new">New</span>}
      {twin ? (
        <span className="logos" aria-hidden="true">
          <Mark
            src={makers[model.company]?.logo}
            name={makers[model.company]?.name || model.shortName}
            size={24}
          />
          <Mark
            src={makers[model.modelMakers![0]]?.logo}
            name={makers[model.modelMakers![0]]?.name || model.shortName}
            size={24}
          />
        </span>
      ) : (
        <Logo model={model} makers={makers} />
      )}
      <span className="tile-name" aria-hidden="true">
        {display.primary}
      </span>
      {display.secondary && (
        <span className="tile-sub" aria-hidden="true">
          {display.secondary}
        </span>
      )}
      {metric && <span className="metric">{metric}</span>}
    </button>
  )
}
