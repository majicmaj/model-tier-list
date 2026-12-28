import { PLAN_LENSES } from '../lib/plans'
import { useEffect, useState } from 'react'
import { HLENSES, LENSES, type Board, type LensId } from '../lib/tiers'

interface Route {
  page: Board
  lensId: LensId
}

function parseHash(): Route {
  const [path, query] = window.location.hash.split('?')
  const params = new URLSearchParams(query)
  const id = params.get('l')
  if (path === '#/plans' || params.get('view') === 'subscription') {
    return { page: 'plans', lensId: PLAN_LENSES.find(l => l.id === id)?.id ?? 'tasks' }
  }
  const page = path.startsWith('#/harnesses') ? 'harnesses' : 'models'
  const lenses = page === 'harnesses' ? HLENSES : LENSES
  // Old chart links open the matching tier list. Personal rates stay private.
  if (params.get('view') === 'cost' || (page === 'models' && id === 'price')) {
    return { page, lensId: page === 'models' ? 'value' : 'price' }
  }
  return { page, lensId: lenses.find(l => l.id === id)?.id ?? 'compound' }
}

export function useHashRoute(): [Route, (page: Board, lensId: LensId) => void] {
  const [route, setRoute] = useState<Route>(parseHash)
  useEffect(() => {
    const onChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  const go = (page: Board, lensId: LensId) => {
    window.location.hash = `#/${page === 'models' ? '' : page}?l=${lensId}`
  }
  return [route, go]
}
