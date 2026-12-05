# Delta: packages/core

> **Change:** `2026-12-05-no-magic-strings`

The five `*.type.ts` files of the core that declare a runtime `const` object move it, with the
alias derived from it, into a sibling `*.constant.ts`, as code-standards §3.1 states and
harness/magic-strings (MAGIC-01) requires:

- `errors/serviceError.type.ts`;
- `ports/analytics/analyticsEvent.type.ts`;
- `ports/consent/consentStatus.type.ts`;
- `ports/observability/observabilityLevel.type.ts`;
- `ports/origin-guard/originGuardReason.type.ts`.

The barrel exports the same names, so no behaviour changes. Two requirements cite a test named
after a type file that becomes a constant file; the test follows its unit, its titles unchanged.
The other requirements whose evidence moves, CORE-07 and CORE-14, are re-verified at archive.

## MODIFIED Requirements

### Requirement: CORE-27 — The consent port

The core package SHALL declare the consent port, `IConsentPort`, whose `grant`, `revoke` and
`getStatus` each return a promise, and `ConsentStatusEnum` with the statuses `granted`,
`denied`, `pending` and `not-required`, both exported from its barrel and free of any vendor.

**Evidence:** written at apply time, when the code exists: `IConsentPort.type.ts`, the
`consentStatus.constant.ts` that receives `ConsentStatusEnum`, and the barrel.

#### Scenario: the statuses

- **GIVEN** the core barrel
- **WHEN** `ConsentStatusEnum` is read
- **THEN** it holds exactly `granted`, `denied`, `pending` and `not-required`
- **Test:** `packages/core/src/ports/consent/__tests__/consentStatus.constant.test.ts` › "names the four consent statuses"

<!-- region web-next -->

#### Scenario: an app implements the port

- **GIVEN** the web app's consent composition root, typed as `IConsentPort`
- **WHEN** consent is granted through it
- **THEN** its provider receives the grant
- **Test:** `apps/web/src/lib/observability/__tests__/consent.adapter.test.ts` › "binds the PostHog consent by default"

<!-- endregion web-next -->

### Requirement: CORE-29 — Product analytics accept only a closed vocabulary of events

`packages/core` SHALL expose an analytics port, `IAnalyticsPort<TControlId>`, separate from the
observability port, whose `track` takes an event of one closed union of snake_case names, so a
name outside the union does not compile. The template's union SHALL hold `control_pressed` and
`screen_viewed`. `createNoopAnalytics` SHALL return a port that accepts every event and sends
nothing. With no control id list, `TControlId` is `never` and `control_pressed` does not compile.

**Evidence:** written at apply time, when the code exists: the `analyticsEvent.constant.ts` that
receives `AnalyticsEventEnum` and `AnalyticsEventType`, `IAnalyticsPort.type.ts` and
`createNoopAnalytics.helper.ts`.

#### Scenario: an event outside the closed list

- **GIVEN** a `track` call whose event is a string the union does not hold
- **WHEN** the core package type-checks
- **THEN** the call is a type error
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsEvent.constant.test.ts` › "an event outside the closed list does not compile"

#### Scenario: every name is snake_case

- **GIVEN** the closed union of event names
- **WHEN** its values are read
- **THEN** each one is snake_case `object_action`
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsEvent.constant.test.ts` › "every event name is snake_case"

#### Scenario: the noop port

- **GIVEN** the port `createNoopAnalytics` returns
- **WHEN** it tracks an event of the closed list
- **THEN** it returns nothing and calls nothing
- **Test:** `packages/core/src/ports/analytics/__tests__/createNoopAnalytics.helper.test.ts` › "the noop port accepts an event of the closed list and sends nothing"

#### Scenario: a control id outside the port's list

- **GIVEN** a port given a closed list of control ids, and a port given none
- **WHEN** each tracks `control_pressed` with an id the list does not hold
- **THEN** both calls are type errors
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsProperties.type.test.ts` › "control_pressed takes only a control id of the list the port was given"
