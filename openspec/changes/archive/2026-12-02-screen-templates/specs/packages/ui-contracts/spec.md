# Delta: packages/ui-contracts

> **Change:** `2026-12-02-screen-templates`

A new living spec. At archive it is written from `openspec/templates/spec.md` with the ID prefix
`UIC`, governing `packages/ui-contracts/src`.

## ADDED Requirements

### Requirement: UIC-01 — One data state, built from a query result

`@app/ui-contracts` SHALL declare `DataStateType`, a union of `ready`, `refreshing`, `loading`,
`empty` (an optional title, message and call to action) and `error` (an optional code, title,
message and retry), and a pure `toDataState` that builds it from a query's pending, error and
fetching flags, whether its data is empty, and the empty and error details a screen hook passes.

**Evidence:** written at apply time, when the code exists.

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

### Requirement: UIC-02 — Every template's props are declared once, for both apps

`@app/ui-contracts` SHALL declare the props contract of every template and of each part of
`ScreenTemplate`, with no import of a framework but React's types, and the type file of every
template under `apps/*/src/components/templates/` SHALL take its props from that contract,
adding only the props its own platform has.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a template that declares its own props

- **GIVEN** a template whose type file declares its props without its contract
- **WHEN** `pnpm docs:generate --check` runs
- **THEN** it names the template and fails
- **Test:** `scripts/docs-generate.test.mjs` › "a template whose type file does not take its contract is named"
