// Turns a usage limit into tasks solved: limit / cost per task x solve rate.
const EFFORT = /\((max|xhigh|high|medium|low)\)$/i
const effort = r => r.modelLabel.match(EFFORT)?.[1].toLowerCase()
const costPerSolve = r => r.price / r.intelligence

/**
 * One run per plan. High effort is the common setting; then Medium, then
 * whatever ran. Among runs within 3 points of the best, take the cheapest per
 * solved task, so a model that costs 4x for the same result is not assumed.
 */
export function pickRun(runs) {
  const usable = runs.filter(r => r.modelLabel && r.price > 0 && r.intelligence > 0 && r.intelligence <= 1)
  const at = level => usable.filter(r => effort(r) === level)
  const pool = [at('high'), at('medium'), usable].find(p => p.length) ?? []
  if (!pool.length) return null
  const best = Math.max(...pool.map(r => r.intelligence))
  return pool.filter(r => r.intelligence >= best - 0.03)
    .reduce((a, b) => (costPerSolve(b) < costPerSolve(a) ? b : a))
}

export function planTasks(limit, run) {
  const perWeek = limit.weekly / costPerSolve(run)
  return {
    perWeek,
    per5h: limit.fiveHour ? limit.fiveHour / costPerSolve(run) : null,
    model: run.modelLabel.replace(EFFORT, '').trim(),
    solveRate: run.intelligence,
  }
}
