# Delta: packages/tooling

> **Change:** `2026-12-05-no-magic-strings`

TOOLING-01 cites the type test of the closed event list, which follows `AnalyticsEventEnum` from
`analyticsEvent.type.ts` into `analyticsEvent.constant.ts` (packages/core, CORE-29). The test's
title is unchanged. The string constants of `packages/tooling/src` move into sibling
`*.constant.mjs` modules; the six entry points stay as they are.

## MODIFIED Requirements

### Requirement: TOOLING-01 — Six named entry points

The tooling package SHALL expose six entry points, `@app/tooling/observability-port-contract`,
`@app/tooling/process-tree`, `@app/tooling/remove-path`, `@app/tooling/type-errors`,
`@app/tooling/vitest-package-base` and `@app/tooling/vitest-sequence`, each pairing its plain ESM
module with its type declarations.

**Evidence:** `packages/tooling/package.json:7`, `packages/tooling/package.json:19`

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
- **Test:** `packages/core/src/ports/analytics/__tests__/analyticsEvent.constant.test.ts` › "an event outside the closed list does not compile"
