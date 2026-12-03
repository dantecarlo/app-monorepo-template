# Delta: packages/tooling

> **Change:** `2026-12-02-product-analytics`

## MODIFIED Requirements

### Requirement: TOOLING-01 — Six named entry points

The tooling package SHALL expose six entry points, `@app/tooling/observability-port-contract`,
`@app/tooling/process-tree`, `@app/tooling/remove-path`, `@app/tooling/type-errors`,
`@app/tooling/vitest-package-base` and `@app/tooling/vitest-sequence`, each pairing its plain ESM
module with its type declarations.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a workspace imports the package base by name

- **GIVEN** a workspace that declares `@app/tooling` as a `workspace:*` devDependency
- **WHEN** its Vitest config imports `@app/tooling/vitest-package-base`
- **THEN** the import resolves to the module at run time and to its declarations for types
- **Test:** Not covered — no test imports the package by name; the config of every package that
  builds on it resolves it on each test run.

#### Scenario: an adapter test imports the port contract by name

- **GIVEN** apps/web, apps/mobile and packages/core, which declare `@app/tooling` as a
  devDependency
- **WHEN** an observability adapter test imports `@app/tooling/observability-port-contract`
- **THEN** the import resolves at run time and its declarations type the harness
- **Test:** `packages/core/src/ports/observability/__tests__/createNoopObservability.helper.test.ts` › "the observability port contract"

#### Scenario: a type test imports the type-errors helper by name

- **GIVEN** packages/core, which declares `@app/tooling` as a devDependency
- **WHEN** a type test imports `@app/tooling/type-errors`
- **THEN** the import resolves at run time and its declarations type the call
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsEvent.type.test.ts` › "an event outside the closed list does not compile"

## ADDED Requirements

### Requirement: TOOLING-22 — A test proves a call does not compile without suppressing a check

The tooling package SHALL export `typeErrorsOf`, which compiles each snippet it is given as a file
under `packageDir/src`, with the compiler options of `packageDir/tsconfig.json` and the TypeScript
that `packageDir` itself resolves, and returns the compiler's messages for each snippet, keyed as
the snippets are; a snippet that compiles has none. A test asserts that a call does not compile by
the messages of a snippet that holds it, never by a suppression comment in its own source.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a snippet that compiles

- **GIVEN** a package whose `src` exports a type, and a snippet that imports it and uses it as typed
- **WHEN** `typeErrorsOf` compiles the snippet
- **THEN** its messages are empty
- **Test:** `packages/tooling/src/__tests__/type-errors.test.mjs` › "a snippet that compiles under the package's tsconfig has no errors"

#### Scenario: a snippet that does not compile

- **GIVEN** a snippet that assigns a value outside the imported type
- **WHEN** `typeErrorsOf` compiles it
- **THEN** it carries one message, which names that value
- **Test:** `packages/tooling/src/__tests__/type-errors.test.mjs` › "a snippet that does not compile carries the compiler's message"

#### Scenario: two snippets in one call

- **GIVEN** a snippet that compiles and one that does not
- **WHEN** `typeErrorsOf` compiles both in one call
- **THEN** each carries only its own messages
- **Test:** `packages/tooling/src/__tests__/type-errors.test.mjs` › "each snippet carries only its own errors"

#### Scenario: the package's compiler options

- **GIVEN** a package whose tsconfig sets `strict`, and a snippet with an untyped parameter
- **WHEN** `typeErrorsOf` compiles it
- **THEN** it carries the implicit-any message
- **Test:** `packages/tooling/src/__tests__/type-errors.test.mjs` › "the package tsconfig governs the compile: strict mode is on"

#### Scenario: a relative package path

- **GIVEN** a `packageDir` written relative to the working directory, with a `..` step
- **WHEN** `typeErrorsOf` compiles a snippet that compiles
- **THEN** its messages are empty
- **Test:** `packages/tooling/src/__tests__/type-errors.test.mjs` › "a package path with relative steps names the same package"
