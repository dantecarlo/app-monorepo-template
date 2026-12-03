# Delta: apps/mobile

> **Change:** `2026-12-02-product-analytics`

## ADDED Requirements

### Requirement: MOBILE-84 — Product events leave through one analytics seam, allowlisted and scrubbed

The mobile app SHALL send every product event through one seam, `analytics` in
`src/lib/analytics/analytics.adapter.ts`, bound to a PostHog adapter that captures on the client
the observability adapter uses. Before an event leaves, the adapter SHALL keep only the
properties its event's shape allows (`pickTrackedProperties`) and then run `scrubPII` over them.
With no PostHog client (no key, or consent not given), the event SHALL be dropped.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an event with a key outside its shape

- **GIVEN** a tracked `screen_viewed` whose properties carry `screen` and an undeclared key
- **WHEN** the adapter sends it
- **THEN** PostHog captures `screen_viewed` with `screen` only
- **Test:** `apps/mobile/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "an event leaves with only the properties its shape allows"

#### Scenario: the scrub runs over what the shape kept

- **GIVEN** a tracked event whose properties carry a declared key and an undeclared one
- **WHEN** the adapter sends it
- **THEN** `scrubPII` reads the declared key only, and PostHog captures what `scrubPII` returns
- **Test:** `apps/mobile/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "the properties that survive the shape pass through scrubPII"

#### Scenario: no PostHog client

- **GIVEN** a run with no PostHog client
- **WHEN** an event is tracked
- **THEN** nothing is captured and nothing throws
- **Test:** `apps/mobile/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "with no PostHog client the event is dropped"
