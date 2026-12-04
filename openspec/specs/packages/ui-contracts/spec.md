# packages/ui-contracts — living spec

> **Governs:** `packages/ui-contracts/src`
> **ID prefix:** `UIC`
> **Derived from:** `docs/decisions/0004-screens-are-templates.md`, `docs/architecture/screen-templates.md`, `docs/maps/global-map.md`
> **Verified against the code:** 2026-12-03 at `239ab700`

## Purpose

The ui-contracts package declares, once for both apps, the props contract of every screen
template and of each part of the base template, and the one data state a block that draws
data takes, with the pure builder that maps a query result onto it. It imports no framework but
React's types. The templates that take these contracts live in apps/web and apps/mobile; the
catalog generated from them and the rule that holds the data state are harness/screen-templates'.

## Requirements

### Requirement: UIC-01 — One data state, built from a query result

`@app/ui-contracts` SHALL declare `DataStateType`, a union of `ready`, `refreshing`, `loading`,
`empty` (an optional title, message and call to action) and `error` (an optional code, title,
message and retry), and a pure `toDataState` that builds it from a query's pending, error and
fetching flags, whether its data is empty, and the empty and error details a screen hook passes.

**Evidence:** `packages/ui-contracts/src/dataState.constant.ts:3-9`, `packages/ui-contracts/src/dataState.type.ts:7-45`, `packages/ui-contracts/src/toDataState.helper.ts:10-21`

#### Scenario: a pending query

- **GIVEN** a query that is pending with no data
- **WHEN** `toDataState` runs
- **THEN** it returns the `loading` state
- **Test:** `packages/ui-contracts/src/__tests__/toDataState.helper.test.ts` › "maps a pending query to loading"

#### Scenario: a failed query

- **GIVEN** a failed query and a retry
- **WHEN** `toDataState` runs
- **THEN** it returns the `error` state carrying that retry
- **Test:** `packages/ui-contracts/src/__tests__/toDataState.helper.test.ts` › "maps a failed query to an error with its retry"

#### Scenario: an empty result

- **GIVEN** a settled query whose data is empty, and an empty message
- **WHEN** `toDataState` runs
- **THEN** it returns the `empty` state carrying that message
- **Test:** `packages/ui-contracts/src/__tests__/toDataState.helper.test.ts` › "maps an empty result to empty"

#### Scenario: a refetch with data

- **GIVEN** a query that refetches while its data is shown
- **WHEN** `toDataState` runs
- **THEN** it returns the `refreshing` state
- **Test:** `packages/ui-contracts/src/__tests__/toDataState.helper.test.ts` › "maps a refetch with data to refreshing"

<!-- region screen-templates -->

### Requirement: UIC-02 — Every template's props are declared once, for both apps

`@app/ui-contracts` SHALL declare the props contract of every template and of each part of
`ScreenTemplate`, with no import of a framework but React's types, and the type file of every
template under `apps/*/src/components/templates/` SHALL take its props from that contract,
adding only the props its own platform has.

**Evidence:** `packages/ui-contracts/src/index.ts:1-40`, `packages/ui-contracts/src/templates/screenTemplate.type.ts:1-42`, `scripts/docs-generators/screen-templates.mjs:189-203`

#### Scenario: a template that declares its own props

- **GIVEN** a template whose type file declares its props without its contract
- **WHEN** `pnpm docs:generate --check` runs
- **THEN** it names the template and fails
- **Test:** `scripts/docs-generate.test.mjs` › "a template whose type file does not take its contract is named"

<!-- endregion screen-templates -->
