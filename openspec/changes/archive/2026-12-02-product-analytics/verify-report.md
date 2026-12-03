# Verify report: product-analytics

> **Verified:** 2026-12-02 at `658c25e5`

## Scenarios

| Requirement | Scenario | Test | Result |
| --- | --- | --- | --- |
| CORE-29 | an event outside the closed list | `packages/core/src/ports/analytics/__tests__/analyticsEvent.type.test.ts` › "an event outside the closed list does not compile" | green |
| CORE-29 | every name is snake_case | `packages/core/src/ports/analytics/__tests__/analyticsEvent.type.test.ts` › "every event name is snake_case" | green |
| CORE-29 | the noop port | `packages/core/src/ports/analytics/__tests__/createNoopAnalytics.helper.test.ts` › "the noop port accepts an event of the closed list and sends nothing" | green |
| CORE-29 | a control id outside the port's list | `packages/core/src/ports/analytics/__tests__/analyticsProperties.type.test.ts` › "control_pressed takes only a control id of the list the port was given" | green |
| CORE-30 | a property the event does not declare | `packages/core/src/ports/analytics/__tests__/analyticsProperties.type.test.ts` › "a property the event does not declare does not compile" | green |
| CORE-30 | a required property left out | `packages/core/src/ports/analytics/__tests__/analyticsProperties.type.test.ts` › "a required property left out does not compile" | green |
| CORE-30 | a pre-built object with an extra key | `packages/core/src/ports/analytics/__tests__/pickTrackedProperties.helper.test.ts` › "a key the event does not declare is dropped" | green |
| CORE-30 | a value of another type | `packages/core/src/ports/analytics/__tests__/pickTrackedProperties.helper.test.ts` › "a value of another type is dropped" | green |
| CORE-30 | a list of objects | `packages/core/src/ports/analytics/__tests__/pickPropertiesByShape.helper.test.ts` › "filters each entry of a list to its item shape" | green |
| TOOLING-01 | a workspace imports the package base by name | Not covered, see below | not covered |
| TOOLING-01 | an adapter test imports the port contract by name | `packages/core/src/ports/observability/__tests__/createNoopObservability.helper.test.ts` › "the observability port contract" | green |
| TOOLING-01 | a type test imports the type-errors helper by name | `packages/core/src/ports/analytics/__tests__/analyticsEvent.type.test.ts` › "an event outside the closed list does not compile" | green |
| TOOLING-22 | a snippet that compiles | `packages/tooling/src/__tests__/type-errors.test.mjs` › "a snippet that compiles under the package's tsconfig has no errors" | green |
| TOOLING-22 | a snippet that does not compile | `packages/tooling/src/__tests__/type-errors.test.mjs` › "a snippet that does not compile carries the compiler's message" | green |
| TOOLING-22 | two snippets in one call | `packages/tooling/src/__tests__/type-errors.test.mjs` › "each snippet carries only its own errors" | green |
| TOOLING-22 | the package's compiler options | `packages/tooling/src/__tests__/type-errors.test.mjs` › "the package tsconfig governs the compile: strict mode is on" | green |
| TOOLING-22 | a relative package path | `packages/tooling/src/__tests__/type-errors.test.mjs` › "a package path with relative steps names the same package" | green |
| WEB-89 | an event with a key outside its shape | `apps/web/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "an event leaves with only the properties its shape allows" | green |
| WEB-89 | the scrub runs over what the shape kept | `apps/web/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "the properties that survive the shape pass through scrubPII" | green |
| WEB-89 | PostHog unavailable | `apps/web/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "with PostHog unavailable the event is dropped" | green |
| MOBILE-84 | an event with a key outside its shape | `apps/mobile/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "an event leaves with only the properties its shape allows" | green |
| MOBILE-84 | the scrub runs over what the shape kept | `apps/mobile/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "the properties that survive the shape pass through scrubPII" | green |
| MOBILE-84 | no PostHog client | `apps/mobile/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "with no PostHog client the event is dropped" | green |
| ANLY-01 | the template's events | `scripts/analytics-standard.test.mjs` › "every event of the closed list is listed in docs/analytics.md" | green |
| ANLY-01 | an event added without its line | `scripts/analytics-standard.test.mjs` › "an event of the closed list missing from the document is named" | green |
| ANLY-02 | the Router row | Not covered, see below | not covered |
| ANLY-03 | a personal-data key | `eslint-local-rules/analytics-property.cases.mjs` › "no-analytics-pii-property refuses a key of the PII list" | green |
| ANLY-03 | a raw amount | `eslint-local-rules/analytics-property.cases.mjs` › "no-analytics-pii-property refuses a raw amount" | green |
| ANLY-03 | the list changes | `eslint-local-rules/analytics-property.cases.mjs` › "no-analytics-pii-property reads the keys from the PII list source" | green |
| ANLY-04 | a key that is not snake_case | `eslint-local-rules/analytics-property.cases.mjs` › "analytics-property-shape refuses a key that is not snake_case" | green |
| ANLY-04 | a call that sets an origin key | `eslint-local-rules/analytics-property.cases.mjs` › "analytics-property-shape refuses an origin key" | green |

## Gate

- `ATL_TEMPLATE_SELF=1 pnpm validate`: exit 0, 2026-12-02, 72 steps, on `be3f2fd7` (the archive). A first run on `7465f5a1`, before the archive, failed at `report:spec-drift`, the specs being behind their code.

## Not verified

- TOOLING-01, "a workspace imports the package base by name": no test imports the package by
  name; the config of every package that builds on it resolves it on each test run.
- ANLY-02, "the Router row": `pnpm verify:router-coverage` checks it on every run of
  `pnpm validate`, which passed; it has no case of its own for this skill.
- Test first, as observed: T2, T3 and T5 were seen red before their code. T1's code was written
  before its tests, and red was seen only for the barrel exports the tests named before they
  existed. T4's document existed before its test ran, so its test was never seen red; the
  missing-event and missing-section cases prove the test can fail.
- `@app/tooling/type-errors` (TOOLING-22) was added at apply time, when `local/core-import-boundary`
  refused `typescript` in `packages/core` and a suppression comment is forbidden; the proposal and
  the tooling delta were amended in `66518a58` before its code.
- The smokes (`pnpm smoke:web`, `pnpm smoke:mobile`) and `pnpm test:e2e` run in CI only. No event
  was sent to a real PostHog project: the adapters are proven against the client seam, not the
  network.
