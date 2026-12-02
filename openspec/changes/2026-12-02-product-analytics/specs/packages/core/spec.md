# Delta: packages/core

> **Change:** `2026-12-02-product-analytics`

## ADDED Requirements

### Requirement: CORE-29 — Product analytics accept only a closed vocabulary of events

`packages/core` SHALL expose an analytics port, `IAnalyticsPort<TControlId>`, separate from the
observability port, whose `track` takes an event of one closed union of snake_case names, so a
name outside the union does not compile. The template's union SHALL hold `control_pressed` and
`screen_viewed`. `createNoopAnalytics` SHALL return a port that accepts every event and sends
nothing. With no control id list, `TControlId` is `never` and `control_pressed` does not compile.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an event outside the closed list

- **GIVEN** a `track` call whose event is a string the union does not hold
- **WHEN** the core package type-checks
- **THEN** the call is a type error
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsEvent.type.test.ts` › "an event outside the closed list does not compile"

#### Scenario: every name is snake_case

- **GIVEN** the closed union of event names
- **WHEN** its values are read
- **THEN** each one is snake_case `object_action`
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsEvent.type.test.ts` › "every event name is snake_case"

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

### Requirement: CORE-30 — Every event has one closed property shape, and a key outside it never leaves

`ANALYTICS_EVENT_PROPERTIES` SHALL be the one statement of the properties each event carries and
the values each may hold: a closed set of strings, an open string, number or boolean, the app's
control id, or a list of objects with their own shape, each required unless marked optional. The
type of `track` SHALL derive from it, so a key the event does not declare, a value outside its
closed set and a missing required key do not compile. `pickTrackedProperties` SHALL read the same
shapes at run time and drop a key the event does not declare, a closed value outside its set and
a value of another type, so a pre-built object or a cast cannot carry one past the adapter.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a property the event does not declare

- **GIVEN** a `track` call of `screen_viewed` whose properties hold a key beside `screen`
- **WHEN** the core package type-checks
- **THEN** the call is a type error
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsProperties.type.test.ts` › "a property the event does not declare does not compile"

#### Scenario: a required property left out

- **GIVEN** a `track` call of `control_pressed` with no `screen`
- **WHEN** the core package type-checks
- **THEN** the call is a type error
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsProperties.type.test.ts` › "a required property left out does not compile"

#### Scenario: a pre-built object with an extra key

- **GIVEN** a properties object built before the call, holding a key the event does not declare
- **WHEN** `pickTrackedProperties` reads it
- **THEN** the key is dropped and the declared keys stay
- **Test:** `packages/core/src/ports/analytics/__tests__/pickTrackedProperties.helper.test.ts` › "a key the event does not declare is dropped"

#### Scenario: a value of another type

- **GIVEN** a declared string property holding a number
- **WHEN** `pickTrackedProperties` reads it
- **THEN** the property is dropped
- **Test:** `packages/core/src/ports/analytics/__tests__/pickTrackedProperties.helper.test.ts` › "a value of another type is dropped"

#### Scenario: a list of objects

- **GIVEN** a shape whose property is a list of objects with their own shape
- **WHEN** a list entry holds a key outside that shape, a closed value outside its set, or is not an object
- **THEN** the key and the value are dropped, and an entry that is not an object becomes an empty one
- **Test:** `packages/core/src/ports/analytics/__tests__/pickPropertiesByShape.helper.test.ts` › "filters each entry of a list to its item shape"
