# Product analytics

> **Governs:** `packages/core/src/ports/analytics`, `packages/core/src/utils/scrubPII.helper.ts`, `packages/core/src/utils/scrubPII.type.ts`, `packages/core/src/utils/scrubPII.constant.ts`, `scripts/analytics-standard.test.mjs`

<!-- region web-next -->
> **Governs:** `apps/web/src/lib/analytics`

<!-- endregion web-next -->

<!-- region mobile-expo -->
> **Governs:** `apps/mobile/src/lib/analytics`

<!-- endregion mobile-expo -->
> **Verified against the code:** 2026-12-23 at `01030b05`

A product event is a fact that leaves the user's device and stays in a third party's store. This
document is the standard every product event of a project made from this template follows: what
an event is, how it is named, which origin it carries, what may never leave, how the rules are
enforced, how much of the free allowance an event may cost, and how to add and query one. The
skill `product-analytics` applies it. Errors and logs are not product events: they go through the
observability port ([observability.md](observability.md)).

The code behind it:

| Piece | Where |
| --- | --- |
| The port, `IAnalyticsPort<TControlId>` | `packages/core/src/ports/analytics/IAnalyticsPort.type.ts` |
| The closed list of events, `ANALYTICS_EVENT` | `packages/core/src/ports/analytics/analyticsEvent.constant.ts` |
| The properties each event carries, `ANALYTICS_EVENT_PROPERTIES` | `packages/core/src/ports/analytics/analyticsProperties.constant.ts` |
| The run-time allowlist, `pickTrackedProperties` | `packages/core/src/ports/analytics/pickTrackedProperties.helper.ts` |

The seam each app imports is `analytics`:

<!-- region web-next -->

- web: `apps/web/src/lib/analytics/index.ts`

<!-- endregion web-next -->

<!-- region mobile-expo -->

- mobile: `apps/mobile/src/lib/analytics/index.ts`

<!-- endregion mobile-expo -->

Both apps bind the port to PostHog, on the one client the observability adapter already uses, so
an event and an error share one session and one identity. An event sent while the app holds no
client (no key, the server, opt-in mode without a grant, an e2e build) is dropped.

## Tiers

| Tier | What it is | Shape | Read by |
| --- | --- | --- | --- |
| 1 — every control | one event, `control_pressed`, for every press or click of an interactive control | exactly two properties: `control_id`, from a closed typed list per app in the form `<screen>.<control>` snake_case, and `screen`, the current route with every id replaced by `:id` | coverage: which controls are used and which never are |
| 2 — milestones | the closed list of named events: activation steps, outcomes, failures | a fixed name and the few properties the event declares | funnels and dashboards |

- Tier 1 never carries a label text, an input value, a name, a phone number or an amount. A text
  field sends no tier 1 event; a toggle sends one when it is pressed.
- A control id is written once, as a member of the `as const` object of the app's control ids in
  a constant file, is read from there beside its control, and is never built at run time
  (`local/no-magic-value` refuses it written in place).
  It names the control in the analytics store and nowhere else: it is never rendered as a test id,
  and no test selects by it (`docs/code-standards.md` § 9 bans test ids).
- Funnels and dashboards read tier 2 only. A press is never promoted into a funnel step: a
  milestone gets its own name.
- **In the template**, the port accepts `control_pressed` only for an app that gives it its closed
  list of control ids; with none, the event does not compile. Wiring tier 1 into every `ui/`
  block is an optional capability of its own, not shipped yet.

## Naming

- An event is snake_case `object_action`: `screen_viewed`, `control_pressed`.
- A property is snake_case. A boolean starts with `is_` or `has_`; a date or time ends in `_date`
  or `_timestamp`.
- Every name is a fixed string in the closed list. A name built from a variable, a template or a
  concatenation does not compile.
- No `category:` prefix, and no rename of an event already sent: a rename splits its history.

The properties of each event are one closed map, `ANALYTICS_EVENT_PROPERTIES`. A property is a
closed set of strings (`values`), an open `string`, `number` or `boolean`, the app's control id
(`controlId`) or a list of objects with their own shape (`items`), required unless marked
`optional`. The type of `track` derives from the map, so a key its event does not declare, a value
outside a closed set and a missing required key do not compile; `pickTrackedProperties` applies
the same map at run time, so a pre-built object or a cast cannot carry a key past the adapter.

## Origin

Every event of every surface is meant to carry four super properties, registered once when the
client starts. A call never sets them, and `local/analytics-property-shape` refuses a call that
tries.

<!-- region e2e-playwright -->

| Property | Values |
| --- | --- |
| `surface` | `app`, `web`, `server` |
| `environment` | `production`, `development`, `e2e` |
| `distribution` | for the app: the store build, `local`, `dev`; for the web and the server: `production`, `preview`, `local` |
| `is_internal` | true when `environment` is not `production`, or `distribution` is not the store or production build |

