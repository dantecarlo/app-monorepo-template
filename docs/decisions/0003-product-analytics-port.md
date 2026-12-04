# ADR 0003 — A product analytics port with a closed vocabulary

- Status: Accepted
- Date: 2026-12-02
- Deciders: The owner (the product analytics change,
  `openspec/changes/2026-12-02-product-analytics/`), template maintainers

## Context

The template reported errors through its observability port (ADR 0001) and had no channel for
product events. A project that wanted a funnel called the PostHog SDK at the call site, with a
free event name and free properties: nothing stopped a misspelt event, a renamed one that splits
its history, or a payer's name sent as a property.

Certifipago solved it in three pull requests: #967 typed the properties of each event, #969
wrote the analytics standard and its lint rules, and #975 closed the follow-ups. The owner placed
the port in the template's plan on 2026-11-30 (translated from Spanish): "After agents, but now we
ran out of tokens, so put together a plan of what is left and leave it ready to continue when I
ask."

## Decision

**Product events get a port of their own, apart from observability.** `IAnalyticsPort` lives in
`packages/core/src/ports/analytics/`. Observability is the error channel: a stack, a breadcrumb, a
log line, read when something broke. Analytics is a funnel: a fixed list of facts, read every day,
with its own volume budget (`docs/analytics.md` § Volume). One port for both would let an error
call send a funnel step, and a funnel call carry a stack.

**Both ports run on the same PostHog client.** Each app's `src/lib/analytics/` binds the port to
the client its observability adapter already starts (`src/lib/posthog/`), so an event and an
error share one session, one identity and one consent decision. With no client (no key, or no
consent), the adapter drops the event.

**The vocabulary is closed in `packages/core`.** `AnalyticsEventEnum` lists every event name and
`ANALYTICS_EVENT_PROPERTIES` declares one closed shape per event; the type of `track` derives
from both, so a name outside the list, a missing property or an extra key does not compile, and
`pickTrackedProperties` drops at run time whatever the shape does not declare. The adapter runs
`scrubPII` over what the shape kept, then sends. The template ships only the events every product
has, `control_pressed` and `screen_viewed`; a project adds its own events to the same two files,
and `propagate-from-template` keeps them as domain code.

**The standard is written once**, in `docs/analytics.md`, and held by a ladder: the types above;
two lint rules, `local/no-analytics-pii-property` and `local/analytics-property-shape`;
`pnpm analytics-standard:test`, which fails an event of the closed list the document does not
list; and review, through the `product-analytics` skill.

**What the template adapted from Certifipago:**

| Certifipago                                                                      | The template                                                                                                                          |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Product events and screen intent helpers                                         | none: they are product facts; only `control_pressed` and `screen_viewed` ship                                                         |
| Type tests that assert a call does not compile through a suppression comment     | `@app/tooling/type-errors` asks the compiler, since the LAW "A check is never forced or skipped" forbids the comment                  |
| The PII list copied into the lint rule                                           | the rule reads `PII_KEYS` from `packages/core/src/utils/scrubPII.helper.ts`, its one source                                           |
| A control id required on every interactive block                                 | a step of its own, an optional capability `/init` asks about; until then an app with no list cannot send `control_pressed`, its id type being `never` |

## Consequences

- A funnel query reads one name per fact for the life of the product: a rename is a new event and
  a row in `docs/analytics.md` § Events, never an edit of the old one.
- Adding an event costs three edits in one commit (the name, its shape, its § Events row) and a
  core test run, which the `product-analytics` skill walks.
- `scrubPII` masks by key, so a personal value under a neutral key leaves as it is. The closed
  shape and the lint narrow that gap at the call site; a value a variable carries at run time
  stays review's (`docs/code-standards.md` §21).
- The origin super properties (`surface`, `environment`, `distribution`, `is_internal`) are named
  in the standard and refused as call properties; registering them when each client starts is a
  later change.
- Certifipago keeps its own events and helpers; the template's port, adapters and rules return to
  it through the parity ledger of `docs/INIT_AND_HARNESS_PLAN.md` when the Arquitecto adopts them.
