# Proposal: source maps upload only from the Vercel production build

> **Status:** archived — 2026-12-03

## Why

`apps/web/next-sentry.config.ts` uploads source maps from every build that has
`SENTRY_AUTH_TOKEN`: a developer whose `.env.local` holds the token uploads from a local build,
an end-to-end build and a QA build alike, so Sentry receives maps of code that never shipped and
a preview deploy overwrites the release of production. And the root `turbo.json` declares no
environment for `build`: under turbo 2's strict environment mode, the default, a build run
through `turbo run build` reads neither `SENTRY_AUTH_TOKEN` nor `VERCEL_ENV`, so a gate on either
would never see it there. Certifipago fixed the first half in #943, gating its PostHog upload on
`VERCEL_ENV=production`, and named the second as an open question.

The owner's words, verbatim:

- 2026-12-03 (translated from Spanish), relayed by the main template session: "I approve it all,
  and also start the services work and the rest the Arquitecto has been advancing, so we leave a
  solid base".

## What changes

- `apps/web/next-sentry.config.ts` enables the source-map upload only when `VERCEL_ENV` is
  `production` and `SENTRY_AUTH_TOKEN` is set; a local, end-to-end, preview or development build
  uploads nothing, with or without the token.
- The root `turbo.json` declares `SENTRY_AUTH_TOKEN` and `VERCEL_ENV` in the `env` of `build`, so
  a build run through turbo reads them, and a production build never reuses the cache of one
  that is not.
- `docs/observability.md` states the rule beside the Sentry env keys.

## Out of scope

- **PostHog source maps** (Certifipago #943 gates `@posthog/nextjs-config`): the template's web
  app uploads no PostHog source map; Sentry is its only uploader.
- **The mobile app**: its Sentry source maps upload through the Expo plugin at a native build,
  which this change does not touch.
- **The sentry prune** leaves the two names in the `env` of `build` in `turbo.json`, since no
  manifest action edits that file; a declared variable nothing reads changes nothing.

## Affected specs

- `openspec/specs/apps/web/spec.md`: modifies WEB-83.
