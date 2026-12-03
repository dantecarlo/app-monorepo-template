# Proposal: PostHog on web keeps nothing in a cookie, and masks what it stores

> **Status:** archived — 2026-12-03

## Why

Under `granted`, and in `opt-in` after a grant, posthog-js 1.450.0 persists to local storage and
to a `ph_<key>_posthog` cookie, its default `localStorage+cookie`. That cookie holds the raw
landing URL (`$initial_person_info`, the session props) with its whole query and fragment, and
travels with every request to the site's domain, and to every subdomain when the SDK sets it on a
parent domain. `scrubCaptureUrls` cleans what leaves in an event, never what the SDK stores. And
posthog-js falls back to its cookie store when local storage throws, whatever `persistence` asks.
Certifipago fixed both in #1001, with PostHog's own options and no hand-written scrub.

The owner's words, verbatim:

- 2026-12-03 (translated from Spanish), relayed by the main template session: "I approve it all,
  and also start the services work and the rest the Arquitecto has been advancing, so we leave a
  solid base".

## What changes

- `apps/web/src/lib/posthog/posthogClient.adapter.ts` initialises PostHog, in every consent mode,
  with `persistence: 'localStorage'`, or `'memory'` when the browser refuses a local storage
  write; `memory` mode keeps its `'memory'`.
- The same options set `mask_personal_data_properties: true`, with
  `custom_personal_data_properties` read from `POSTHOG_PERSONAL_DATA_PARAMS`, the query parameters
  the app reads (none in the template; a project lists its own), and `disable_capture_url_hashes:
  true`: the SDK stores and sends every ad click id it knows, and every listed parameter, as
  `<masked>`, and no fragment.
- Every start that does not remove the key's values (WEB-85) expires the cookies posthog-js keeps
  for the key, on the host and on every parent domain, which an earlier version left; its local
  and session storage stay, so a returning visitor keeps their distinct id.
- `docs/observability.md` states what each mode keeps on the device.

## Out of scope

- **Masking the utm labels**: the campaign rule (WEB-87) keeps a label-shaped one, as in
  Certifipago (its owner's Q1).
- **What local storage keeps**: the stored landing URL keeps a query parameter the project has
  not listed, unmasked, on the visitor's own device (Certifipago's owner accepted that residue,
  its Q2). Every event still leaves through `scrubCaptureUrls`.
- **The mobile app**: `posthog-react-native` keeps no cookie.

## Affected specs

- `openspec/specs/apps/web/spec.md`: modifies WEB-51, WEB-85; adds WEB-99.
