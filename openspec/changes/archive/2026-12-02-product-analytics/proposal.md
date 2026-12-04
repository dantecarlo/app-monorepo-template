# Proposal: a product analytics port with a closed vocabulary, and the standard that governs it

> **Status:** archived — 2026-12-02

## Why

The template reports errors through its observability port and has no channel for product
events. A project that wants a funnel today calls the PostHog SDK at the call site, with a free
event name and free properties: nothing stops a misspelt event, a renamed one that splits its
history, or a payer's name sent as a property. Certifipago solved this in three pull requests
(#967 typed properties, #969 the analytics standard, #975 its follow-ups), and the template is the
reference that every project starts from, so the solution belongs here, without Certifipago's
product events.

The owner's words, verbatim:

- 2026-11-30 (translated from Spanish), choosing when to port the analytics standard of
  Certifipago #969 and #967: "After agents, but now we ran out of tokens, so put together a plan
  of what is left and leave it ready to continue when I ask."
- 2026-12-02 (translated from Spanish): "Merge everything that is already validated and continue
  with what is left."

## What changes

- `packages/core` gains `src/ports/analytics/`: `IAnalyticsPort<TControlId>`, a closed union of
  event names, one closed property shape per event (`ANALYTICS_EVENT_PROPERTIES`) from which the
  type of `track` derives, `pickTrackedProperties` (the same shapes read at run time) and
  `createNoopAnalytics`. The template ships only the events every product has: `control_pressed`
  and `screen_viewed`. A project adds its own events to the same two files.
- `apps/web` and `apps/mobile` each gain `src/lib/analytics/`: one `analytics` seam bound to a
  PostHog adapter on the client the observability adapter already uses. The adapter keeps only
  what the event's shape allows, then runs `scrubPII`, then sends; with no PostHog client it sends
  nothing.
- `packages/tooling` gains `@app/tooling/type-errors`: `typeErrorsOf` compiles snippets as files of a
  package and returns the compiler's messages, so a type test proves a call does not compile
  without a suppression comment, which the LAW "A check is never forced or skipped" forbids.
  Added at apply time, when the core type tests needed it.
- `docs/analytics.md`, the standard: the two tiers, naming, the origin super properties, the
  enforcement ladder, privacy, volume, adding an event and querying, adapted from Certifipago's
  portable contract. It names no product and no product event beyond the two above.
- Two lint rules in `eslint-local-rules/`: `no-analytics-pii-property` refuses a `track` property
  key that is personal data or a raw amount, reading `PII_KEYS` from its source, never a copy;
  `analytics-property-shape` refuses a key that is not snake_case or that sets an origin key.
- The `product-analytics` skill, which applies the standard when an event is added, with its
  Router row in `AGENTS.md` and its rows in the enforcement table of `docs/code-standards.md` §21.
- A new living spec, `openspec/specs/harness/analytics/spec.md`, for the standard, the skill and
  the lint rules; new requirements in the core, web and mobile specs for the port and adapters.
- ADR `docs/decisions/0003-product-analytics-port.md`: product events get a port of their own,
  apart from observability (one is the error channel, the other a funnel with its own budget), on
  the same PostHog client so both share one session and identity; the vocabulary is closed in
  `packages/core`, where a project adds its events and `propagate-from-template` keeps them as
  domain code.
- A parity-ledger row in `docs/INIT_AND_HARNESS_PLAN.md`: Certifipago → template, adapted.

## Out of scope

Each one is its own change; the owner placed each as a step of its own (2026-12-02).

- **The web URL and campaign scrub and the e2e build that sends nothing** (Certifipago #975): a
  change before this one, as it closes a privacy gap with no need of the port.
- **Tier 1 on every control**, after this one: a required `controlId` on every interactive `ui/`
  block of both apps, the closed id list per app and the test that ties it to the user flows. It
  changes every call site of every block and the scaffolding skills, and it is an optional
  capability the `/init` interview asks about, so it is a change of its own.
- **Origin super properties.** `surface`, `environment`, `distribution` and `is_internal`,
  registered once when each client starts. This change only names them in the standard and
  refuses them as call properties.
- **Certifipago's product events and screen intent helpers**: they are product facts.

## Affected specs

- `openspec/specs/packages/core/spec.md`: adds CORE-29, CORE-30.
- `openspec/specs/packages/tooling/spec.md`: modifies TOOLING-01, adds TOOLING-22.
- `openspec/specs/apps/web/spec.md`: adds WEB-89.
- `openspec/specs/apps/mobile/spec.md`: adds MOBILE-84.
- `openspec/specs/harness/analytics/spec.md` (new, prefix `ANLY`): adds ANLY-01 to ANLY-04.