<!-- endregion e2e-playwright -->

The template does not register them yet. Until a client does, PostHog's `$lib` tells the surfaces
apart: `posthog-react-native` is the app, `web` the web. Internal accounts (the owner's, QA's, a
store reviewer's) are excluded inside PostHog by a cohort of person ids, never by a list of
accounts shipped in a bundle.

## Enforcement

Each rule is enforced at the lowest rung that can decide it.

1. **Types.** The event name is a closed union; the properties are a closed map per event; a
   control id is a closed union per app. Each `does not compile` case is proven by a test that asks
   the compiler about a snippet (`@app/tooling/type-errors`), never by a suppression comment.
2. **Lint, one file.** What a call site shows as literals: `local/no-analytics-pii-property`
   refuses a property key of `PII_KEYS` (read from `packages/core/src/utils/scrubPII.constant.ts`,
   never a copy) or one that ends in `amount`; `local/analytics-property-shape` refuses a key that
   is not snake_case or that is an origin key. A spread, a computed key and a properties object
   passed as a value are not read; the types and `pickTrackedProperties` hold those.
3. **A test over the lists.** `scripts/analytics-standard.test.mjs` fails when an event of the
   closed list has no row in § Events below, or when a section of this document is missing.
4. **Review** for what no rung decides: whether an event is a milestone or a press, whether a
   boolean or a date is named for what it holds, whether a value is personal data under a neutral
   key. `docs/code-standards.md` § 21 lists each with the reason.

A rule is never weakened to let a call pass. A call that breaks one is changed.

## Privacy

- Every event passes `scrubPII` in the adapter, after `pickTrackedProperties`. On the web the
  client's `before_send` hooks then scrub every URL and campaign property
  ([observability.md](observability.md#privacy-defaults)).
- `scrubPII` masks by key, not by value, so a key is never trusted: a personal value is not sent
  under any key. A name, a phone number, an email, a token, free text and a raw amount are never
  properties. An amount, when it matters, travels as a bucket (`amount_range`).
- `screen` is a route with every id replaced by `:id`, never a raw path that holds one.
- DOM autocapture and session replay stay off on both apps (observability.md § Privacy defaults).
- On the web the SDK keeps its ids in local storage, never in a cookie, and stores the ad click ids
  and the query parameters listed in `POSTHOG_PERSONAL_DATA_PARAMS` as `<masked>`. A page that
  reads a personal value from its URL adds that parameter to the list
  ([observability.md](observability.md#consent)).

## Volume

PostHog's free allowance, 1M events a month, is one budget shared by every surface of a project
and by its error channel. A project keeps here the measured events per month and the projection
with every tier on, each with the date it was taken:

| Measure | Value | Taken |
| --- | --- | --- |
| Events in the last 30 days, every surface | — (the template sends none) | — |
| Projected with every tier on | — | — |

- **Threshold:** when the projection passes 80% of the allowance, `control_pressed` is sampled or
  excluded, the lowest-value control ids first. Tier 2 is never sampled and never dropped.
- An event that fires per press, per payment or per screen redoes the projection in the change that
  adds it.

## Events

Every member of `ANALYTICS_EVENT`, with when it fires and what it carries. A project adds its
own rows here, in the commit that adds the event.

| Event | Tier | Fires when | Carries |
| --- | --- | --- | --- |
| `control_pressed` | 1 | a control of the app's closed list is pressed | `control_id`, `screen` |
| `screen_viewed` | 2 | a screen is shown | `screen` |

## Adding an event

1. Decide the tier. A press is tier 1 and needs only its `control_id`; a milestone is tier 2.
2. For tier 2, add the name to `ANALYTICS_EVENT` with a comment saying when it fires and what it
   carries, and its entry to `ANALYTICS_EVENT_PROPERTIES`; write the delta of the core spec.
3. Declare its properties, each named by § Naming and none of them personal data (§ Privacy).
4. Send it through `analytics.track` of the app's seam, never through the SDK at the call site.
5. Add its row to § Events in the same commit; `scripts/analytics-standard.test.mjs` fails
   otherwise.
6. Redo the projection of § Volume when it fires per press, per payment or per screen.
7. Check it arrived, from a development build, with the query of § Queries.

## Queries

Query through PostHog's API with a personal key kept out of the repository, from a script, never
through a connector that agents would then prefer over the documented path. Every query names its
time window: a count without one answers nothing. Filter by surface (`$lib` until the super
properties land) and leave internal traffic out with the project's internal-users filter. In
HogQL, `first` and `last` are reserved words: write `first_seen` and `last_seen`.

The events of the last 30 days by surface:

```sql
SELECT properties.$lib AS lib, event, count() AS events
FROM events
WHERE timestamp > now() - INTERVAL 30 DAY
GROUP BY lib, event
ORDER BY events DESC
```
