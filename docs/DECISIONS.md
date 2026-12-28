# 2026-12-28 · Plans is a tier list of tasks solved

Majd rejected the SubscriptionBench cards: too few plans, too complex, not a
tier list. Plans now uses the same board as Models, with two choices, Best
value (tasks per dollar) and Most work (tasks per week). Free plans sit on Most
work, because only two have a usable limit and value per dollar needs a price.

No source runs the same tasks on every plan, so tasks are estimated: the
weekly limit in API dollars, divided by AA's cost per coding task, times the
solve rate. The unit shown is always tasks, never tokens or dollars.

- Benchmark run: the maker's own model at High effort, else Medium, else what ran. Within 3 points of the
  best score, take the cheapest per solved task. Maximizing raw task count
  instead was dropped: it always picks a weak, cheap model.
- Claude and ChatGPT limits use the median of three weekly readings. A
  holiday offer doubles Claude usage until 2027-01-03 and inflates one reading.
- Each tier starts at half the previous cutoff, so a tier means about 2x.
- Google: Wokey measured about $121 a week on Pro, SubscriptionBench about $64.
  Wokey is used, so Google, Claude and ChatGPT share one method. Wokey sells API access.
- Left out, no usable limit: Grok Build, Kimi Code (US), MiniMax, Mistral Vibe,
  Muse Code, Devin, Kiro, Google AI Ultra 5x, Copilot Free, Antigravity Free.

# Superseded · 2026-12-28 · SubscriptionBench in Plans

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
