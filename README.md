# Model Tier List

Artificial Analysis model and coding-harness data as tier boards. Lens chips
re-cut the full board with one tap. Each data refresh prints a dated edition.

## Score vs cost

The benchmark view plots Artificial Analysis scores against USD per task on
a logarithmic cost axis. Models use weighted Intelligence Index task cost.
Harnesses use mean coding task cost. A missing cost appears as a dash.

My subscription divides the monthly spend allocated to a setup by tasks
completed with it that month. For a shared plan, split the fee across setups
so it is counted once. Inputs stay in local storage for each board and slug.
Artificial Analysis supplies the scores. It does not supply subscription rates.

## Run

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173/ in a browser.

## Refresh data

```sh
pnpm fetch
```

The script pulls the Artificial Analysis models page and the coding-agents
page, reads records from the page payloads, downloads company logos to
`public/logos`, and writes `src/data/snapshot.json` plus `src/data/agents.json`.
Rebuild or reload to print the new edition.

Lens sources per model:

- Intelligence: AA Intelligence Index (higher wins)
- Speed: median output tokens per second (higher wins)
- Price: blended 3:1 USD per 1M tokens (lower wins)
- Latency: median seconds to first chunk (lower wins)
- Context: context window tokens (higher wins)
- Cost/task: weighted USD per index task (lower wins)
- Compound: 60% intelligence, 25% value, 15% speed (higher wins)

Lens sources per harness run:

- Score: AA agent index score (higher wins)
- Cost: mean USD per task (lower wins)
- Time: mean wall time per task (lower wins)
- Steps: mean steps per task (lower wins)
- Compound: 60% score, 25% cost, 15% time (higher wins)

Tiers are score bands in steps of max / 7 with boundaries snapped to nearby score
gaps, lettered S down from the best band. Trailing empty tiers drop. Models
with no score for a lens sit in the unranked row.

## Deploy (Cloudflare Workers static assets)

Live: https://llmtiers.hobbyhood.app

```sh
pnpm build
npx wrangler deploy
```

`wrangler.jsonc` serves `dist` and attaches the custom domain. Cloudflare manages
its DNS record and certificate through the Workers custom domain configuration.
## Scheduled data refresh

The scheduler in `automation/wrangler.jsonc` is configured for **10:17 UTC
daily**. It calls a Cloudflare Workers Builds deploy hook for `llmtiers` on
`main`. To check every six hours, change the Cron Trigger to `17 */6 * * *`.

Connect the site Worker to this repository in Workers Builds. Set the
production build command to `pnpm build:refresh` and the deploy command to
`npx --yes wrangler@4.165.0 deploy`. Create a production deploy hook and store
its URL as the scheduler's `DEPLOY_HOOK_URL` secret. Deploy the scheduler
with `npx --yes wrangler@4.165.0 deploy --config automation/wrangler.jsonc`.

The build starts from the last published snapshots, preserving first-seen
dates and previous scores. It fetches both boards and their logos, runs the
normal build checks, and publishes them together. A failed build leaves the
live site in place. The scheduled job does not write to GitHub.

After enabling the schedule, use `pnpm build:refresh` for manual production
deployments too, so they pick up the live history.
