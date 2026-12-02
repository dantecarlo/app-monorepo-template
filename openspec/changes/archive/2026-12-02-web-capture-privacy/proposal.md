# Proposal: no ad click id, no URL in a nested property, and no e2e run reaches PostHog

> **Status:** archived — 2026-12-02

## Why

posthog-js 1.450.0, the version the web app runs, saves the campaign parameters of the landing URL
as event and person properties by default (`save_campaign_params: true`): the five `utm_*` labels
and the ad click ids (`gclid`, `fbclid`, `msclkid` and others), each also copied as
`$initial_<key>` and `$session_entry_<key>`. `scrubCaptureUrls` drops the query of every URL, but
these are properties of their own, so a click id, which names one person's click on one ad, leaves
today. The URL scrub also reads only top-level `$`-prefixed keys, so a URL inside an object, such
as the `navigationURL` posthog-js writes into a web vitals event, or an app key such as
`redirect_url`, leaves with its query. And a local `pnpm test:e2e` runs against a build that reads
the developer's `.env.local`, so with a key set every test run reaches the project's PostHog.
Certifipago fixed all three in #975.

The owner's words, verbatim:

- 2026-12-02 (translated from Spanish): "put both in the plan, but each one a step."
- 2026-12-02 (translated from Spanish), approving the plan in which this change comes first: "yes,
  I approve it with what you recommend."

## What changes

- `apps/web/src/lib/posthog/scrubCampaignParams.helper.ts`, a `before_send` hook after
  `scrubCaptureUrls`: a `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` or `utm_term`
  property leaves only while its value is a campaign label (lowercase letters, digits, `_` and
  `-`, at most 64 characters); every other `utm_*` key and every ad click id posthog-js saves is
  dropped, under its own name and its `$initial_` and `$session_entry_` copies, on the event and
  on its person.
- `scrubCaptureUrls` reads a URL key at any depth of the event, and a key that ends in `url`,
  `referrer` or `pathname` whatever its case and prefix.
- A build made with `NEXT_PUBLIC_E2E_BUILD=1` holds no PostHog client, and the root script
  `pnpm build:e2e` makes that build; `docs/e2e.md` and the CI e2e job use it.
- `docs/observability.md` states the campaign rule.

## Out of scope

- **The UUID segment as `:id`** (Certifipago #975): the template's segment rule already replaces a
  UUID with `:redacted`.
- **A server-side PostHog client**: the template has none, so there is no server `before_send`.
- **Turning feature flags off** (`advanced_disable_flags`), which Certifipago locked: the
  template's consent API pauses and resumes flags (WEB-57), so it is a decision of its
  own, raised to the owner apart.

## Affected specs

- `openspec/specs/apps/web/spec.md`: modifies WEB-51, WEB-52; adds WEB-87, WEB-88.
