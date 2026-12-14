import { useLayoutEffect, useRef, type RefObject } from 'react'

const timing = { duration: 300, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
type Snapshot = { height: number; positions: Map<string, DOMRect> }

function measure(root: HTMLElement) {
  const positions = new Map<string, DOMRect>()
  // During a second switch the moving copies come last and supply the current positions.
  root.querySelectorAll<HTMLElement>('.tile[data-slug]').forEach(tile => {
    positions.set(tile.dataset.slug!, tile.getBoundingClientRect())
  })
  return { positions, height: root.getBoundingClientRect().height }
}

function shuffle(root: HTMLElement, before: Snapshot) {
  const bounds = root.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.className = 'shuffle'
  layer.inert = true
  const animations: Animation[] = []
  const moves: { copy: HTMLElement; tile: HTMLElement; dx: number; dy: number }[] = []
  root.querySelectorAll<HTMLElement>('.tiles .tile[data-slug]').forEach(tile => {
    const start = before.positions.get(tile.dataset.slug!)
    if (!start) return
    const end = tile.getBoundingClientRect()
    if (Math.min(start.left, end.left) >= bounds.right || Math.max(start.right, end.right) <= bounds.left) return
    const dx = start.left - end.left
    const dy = start.top - end.top
    if (!dx && !dy) return
    const copy = tile.cloneNode(true) as HTMLElement
    copy.style.left = end.left - bounds.left + 'px'
    copy.style.top = end.top - bounds.top + 'px'
    layer.append(copy)
    moves.push({ copy, tile, dx, dy })
  })

  // Transforms inside a scrolling row enlarge its scroll range. Keep motion in
  // a clipped overlay, leaving real buttons in place for focus and hit testing.
  root.append(layer)
  for (const { copy, tile, dx, dy } of moves) {
    animations.push(copy.animate([
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: 'none' },
    ], timing))
    animations.push(tile.animate([{ opacity: 0 }, { opacity: 0 }], timing))
  }
  if (before.height !== bounds.height) {
    animations.push(root.animate([
      { height: before.height + 'px' },
      { height: bounds.height + 'px' },
    ], timing))
  }
  const stop = () => {
    root.removeEventListener('scroll', stop, true)
    window.removeEventListener('resize', stop)
    layer.remove()
    for (const animation of animations) animation.cancel()
    animations.length = 0
    moves.length = 0
    layer.replaceChildren()
  }
  if (animations.length) {
    animations[0].onfinish = stop
    root.addEventListener('scroll', stop, true)
    window.addEventListener('resize', stop)
  } else layer.remove()
  return stop
}

export function useFlip(boardRef: RefObject<HTMLElement | null>) {
  const first = useRef<Snapshot | null>(null)
  const stop = useRef<(() => void) | undefined>(undefined)

  useLayoutEffect(() => () => stop.current?.(), [])
  useLayoutEffect(() => {
    const root = boardRef.current
    const before = first.current
    if (!before || !root) return
    first.current = null
    stop.current?.()
    if (!reduced()) stop.current = shuffle(root, before)
  })

  return () => {
    const root = boardRef.current
    if (root && !reduced()) first.current = measure(root)
  }
}
