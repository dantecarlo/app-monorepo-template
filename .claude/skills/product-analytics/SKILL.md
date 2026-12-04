---
name: product-analytics
description: >-
  Instruments a product event through the analytics port under the standard of
  docs/analytics.md, and reviews instrumentation against it. USE WHEN: "track
  this", "add an analytics event", "send an event when X", "instrument this
  screen", "review the analytics of X", "is this event free of personal data?".
  DO NOT USE: errors, logs or breadcrumbs (the observability port,
  docs/observability.md); consent or the PostHog client itself (use `modify` on
  src/lib/posthog); a new service or query hook (use `service`).
---

# Product analytics — apply the standard to an event

Every product event leaves the device and stays in PostHog. The rules are written once, in
[docs/analytics.md](../../../docs/analytics.md): the tiers, naming, origin, the enforcement
ladder, privacy, volume, the event list and the queries. This skill applies them. It restates
none: each step cites the section that owns its rule.

## When this applies

- A change adds or edits a call to `analytics.track(` in `apps/*/src`, an entry of
  `AnalyticsEventEnum` (`packages/core/src/ports/analytics/analyticsEvent.type.ts`) or of
  `ANALYTICS_EVENT_PROPERTIES` (`packages/core/src/ports/analytics/analyticsProperties.constant.ts`).
- A reviewer asks whether the instrumentation of a screen, a hook or a diff follows the standard.

## Pre-flight

1. Read `docs/analytics.md` whole.

<!-- region sdd -->

2. Read the living spec of packages/core (`openspec/specs/packages/core/spec.md`), the
   requirements of the analytics port: a new event changes what it states, so it runs through the
   `sdd` skill.

<!-- endregion sdd -->

3. Read the call sites the change touches.

## Decision tree

```
Is it an error, a log or a breadcrumb?
├── YES → not this skill: the observability port
└── NO → is it a press of a control?
    ├── YES → tier 1: `control_pressed` with the control's id of the app's closed list
    │         (docs/analytics.md § Tiers); an app with no list cannot send it
    └── NO → tier 2: does an event of docs/analytics.md § Events already say it?
        ├── YES → reuse it; a second name for one fact splits its history
        └── NO → add it (Instrument, steps 2 to 7)
```

## Instrument

1. **Pick the tier** (docs/analytics.md § Tiers).
2. **Add the name** to `AnalyticsEventEnum`, snake_case `object_action`, with a doc comment saying
   when it fires and what it carries (§ Naming):

   ```typescript
   export const AnalyticsEventEnum = {
     /** {When it fires}. Carries `{key}`: {what it holds}. */
     {OBJECT_ACTION}: '{object_action}'
   } as const
   ```

3. **Declare its properties** in `ANALYTICS_EVENT_PROPERTIES`, each snake_case and none of them
   personal data or a raw amount (§ Privacy); an amount travels as a bucket:

   ```typescript
   [AnalyticsEventEnum.{OBJECT_ACTION}]: {
     {key}: { values: ['{a}', '{b}'] },
     {has_flag}: { optional: true, type: 'boolean' }
   }
   ```

4. **Send it through the app's seam**, from a hook or a lib helper, never the SDK at the call site:

   ```typescript
   import { AnalyticsEventEnum } from '@app/core'

   import { analytics } from '@/lib/analytics'

   analytics.track({
     event: AnalyticsEventEnum.{OBJECT_ACTION},
     properties: { {key}: '{a}' }
   })
   ```

5. **List it** in docs/analytics.md § Events, in the same commit; `pnpm analytics-standard:test`
   fails otherwise.
6. **Redo the projection** of § Volume when it fires per press, per payment or per screen, with its
   date.
7. **Prove it**: `pnpm lint` over the app, the hook's unit test asserting the `track` call, and one
   run from a development build checked with a query of § Queries.

## Review

Walk the call sites in scope and grade each finding:

- **BLOCKER**: a personal value or a raw amount sent under any key (§ Privacy); an event absent
  from the closed list; an SDK called at the call site; a red `local/no-analytics-pii-property` or
  `local/analytics-property-shape`; an event with no row in § Events.
- **WARNING**: a boolean without `is_` or `has_`, a date without `_date` or `_timestamp`
  (§ Naming); a milestone sent as a press, or a press used as a funnel step (§ Tiers); a per-press
  event with no new projection (§ Volume).
- **SUGGESTION**: a second event for a fact an existing one already says.

## After instrumenting

- [ ] `pnpm --filter @app/core test` (the type tests ask the compiler about the new shape)
- [ ] `pnpm analytics-standard:test`
- [ ] `pnpm lint`
- [ ] `pnpm verify:specs` (the core delta of the change)

## Output

For **Instrument**: the diff (enum entry, shape, call, the § Events row, the test), then one line
per proof command with its exit code, then the volume line when step 6 applied.

For **Review**:

```markdown
## Product analytics review — {scope}

### BLOCKER
- {file}:{line} — {finding} — docs/analytics.md § {section} — fix: {fix}

### WARNING
- …

### SUGGESTION
- …

Verdict: PASS | FAIL
Not covered: {what this review could not see, such as a value a variable carries at run time}
```

## DO vs DON'T

| DO | DON'T |
| --- | --- |
| `properties: { amount_range: '50-100' }` | `properties: { amount }`: the lint refuses it, and `scrubPII` would let a value through under another key |
| `properties: { has_team_member: true }` | `properties: { hasTeamMember: true }` or `{ team: true }` |
| one `control_pressed` with its `control_id` | a new tier 2 name for each button |
| a fixed name from `AnalyticsEventEnum` | an event name built from a template string |
| `screen: '/items/:id'` | `screen: pathname`, which holds the id |

## Common mistakes

1. Trusting `scrubPII` with a value: it masks by key, so a personal value under a neutral key
   leaves as it is. Never send one.
2. Setting `surface` or `environment` on a call: the clients register them once; the lint refuses
   it (§ Origin).
3. Adding the enum entry and forgetting its entry in `ANALYTICS_EVENT_PROPERTIES`: the map is
   typed against the union, so the core typecheck fails; add both in one commit.
4. Adding the enum entry and forgetting the § Events row: `analytics-standard:test` fails.

## Not covered

- A value carried by a variable: the lint reads the keys written at the call site, not what a
  value holds at run time.
- PostHog's side: a cohort, a dashboard, the internal-users filter. They live in the project's
  PostHog settings.
