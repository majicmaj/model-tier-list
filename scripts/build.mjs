import { execFileSync } from 'node:child_process'

function run(...args) {
  execFileSync(process.execPath, args, { stdio: 'inherit' })
}

if (process.argv.includes('--refresh')) {
  run('scripts/refresh-baseline.mjs', 'restore')
  run('scripts/fetch-aa.mjs')
  run('scripts/fetch-agents.mjs')
  run('scripts/fetch-plans.mjs')
}

run('scripts/check-quality.mjs')
run('node_modules/eslint/bin/eslint.js', 'src', 'scripts')
run('node_modules/typescript/bin/tsc', '--noEmit')
run('node_modules/vite/bin/vite.js', 'build')
run('scripts/refresh-baseline.mjs', 'export')
