# Repo rules (binding for every change)

This file owns quality for model-tier-list. Each agent and each human must obey it.
If a task conflicts with a rule, stop and ask. Never bend a rule in silence.

## Hard gates (run in `pnpm build`, in order)

- `pnpm quality`: no code file holds more than 800 lines. Scope: `src/**`
  and `scripts/**/*.mjs`, except generated data in `src/data/*.json`.
- `pnpm lint`: ESLint passes with zero errors. Rules: complexity max 20,
  nesting depth max 3, 800 lines max, 5 params max, hooks rules on.
- TypeScript must pass with zero errors (`tsc --noEmit`).
- The production build must pass (`vite build`).

## Shape rules (each change must hold these)

- One module owns one job. New behavior gets a new module or a named section.
  No grab-bag files, no dead exports, no duplicate helpers.
- Cyclomatic complexity stays under 21 per function. Split past that.
- Nesting depth stays at 3 or less. Pull a helper past that.
- Find things fast: components in `src/`, shared logic in `src/lib/`,
  fetch scripts in `scripts/`, generated data in `src/data/`.
- No new dependency without a clear need. Ask before you add one.

## Product rules (this app serves Majd)

- No explainer text, no onboarding copy, no help paragraphs. Zero yap.
- Each core answer (what wins, what is new, what is cheap and fast) stays
  within zero taps on first paint, or one tap at most.
- Never add taps, steps, or screens to those answers. Never split one board
  across pages.
- Mobile at 390 px must match desktop: same facts, same flow, native feel.
- Motion tracks change (FLIP, sliding pill). Zero flicker, zero blink, zero jank.
- Tooltips stay consistent: desktop hover and mobile tap show the same facts.

## Data rules

- Scores, costs and prices come from Artificial Analysis. Plan usage limits come from the sources in README, Plan limits.
- `node scripts/fetch-aa.mjs && node scripts/fetch-agents.mjs && node scripts/fetch-plans.mjs` refreshes data.
- Never hand-edit `src/data/*.json`. Fix the fetch script instead.
- Keep `added` dates true. NEW badge means first seen within 7 days.
- Daily job touches data files only. It never force-pushes and never edits code.
