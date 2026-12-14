import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './lib/aa.mjs'

const files = ['snapshot.json', 'agents.json']
const sourcePath = (file) => join(ROOT, 'src', 'data', file)
const baselineName = 'refresh-baseline.json'

function exportBaseline() {
  const baseline = Object.fromEntries(
    [...files, 'plans.json'].map((file) => [file, JSON.parse(readFileSync(sourcePath(file), 'utf8'))]),
  )
  for (const snapshot of Object.values(baseline)) {
    if (!snapshot.models.length) throw new Error('Refusing to publish an empty board')
    for (const { logo } of Object.values(snapshot.companies)) {
      if (logo && !existsSync(join(ROOT, 'dist', logo))) {
        throw new Error(`Missing logo: ${logo}`)
      }
    }
  }
  writeFileSync(join(ROOT, 'dist', baselineName), JSON.stringify(baseline))
}

async function restoreBaseline() {
  const response = await fetch(`https://llmtiers.hobbyhood.app/${baselineName}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`Live baseline request failed: ${response.status}`)
  const baseline = await response.json()
  for (const file of files) {
    if (!baseline[file]?.models?.length) throw new Error(`Invalid baseline: ${file}`)
  }
  for (const file of files) {
    writeFileSync(sourcePath(file), JSON.stringify(baseline[file], null, 2) + '\n')
  }
}

if (process.argv[2] === 'restore') await restoreBaseline()
else if (process.argv[2] === 'export') exportBaseline()
else throw new Error('Expected restore or export')
