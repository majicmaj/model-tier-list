import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { plans } from './src/lib/plans'
import { rank } from './src/lib/tiers'

// Check the same join and score used by the UI before replacing a live board.
function verifyPlanRanking() {
  const lens = plans.lenses.find(l => l.id === 'deal')!
  const paid = plans.entries.filter(lens.include!)
  const { ranked, unranked } = rank(lens, paid)
  console.log('Paid coding benchmarks:', ranked.length, 'of', paid.length)
  if (unranked.length) console.warn('Unmatched plans:', unranked.map(m => m.name).join(', '))
  if (!ranked.length) throw new Error('No paid plan has a matching coding benchmark')
}

export default defineConfig(({ command }) => {
  if (command === 'build') verifyPlanRanking()
  return { plugins: [react()] }
})
