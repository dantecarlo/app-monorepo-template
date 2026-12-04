# Delta: apps/web

> **Change:** `2026-12-03-web-sourcemap-production`

## MODIFIED Requirements

<!-- region sentry -->
### Requirement: WEB-83 — The Sentry capability's file wraps the Next config

The web app's `next-sentry.config.ts`, which `next.config.ts` applies as it applies every
`next-<capability>.config.ts` beside it (WEB-53), SHALL wrap the config with `withSentryConfig`,
silent, uploading source maps only from a Vercel production build, one whose `VERCEL_ENV` is
`production`, that has `SENTRY_AUTH_TOKEN` set. The root `turbo.json` SHALL declare both
variables in the `env` of its `build` task, so a build run through turbo's strict environment
mode reads them.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the web app's own folder

- **GIVEN** the web app as the template ships it, with `@sentry/nextjs` replaced at its module
- **WHEN** its config is built
- **THEN** the Sentry capability's file is applied, and the built config is what it returned
- **Test:** `apps/web/__tests__/next-sentry.config.test.ts` › "next.config.ts applies the Sentry capability's file of the web app"

#### Scenario: the Vercel production build

- **GIVEN** `@sentry/nextjs` replaced at its module, `VERCEL_ENV` set to `production` and a
  `SENTRY_AUTH_TOKEN`
- **WHEN** the Sentry capability's file wraps a config
- **THEN** `withSentryConfig` receives the config, `silent: true`, and source maps enabled
- **Test:** `apps/web/__tests__/next-sentry.config.test.ts` › "uploads source maps from a Vercel production build that has a token"

#### Scenario: any other build

- **GIVEN** `@sentry/nextjs` replaced at its module and a `SENTRY_AUTH_TOKEN`
- **WHEN** the file wraps a config with `VERCEL_ENV` unset, `preview` or `development`
- **THEN** source maps are disabled
- **Test:** `apps/web/__tests__/next-sentry.config.test.ts` › "never uploads source maps from a build outside Vercel production"

#### Scenario: a production build without a token

- **GIVEN** `@sentry/nextjs` replaced at its module and `VERCEL_ENV` set to `production`
- **WHEN** the file wraps a config with no `SENTRY_AUTH_TOKEN`
- **THEN** source maps are disabled
- **Test:** `apps/web/__tests__/next-sentry.config.test.ts` › "never uploads source maps without a token"

#### Scenario: a build run through turbo

- **GIVEN** the root `turbo.json`
- **WHEN** turbo runs the `build` task in strict environment mode
- **THEN** the task reads `SENTRY_AUTH_TOKEN` and `VERCEL_ENV`, both in its `env`
- **Test:** `apps/web/__tests__/next-sentry.config.test.ts` › "turbo hands the build both variables the upload reads"
<!-- endregion sentry -->
