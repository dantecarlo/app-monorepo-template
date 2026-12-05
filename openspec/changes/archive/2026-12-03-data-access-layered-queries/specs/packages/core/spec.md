# Delta: packages/core

> **Change:** `2026-12-03-data-access-layered-queries`

## ADDED Requirements

### Requirement: CORE-31 — One runner turns an answer into its data or an AppError

The core package SHALL export `runQuery({ query, error })`, which calls `query`, a function that
starts the source's work, awaits its answer `{ data, error }`, and returns its `data` when the
answer's `error` is `null` or `undefined`;
otherwise it SHALL throw an `AppError`: the one `error` describes, built from its `code` and
`messageKey` with the answer's error as its `cause`, or the one `error` returns when it is a
classifier `({ error }) => AppError` called with the answer's error. When the query rejects, or
`query` throws before it answers, it SHALL throw the `AppError` `buildServiceError` makes of it,
so an `AppError` passes through unchanged.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an answer with no error

- **GIVEN** an answer whose `error` is `null` and whose `data` holds one row
- **WHEN** `runQuery` runs it with a descriptor
- **THEN** it resolves to that data
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "returns the data of an answer with no error"

#### Scenario: an answer with no error and no rows

- **GIVEN** an answer whose `error` and `data` are both `null`
- **WHEN** `runQuery` runs it
- **THEN** it resolves to `null`
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "returns null data from an answer with no error and no rows"

#### Scenario: an answer with an error and a descriptor

- **GIVEN** an answer whose `error` is a vendor error, and a descriptor `{ code, messageKey }`
- **WHEN** `runQuery` runs it
- **THEN** it rejects with an `AppError` holding that code and key, the vendor error as its cause
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws the descriptor's AppError with the answer's error as cause"

#### Scenario: an answer with an error and a classifier

- **GIVEN** an answer whose `error` is a unique violation, and a classifier that returns a
  duplicate `AppError` for that code
- **WHEN** `runQuery` runs it
- **THEN** it rejects with the classifier's `AppError`
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws the AppError a classifier picks for the answer's error"

#### Scenario: a query that rejects

- **GIVEN** a query whose promise rejects with a plain error, and another whose promise rejects
  with an `AppError`
- **WHEN** `runQuery` runs each
- **THEN** the first rejects with an `UNKNOWN` `AppError` whose cause is the plain error, and the
  second with the same `AppError`
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws what buildServiceError makes of a query that rejects"

#### Scenario: a query that throws before it answers

- **GIVEN** a query function that throws a plain error before it returns a promise
- **WHEN** `runQuery` runs it
- **THEN** it rejects with an `UNKNOWN` `AppError` whose cause is the plain error
- **Test:** `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws what buildServiceError makes of a query that throws before it answers"

### Requirement: CORE-32 — A port call runs through runCall

The core package SHALL export `runCall({ call })`, which calls `call`, a function that starts a
port's call, and resolves to the value its promise resolves to; when that promise rejects, or
`call` throws before it returns one, it SHALL throw the `AppError` `buildServiceError` makes of
it, so an `AppError` the port names passes through unchanged.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a call that resolves

- **GIVEN** a port call that resolves to a session
- **WHEN** `runCall` runs it
- **THEN** it resolves to that session
- **Test:** `packages/core/src/errors/__tests__/runCall.helper.test.ts` › "resolves to what the call resolves to"

#### Scenario: a call that rejects

- **GIVEN** a port call that rejects with a plain error, and another that rejects with an
  `AppError`
- **WHEN** `runCall` runs each
- **THEN** the first rejects with an `UNKNOWN` `AppError` whose cause is the plain error, and the
  second with the same `AppError`
- **Test:** `packages/core/src/errors/__tests__/runCall.helper.test.ts` › "throws what buildServiceError makes of a call that rejects"

#### Scenario: a call that throws before it returns

- **GIVEN** a port call function that throws a plain error before it returns a promise
- **WHEN** `runCall` runs it
- **THEN** it rejects with an `UNKNOWN` `AppError` whose cause is the plain error
- **Test:** `packages/core/src/errors/__tests__/runCall.helper.test.ts` › "throws what buildServiceError makes of a call that throws before it returns"
