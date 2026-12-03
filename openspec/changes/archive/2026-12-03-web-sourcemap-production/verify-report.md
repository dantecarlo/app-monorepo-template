# Verify report: web-sourcemap-production

> **Verified:** 2026-12-03 at `cd8cf7e8`

## Scenarios

| Requirement | Scenario                          | Test                                                                                                                                  | Result |
| ----------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| WEB-83      | the web app's own folder          | `apps/web/__tests__/next-sentry.config.test.ts` › "next.config.ts applies the Sentry capability's file of the web app"                | green  |
| WEB-83      | the Vercel production build       | `apps/web/__tests__/next-sentry.config.test.ts` › "uploads source maps from a Vercel production build that has a token"              | green  |
| WEB-83      | any other build                   | `apps/web/__tests__/next-sentry.config.test.ts` › "never uploads source maps from a build outside Vercel production"                 | green  |
| WEB-83      | a production build without a token | `apps/web/__tests__/next-sentry.config.test.ts` › "never uploads source maps without a token"                                       | green  |
| WEB-83      | a build run through turbo         | `apps/web/__tests__/next-sentry.config.test.ts` › "turbo hands the build both variables the upload reads"                            | green  |

Seen red first: the three builds outside Vercel production and the turbo case failed against the
old config (4 of 8); the two token cases passed before and after, since the old config already
disabled the upload without a token.

## Gate

- `pnpm validate`: pending, 2026-12-03 — the machine's heavy-gate slots are taken; it runs when
  one frees.

## Not verified

- A real Vercel production build uploading its maps: no build ran on Vercel. Turbo's strict
  environment mode is read from its documentation, not observed on Vercel.
