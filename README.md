# Model Tier List

Choose Models or Coding tools, then rank by Best overall, Smartest,
Fastest or Cheapest. Tap a tile for its scores and source.

Plans opens on Tasks. The daily plan refresh reads the public
[SubscriptionBench JSON](https://data-john.github.io/SubscriptionBench/data/benchmark_data.json)
and shows each plan’s latest complete six-attempt samples, with dates.
[Decision and calculation](docs/DECISIONS.md).

Score / $ compares paid subscriptions on a separate board. Its proxy is
100 × the [AA coding-agent index](https://artificialanalysis.ai/agents/coding-agents)
divided by the [monthly USD price](https://artificialanalysis.ai/agents/chatbots).
A match needs exactly one scored run for the provider and full model label,
including effort. Missing or ambiguous benchmarks stay unranked. Each tier
cutoff halves the previous one. Codex tiles use the ChatGPT plan name in
details. A matched run measures performance, not included tool access,
completed tasks or throughput. There is no common task allowance across
providers. Relative quotas never enter the score.

Free ranks zero-price plans by intelligence. Smartest and Features include every plan,
using the Intelligence Index and AA feature score respectively. Missing scores
stay unranked. Monthly prices use the plan variants AA lists.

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


## Provider checks

The same 10:17 UTC production refresh calls `scripts/fetch-plans.mjs`.
It checks official documents alongside AA and saves verified limits with
the price snapshot. Tap or hover for the source. Run `node --test` for
offline fixtures or `node scripts/fetch-plans.mjs` for live retrieval.

- [Codex Plus](https://learn.chatgpt.com/docs/pricing.md) uses the exact model’s estimated local messages per five hours. [Pro](https://help.openai.com/en/articles/9793128-about-chatgpt-pro-tiers) has a shared weekly allowance. Go has no matching estimate.
- [Claude Code](https://support.claude.com/en/articles/11145838-use-claude-code-with-your-pro-max-or-ultra-plan), [Max](https://support.claude.com/en/articles/11049741-what-is-the-max-plan) and [Ultra](https://support.claude.com/en/articles/17728952-what-is-the-ultra-plan) confirm shared windows and plan-relative usage. Fable has its own cap.
- [Antigravity](https://antigravity.google/docs/plans/) confirms weekly and five-hour windows where applicable.
- [Grok pricing](https://docs.grok.com/x-subscription/pricing) and [usage](https://docs.grok.com/x-subscription/usage-limits) cover the first-party weekly pool.
- [Vibe pricing](https://mistral.ai/pricing/) and [CLI limits](https://help.mistral.ai/en/articles/698531-why-am-i-hitting-api-rate-limits-and-how-do-i-increase-them) confirm a monthly budget.

The build logs verified claims and differences from the published baseline.
New Codex ranges update automatically when the model, table and units match.
Changed terms, unmatched prices, unexpected formats and unavailable documents
suppress affected claims and log warnings. Review those warnings before
updating the parsers and fixtures. No previous quota is copied forward.
The browser hides limits 72 hours after the plan snapshot was fetched.
A failed AA build leaves the previous deployment in place. The schedule
depends on the production hook and Workers Builds settings described above.
