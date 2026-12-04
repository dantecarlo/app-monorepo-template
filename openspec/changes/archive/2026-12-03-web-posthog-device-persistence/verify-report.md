# Verify report: web-posthog-device-persistence

> **Verified:** 2026-12-03 at `fd6ed7df`

## Scenarios

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| WEB-99 | a capture on a landing URL | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps nothing PostHog persists in a cookie" | green |
| WEB-99 | blocked local storage | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "persists in memory when the browser blocks local storage" | green |
| WEB-99 | a cookie an earlier version left | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "expires the PostHog cookies an earlier version left, and keeps the app's own cookies" | green |
| WEB-51 | recording and autocapture | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "turns session recording and autocapture off" | green |
| WEB-51 | automatic exception capture | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "captures unhandled errors but not console errors" | green |
| WEB-51 | every event is scrubbed | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "runs the URL scrub and then the campaign scrub before every event" | green |
| WEB-51 | what the SDK stores is masked | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "masks personal data and drops URL fragments in what PostHog stores" | green |
| WEB-51 | a landing URL with a click id and a fragment | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "stores no ad click id and no fragment of the landing URL" | green |
| WEB-51 | every consent mode | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps the privacy defaults under every consent mode" | green |
| WEB-85 | a switch from `granted` | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "removes what PostHog stored before at an opt-in start with no grant" | green |
| WEB-85 | a recorded grant | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps what PostHog stored in web storage at an opt-in start after a grant" | green |
| WEB-85 | a mode that asks no consent | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps what PostHog stored in web storage outside opt-in mode" | green |
| WEB-85 | a cookie on a parent domain | `apps/web/src/lib/posthog/__tests__/sdkStorage.adapter.test.ts` › "expires the cookie PostHog set on a parent domain" | green |
| WEB-85 | blocked site data | `apps/web/src/lib/posthog/__tests__/sdkStorage.adapter.test.ts` › "throws nothing when the browser blocks site data" | green |

## Gate

- `pnpm vitest run src/lib/posthog` in apps/web: 57 passed, and under the shuffle seeds 1, 7 and 42.
- `ATL_TEMPLATE_SELF=1 pnpm validate`: exit 0, 2026-12-03, at `fe5d232f` — 74 steps in 628 s.

## Not verified

- A value of a query parameter the app reads but does not list in `POSTHOG_PERSONAL_DATA_PARAMS`
  is stored unmasked in local storage: the list is the project's to keep, and the template reads
  no query parameter.
- A cookie `posthog-js` set on a path other than `/`: the SDK sets its cookie on `/`.
