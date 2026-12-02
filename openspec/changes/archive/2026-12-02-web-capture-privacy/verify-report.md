# Verify report: web-capture-privacy

> **Verified:** 2026-12-02 at `ad76da0f`

## Scenarios

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| WEB-87 | a label-shaped campaign | `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "keeps a utm label whose value is a campaign label" | green |
| WEB-87 | a label that carries something else | `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "drops a utm label whose value is not a campaign label" | green |
| WEB-87 | an ad click id and another utm key | `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "drops every ad click id and every other utm key, under each prefix" | green |
| WEB-87 | a dropped event | `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "passes a dropped event through as dropped" | green |
| WEB-88 | an e2e build with a key | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "an e2e build holds no PostHog client, whatever key it reads" | green |
| WEB-88 | any other build | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "a build with a key and no e2e marker holds a PostHog client" | green |
| WEB-51 | recording and autocapture | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "turns session recording and autocapture off" | green |
| WEB-51 | automatic exception capture | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "captures unhandled errors but not console errors" | green |
| WEB-51 | every event is scrubbed | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "runs the URL scrub and then the campaign scrub before every event" | green |
| WEB-51 | every consent mode | `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps the privacy defaults under every consent mode" | green |
| WEB-52 | a page URL with a token | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "drops the query and the fragment of a page URL" | green |
| WEB-52 | a secret in a path segment | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "replaces a path segment that reads as a secret" | green |
| WEB-52 | route names, slugs and short ids | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "keeps route names, word slugs and short ids in the path" | green |
| WEB-52 | an encoded segment | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "reads a percent-encoded segment by its decoded text" | green |
| WEB-52 | a slug of short parts | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "keeps a slug of short parts that mix letters and digits" | green |
| WEB-52 | a token shaped as a slug | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "redacts a token shaped as a slug of short parts" | green |
| WEB-52 | an event and its person | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "scrubs every URL property of an event and of its person" | green |
| WEB-52 | a URL inside an object or a list | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "scrubs a URL key at any depth and whatever its case and prefix" | green |
| WEB-52 | heatmap data | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "keys heatmap points by the scrubbed URL" | green |
| WEB-52 | other properties | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "leaves every other property untouched" | green |
| WEB-52 | a dropped event | `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "passes a dropped event through as dropped" | green |

## Gate

- `pnpm validate` at `61a9ced7` with the archive staged: exit 1, 2026-12-02. 70 of 71 steps
  passed; `knip` failed on `IScrubNestedParams`, a type left unused in
  `apps/web/src/lib/posthog/scrubCaptureUrls.type.ts`. Removed in `ad76da0f`.
- `pnpm validate` at the archive commit: recorded in the pull request.

## Not verified

- T2's tests were not observed red before `scrubCampaignParams` was written: the helper and its
  tests landed together. T1 and T3 were observed red.
- `pnpm smoke:web` and the e2e jobs, which run `pnpm build:e2e`, run in CI only.
