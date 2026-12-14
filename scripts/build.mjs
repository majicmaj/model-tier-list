import { execFileSync } from 'node:child_process'

function run(program, ...args) {
  execFileSync(program, args, { stdio: 'inherit' })
}

if (process.argv.includes('--refresh')) {
  run('node', 'scripts/refresh-baseline.mjs', 'restore')
  run('node', 'scripts/fetch-aa.mjs')
  run('node', 'scripts/fetch-agents.mjs')
  run('node', 'scripts/fetch-plans.mjs')
}

run('node', 'scripts/check-quality.mjs')
run('eslint', 'src', 'scripts')
run('tsc', '--noEmit')
run('vite', 'build')
run('node', 'scripts/refresh-baseline.mjs', 'export')
