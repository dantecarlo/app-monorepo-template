# Delta: packages/tooling

> **Change:** `2026-12-05-lint-hardening`

## ADDED Requirements

### Requirement: TOOLING-23 — A sequential await runs through one runner

The tooling package SHALL export `runSequentially` from `@app/tooling/run-sequentially`, with its
types beside it. It takes one object `{ items, run }`. It awaits `run({ item, index })` for each
item in order, starting the next only after the previous one settles. It resolves to the results
in item order, and rejects with the first failure, starting no item after it. It serves the places
the package's seam names, the tests and the Vitest configs, and the root tooling; app and package
code chains its awaits in a `reduce` (harness/lint-rules, LINT-05).

**Evidence:** written at apply time, when the code exists.

#### Scenario: in order, one at a time

- **GIVEN** three items whose `run` resolves after a delay that shrinks with the index
- **WHEN** `runSequentially` runs them
- **THEN** each `run` starts after the previous one resolved, and the results come back in item
  order
- **Test:** `packages/tooling/src/__tests__/run-sequentially.test.mjs` › "items run one at a time, in order, and resolve in item order"

#### Scenario: a failure

- **GIVEN** three items whose second `run` rejects
- **WHEN** `runSequentially` runs them
- **THEN** it rejects with that error, and the third `run` never starts
- **Test:** `packages/tooling/src/__tests__/run-sequentially.test.mjs` › "the first failure rejects and starts no later item"

#### Scenario: nothing to run

- **GIVEN** an empty list of items
- **WHEN** `runSequentially` runs
- **THEN** it resolves to an empty list and never calls `run`
- **Test:** `packages/tooling/src/__tests__/run-sequentially.test.mjs` › "no items resolve to no results"
