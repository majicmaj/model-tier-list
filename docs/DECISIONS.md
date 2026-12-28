# 2026-12-28 · SubscriptionBench in Plans

Plans opens on Tasks. Show the number of issues solved and attempted
for each configuration on a plan’s latest complete test day. Separate paid
and free plans. Neither group currently contains two comparable plans.
Withhold winner grades because the feed has no per-issue IDs to prove
identical workloads across subscriptions. Keep the AA comparison in
Score / $ and leave existing deep links intact.

Use [SubscriptionBench](https://data-john.github.io/SubscriptionBench/)
[measured cycles](https://data-john.github.io/SubscriptionBench/data/benchmark_data.json)
only. Accept the current six-attempt series. Keep configurations separate
and show the measured quota share. Weekly estimates assume a full quota
spent at the observed rate on similar tasks. Divide successful tasks by
the fraction of weekly quota used, then divide by the listed monthly USD
price for weekly tasks per subscription dollar. Small samples and shorter
caps can make this optimistic. The Codex Free pool is 30 days despite
the field name weekly_burn_pp. Show only observations there. Ignore
monthly projections, API pricing, tokens and AA scores.

The 10:17 UTC refresh checks the public feed alongside plan limits. New
plans with matching pool, price, window and sample fields appear without
a manual entry. Reject unrecognized windows, invalid counts and quotas,
and runs over 60 days old. On a failed fetch, keep the previous check
date. Hide results after 72 hours without a successful check. No refresh
cadence from the upstream project is assumed.

Website budget: main content within 2.5 seconds on a slowed phone with
no unexpected layout shift. Test the largest board and Plans, including
375px and desktop, before release.
