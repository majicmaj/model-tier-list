# Model Tier List

Choose Models or Coding tools, then rank by Best overall, Smartest,
Fastest or Cheapest. Tap a tile for its scores and source.

Plans ranks subscriptions by estimated coding tasks solved. **Best value**
is tasks per dollar, **Most work** is tasks per week and includes free plans.
Tap a plan for its 5-hour, weekly and monthly numbers.

    tasks per week = weekly limit in API dollars / cost per task x solve rate

Limits come from the sources listed under Plan limits. Cost and solve rate
come from the [AA coding agents](https://artificialanalysis.ai/agents/coding-agents)
runs. [Why it works this way](docs/DECISIONS.md).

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

The script pulls the Artificial Analysis models, coding agents and chatbot plans
pages, reads records from the page payloads, downloads company logos to
`public/logos`, and writes `src/data/snapshot.json`, `src/data/agents.json` and `src/data/plans.json`.
Rebuild or reload to print the new edition.

Smartest uses the Intelligence Index for models and the coding score for tools.
Fastest uses output tokens per second for models and average task time for tools.
Cheapest uses the weighted API cost per index task for models and the average
API cost per coding task for tools. Subscription fees are excluded.
Best overall weights quality at 60%, cost at 25% and speed at 15%.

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
dates and previous scores. It fetches all three boards and their logos, runs the
normal build checks, and publishes them together. A failed build leaves the
live site in place. The scheduled job does not write to GitHub.

After enabling the schedule, use `pnpm build:refresh` for manual production
deployments too, so they pick up the live history.


## Plan limits

`scripts/fetch-plans.mjs` runs in the same daily refresh. Plans live in
`scripts/lib/plan-list.mjs`, one line each. Readers live in
`scripts/lib/plan-limits.mjs`.

| Plans | Source | Kind |
| --- | --- | --- |
| Claude, ChatGPT paid | [Wokey JSON](https://wokey.ai/api/usage-limits) | Measured weekly on real accounts, median of 3 weeks |
| Google AI | [Wokey](https://wokey.ai/antigravity-limits) | Measured Dec 1-5, 2026 |
| GLM | [Wokey](https://wokey.ai/glm-coding-plan-limits) | Published credits, measured token mix |
| Copilot | [GitHub](https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing) | Published |
| OpenCode Go | [OpenCode](https://opencode.ai/console/go) | Published |
| JetBrains AI | [JetBrains](https://www.jetbrains.com/help/ai-assistant/licensing-and-subscriptions.html) | Published |
| ChatGPT Free | [SubscriptionBench](https://data-john.github.io/SubscriptionBench/) | Measured, 2 cycles |

A source that breaks, or moves more than 4x in one run, keeps its last good
reading for 21 days, then its plans leave the board. Watch the build log for
`[limits]` warnings. Tests: `node --test scripts/test-*.mjs`.
