# apps/web — living spec

> **Governs:** `apps/web/src`, `apps/web/next.config.ts`

<!-- region sentry -->
> **Governs:** `apps/web/src/lib/observability/createSentryObservability.adapter.ts`, `apps/web/next-sentry.config.ts`, `apps/web/instrumentation.ts`, `apps/web/sentry.client.config.ts`, `apps/web/sentry.server.config.ts`, `apps/web/sentry.edge.config.ts`

<!-- endregion sentry -->

<!-- region supabase -->
> **Governs:** `apps/web/src/lib/supabase`

<!-- endregion supabase -->
> **ID prefix:** `WEB`
> **Derived from:** `docs/architecture/web.md`, `docs/architecture/shared.md`, `docs/code-standards.md`, `AGENTS.md`, `docs/observability.md`, `docs/manifest.md`, `docs/decisions/0001-pluggable-providers.md`, `docs/decisions/0006-data-access-layering.md`

<!-- region cloudflare -->
> **Derived from:** `docs/infrastructure.md`

<!-- endregion cloudflare -->

<!-- region e2e-playwright -->
> **Derived from:** `docs/e2e.md`

<!-- endregion e2e-playwright -->
> **Verified against the code:** 2026-12-23 at `01030b05`

## Purpose

The web app is the Next.js App Router consumer surface. It serves the home route (the cached
items summary server screen and the client items dashboard), the sign-in route and the Turnstile
verify API route, and renders their loading, empty and error states. It owns the edge guarantees
wired in its own code: the origin-lock middleware, the security and image cache headers, the
PostHog observability default with its PII scrubbing, PostHog's consent mode and the consent API, the single query-error capture path, the query API of its own
types over TanStack Query behind its lib/query, the store factory over zustand behind its
lib/store, the router over next/navigation behind its lib/routing, the cache policy over
next/cache behind its lib/cache, and the translator its blocks read their copy through, over
next-intl behind its lib/i18n. It leaves the domain
types, ports, `scrubPII` and `sanitizeQueryKey` to packages/core, the origin guard and Turnstile
verdicts to packages/cloudflare, the Supabase clients and auth gateway to packages/supabase, the
translation catalogs to packages/i18n, and the theme values to packages/tokens.

<!-- region sentry -->

The optional Sentry part of the web app, the error-monitoring provider of the `sentry`
capability beside the PostHog default, sits in this region and in the one that closes the
requirements: the adapter of the observability port, the Sentry runtime configs, the
instrumentation hook that loads two of them, and the file that wraps the Next config (WEB-81
to WEB-84). The `sentry` prune drops these regions and the one of the header, which names the
files the part governs, and the `web-next` prune removes the whole spec.

<!-- endregion sentry -->

## Requirements

<!-- region e2e-playwright -->

### Requirement: WEB-01 — The home route composes the summary and the dashboard

The web app SHALL render, at the root route, the client items dashboard screen alone, handing it
the items summary inside a Suspense boundary as its `summary` part; the route starts the summary's
load on the server and the part reads that promise with `use()` (WEB-93).

**Evidence:** `apps/web/src/app/page.tsx:9-17`, `apps/web/src/screens/ItemsDashboard/ItemsDashboard.screen.tsx:35`, `apps/web/src/screens/ItemsDashboard/components/ItemsSummary/ItemsSummary.component.tsx:21-23`

#### Scenario: the dashboard parts render

- **GIVEN** the items service resolves the sample items
- **WHEN** the items dashboard screen renders
- **THEN** it shows the welcome text and title, the main navigation landmark and the View all items button
- **Test:** `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "renders the dashboard header"
- **Test:** `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "renders the nav bar"
- **Test:** `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "renders the view all button"

#### Scenario: the served home page shows a glass surface

- **GIVEN** the built app served by the production server
- **WHEN** a browser opens the root route
- **THEN** at least one glass card is visible and its computed style matches the locked glass recipe
- **Test:** `e2e/glass.e2e.ts` › "glass-card computed style matches the locked recipe"

#### Scenario: the summary streams behind its boundary

- **GIVEN** the summary data is not cached yet
- **WHEN** the root route renders
- **THEN** the dashboard renders while the summary part waits inside its Suspense boundary
- **Test:** Not covered — no test holds the summary's promise pending while the route renders.

<!-- endregion e2e-playwright -->

### Requirement: WEB-02 — The items summary shows four counts

The web app SHALL load, on the server, the total, active, draft and archived item counts computed
from the items service, and SHALL render them in a summary card labelled with the `items.summary`
translation keys.

**Evidence:** `apps/web/src/services/Items/itemsSummary.service.ts:24-30`, `apps/web/src/services/Items/ItemsSummary.adapter.ts:10-18`, `apps/web/src/screens/ItemsDashboard/components/ItemsSummary/ItemsSummary.component.tsx:21-78`

#### Scenario: the counts follow the item statuses

- **GIVEN** the items service returns one active, one archived and one draft item
- **WHEN** the summary service runs
- **THEN** it returns a total of 3 and a count of 1 for each status
- **Test:** `apps/web/src/services/Items/__tests__/itemsSummary.service.test.ts` › "returns summary counts that reflect the mocked item list"

#### Scenario: the home route starts the summary's load

- **GIVEN** the summary service of the Items domain
- **WHEN** the home route renders
- **THEN** it hands the summary part the promise that service returns
- **Test:** `apps/web/src/app/__tests__/page.test.tsx` › "the home route hands the summary part the load of the summary service"

#### Scenario: the card renders the counts

- **GIVEN** a promise of a summary view model
- **WHEN** the summary part renders under Suspense and the promise resolves
- **THEN** the card shows each of the four counts
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemsSummary/__tests__/ItemsSummary.component.test.tsx` › "renders each count of the summary it streams in"

### Requirement: WEB-03 — The items summary is cached across requests

The web app SHALL cache the items summary result across requests with the `minutes` cache-life
profile under the `items-summary` cache tag, which `getItemsSummary` sets once per run through
`applyCachePolicy` of `src/lib/cache/` (WEB-74).

**Evidence:** `apps/web/src/services/Items/itemsSummary.service.ts:1`, `apps/web/src/services/Items/itemsSummary.service.ts:26`, `apps/web/src/services/Items/itemsSummary.constant.ts:7`, `apps/web/src/services/Items/itemsSummary.constant.ts:11`, `apps/web/next.config.ts:48`

#### Scenario: a second request reuses the cached summary

- **GIVEN** a request has computed the items summary
- **WHEN** another request renders the summary within the cache-life profile
- **THEN** the cached result is served until it expires or its tag is revalidated
- **Test:** Not covered — no test runs Next's cache; the service test mocks `@/lib/cache`, and
  `next build` prerenders the home route, which runs `applyCachePolicy` inside the cached
  function.

#### Scenario: the service sets its policy

- **GIVEN** `@/lib/cache` with `applyCachePolicy` replaced by a spy
- **WHEN** the items summary is computed
- **THEN** the policy it receives, once, is the `minutes` profile and the `items-summary` tag
- **Test:** `apps/web/src/services/Items/__tests__/itemsSummary.service.test.ts` › "sets the minutes life profile and the items-summary tag once"

### Requirement: WEB-04 — The dashboard shows placeholders while items load

The web app SHALL, while the items query is loading, render the items list card's own skeleton
rows, with the status role, in place of its list, and the project's skeleton, with the status role,
in place of the stats card's counts, each through `AsyncBoundary` (WEB-94).

**Evidence:** `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component.tsx:64-104`, `apps/web/src/screens/ItemsDashboard/components/StatsCard/StatsCard.component.tsx:38-67`, `apps/web/src/components/ui/AsyncBoundary/AsyncBoundary.component.tsx:22-27`, `apps/web/src/components/ui/LoadingSkeleton/LoadingSkeleton.component.tsx:17-26`

#### Scenario: the list shows skeletons

- **GIVEN** the items service has not resolved
- **WHEN** the dashboard renders
- **THEN** at least one element with the status role is shown, and the hook's list and counts states are `loading`
- **Test:** `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "shows loading skeletons while fetching"
- **Test:** `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "is in loading state initially"

#### Scenario: the stats card shows the project's skeleton

- **GIVEN** the stats card in the `loading` state
- **WHEN** it renders
- **THEN** it shows its overview label and the project's skeleton, and no count
- **Test:** `apps/web/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "shows the project's skeleton in place of its counts while loading"

### Requirement: WEB-05 — The dashboard lists the loaded items with their counts

The web app SHALL, once the items load, render one item card per item, the result count in the
list header, the total item count and the count of items whose status is active.

**Evidence:** `apps/web/src/screens/ItemsDashboard/hooks/useItems.hook.ts:52-58`, `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component.tsx:42-53`, `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component.tsx:101-103`

#### Scenario: the item cards appear

- **GIVEN** the items service resolves the sample items
- **WHEN** the dashboard finishes loading
- **THEN** the item titles are shown
- **Test:** `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "renders item list after loading"

#### Scenario: the counts are derived from the items

- **GIVEN** the items service resolves fixtures of which one is active
- **WHEN** the dashboard hook settles
- **THEN** it exposes one view model per item, a total equal to the item count and an active count of 1
- **Test:** `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "exposes adapted view models and derived counts on success"

#### Scenario: the cards show the counts

- **GIVEN** loaded counts
- **WHEN** the stats card and the list header render
- **THEN** the stats card shows the total and the list header shows the result count
- **Test:** `apps/web/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "renders stats when not loading"
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "renders the list title and item count"

### Requirement: WEB-06 — The dashboard shows an empty state for no items

The web app SHALL render the empty state with the `items.dashboard.listEmpty` message when the
loaded item list is empty.

**Evidence:** `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component.tsx:64-68`

#### Scenario: the service returns no items

- **GIVEN** the items service resolves an empty list
- **WHEN** the dashboard finishes loading
- **THEN** the empty-list message is shown
- **Test:** `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "shows empty-state message when items query returns an empty array"
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "renders empty state when items list is empty"

### Requirement: WEB-07 — A failed items load shows the error state

The web app SHALL, when the items query fails, render the project's error state with its generic
copy in the items list, in place of the items and the empty state, with a Try again button that
runs the items query again, show no result count in the list header, show on the stats card its
own `items.dashboard.statsUnavailable` line in place of its counts (no total, no active count,
neither of their labels, and no second error state), and queue no toast.

**Evidence:** `apps/web/src/components/ui/AsyncBoundary/AsyncBoundary.component.tsx:58-68`, `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component.tsx:42-53`, `apps/web/src/screens/ItemsDashboard/components/StatsCard/StatsCard.component.tsx:38-50`, `apps/web/src/screens/ItemsDashboard/hooks/useItems.hook.ts:60-73`, `apps/web/src/lib/query/useAppQuery.hook.ts:25-77`

#### Scenario: the items service rejects

- **GIVEN** the items service rejects
- **WHEN** the dashboard settles
- **THEN** the list shows the error state alert with its generic title, no empty-list message, and the toast store holds no toast
- **Test:** `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "shows the error state and queues no toast when the items query fails"

#### Scenario: the list header shows no count

- **GIVEN** the items list card in the `error` state
- **WHEN** it renders
- **THEN** it shows the error state alert with its generic title, and no result count
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the error state and no result count when the items failed to load"

#### Scenario: the dashboard's stats card shows no total

- **GIVEN** the items service rejects
- **WHEN** the dashboard settles
- **THEN** the stats card shows its overview label, and no total, no "total items" label and no active count
- **Test:** `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "shows no total on the stats card when the items query fails"

#### Scenario: the stats card shows its own line

- **GIVEN** the stats card in the `error` state
- **WHEN** it renders
- **THEN** it shows its overview label, its live chip and its unavailable line, and no total, no "total items" label, no active count, no "updated" label and no alert
- **Test:** `apps/web/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "shows no total and no active count when the items failed to load"

#### Scenario: Try again after a failure

- **GIVEN** the dashboard showing the error state, and an items service that now resolves
- **WHEN** Try again is pressed
- **THEN** the items service is called again and the items are listed
- **Test:** `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "loads the items again when Try again is pressed after a failure"

#### Scenario: the hook reports the failure

- **GIVEN** the items service rejects
- **WHEN** the dashboard hook settles
- **THEN** its list and counts states are `error` with an empty item list, and the list state's retry calls the items service again
- **Test:** `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "reports the failure and runs the query again on retry"

### Requirement: WEB-08 — The dashboard search re-queries the items

The web app SHALL re-run the items query with the typed search text and the item limit, 50 by
default, under the query key `itemsQueryKeys.list({ search, limit })` of the Items domain,
which holds both, so two limits never share a cache entry.

**Evidence:** `apps/web/src/screens/ItemsDashboard/hooks/useItems.hook.ts:46-50`, `apps/web/src/services/Items/items.constant.ts:153-157`, `apps/web/src/services/Items/itemsSource.helper.ts:55-65`

#### Scenario: a search term is typed

- **GIVEN** the dashboard hook loaded with a limit of 10
- **WHEN** the search text changes to a term
- **THEN** the items service is called with that term and the limit
- **Test:** `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "forwards search and limit to the service when search changes"

#### Scenario: two limits

- **GIVEN** two dashboard hooks under one query client, with limits of 1 and 2
- **WHEN** both settle
- **THEN** each lists the items its own limit fetched, the items service is called once per limit, and the client holds one items list query per limit, keyed by `itemsQueryKeys.list({ search, limit })`
- **Test:** `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "keeps one cache entry per limit, each with its own items"

#### Scenario: the search box is labelled

- **GIVEN** the items list card
- **WHEN** it renders
- **THEN** it shows a search box named by the `items.dashboard.searchLabel` message
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "renders the search bar"

#### Scenario: the sample source filters the items

- **GIVEN** the in-memory sample items source
- **WHEN** it is asked for a search term and a limit
- **THEN** it answers the items whose title, description or category contains the term, ignoring case, up to the limit
- **Test:** `apps/web/src/services/Items/__tests__/itemsSource.helper.test.ts` › "answers the items whose title, description or category holds the search, up to the limit"

### Requirement: WEB-09 — Each item card shows the item and its author

The web app SHALL render each item with its title, description, category, author name, age and
status label, beside an avatar holding the author's initials, at most two, or a question mark when
the item has no author. The age and the status label SHALL be the `items.age` message of the
item's age unit and the `items.status` message of its status, in the active language; the items
adapter SHALL describe the age as a unit and a count: just now under one minute, then whole
minutes, hours or days.

**Evidence:** `apps/web/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx:13-49`, `apps/web/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx:38-41`, `apps/web/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx:44`, `apps/web/src/services/Items/Items.adapter.ts:21-27`, `apps/web/src/services/Items/Items.adapter.ts:31-49`, `apps/web/src/services/Items/Items.adapter.ts:55-69`, `apps/web/src/services/Items/items.type.ts:26-31`

#### Scenario: the card content

- **GIVEN** an item view model
- **WHEN** its card renders
- **THEN** the title, description, category and age are shown
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemCard/__tests__/ItemCard.component.test.tsx` › "renders the title, description, category and time"

#### Scenario: the card in another language

- **GIVEN** an active item two hours old, under the Spanish locale
- **WHEN** its card renders
- **THEN** its age and status read the Spanish `items.age.hours` and `items.status.active` messages
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemCard/__tests__/ItemCard.component.test.tsx` › "shows the status and the age in the active language"

#### Scenario: the age of an item

- **GIVEN** items created under a minute, forty minutes, five hours and three days ago
- **WHEN** they are adapted
- **THEN** their ages are just now with a count of zero, 40 minutes, 5 hours and 3 days, each as a unit and a count
- **Test:** `apps/web/src/services/Items/__tests__/Items.adapter.test.ts` › "describes the age as a unit and a count"

#### Scenario: the initials of a named author

- **GIVEN** an item whose author name has two words
- **WHEN** it is adapted for display
- **THEN** its initials are the first letter of each word
- **Test:** `apps/web/src/services/Items/__tests__/Items.adapter.test.ts` › "builds initials from a two-word author name"

#### Scenario: an item with no author

- **GIVEN** an item with no author name
- **WHEN** it is adapted and rendered
- **THEN** the initials are a question mark and no author name is shown
- **Test:** `apps/web/src/services/Items/__tests__/Items.adapter.test.ts` › "falls back to "?" initials when author_name is null"
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemCard/__tests__/ItemCard.component.test.tsx` › "omits the author label when empty"

### Requirement: WEB-10 — The dashboard navigation marks the active tab

The web app SHALL render the dashboard's bottom navigation as a landmark labelled by the
`items.dashboard.nav.ariaLabel` message, with home, items, search and settings tabs, marking the
active tab as selected, home by default.

**Evidence:** `apps/web/src/screens/ItemsDashboard/components/DashboardNav/DashboardNav.component.tsx:19-68`, `apps/web/src/screens/ItemsDashboard/hooks/useItems.constant.ts:10`, `apps/web/src/screens/ItemsDashboard/hooks/useItems.hook.ts:38`

#### Scenario: the navigation renders its tabs

- **GIVEN** the dashboard navigation with home active
- **WHEN** it renders
- **THEN** the four tab labels are shown and the home tab has `aria-selected` set to true
- **Test:** `apps/web/src/screens/ItemsDashboard/components/DashboardNav/__tests__/DashboardNav.component.test.tsx` › "renders all nav items"
- **Test:** `apps/web/src/screens/ItemsDashboard/components/DashboardNav/__tests__/DashboardNav.component.test.tsx` › "marks the active item as selected"
- **Test:** `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "renders the nav bar"

#### Scenario: a tab is pressed

- **GIVEN** the dashboard with home active
- **WHEN** another tab is pressed
- **THEN** that tab becomes the selected one and the route does not change
- **Test:** Not covered — no test presses a tab on the dashboard screen.

### Requirement: WEB-11 — The login route renders the auth template

The web app SHALL render, at the login route, the login screen on the auth template: the theme
and language controls, the logo and app name, the `auth.login` title and subtitle, labelled email
and password fields, a submit button and a Google sign-in button.

**Evidence:** `apps/web/src/app/login/page.tsx:3`, `apps/web/src/templates/AuthTemplate/AuthTemplate.component.tsx:40-106`, `apps/web/src/components/ui/AuthCard/AuthCard.component.tsx:28-38`, `apps/web/src/screens/Login/Login.screen.tsx:22-69`

#### Scenario: the login screen renders

- **GIVEN** the login screen with its messages
- **WHEN** it renders
- **THEN** the app name, the title and the labelled email and password fields are shown
- **Test:** `apps/web/src/screens/Login/__tests__/Login.screen.test.tsx` › "renders the brand name, title, and field labels"

#### Scenario: the shell controls render

- **GIVEN** the login screen
- **WHEN** it renders
- **THEN** a theme switch and a language button are shown
- **Test:** `apps/web/src/screens/Login/__tests__/Login.screen.test.tsx` › "mounts the theme and language controls"

### Requirement: WEB-12 — The login form validates its fields before submitting

The web app SHALL reject a login submit whose email does not match the email pattern or whose
password is shorter than 8 characters, and show the `auth.login.errors.email` or
`auth.login.errors.password` message on the offending field. The sign-in template SHALL submit its
form in place, the browser never reloading the page, and hand the screen's hook a submit that
carries no DOM event.

**Evidence:** `apps/web/src/screens/Login/Login.constant.ts:6-21`, `apps/web/src/screens/Login/hooks/useLoginForm.hook.ts:18-32`, `apps/web/src/screens/Login/hooks/useLoginForm.hook.ts:60-65`, `apps/web/src/templates/AuthTemplate/useAuthTemplate.hook.ts:13-23`

#### Scenario: empty fields are submitted

- **GIVEN** the login screen with empty fields
- **WHEN** the submit button is pressed
- **THEN** both field error messages are shown
- **Test:** `apps/web/src/screens/Login/__tests__/Login.screen.test.tsx` › "surfaces validation errors when submitting empty fields"

#### Scenario: the form hook rejects an invalid submit

- **GIVEN** the form hook with empty values
- **WHEN** the form is submitted
- **THEN** both error keys are set and the form is not submitting
- **Test:** `apps/web/src/screens/Login/hooks/__tests__/useLoginForm.hook.test.ts` › "reports field error keys for an invalid submit"

#### Scenario: the sign-in form submits in place

- **GIVEN** the sign-in template's form hook
- **WHEN** the form is submitted
- **THEN** the default submit is prevented and the template's submit is called once
- **Test:** `apps/web/src/templates/AuthTemplate/__tests__/useAuthTemplate.hook.test.ts` › "prevents the page reload and calls the submit"

<!-- region supabase -->

### Requirement: WEB-13 — A valid login submit signs in through the auth gateway

The web app SHALL, on a login submit that passes validation, clear the field errors and send the
email and password to the auth gateway's `signIn`, through the auth service, showing the
submitting state while the request runs; when it resolves it SHALL replace the route with `/`,
and when it rejects it SHALL queue an error toast with the message resolved from the error's
`messageKey`, the message of the failure the gateway names (WEB-46) or else the generic one, set
no field error and leave the route unchanged. The sign-in result the screen keeps holds the user
id and not the access token.

**Evidence:** `apps/web/src/screens/Login/hooks/useLoginForm.hook.ts:50`, `apps/web/src/screens/Login/hooks/useLoginForm.hook.ts:64`, `apps/web/src/screens/Login/hooks/useSignIn.hook.ts:28-47`, `apps/web/src/services/Auth/auth.service.ts:15-18`, `apps/web/src/services/Auth/Auth.adapter.ts:11`, `apps/web/src/screens/Login/Login.constant.ts:24`, `apps/web/src/lib/query/useAppMutation.hook.ts:57-66`, `apps/web/src/lib/auth/authGateway.adapter.ts:12-23`

#### Scenario: the gateway accepts the credentials

- **GIVEN** the login screen and a gateway that resolves a session
- **WHEN** a valid email and password are submitted
- **THEN** the gateway's `signIn` receives them once and the route is replaced with `/`
- **Test:** `apps/web/src/screens/Login/__tests__/Login.screen.test.tsx` › "signs in through the auth gateway and replaces the route with the home page"

#### Scenario: the sign-in is running

- **GIVEN** the login screen and a gateway that has not answered
- **WHEN** a valid email and password are submitted
- **THEN** the submit button is disabled and shows the submitting label
- **Test:** `apps/web/src/screens/Login/__tests__/Login.screen.test.tsx` › "disables the submit button while the sign-in runs"

#### Scenario: the gateway rejects the credentials

- **GIVEN** the login screen and a gateway that rejects with an error it does not name
- **WHEN** a valid email and password are submitted
- **THEN** an error toast with the generic message is queued, no field error is shown, and the route is not replaced
- **Test:** `apps/web/src/screens/Login/__tests__/Login.screen.test.tsx` › "queues the error toast and sets no field error when the sign-in fails"

#### Scenario: the gateway names the failure

- **GIVEN** the login screen and a gateway that rejects with the invalid-credentials failure
- **WHEN** a valid email and password are submitted
- **THEN** the error toast shows the `auth.error.invalidCredentials` message, not the generic one
- **Test:** `apps/web/src/screens/Login/__tests__/Login.screen.test.tsx` › "shows the message of the failure the gateway names"

#### Scenario: the form hook hands the values to the sign-in

- **GIVEN** the form hook holding a valid email and an 8-character password
- **WHEN** the form is submitted
- **THEN** the errors are empty and the gateway receives the values
- **Test:** `apps/web/src/screens/Login/hooks/__tests__/useLoginForm.hook.test.ts` › "sends the values to the sign-in on a valid submit and clears errors"

#### Scenario: the service maps a rejection

- **GIVEN** a gateway whose `signIn` rejects with a plain error, or resolves a session
- **WHEN** the auth service signs in
- **THEN** it rejects with an `AppError` carrying a message key, or resolves that session
- **Test:** `apps/web/src/services/Auth/__tests__/auth.service.test.ts` › "rejects with an AppError carrying a message key when the gateway rejects"
- **Test:** `apps/web/src/services/Auth/__tests__/auth.service.test.ts` › "resolves the session the gateway returns"

#### Scenario: the service keeps a named failure

- **GIVEN** a gateway whose `signIn` rejects with an `AppError` naming a failure
- **WHEN** the auth service signs in
- **THEN** it rejects with that same error
- **Test:** `apps/web/src/services/Auth/__tests__/auth.service.test.ts` › "keeps the failure the gateway names"

#### Scenario: the adapter drops the token

- **GIVEN** a session holding an access token
- **WHEN** it is adapted for the screen
- **THEN** the result holds the user id and no access token
- **Test:** `apps/web/src/services/Auth/__tests__/Auth.adapter.test.ts` › "keeps the user id and drops the access token"

<!-- endregion supabase -->

<!-- region i18n -->

### Requirement: WEB-14 — Server-rendered translations follow the locale cookie

The web app SHALL resolve the locale of server-rendered translations from the `NEXT_LOCALE`
cookie, else the routing locale, falling back to the default language for a missing or unsupported
value, and load that locale's catalog with the UTC time zone.

**Evidence:** `apps/web/src/lib/i18n/requestConfig.helper.ts:15-28`, `apps/web/src/lib/i18n/request.config.ts:7`, `apps/web/src/lib/i18n/locale.helper.ts:15-22`, `apps/web/next.config.ts:16-18`

#### Scenario: no cookie is set

- **GIVEN** no `NEXT_LOCALE` cookie and no routing locale
- **WHEN** the request config resolves
- **THEN** the locale is the default language with its catalog and the UTC time zone
- **Test:** `apps/web/src/lib/i18n/__tests__/request.config.test.ts` › "falls back to the default language when no cookie is set"

#### Scenario: the cookie names a supported language

- **GIVEN** a `NEXT_LOCALE` cookie set to the Spanish language code
- **WHEN** the request config resolves
- **THEN** the locale and the catalog are the Spanish ones
- **Test:** `apps/web/src/lib/i18n/__tests__/request.config.test.ts` › "resolves the locale from the NEXT_LOCALE cookie"

#### Scenario: the cookie names an unsupported language

- **GIVEN** a `NEXT_LOCALE` cookie set to a language the app does not support
- **WHEN** the request config resolves
- **THEN** the locale is the default language
- **Test:** `apps/web/src/lib/i18n/__tests__/request.config.test.ts` › "ignores an unsupported cookie value"

### Requirement: WEB-15 — Client components render in the active language

The web app SHALL render every client component with the locale and the catalog the request
config resolves (WEB-14), which a server component reads inside a `<Suspense>` of the root layout
and hands to the client providers, and SHALL keep the html element's language attribute equal to
that locale: the static document shell writes the default language, a pre-paint script replaces
it with the supported language the `NEXT_LOCALE` cookie names, and the providers set it whenever
their locale changes.

**Evidence:** `apps/web/src/app/layout.tsx:67-96`, `apps/web/src/app/layout.tsx:73`, `apps/web/src/app/layout.tsx:84-86`, `apps/web/src/app/layout.tsx:90-92`, `apps/web/src/app/LocaleProviders.tsx:12-25`, `apps/web/src/app/providers.tsx:38`, `apps/web/src/app/providers.tsx:43`, `apps/web/src/lib/i18n/noFlashLocale.constant.ts:12-17`, `apps/web/src/lib/i18n/useDocumentLanguage.hook.ts:12-18`, `apps/web/src/lib/i18n/locale.helper.ts:15-28`

#### Scenario: the providers receive a locale

- **GIVEN** the client providers given the Spanish locale and its catalog
- **WHEN** a client component renders inside them
- **THEN** it shows the Spanish messages and the Spanish locale, and the document language is Spanish
- **Test:** `apps/web/src/app/__tests__/providers.test.tsx` › "renders client components in the locale it is given and sets the document language"

#### Scenario: the request names the locale

- **GIVEN** a request whose locale resolves to Spanish
- **WHEN** the locale providers render a client component
- **THEN** the component shows the Spanish messages and the Spanish locale
- **Test:** `apps/web/src/app/__tests__/LocaleProviders.test.tsx` › "hands the request's locale and messages to the client providers"

#### Scenario: the static shell

- **GIVEN** the root layout
- **WHEN** it renders its document
- **THEN** the html element holds the default language and the head holds the locale script
- **Test:** `apps/web/src/app/__tests__/layout.test.tsx` › "writes the default language and the locale script in the static shell"

#### Scenario: the pre-paint script

- **GIVEN** a `NEXT_LOCALE` cookie naming a supported language, an unsupported one, or none
- **WHEN** the locale script runs
- **THEN** the document language is the supported one, or stays the default
- **Test:** `apps/web/src/lib/i18n/__tests__/noFlashLocale.constant.test.ts` › "sets the document language from a supported locale cookie"
- **Test:** `apps/web/src/lib/i18n/__tests__/noFlashLocale.constant.test.ts` › "keeps the default language for a missing or unsupported cookie"

#### Scenario: the locale cookie is read

- **GIVEN** a cookie string, or a value, naming a supported language, an unsupported one, or none
- **WHEN** it is reduced to a supported language
- **THEN** a supported value is kept and anything else is the default language
- **Test:** `apps/web/src/lib/i18n/__tests__/locale.helper.test.ts` › "keeps a supported language and turns anything else into the default"
- **Test:** `apps/web/src/lib/i18n/__tests__/locale.helper.test.ts` › "reads the supported language of the locale cookie"

#### Scenario: the document language follows the locale

- **GIVEN** the document language hook given a locale
- **WHEN** it renders, and renders again with another locale
- **THEN** the document language is each locale in turn
- **Test:** `apps/web/src/lib/i18n/__tests__/useDocumentLanguage.hook.test.ts` › "sets the document language to the locale and follows it"

### Requirement: WEB-16 — The language button cycles the locale cookie

The web app SHALL, when the language button is pressed, write the supported language that follows
the active locale to the `NEXT_LOCALE` cookie for one year on the root path with SameSite Lax, and
refresh the router, so the server renders the next language and every client component receives
it; the button shows the active locale.

**Evidence:** `apps/web/src/components/ui/LanguageSwitcher/useLanguageSwitcher.hook.ts:19-28`, `apps/web/src/components/ui/LanguageSwitcher/useLanguageSwitcher.hook.ts:34-49`, `apps/web/src/lib/i18n/i18n.constant.ts:3`, `apps/web/src/lib/i18n/i18n.constant.ts:11`, `apps/web/src/components/ui/LanguageSwitcher/LanguageSwitcher.component.tsx:20`, `apps/web/src/components/ui/LanguageSwitcher/LanguageSwitcher.component.tsx:26`

#### Scenario: from the first language to the next

- **GIVEN** the active locale is English
- **WHEN** the language is cycled
- **THEN** the cookie holds the Spanish code and the router refreshes once
- **Test:** `apps/web/src/components/ui/LanguageSwitcher/__tests__/useLanguageSwitcher.hook.test.ts` › "cycling from en advances to es and writes the cookie"

#### Scenario: the cycle wraps around

- **GIVEN** the active locale is Spanish
- **WHEN** the language is cycled
- **THEN** the cookie holds the English code
- **Test:** `apps/web/src/components/ui/LanguageSwitcher/__tests__/useLanguageSwitcher.hook.test.ts` › "cycling wraps from es back to en"

#### Scenario: the button label

- **GIVEN** the active locale is English
- **WHEN** the language button renders
- **THEN** its text is the English code
- **Test:** `apps/web/src/components/ui/LanguageSwitcher/__tests__/LanguageSwitcher.component.test.tsx` › "renders the active locale label"

#### Scenario: a switch reaches the client components and comes back

- **GIVEN** the client providers in English, a refresh that runs the request config on the cookie and hands its result to the providers
- **WHEN** the language button is pressed twice
- **THEN** the client components show the Spanish messages and code after the first press, and the English ones again after the second
- **Test:** `apps/web/src/app/__tests__/providers.test.tsx` › "switches the client components to the next language and back"

<!-- endregion i18n -->

### Requirement: WEB-17 — The theme is resolved before first paint

The web app SHALL set the html `data-theme` attribute before first paint from the `NEXT_THEME`
cookie when it holds light or dark, else from the `prefers-color-scheme` media query, and adopt
that painted value into the theme store on mount.

**Evidence:** `apps/web/src/lib/theme/noFlashTheme.constant.ts:17-24`, `apps/web/src/app/layout.tsx:81-83`, `apps/web/src/providers/ThemeProvider/useThemeBootstrap.hook.ts:14-25`

#### Scenario: the head script paints the theme

- **GIVEN** a visitor with a `NEXT_THEME` cookie, or none
- **WHEN** the document head runs before first paint
- **THEN** the html element carries the cookie's theme, else the theme the colour-scheme preference names
- **Test:** Not covered — no test executes the head script; the glass e2e run only depends on it indirectly through a pinned dark colour scheme.

#### Scenario: the provider adopts the painted theme

- **GIVEN** the html element painted with the light theme
- **WHEN** the theme provider mounts
- **THEN** the theme store holds the light theme
- **Test:** `apps/web/src/providers/ThemeProvider/__tests__/ThemeProvider.provider.test.tsx` › "adopts the painted theme attribute into the store on mount"
- **Test:** `apps/web/src/providers/ThemeProvider/__tests__/useThemeBootstrap.hook.test.ts` › "adopts the theme already painted on the document element"

#### Scenario: an unknown painted value

- **GIVEN** the html element painted with a value that is not a theme
- **WHEN** the theme bootstrap runs
- **THEN** the theme store keeps its value
- **Test:** `apps/web/src/providers/ThemeProvider/__tests__/useThemeBootstrap.hook.test.ts` › "leaves the store untouched when the painted value is not a theme"

### Requirement: WEB-18 — Changing the theme repaints and persists it

The web app SHALL, when the theme changes, set the html `data-theme` attribute, write the
`NEXT_THEME` cookie for one year on the root path with SameSite Lax and update the theme store,
without a reload; the theme switch is on for the light theme.

**Evidence:** `apps/web/src/providers/ThemeProvider/useThemeController.hook.ts:29-40`, `apps/web/src/lib/theme/theme.constant.ts:5-8`, `apps/web/src/components/ui/ThemeToggle/useThemeToggle.hook.ts:15-22`

#### Scenario: the light theme is chosen

- **GIVEN** the dark theme is active
- **WHEN** the theme is set to light
- **THEN** the html element carries the light theme, the store holds it and the cookie names it
- **Test:** `apps/web/src/providers/ThemeProvider/__tests__/useThemeController.hook.test.ts` › "setTheme flips the data-theme attribute on the document element"
- **Test:** `apps/web/src/providers/ThemeProvider/__tests__/useThemeController.hook.test.ts` › "setTheme persists the choice to the NEXT_THEME cookie"

#### Scenario: the theme switch is flipped on

- **GIVEN** the dark theme is active
- **WHEN** the theme switch is turned on
- **THEN** the light theme is set, and the switch then reads as on
- **Test:** `apps/web/src/components/ui/ThemeToggle/__tests__/useThemeToggle.hook.test.ts` › "onValueChange(true) sets the light theme"
- **Test:** `apps/web/src/components/ui/ThemeToggle/__tests__/ThemeToggle.component.test.tsx` › "renders the switch as on when the theme is light"

### Requirement: WEB-19 — The auth provider tracks the session from the gateway

The web app SHALL set the auth status to loading on mount, then to authenticated or
unauthenticated from the auth gateway's current session and from every auth state change, and
unsubscribe from those changes on unmount.

**Evidence:** `apps/web/src/providers/AuthProvider/useAuthBootstrap.hook.ts:9-46`, `apps/web/src/app/providers.tsx:43`

#### Scenario: the gateway holds a session

- **GIVEN** a gateway whose current session exists
- **WHEN** the auth bootstrap runs
- **THEN** the store holds that session with the authenticated status
- **Test:** `apps/web/src/providers/AuthProvider/__tests__/useAuthBootstrap.hook.test.ts` › "sets status to authenticated after getSession resolves with a session"

#### Scenario: the gateway holds no session

- **GIVEN** a gateway whose current session is empty
- **WHEN** the auth bootstrap runs
- **THEN** the status is unauthenticated
- **Test:** `apps/web/src/providers/AuthProvider/__tests__/useAuthBootstrap.hook.test.ts` › "sets status to unauthenticated when getSession resolves with null"

#### Scenario: the subscription lifecycle

- **GIVEN** the auth provider mounted with a gateway
- **WHEN** it mounts and later unmounts
- **THEN** it subscribes to auth state changes once and unsubscribes once
- **Test:** `apps/web/src/providers/AuthProvider/__tests__/useAuthBootstrap.hook.test.ts` › "subscribes to auth state changes"
- **Test:** `apps/web/src/providers/AuthProvider/__tests__/useAuthBootstrap.hook.test.ts` › "calls unsubscribe on unmount"

<!-- region supabase -->

### Requirement: WEB-20 — The auth gateway is a no-op without Supabase settings

The web app SHALL serve, from the Supabase part of its auth gateway (WEB-86), the no-op gateway
during server rendering and in a browser where `NEXT_PUBLIC_SUPABASE_URL` or
`NEXT_PUBLIC_SUPABASE_ANON_KEY` is unset, so the session resolves to none and a sign-in rejects
with the not-configured failure (WEB-46), whose cause names both settings; otherwise one Supabase
auth gateway per browser, whose sign-in names its failures (WEB-46).


**Evidence:** `apps/web/src/lib/supabase/authGateway.adapter.ts:69-102`, `apps/web/src/lib/auth/authGateway.adapter.ts:12-23`, `apps/web/src/app/AuthProviders.tsx:17`

#### Scenario: the Supabase settings are missing

- **GIVEN** a browser with no Supabase URL or anon key
- **WHEN** the gateway is requested
- **THEN** its session resolves to none, its sign-in rejects, and no Supabase gateway is created
- **Test:** `apps/web/src/lib/supabase/__tests__/authGateway.adapter.test.ts` › "returns a no-op gateway without the Supabase settings"

#### Scenario: the rejection names the missing settings

- **GIVEN** a browser with no Supabase URL or anon key
- **WHEN** a sign-in is attempted through the gateway
- **THEN** the cause of its rejection names `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Test:** `apps/web/src/lib/supabase/__tests__/authGateway.adapter.test.ts` › "names the Supabase settings in the cause of a sign-in without them"

#### Scenario: the Supabase settings are present

- **GIVEN** a browser with both public Supabase settings
- **WHEN** the gateway is requested twice
- **THEN** one Supabase auth gateway is created, and the same gateway over it is returned both times
- **Test:** `apps/web/src/lib/supabase/__tests__/authGateway.adapter.test.ts` › "creates one Supabase auth gateway per browser with the settings"

#### Scenario: the page is rendered on the server

- **GIVEN** server rendering
- **WHEN** the providers mount
- **THEN** the auth provider receives the no-op gateway
- **Test:** Not covered — happy-dom always defines `window`, so no test renders the server branch.

### Requirement: WEB-21 — The browser Supabase client is created once from the public settings

The web app SHALL create the browser Supabase client on first use from `NEXT_PUBLIC_SUPABASE_URL`
and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, return that same client afterwards, and throw an error naming
both variables when either is missing.

**Evidence:** `apps/web/src/lib/supabase/client.adapter.ts:25-38`, `apps/web/src/lib/supabase/client.constant.ts:2-3`

#### Scenario: the settings are present

- **GIVEN** both public Supabase settings
- **WHEN** the client is requested twice
- **THEN** it is created once with those settings and the same client is returned both times
- **Test:** `apps/web/src/lib/supabase/__tests__/client.adapter.test.ts` › "creates the client lazily with the public env credentials"
- **Test:** `apps/web/src/lib/supabase/__tests__/client.adapter.test.ts` › "returns the same instance on subsequent calls"

#### Scenario: the settings are missing

- **GIVEN** neither public Supabase setting
- **WHEN** the client is requested
- **THEN** it throws an error naming the missing settings
- **Test:** `apps/web/src/lib/supabase/__tests__/client.adapter.test.ts` › "throws a helpful error when env is missing"

### Requirement: WEB-22 — The server Supabase client reads the request cookies

The web app SHALL create a new server Supabase client on every call, wired to the request cookie
store for reading and writing the session cookies.

**Evidence:** `apps/web/src/lib/supabase/server.adapter.ts:15-31`

#### Scenario: the client is created on the server

- **GIVEN** a request cookie store
- **WHEN** the server client is created
- **THEN** its cookie reader reads from that store
- **Test:** `apps/web/src/lib/supabase/__tests__/server.adapter.test.ts` › "awaits the cookie store and forwards a getAll passthrough"

#### Scenario: two calls

- **GIVEN** a request
- **WHEN** the server client is created twice
- **THEN** the factory runs twice
- **Test:** `apps/web/src/lib/supabase/__tests__/server.adapter.test.ts` › "returns a fresh client instance per call"

<!-- endregion supabase -->

### Requirement: WEB-23 — Queries and mutations share fixed retry and freshness defaults

The web app SHALL create its query client with a 30-second stale time and one retry for queries,
and no retry for mutations.

**Evidence:** `apps/web/src/lib/query/createQueryClient.constant.ts:2`, `apps/web/src/lib/query/createQueryClient.helper.ts:21-31`, `apps/web/src/app/providers.tsx:21-28`

#### Scenario: the defaults of a new client

- **GIVEN** a query client created with no options
- **WHEN** its default options are read
- **THEN** the query stale time is 30 000 ms, queries retry once and mutations never retry
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "applies 30s stale time by default"
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "applies retry: 1 for queries"
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "applies retry: 0 for mutations"

### Requirement: WEB-24 — Every failed query and mutation is reported once with a scrubbed key

The web app SHALL report every failed query and mutation once, from the query cache and mutation
cache error handlers, to the observability port, passing the query key through
`sanitizeQueryKey` from packages/core with the values of `QueryKeySegmentEnum` as its structural
segments, so the trailing params object of a key (WEB-45) is always redacted, whatever it holds.

**Evidence:** `apps/web/src/lib/query/createQueryClient.helper.ts:32-55`

#### Scenario: a query fails

- **GIVEN** a query whose key holds an identifier
- **WHEN** it fails
- **THEN** the capture sink is called once, from the query cache, with the identifier redacted
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "calls onCaptureError with sanitized queryKey on query failure"

#### Scenario: a query keyed by a search text

- **GIVEN** a query keyed by `itemsQueryKeys.list({ limit, search: 'alice' })`
- **WHEN** it fails
- **THEN** the capture sink receives the key `['items', 'list', '[redacted]']`
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "redacts the search text of an items list key on query failure"

#### Scenario: a typed value equal to a registered word

- **GIVEN** a query keyed by `itemsQueryKeys.list({ limit, search: 'list' })`
- **WHEN** it fails
- **THEN** the capture sink receives the key `['items', 'list', '[redacted]']`
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "redacts a list search that equals a registered segment on query failure"

#### Scenario: a mutation fails

- **GIVEN** a mutation
- **WHEN** it fails
- **THEN** the capture sink is called from the mutation cache
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "calls onCaptureError with mutationCache source on mutation failure"

#### Scenario: the sink reaches the observability port

- **GIVEN** the capture sink built over an observability port
- **WHEN** it is called with an error and its context
- **THEN** the port's error capture receives both, once
- **Test:** `apps/web/src/lib/observability/__tests__/toCaptureError.helper.test.ts` › "forwards error and context to captureError"

### Requirement: WEB-25 — An error message is resolved by one precedence

The web app SHALL resolve the message shown for an error from, in order, the caller's override,
the translated `messageKey` of an `AppError` when the catalog holds it, the error's own message,
and the `helper.error.generic` message.

**Evidence:** `apps/web/src/lib/query/resolveErrorMessage.helper.ts:5-25`, `apps/web/src/lib/query/useAppQuery.constant.ts:1`

#### Scenario: an override is given

- **GIVEN** an override message and an application error with a known key
- **WHEN** the message is resolved
- **THEN** the override is returned
- **Test:** `apps/web/src/lib/query/__tests__/resolveErrorMessage.helper.test.ts` › "prefers the explicit errorMessage override"

#### Scenario: an application error with a known key

- **GIVEN** no override and an application error whose key the catalog holds
- **WHEN** the message is resolved
- **THEN** the translated key is returned
- **Test:** `apps/web/src/lib/query/__tests__/resolveErrorMessage.helper.test.ts` › "resolves AppError.messageKey via i18n when no override"

#### Scenario: the key or the error type falls through

- **GIVEN** an application error whose key the catalog lacks, or a plain error
- **WHEN** the message is resolved
- **THEN** the error's own message is returned
- **Test:** `apps/web/src/lib/query/__tests__/resolveErrorMessage.helper.test.ts` › "falls back to error.message when the key is missing from catalog"
- **Test:** `apps/web/src/lib/query/__tests__/resolveErrorMessage.helper.test.ts` › "falls back to error.message for a plain Error"

#### Scenario: the error is not an Error

- **GIVEN** a thrown value that is not an error object
- **WHEN** the message is resolved
- **THEN** the generic fallback is returned
- **Test:** `apps/web/src/lib/query/__tests__/resolveErrorMessage.helper.test.ts` › "uses the generic fallback for a non-Error value"

### Requirement: WEB-26 — Mutation outcomes are queued as toasts, query failures are not

The web app SHALL queue each failed mutation as an error toast with the resolved message, and a
mutation's success message as a success toast, in the toast store, which drops each toast after 4
seconds; a failed query SHALL queue no toast, however many components observe it.

**Evidence:** `apps/web/src/lib/query/useAppQuery.hook.ts:42-76`, `apps/web/src/lib/query/useAppMutation.hook.ts:66`, `apps/web/src/lib/query/useAppMutation.hook.ts:79-82`, `apps/web/src/lib/query/mutationCallbacks.adapter.ts:13-27`, `apps/web/src/stores/toast.store.ts:25-37`

#### Scenario: a query fails

- **GIVEN** two components observing one query
- **WHEN** the query fails
- **THEN** no toast is queued
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "queues no toast when the query fails, however many components observe it"

#### Scenario: a mutation fails or succeeds

- **GIVEN** a mutation with an override message or a success message
- **WHEN** it fails or succeeds
- **THEN** an error toast or a success toast with that message is queued
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "shows an error toast with the override message on failure"
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "shows a success toast when successMessage is provided"

#### Scenario: a toast expires

- **GIVEN** a queued toast
- **WHEN** 4 seconds pass
- **THEN** the toast store no longer holds it
- **Test:** `apps/web/src/stores/__tests__/toast.store.test.ts` › "toast auto-dismisses after 4 seconds"

### Requirement: WEB-28 — The error state shows translated copy by error code

The web app SHALL render the error state as an alert whose title and message come from the
`components.errorState` catalog entry of the given error code, or its generic entry when no code is
given, with a retry button only when a retry or reset handler is given.

**Evidence:** `apps/web/src/components/ui/ErrorState/ErrorState.component.tsx:16-57`, `apps/web/src/components/ui/ErrorState/ErrorState.constant.ts:1-13`

#### Scenario: no code is given

- **GIVEN** the error state with no code
- **WHEN** it renders
- **THEN** the generic title and message are shown in an alert
- **Test:** `apps/web/src/components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` › "renders generic copy when no code"
- **Test:** `apps/web/src/components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` › "has role=alert"

#### Scenario: a not-found code

- **GIVEN** the error state with the not-found code
- **WHEN** it renders
- **THEN** the not-found title is shown
- **Test:** `apps/web/src/components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` › "renders code-specific copy for 404"

#### Scenario: the retry button

- **GIVEN** the error state with a retry handler, a reset handler, or neither
- **WHEN** it renders and the retry button is pressed
- **THEN** the handler runs once, and with neither handler no button is rendered
- **Test:** `apps/web/src/components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` › "renders retry button and calls onRetry"
- **Test:** `apps/web/src/components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` › "calls resetErrorBoundary as fallback retry"
- **Test:** `apps/web/src/components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` › "does not render retry button when neither onRetry nor resetErrorBoundary given"

<!-- region cloudflare -->

### Requirement: WEB-31 — The middleware rejects requests from an untrusted origin

The web app SHALL answer 403 with an empty body to every request outside `_next/static`,
`_next/image`, the favicon, `images` and `fonts` when the origin guard reports it untrusted, and
let it through otherwise.

**Evidence:** `apps/web/src/middleware.ts:7`, `apps/web/src/middleware.ts:13-14`, `apps/web/src/middleware.ts:24-26`, `apps/web/src/lib/origin-guard/originGuard.adapter.ts:4`

#### Scenario: the origin secret is right

- **GIVEN** a configured origin secret and a request whose origin header matches it
- **WHEN** the middleware runs
- **THEN** the request continues to the route
- **Test:** `apps/web/src/__tests__/middleware.test.ts` › "lets a request with the configured origin secret through"

#### Scenario: the origin secret is missing or wrong

- **GIVEN** a configured origin secret and a request with no origin header, or one that does not match it
- **WHEN** the middleware runs
- **THEN** the response is 403 with an empty body
- **Test:** `apps/web/src/__tests__/middleware.test.ts` › "answers 403 with an empty body when the origin secret header is missing"
- **Test:** `apps/web/src/__tests__/middleware.test.ts` › "answers 403 with an empty body when the origin secret header is wrong"

#### Scenario: no origin secret is configured

- **GIVEN** no `CF_ORIGIN_SECRET`
- **WHEN** the origin guard checks a request with no origin header
- **THEN** it reports the request trusted
- **Test:** `apps/web/src/lib/origin-guard/__tests__/originGuard.adapter.test.ts` › "assertTrustedOrigin passes through when no secret is configured"

#### Scenario: an exempt path is requested

- **GIVEN** the middleware matcher
- **WHEN** a built static asset, an optimised image, the favicon, an image or a font is requested, and then a page
- **THEN** the middleware does not run for the first five, and runs for the page
- **Test:** `apps/web/src/__tests__/middleware.test.ts` › "does not run for the paths the guard exempts"
- **Test:** `apps/web/src/__tests__/middleware.test.ts` › "runs for a page route"

<!-- endregion cloudflare -->

### Requirement: WEB-32 — The Turnstile route rejects an unreadable body

The web app SHALL answer a POST to the Turnstile verify route whose body is not JSON with status
400, a body whose success is false, and `Cache-Control: no-store`.

**Evidence:** `apps/web/src/app/api/turnstile/verify/route.constant.ts:1`, `apps/web/src/app/api/turnstile/verify/route.ts:12-24`

#### Scenario: the body is empty

- **GIVEN** a POST with no body
- **WHEN** the route handles it
- **THEN** it answers 400, success false and no-store
- **Test:** `apps/web/src/app/api/turnstile/verify/__tests__/route.test.ts` › "POST returns 400 when the request body is empty"

#### Scenario: the body is not JSON

- **GIVEN** a POST whose body is plain text
- **WHEN** the route handles it
- **THEN** it answers 400, success false and no-store
- **Test:** `apps/web/src/app/api/turnstile/verify/__tests__/route.test.ts` › "POST returns 400 when the request body is not valid JSON"

<!-- region cloudflare -->

### Requirement: WEB-33 — The Turnstile route answers with the verification verdict

The web app SHALL verify the posted token, an empty string when absent, with the Turnstile bot
protection from packages/cloudflare, passing the `x-forwarded-for` header as the remote IP, and
answer 400 with success false and the error codes when verification fails, or 200 with success
true, both with `Cache-Control: no-store`.

**Evidence:** `apps/web/src/app/api/turnstile/verify/route.ts:26-43`, `apps/web/src/lib/bot-protection/botProtection.adapter.ts:4-5`

#### Scenario: no Turnstile secret is configured

- **GIVEN** no `TURNSTILE_SECRET_KEY` outside production
- **WHEN** the bot protection verifies any token
- **THEN** it reports success
- **Test:** `apps/web/src/lib/bot-protection/__tests__/botProtection.adapter.test.ts` › "verifyToken degrades to success when no secret is configured"

#### Scenario: verification fails

- **GIVEN** a token the bot protection rejects
- **WHEN** it is posted to the route
- **THEN** the route answers 400 with success false, the error codes and no-store
- **Test:** Not covered — the route tests only send unreadable bodies; no test drives a failing or passing verdict through the route.

#### Scenario: verification passes

- **GIVEN** a token the bot protection accepts
- **WHEN** it is posted to the route
- **THEN** the route answers 200 with success true and no-store
- **Test:** Not covered — no test posts a readable token to the route.

<!-- endregion cloudflare -->

### Requirement: WEB-34 — Every response carries the security headers

The web app SHALL send, on every path, `X-Frame-Options: SAMEORIGIN`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a
`Permissions-Policy` that denies camera, microphone and geolocation, and a two-year
`Strict-Transport-Security` with subdomains and preload.

**Evidence:** `apps/web/next.config.ts:20-36`, `apps/web/next.config.ts:50`

#### Scenario: a page is served

- **GIVEN** the built app
- **WHEN** any path is requested
- **THEN** the response carries the five security headers
- **Test:** Not covered — no test reads response headers; check 41 of `scripts/verify-security-static.mjs` reads in `apps/web/next.config.ts` that the five are set on every path, each to a value that reaches its minimum.

<!-- region cloudflare -->

### Requirement: WEB-35 — Image responses are cached for a year

The web app SHALL send a `Cache-Control` header of
`public, max-age=31536000, immutable, stale-while-revalidate=86400` on every path ending in an
svg, jpg, jpeg, png, webp, avif, gif or ico extension.

**Evidence:** `apps/web/next.config.ts:37-42`, `apps/web/next.config.ts:50`, `apps/web/src/lib/image-delivery/imageCacheHeaders.constant.ts:1-7`

#### Scenario: the header value

- **GIVEN** the image cache header constants
- **WHEN** the image cache header is built
- **THEN** it is a Cache-Control header whose value holds immutable and a one-year max-age
- **Test:** `apps/web/src/lib/image-delivery/__tests__/imageCacheHeaders.helper.test.ts` › "buildImageCacheHeaders returns a long immutable Cache-Control header"

#### Scenario: an image path is served

- **GIVEN** the built app
- **WHEN** a path ending in an image extension is requested
- **THEN** the response carries that Cache-Control value
- **Test:** Not covered — no test reads the headers `apps/web/next.config.ts` attaches to image paths.

### Requirement: WEB-36 — Image URLs are public paths by default

The web app SHALL build image URLs with the public pass-through image delivery from packages/core,
which returns the requested path unchanged.

**Evidence:** `apps/web/src/lib/image-delivery/imageDelivery.adapter.ts:4-5`

#### Scenario: an image URL is built

- **GIVEN** the default image delivery
- **WHEN** a URL is built for a public path
- **THEN** the path is returned unchanged
- **Test:** `apps/web/src/lib/image-delivery/__tests__/imageDelivery.adapter.test.ts` › "buildImageUrl returns the raw public path by default"

<!-- endregion cloudflare -->

### Requirement: WEB-37 — The root providers show the toast viewport

The web app SHALL mount the toast viewport inside the root providers, rendering every toast of the
toast store, with its message and a dismiss button, labelled with the `common.dismiss` message of
the active language, that removes it, in a polite status region.

**Evidence:** `apps/web/src/app/providers.tsx:44`, `apps/web/src/components/Toast/Toast.component.tsx:14-24`, `apps/web/src/components/ui/Toast/Toast.component.tsx:18-41`, `apps/web/src/components/ui/Toast/Toast.component.tsx:31`

#### Scenario: a queued error toast is shown and dismissed

- **GIVEN** the root providers render a page
- **WHEN** an error toast is queued and its Dismiss button is then pressed
- **THEN** the toast's message is shown, and after the press it is gone
- **Test:** `apps/web/src/app/__tests__/providers.test.tsx` › "shows a queued error toast and removes it when Dismiss is pressed"

#### Scenario: no toast is queued

- **GIVEN** an empty toast store
- **WHEN** the viewport renders
- **THEN** it renders an empty status region
- **Test:** `apps/web/src/components/ui/Toast/__tests__/Toast.component.test.tsx` › "renders an empty live region when there are no toasts"

#### Scenario: the dismiss label in another language

- **GIVEN** a queued toast, under the Spanish locale
- **WHEN** the viewport renders
- **THEN** its dismiss button is named with the Spanish dismiss message
- **Test:** `apps/web/src/components/ui/Toast/__tests__/Toast.component.test.tsx` › "labels the dismiss button in the active language"

<!-- region i18n -->

### Requirement: WEB-38 — A render crash shows the error state and is reported once

The web app SHALL catch a render crash below the root layout with the root `error.tsx` boundary,
and a crash of the root layout itself with `global-error.tsx`, which renders its own document in
the supported language the `NEXT_LOCALE` cookie names, else the default language, with that
language on its html element; each SHALL show the error state with its generic copy and a Try
again button that retries the segment, and report the error it caught to the observability port
once, through `reportBoundaryError` under `src/lib/observability/`, however often the boundary
renders.

**Evidence:** `apps/web/src/app/error.tsx:14`, `apps/web/src/app/global-error.tsx:22`, `apps/web/src/app/global-error.tsx:25`, `apps/web/src/app/global-error.tsx:31`, `apps/web/src/lib/i18n/useCookieLanguage.hook.ts:22-27`, `apps/web/src/lib/observability/useReportBoundaryError.hook.ts:13`, `apps/web/src/lib/observability/reportBoundaryError.helper.ts:20`, `apps/web/src/lib/observability/reportBoundaryError.helper.ts:23`, `apps/web/src/components/ui/ErrorState/ErrorState.component.tsx:25-56`

#### Scenario: a route crashes while rendering

- **GIVEN** a route below the root layout throws while rendering
- **WHEN** the root error boundary renders and Try again is pressed
- **THEN** the generic error title and message are shown in an alert, and the segment is retried once
- **Test:** `apps/web/src/app/__tests__/error.test.tsx` › "renders the generic error state for a render crash"
- **Test:** `apps/web/src/app/__tests__/error.test.tsx` › "retries the segment when Try again is pressed"

#### Scenario: the root layout crashes

- **GIVEN** the root layout throws while rendering
- **WHEN** the global error boundary renders
- **THEN** it renders its own html and body, holding the generic error state
- **Test:** `apps/web/src/app/__tests__/global-error.test.tsx` › "renders the generic error state in its own document"

#### Scenario: the root layout crashes for a Spanish reader

- **GIVEN** a `NEXT_LOCALE` cookie naming Spanish, and the root layout throws while rendering
- **WHEN** the global error boundary renders
- **THEN** the error state reads the Spanish messages and its html element holds the Spanish language
- **Test:** `apps/web/src/app/__tests__/global-error.test.tsx` › "renders the error state in the language of the locale cookie"

#### Scenario: the error document reads the cookie on the client

- **GIVEN** a `NEXT_LOCALE` cookie naming Spanish
- **WHEN** the cookie language hook renders on the client
- **THEN** it returns the Spanish language
- **Test:** `apps/web/src/lib/i18n/__tests__/useCookieLanguage.hook.test.ts` › "returns the supported language of the locale cookie"

#### Scenario: the crash is reported

- **GIVEN** a boundary holding a caught error
- **WHEN** it renders, and renders again with the same error
- **THEN** the observability port captures that error once, with the boundary source
- **Test:** `apps/web/src/app/__tests__/error.test.tsx` › "reports the crash to observability once"
- **Test:** `apps/web/src/app/__tests__/global-error.test.tsx` › "reports the root layout crash to observability once"

#### Scenario: the report helper

- **GIVEN** the boundary report helper over an observability port
- **WHEN** one error is reported twice and another once
- **THEN** the port captures each error once
- **Test:** `apps/web/src/lib/observability/__tests__/reportBoundaryError.helper.test.ts` › "captures an error once however often it is reported"
- **Test:** `apps/web/src/lib/observability/__tests__/reportBoundaryError.helper.test.ts` › "captures each distinct error"

<!-- endregion i18n -->

### Requirement: WEB-39 — A screen or section only positions

The web app SHALL keep the look of a screen, a route entry and a container outside the component
blocks in a component block (`src/components/ui/`, or a screen's own `components/`): their class
strings and style props carry only layout, spacing, size, position, overflow and visibility.

**Evidence:** `eslint-local-rules/style-positioning.detect.mjs:114`, `eslint-local-rules/rule-sets.constant.mjs:581`, `apps/web/src/helpers/layout.style.ts:5`, `apps/web/src/templates/ScreenTemplate/ScreenTemplate.style.ts:3-15`, `eslint-style-positioning-allowlist.json:1`

#### Scenario: a screen style carries a colour

- **GIVEN** a web screen style file whose class string holds a colour utility
- **WHEN** it is linted
- **THEN** `local/style-positions-only` reports the token and names where the look belongs
- **Test:** `eslint-local-rules/index.test.mjs` › "export const X = { TITLE: 'mt-lg text-accent-text' }"

#### Scenario: a component block keeps its look

- **GIVEN** a `components/ui` style file and a screen's own component style file with colour classes
- **WHEN** the scope of the rule is read
- **THEN** neither file is in scope, while a screen, a route entry and a container are
- **Test:** `eslint-local-rules/index.test.mjs` › "positions-only reads screens, routes and containers, never a component block"

#### Scenario: the shipped web sources only position

- **GIVEN** the web app's source
- **WHEN** `pnpm validate` lints it and runs `verify:allowlist-freshness`
- **THEN** no screen or section breaks the rule and the allowlist holds no web entry
- **Test:** Not covered — the gate reads the repository itself, and its cases run on scratch trees: `scripts/verify-allowlist-freshness.test.mjs` › "a violating file the list does not carry is named"

### Requirement: WEB-40 — Every web style value is a token

The web app SHALL take every value of its style files and views from `@app/tokens` or a step of
Tailwind's scale: no raw colour, no Tailwind palette colour and no arbitrary value.

**Evidence:** `eslint-local-rules/style-positioning.detect.mjs:482`, `eslint-local-rules/style-positioning.constant.mjs:271`, `apps/web/src/app/globals.css:3`

#### Scenario: a component holds an arbitrary value

- **GIVEN** a `components/ui` style file with an arbitrary padding
- **WHEN** it is linted
- **THEN** `local/style-token-values` reports the token
- **Test:** `eslint-local-rules/index.test.mjs` › "export const X = { PILL: 'px-[11px] rounded-full' }"

#### Scenario: a palette colour stands in for a token

- **GIVEN** a style file with a white overlay and a black scrim from Tailwind's palette
- **WHEN** it is linted
- **THEN** the arbitrary overlay and the palette scrim are each reported
- **Test:** `eslint-local-rules/index.test.mjs` › "export const X = { DOT: 'bg-white/[0.08]', SCRIM: 'bg-black/60' }"

### Requirement: WEB-41 — Text, Divider and Screen carry the look screens used to hold

The web app SHALL render text in a screen through the `Text` block, whose variant, tone and weight
set its typography and colour, a labelled rule through the `Divider` block, and a screen's
surface through the `Screen` block, which fills the viewport and paints the base background.

**Evidence:** `apps/web/src/components/ui/Text/Text.style.ts:10`, `apps/web/src/components/ui/Text/Text.component.tsx:5`, `apps/web/src/components/ui/Divider/Divider.component.tsx:4`, `apps/web/src/components/ui/Screen/Screen.component.tsx:4-12`, `apps/web/src/templates/ScreenTemplate/ScreenTemplate.component.tsx:11-13`

#### Scenario: a text variant renders

- **GIVEN** the `Text` block with the title variant on a paragraph
- **WHEN** it renders
- **THEN** the paragraph carries the display family, the title size, the semibold weight and the primary text colour
- **Test:** `apps/web/src/components/ui/Text/__tests__/Text.component.test.tsx` › "renders a variant's typography on the element it is given"

#### Scenario: a tone and a weight are set

- **GIVEN** the `Text` block with the success tone and the semibold weight
- **WHEN** it renders
- **THEN** it carries the success text colour and the semibold weight, and no other typography
- **Test:** `apps/web/src/components/ui/Text/__tests__/Text.component.test.tsx` › "applies the tone and the weight on their own"

#### Scenario: a labelled divider renders

- **GIVEN** the `Divider` block with a label
- **WHEN** it renders
- **THEN** the label sits between two divider rules hidden from assistive technology
- **Test:** `apps/web/src/components/ui/Divider/__tests__/Divider.component.test.tsx` › "renders the label between two rules"

#### Scenario: a screen surface renders

- **GIVEN** the `Screen` block around content
- **WHEN** it renders
- **THEN** the content sits on a full-height surface painted with the base background
- **Test:** `apps/web/src/components/ui/Screen/__tests__/Screen.component.test.tsx` › "paints the base background behind its children"

### Requirement: WEB-42 — Only the ui blocks import a UI kit

The web app SHALL import a UI kit, its headless primitives or its class helpers (shadcn's
`class-variance-authority`, Radix, `tailwind-variants`, a future `@mui/*`) only from a block under
`src/components/ui/`, so a kit is swapped by rewriting that folder alone.

**Evidence:** `eslint-local-rules/ui-kit.constant.mjs:1`, `eslint-local-rules/ui-kit.detect.mjs:41`, `eslint-local-rules/index.mjs:658`

#### Scenario: a screen imports a kit primitive

- **GIVEN** a web screen that imports a Radix primitive
- **WHEN** it is linted
- **THEN** `local/ui-kit-boundary` reports the import
- **Test:** `eslint-local-rules/index.test.mjs` › "import * as Dialog from '@radix-ui/react-dialog'"

#### Scenario: a ui block wraps the kit

- **GIVEN** a `components/ui` style file that imports `tailwind-variants` and a Radix primitive
- **WHEN** it is linted
- **THEN** nothing is reported
- **Test:** `eslint-local-rules/index.test.mjs` › "import { tv } from 'tailwind-variants'\nimport * as Dialog from '@radix-ui/react-dialog'"

<!-- region e2e-playwright -->

### Requirement: WEB-43 — The web theme is the generated CSS, with no JS config

The web app SHALL read every token value from the generated `@app/tokens/theme.css`, which
`src/app/globals.css` imports, and load no Tailwind JavaScript config; the rules `globals.css` still
writes by hand (the glass card, the document body and its aurora, the accent gradient and the
shimmer) SHALL read every colour, shadow, font and motion value through a variable the generated
theme declares, and spell no colour; and the root layout SHALL load each font family under the CSS
variable the tokens name for it.

**Evidence:** `apps/web/src/app/globals.css:3`, `apps/web/src/app/globals.css:47`, `apps/web/src/app/globals.css:59`, `apps/web/src/app/globals.css:102`, `apps/web/src/app/globals.css:116`, `apps/web/src/app/layout.tsx:28`, `apps/web/src/app/layout.tsx:35`

#### Scenario: the CSS entry is read

- **GIVEN** the web app's CSS entry
- **WHEN** it is read
- **THEN** it imports the generated theme, holds no `@config`, and no `tailwind.config.cjs` exists
- **Test:** `apps/web/src/app/__tests__/globals.test.ts` › "imports the generated theme and loads no JS config"

#### Scenario: a hand-written rule reads a value

- **GIVEN** the hand-written rules of the CSS entry and the generated theme
- **WHEN** every variable the rules read is looked up in the generated theme
- **THEN** each is declared there, and the rules spell no hex or colour function
- **Test:** `apps/web/src/app/__tests__/globals.test.ts` › "reads every colour, shadow, font and motion value of its own rules from a generated variable"

#### Scenario: the layout loads the fonts

- **GIVEN** the root layout and the tokens
- **WHEN** the layout's font loaders are read
- **THEN** each family is loaded under the variable the generated theme reads for it
- **Test:** `apps/web/src/app/__tests__/layout.test.tsx` › "loads each family under the variable the generated theme reads"

#### Scenario: the served pages render in both themes

- **GIVEN** the built app served by the production server
- **WHEN** the home and login pages are opened in the dark and the light theme
- **THEN** every element computes the same style it did through the preset bridge
- **Test:** Not covered — no committed test renders both themes; the verify report records a
  one-off Playwright comparison of computed styles and screenshots before and after the change,
  and `e2e/glass.e2e.ts` covers the dark glass card only

<!-- endregion e2e-playwright -->

<!-- region design-tokens -->

### Requirement: WEB-44 — The shared tv merges every token name

The web app SHALL build the variants of every `ui/` style file with the shared `tv` of
`src/components/ui/variants.helper.ts`. Its tailwind-merge config SHALL register every name of
`THEME_NAMES` from `@app/tokens` under the tailwind-merge theme key of its namespace, so that:

- of two classes of one utility that carry token names, only the last stays;
- a shadow size and a shadow colour both stay;
- a token font size stays beside a text colour;
- every merge tailwind-merge already resolved resolves as before.

**Evidence:** `apps/web/src/components/ui/variants.helper.ts:20`, `apps/web/src/components/ui/variants.helper.ts:27`, `packages/tokens/src/themeNames.constant.ts:13`, `apps/web/src/components/ui/Button/Button.style.ts:1`

#### Scenario: two classes of one utility carry token names

- **GIVEN** a variant pair per namespace whose classes share a utility and carry token names,
  such as `p-sm p-lg`, `top-knob-inset top-sm`, `max-w-narrow max-w-wide`,
  `shadow-rim-light shadow-none` and `ease-shimmer ease-linear`
- **WHEN** the shared `tv` resolves each pair
- **THEN** only the last class stays
- **Test:** `apps/web/src/components/ui/__tests__/variants.helper.test.ts` › "keeps only the last of two classes of one utility that carry token names"

#### Scenario: a shadow size meets a shadow colour

- **GIVEN** `shadow-card shadow-accent`, its reverse, and two shadow sizes
- **WHEN** the shared `tv` resolves each
- **THEN** the size and the colour both stay, and of the two sizes only the last stays
- **Test:** `apps/web/src/components/ui/__tests__/variants.helper.test.ts` › "keeps a shadow size beside a shadow colour, and the last of two shadow sizes"

#### Scenario: a pair tailwind-merge already resolved

- **GIVEN** pairs that resolved before the token names were registered: two radii, two families,
  a family and a weight, a colour and a size, two sizes, two backgrounds, two text colours and
  two Tailwind durations
- **WHEN** the shared `tv` resolves each
- **THEN** each resolves as it did before
- **Test:** `apps/web/src/components/ui/__tests__/variants.helper.test.ts` › "resolves as before the pairs tailwind-merge already resolved"

#### Scenario: every theme name is registered

- **GIVEN** `THEME_NAMES` and the installed tailwind-merge
- **WHEN** each namespace is looked up among tailwind-merge's theme keys, and each name is
  resolved after the previous name of its namespace
- **THEN** every namespace is a theme key, and every name replaces the one before it
- **Test:** `apps/web/src/components/ui/__tests__/variants.helper.test.ts` › "registers every theme name of @app/tokens under a tailwind-merge theme key"

#### Scenario: a token font size meets a text colour

- **GIVEN** each token font size and glyph size beside a text colour
- **WHEN** a variant sets another text colour
- **THEN** the size stays and the later colour replaces the earlier one
- **Test:** `apps/web/src/components/ui/__tests__/variants.helper.test.ts` › "keeps every token font size beside a text colour"

#### Scenario: a ui block builds its variants

- **GIVEN** every `*.style.ts` file under `src/components/ui/`
- **WHEN** their imports are read
- **THEN** some build variants with `tv`, and none imports `tailwind-variants` directly
- **Test:** `apps/web/src/components/ui/__tests__/variants.helper.test.ts` › "is the tv every ui block builds its variants with"

#### Scenario: the ui blocks keep their classes

- **GIVEN** the resolved class string of every `ui/` block, for each variant and each `className`
  a caller passes
- **WHEN** it is resolved with the registered names
- **THEN** each string equals the one before the change, or drops a class a later class of the
  same utility overrides
- **Test:** Not covered — no committed test records every block's strings; the verify report
  records a one-off comparison before and after the change

<!-- endregion design-tokens -->

### Requirement: WEB-45 — A query key keeps its dynamic values in a trailing params object

The web app SHALL build every query and mutation key with `toQueryKey` of
`apps/web/src/lib/query/queryKey.helper.ts`, from `QueryKeySegmentEnum` values followed, when the
key carries a dynamic value, by one trailing params object that holds every such value, so that
no string segment of a key is a value the user typed or the data supplied. A domain SHALL own its
keys in its `<domain>.constant.ts`, beside its service, and its `all` key SHALL be a prefix of
each of its keys.

**Evidence:** `apps/web/src/lib/query/queryKey.helper.ts:12-24`, `apps/web/src/lib/query/queryKeys.type.ts:14-20`, `apps/web/src/lib/query/queryKeys.constant.ts:3-6`, `apps/web/src/services/Items/items.constant.ts:145-158`, `apps/web/src/services/Auth/auth.constant.ts:5-9`

#### Scenario: a key is built

- **GIVEN** segments and a params object, and segments alone
- **WHEN** `toQueryKey` builds each
- **THEN** the first is the segments followed by the params object, the second the segments alone, each element keeping its type
- **Test:** `apps/web/src/lib/query/__tests__/queryKey.helper.test.ts` › "builds the segments followed by one params object"
- **Test:** `apps/web/src/lib/query/__tests__/queryKey.helper.test.ts` › "a key with no params is its segments alone"
- **Test:** `apps/web/src/lib/query/__tests__/queryKey.helper.test.ts` › "keeps the type of each element"

#### Scenario: every key of a domain is walked

- **GIVEN** every key of `itemsQueryKeys` and `AUTH_MUTATION_KEYS`
- **WHEN** their string segments are read
- **THEN** each is a value of `QueryKeySegmentEnum`
- **Test:** `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "builds every items key from QueryKeySegmentEnum segments"
- **Test:** `apps/web/src/services/Auth/__tests__/auth.constant.test.ts` › "builds the sign-in mutation key from QueryKeySegmentEnum segments"

#### Scenario: the list search and limit and the detail id

- **GIVEN** a list search, a list limit and an item id
- **WHEN** the list and detail keys are built
- **THEN** they are `['items', 'list', { limit, search }]` and `['items', 'detail', { id }]`, and a list key with no search holds the empty search beside its limit
- **Test:** `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "puts the list search and limit and the detail id in a trailing params object"
- **Test:** `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "keeps the limit in the list key when no search is given"

#### Scenario: the items prefix is invalidated

- **GIVEN** a cached list query and a cached detail query of the items
- **WHEN** the query client invalidates `itemsQueryKeys.all`
- **THEN** both queries are invalidated
- **Test:** `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "invalidates every items query through the items all key"

<!-- region supabase -->

### Requirement: WEB-46 — The auth gateway names each sign-in failure

The web app SHALL reject a sign-in through the browser's auth gateway with an `AppError` that
names the failure and carries the original rejection as its cause: `NOT_CONFIGURED` from the
no-op gateway; `INVALID_CREDENTIALS`, `EMAIL_NOT_CONFIRMED` and `RATE_LIMITED` for the Supabase
Auth codes `invalid_credentials`, `email_not_confirmed` and `over_request_rate_limit`, each with
its `auth.error` message key; and `NETWORK_ERROR` with `helper.error.network` when Supabase cannot
be reached. Any other rejection SHALL pass through unchanged, and the auth service makes it the
generic error (WEB-13).

**Evidence:** `apps/web/src/lib/supabase/authGateway.adapter.ts:25-67`, `apps/web/src/lib/supabase/authGateway.adapter.ts:69-71`, `apps/web/src/lib/auth/noopAuthGateway.helper.ts:10-44`, `apps/web/src/lib/auth/authGateway.type.ts:2-7`, `apps/web/src/lib/auth/authGateway.constant.ts:7-16`, `apps/web/src/lib/supabase/authGateway.constant.ts:4-5`, `apps/web/src/lib/supabase/authGateway.constant.ts:11-26`, `apps/web/src/services/Auth/auth.service.ts:18`, `packages/core/src/errors/runCall.helper.ts:17`

#### Scenario: the Supabase settings are missing

- **GIVEN** a browser with no Supabase URL or anon key
- **WHEN** a sign-in is attempted through the gateway
- **THEN** it rejects with the `NOT_CONFIGURED` failure and the `auth.error.notConfigured` key
- **Test:** `apps/web/src/lib/supabase/__tests__/authGateway.adapter.test.ts` › "rejects a sign-in with the not-configured failure without the Supabase settings"

#### Scenario: Supabase names the failure

- **GIVEN** a Supabase gateway whose sign-in rejects with the code `invalid_credentials`, `email_not_confirmed` or `over_request_rate_limit`
- **WHEN** a sign-in is attempted through the gateway
- **THEN** it rejects with the failure of that code, its `auth.error` key and the Supabase error as its cause
- **Test:** `apps/web/src/lib/supabase/__tests__/authGateway.adapter.test.ts` › "names the failure of each Supabase Auth code a sign-in rejects with"

#### Scenario: Supabase cannot be reached

- **GIVEN** a Supabase gateway whose sign-in rejects with a retryable fetch error
- **WHEN** a sign-in is attempted through the gateway
- **THEN** it rejects with the `NETWORK_ERROR` code and the `helper.error.network` key
- **Test:** `apps/web/src/lib/supabase/__tests__/authGateway.adapter.test.ts` › "names a network failure when Supabase cannot be reached"

#### Scenario: a failure the gateway does not name

- **GIVEN** a Supabase gateway whose sign-in rejects with an error of another code
- **WHEN** a sign-in is attempted through the gateway
- **THEN** it rejects with that same error
- **Test:** `apps/web/src/lib/supabase/__tests__/authGateway.adapter.test.ts` › "passes any other sign-in rejection through"

<!-- endregion supabase -->

### Requirement: WEB-47 — The busy labels come from the catalogs

The web app SHALL label the busy indicator of `Button` and the `LoadingSkeleton` with the
`common.loading` message of the active language.

**Evidence:** `apps/web/src/components/ui/Button/Button.component.tsx:28`, `apps/web/src/components/ui/Button/Button.component.tsx:50-52`, `apps/web/src/components/ui/LoadingSkeleton/LoadingSkeleton.component.tsx:14`, `apps/web/src/components/ui/LoadingSkeleton/LoadingSkeleton.component.tsx:20`

#### Scenario: a busy button

- **GIVEN** a button whose action is running, under the Spanish locale
- **WHEN** it renders
- **THEN** its loading indicator reads the Spanish loading message
- **Test:** `apps/web/src/components/ui/Button/__tests__/Button.component.test.tsx` › "labels its loading indicator in the active language"

#### Scenario: a skeleton

- **GIVEN** a loading skeleton, under the Spanish locale
- **WHEN** it renders
- **THEN** its status region is named with the Spanish loading message
- **Test:** `apps/web/src/components/ui/LoadingSkeleton/__tests__/LoadingSkeleton.component.test.tsx` › "labels the skeleton in the active language"

### Requirement: WEB-48 — PostHog is the default observability provider

The web app SHALL bind its observability port to the PostHog adapter in its composition root, so
every error, message, breadcrumb and user the app reports goes to PostHog unless that one line
binds another adapter.

**Evidence:** `apps/web/src/lib/observability/observability.adapter.ts:7-8`

#### Scenario: a captured error reaches PostHog

- **GIVEN** a PostHog key and the PostHog SDK replaced at its module
- **WHEN** an error is captured through the composition root
- **THEN** the SDK's exception capture receives it
- **Test:** `apps/web/src/lib/observability/__tests__/observability.adapter.test.ts` › "binds the PostHog adapter by default"

### Requirement: WEB-49 — The PostHog adapter maps the port through scrubPII

The web app SHALL send an error as a PostHog exception, a message as a PostHog log record at the
mapped level, a breadcrumb as an exception step and a user as an `identify` by id, passing every
context, breadcrumb payload and person property through `scrubPII` from packages/core, and SHALL
reset the PostHog identity on `setUser(null)`. It SHALL make no `identify` call and no reset for
a user whose id is not a string holding a character other than whitespace, so the identity
PostHog holds stays as it was.

**Evidence:** `apps/web/src/lib/observability/createPostHogObservability.adapter.ts:15-80`, `apps/web/src/lib/observability/createPostHogObservability.constant.ts:10-19`

#### Scenario: an error

- **GIVEN** a PostHog key
- **WHEN** an error is captured with a context holding an email
- **THEN** PostHog's exception capture receives the error and the context with the email redacted
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "captureError sends the exception with the scrubbed context"

#### Scenario: a message

- **GIVEN** a PostHog key
- **WHEN** a warning message is captured with a context holding an email
- **THEN** PostHog receives a log record whose body is the message, whose level is `warn` and
  whose attributes have the email redacted
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "captureMessage sends a log record at the mapped level"

#### Scenario: a breadcrumb

- **GIVEN** a PostHog key
- **WHEN** a breadcrumb is added with a category and data holding an email
- **THEN** PostHog adds an exception step named by the message, with the email redacted
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "addBreadcrumb adds an exception step with the scrubbed data"

#### Scenario: a user, then none

- **GIVEN** a PostHog key
- **WHEN** a user with an id and an email is set, then `null`
- **THEN** PostHog identifies the id with the email redacted, then resets the identity
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "setUser identifies the id with the scrubbed rest"
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "setUser(null) resets the identity"

#### Scenario: a blank id

- **GIVEN** a PostHog key, and a user identified by an id
- **WHEN** a user whose id is empty, only whitespace or not a string is set, with an email
- **THEN** PostHog receives no further `identify` and no reset, and the method does not throw
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "setUser identifies nobody for a blank id"

### Requirement: WEB-50 — The PostHog SDK is loaded only when it may run

The web app SHALL load `posthog-js` only through a dynamic import, in the browser and with
`NEXT_PUBLIC_POSTHOG_KEY` set: when the app starts in `granted` and `memory` mode, and in
`opt-in` mode only once consent is granted (WEB-56, WEB-57). It SHALL load and initialise the SDK
once however often it is started, sending to `NEXT_PUBLIC_POSTHOG_HOST` or, without it, to the
US ingestion host. Without a key, and on the server, it SHALL never load the SDK, so every
observability call is a no-op and no request leaves the app; and a build without a key, or in
`opt-in` mode, SHALL ship no `posthog-js` in the client chunks a page loads at start.

**Evidence:** `apps/web/src/lib/posthog/posthogClient.constant.ts:4-19`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:42`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:57-58`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:91-123`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:131-156`

#### Scenario: no key

- **GIVEN** no PostHog key
- **WHEN** the client module loads, is started and every observability method is called
- **THEN** the SDK module is never loaded and receives nothing
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "never loads PostHog without a key"

#### Scenario: a key and a host

- **GIVEN** a key and a host
- **WHEN** the client module loads in the browser and is started again
- **THEN** the SDK module is loaded once and initialised once, with that key and that host
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "loads and initialises PostHog once with the key and the host from the environment"

#### Scenario: a key and no host

- **GIVEN** a key and no host
- **WHEN** the client module loads in the browser
- **THEN** the SDK sends to `https://us.i.posthog.com`
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "falls back to the US ingestion host"

#### Scenario: the server

- **GIVEN** a key and no `window`
- **WHEN** the client module loads and is started
- **THEN** the SDK module is never loaded
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "never loads PostHog on the server"

#### Scenario: the initial client bundle

- **GIVEN** a production build without a key, and one with a key in `opt-in` mode
- **WHEN** the chunks each prerendered page loads at start are read
- **THEN** none of them holds `posthog-js`
- **Test:** Not covered — a test replaces the SDK at its module; `verify-report.md` reads the
  built output of `next build`

### Requirement: WEB-51 — The PostHog client starts with privacy defaults

The web app SHALL initialise PostHog, under every consent mode, with session recording off, DOM
autocapture off (form inputs included), console errors off, unhandled errors and rejections
captured, and as its `before_send` the URL scrub and then the campaign scrub. It SHALL set
`mask_personal_data_properties`, with `custom_personal_data_properties` read from
`POSTHOG_PERSONAL_DATA_PARAMS`, the query parameters the app reads, and
`disable_capture_url_hashes`, so the SDK stores and sends every ad click id it knows and every
listed parameter as `<masked>`, and no fragment.

**Evidence:** `apps/web/src/lib/posthog/posthogClient.adapter.ts:91-123`, `apps/web/src/lib/posthog/posthogClient.constant.ts:23-27`, `apps/web/src/lib/posthog/posthogClient.constant.ts:45-52`, `apps/web/src/lib/posthog/posthogClient.constant.ts:58-61`

#### Scenario: recording and autocapture

- **GIVEN** a key
- **WHEN** the client is initialised
- **THEN** session recording is disabled and autocapture is off
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "turns session recording and autocapture off"

#### Scenario: automatic exception capture

- **GIVEN** a key
- **WHEN** the client is initialised
- **THEN** unhandled errors and rejections are captured and console errors are not
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "captures unhandled errors but not console errors"

#### Scenario: every event is scrubbed

- **GIVEN** a key
- **WHEN** the client is initialised
- **THEN** its `before_send` runs the URL scrub and then the campaign scrub
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "runs the URL scrub and then the campaign scrub before every event"
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "runs both scrubs before every event in %s mode"

#### Scenario: what the SDK stores is masked

- **GIVEN** a key
- **WHEN** the client is initialised
- **THEN** personal data properties are masked, with the app's query parameters, and URL fragments
  are not captured
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "masks personal data and drops URL fragments in what PostHog stores"

#### Scenario: a landing URL with a click id and a fragment

- **GIVEN** the real SDK initialised with the client's options on a landing URL carrying an ad
  click id and a fragment
- **WHEN** it captures an event
- **THEN** neither the click id nor the fragment is in a cookie or in web storage
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "stores no ad click id and no fragment of the landing URL"

#### Scenario: every consent mode

- **GIVEN** a key and each consent mode
- **WHEN** the client is initialised
- **THEN** recording, autocapture, dead clicks and console errors are off, unhandled errors and
  rejections are captured, and the URL scrub and then the campaign scrub are its `before_send`
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps the privacy defaults under every consent mode"

### Requirement: WEB-52 — Every URL leaves without its query, its fragment and a secret path segment

The web app SHALL drop, before PostHog sends an event, the query string and the fragment of every
URL, path and referrer property of the event and of the person, at any depth of their objects and
lists, and of every page URL that keys heatmap data, merging the points of two URLs that scrub to
the same key. A URL, path or referrer property SHALL be a key that ends in `url`, `referrer` or
`pathname`, whatever its case and prefix. It SHALL also replace with
`:redacted` every segment of the path that reads as a secret: one that holds an `@` or `%40`, or
one whose percent-decoded text has 16 or more characters, holds a digit and is not a slug, either
a word slug, lowercase words and numbers of at most four digits joined by hyphens, or a slug of
short word parts, two or more parts joined by hyphens or underscores, each of at most 11
characters and each lowercase letters, digits, or one run of letters and one of digits, with one
part at least a word of three or more letters; a part with an uppercase letter, or with letters and
digits interleaved, refuses that slug. It SHALL keep the scheme and the host of a URL, and every
other segment in its encoded form, so a route keeps its shape.

**Evidence:** `apps/web/src/lib/posthog/scrubCaptureUrls.helper.ts:29-179`, `apps/web/src/lib/posthog/scrubCaptureUrls.constant.ts:1-57`

#### Scenario: a page URL with a token

- **GIVEN** a URL with a query and a fragment that carry a token
- **WHEN** it is scrubbed
- **THEN** both are gone and the rest of the URL is kept
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "drops the query and the fragment of a page URL"

#### Scenario: a secret in a path segment

- **GIVEN** URLs and paths whose segments hold a reset token, an invite id, a hex token, a card
  number and an email, plain and percent-encoded
- **WHEN** they are scrubbed
- **THEN** each of those segments reads `:redacted`, and the host and the other segments are kept
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "replaces a path segment that reads as a secret"

#### Scenario: route names, slugs and short ids

- **GIVEN** paths of route names, a long word slug with a year, a numeric id and a short id, and a
  host that holds digits
- **WHEN** they are scrubbed
- **THEN** they are kept as they are
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "keeps route names, word slugs and short ids in the path"

#### Scenario: an encoded segment

- **GIVEN** segments that hold accented or other non-ASCII words, percent-encoded, and an encoded token
- **WHEN** they are scrubbed
- **THEN** the words are kept in their encoded form, and the token reads `:redacted`
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "reads a percent-encoded segment by its decoded text"

#### Scenario: a slug of short parts

- **GIVEN** lowercase slugs whose short parts are words, numbers or a run of each, joined by hyphens or underscores, an encoded accented word, a UUID and a card number joined by hyphens
- **WHEN** they are scrubbed
- **THEN** the slugs are kept, and the UUID and the card number read `:redacted`
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "keeps a slug of short parts that mix letters and digits"

#### Scenario: a token shaped as a slug

- **GIVEN** a nanoid, keys grouped with hyphens in mixed case or in upper case, lowercase hex groups,
  groups of interleaved letters and digits, and a slug in mixed case
- **WHEN** they are scrubbed
- **THEN** each reads `:redacted`
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "redacts a token shaped as a slug of short parts"

#### Scenario: an event and its person

- **GIVEN** an event whose properties, `$set` and `$set_once` hold URLs, paths and referrers
- **WHEN** the event is scrubbed
- **THEN** each of them leaves without its query and its fragment
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "scrubs every URL property of an event and of its person"

#### Scenario: a URL inside an object or a list

- **GIVEN** an event whose web vitals entry holds a `navigationURL` with a query, and whose list of
  objects holds a `redirect_url` with a token
- **WHEN** the event is scrubbed
- **THEN** both leave without their query, and the other values of those objects are kept
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "scrubs a URL key at any depth and whatever its case and prefix"

#### Scenario: heatmap data

- **GIVEN** heatmap points keyed by two URLs that differ only in their query
- **WHEN** the event is scrubbed
- **THEN** the points sit under one scrubbed URL
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "keys heatmap points by the scrubbed URL"

#### Scenario: other properties

- **GIVEN** properties that are not URL properties, one holding a URL string
- **WHEN** the event is scrubbed
- **THEN** they are untouched
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "leaves every other property untouched"

#### Scenario: a dropped event

- **GIVEN** an event an earlier hook dropped
- **WHEN** it is scrubbed
- **THEN** it stays dropped
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCaptureUrls.helper.test.ts` › "passes a dropped event through as dropped"

### Requirement: WEB-53 — The Next config applies every optional capability's file

The web app SHALL build its Next.js config and then apply, in name order, the default export of
every `next-<capability>.config.ts` beside `next.config.ts`, naming no capability itself.

**Evidence:** `apps/web/next.config.ts:56-90`

#### Scenario: a capability file beside the config

- **GIVEN** a folder with two `next-<capability>.config.ts` files and one other file
- **WHEN** the config plugins of that folder are applied to a config
- **THEN** both change it, in name order, and the other file is not loaded
- **Test:** `apps/web/__tests__/next.config.test.ts` › "applies every next-<capability>.config.ts beside it, in name order"

#### Scenario: no capability file

- **GIVEN** a folder with no `next-<capability>.config.ts`
- **WHEN** the config plugins of that folder are applied
- **THEN** the config is returned as built
- **Test:** `apps/web/__tests__/next.config.test.ts` › "keeps the config as built when no capability file is beside it"

### Requirement: WEB-54 — The PostHog adapter keeps the port contract

The web app SHALL ship a PostHog adapter that passes the observability port contract of
packages/tooling with its SDK replaced at its module.

**Evidence:** `apps/web/src/lib/observability/createPostHogObservability.adapter.ts:30-80`

#### Scenario: the PostHog adapter

- **GIVEN** the PostHog adapter, with and without a key
- **WHEN** the port contract runs against it
- **THEN** every case passes
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "the observability port contract"

### Requirement: WEB-55 — One setting chooses the PostHog consent mode

The web app SHALL read its PostHog consent mode from `NEXT_PUBLIC_POSTHOG_CONSENT` through its
constant file: `granted` when the value is absent or empty, and `granted`, `opt-in` or `memory`
when it names one, initialising PostHog in `granted` mode with the options it had before this
setting existed. It SHALL throw a configuration error that names the variable and the accepted
values when, with a key set, the value names anything else, on the server too.

**Evidence:** `apps/web/src/lib/posthog/posthogClient.constant.ts:32-41`, `apps/web/src/lib/posthog/resolveConsentMode.helper.ts:11-23`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:49-51`

#### Scenario: no setting

- **GIVEN** a key and no consent mode
- **WHEN** the client is initialised
- **THEN** its options are exactly the ones it had before the setting existed
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps the granted options when no consent mode is set"

#### Scenario: `granted` named

- **GIVEN** a key and the consent mode `granted`
- **WHEN** the client is initialised
- **THEN** its options equal those of no setting
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "starts the granted mode with the same options as no setting"

#### Scenario: reading the value

- **GIVEN** an absent, an empty and each known value
- **WHEN** the mode is resolved
- **THEN** absent and empty read as `granted`, and each known value as itself
- **Test:** `apps/web/src/lib/posthog/__tests__/resolveConsentMode.helper.test.ts` › "reads an absent or empty consent mode as granted"
- **Test:** `apps/web/src/lib/posthog/__tests__/resolveConsentMode.helper.test.ts` › "reads each consent mode it knows"

#### Scenario: an unknown value

- **GIVEN** an unknown value
- **WHEN** the mode is resolved, and when the client module loads with a key in the browser and
  on the server
- **THEN** each throws an error naming `NEXT_PUBLIC_POSTHOG_CONSENT`, the value and the three
  accepted modes, and the SDK is never initialised
- **Test:** `apps/web/src/lib/posthog/__tests__/resolveConsentMode.helper.test.ts` › "throws a configuration error for an unknown consent mode"
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "refuses to load with an unknown consent mode, on the server too"

### Requirement: WEB-56 — Each consent mode maps onto the SDK's options

The web app SHALL load no SDK in `opt-in` mode until consent is granted, through the consent API
(WEB-57) or by a grant recorded on an earlier visit, which loads it at start; it SHALL then
initialise PostHog with `opt_out_capturing_by_default` and `opt_out_persistence_by_default` set,
so it captures and stores nothing until it is opted in. In `memory` mode it SHALL initialise
PostHog with `persistence: 'memory'`, so it captures but keeps no cookie, local storage or session
storage. Each mode adds nothing else to the `granted` options.

**Evidence:** `apps/web/src/lib/posthog/posthogClient.constant.ts:45-52`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:100-119`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:146-156`, `apps/web/src/lib/posthog/grantRecord.adapter.ts:23-28`

#### Scenario: `opt-in` before a grant

- **GIVEN** a key, the consent mode `opt-in` and no recorded grant
- **WHEN** the client module loads in the browser
- **THEN** the SDK module is not loaded
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "does not load PostHog in opt-in mode before a grant"

#### Scenario: `opt-in`

- **GIVEN** a key and the consent mode `opt-in`
- **WHEN** the client is started, as a grant starts it
- **THEN** its options are the `granted` ones with capture and persistence opted out by default
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "starts opt-in mode opted out of capture and persistence"

#### Scenario: a grant from an earlier visit

- **GIVEN** a key, the consent mode `opt-in` and a grant recorded by an earlier visit
- **WHEN** the client module loads in the browser
- **THEN** the SDK module is loaded and initialised
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "loads PostHog at start in opt-in mode after a grant from an earlier visit"

#### Scenario: `memory`

- **GIVEN** a key and the consent mode `memory`
- **WHEN** the client is initialised
- **THEN** its options are the `granted` ones with memory persistence
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "starts memory mode with memory persistence"

### Requirement: WEB-57 — The consent API grants, revokes and reads the status

The web app SHALL export a consent API, the `IConsentPort` of packages/core, from its
observability barrel, bound to PostHog in the composition root `consent.adapter.ts`. In `opt-in`
mode with a key in the browser, `grant` SHALL load the SDK (WEB-50), opt it in without an
`$opt_in` event and then record the grant in the browser's local storage; `revoke` SHALL remove
that record and stop the client at once, so every call made from then on is dropped (WEB-62), a
call held by a load in flight included, and then opt out the SDK it loaded, or the one that load
brings, pause its flags and reset it with a new device id, which clears every value it stored and
its stored choice and, with the flags paused, requests no flags; a later grant SHALL opt the same
SDK in again and, after a revoke paused them, resume the flags and reload them once; when a revoke
and a grant overlap a load, the later one SHALL decide; and `getStatus` SHALL read `denied` after a
revoke on the same page, `granted` while the record holds a grant or after a grant on the same
page, the browser blocking the record included, and `pending` otherwise. In `granted` and `memory`
mode, without a key and on the server, `getStatus` SHALL read `not-required`, and `grant` and
`revoke` SHALL load nothing and call nothing on PostHog.

**Evidence:** `apps/web/src/lib/observability/createPostHogConsent.adapter.ts:40-92`, `apps/web/src/lib/observability/createPostHogConsent.constant.ts:8-26`, `apps/web/src/lib/posthog/grantRecord.adapter.ts:23-43`, `apps/web/src/lib/posthog/grantRecord.constant.ts:4-6`, `apps/web/src/lib/observability/consent.adapter.ts:7`, `apps/web/src/lib/observability/index.ts:1`

#### Scenario: before a choice

- **GIVEN** a key and the consent mode `opt-in`
- **WHEN** the status is read before any grant or revoke
- **THEN** it is `pending` and the SDK module was not loaded
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "reads pending and loads nothing before a choice in opt-in mode"

#### Scenario: a grant

- **GIVEN** a key and the consent mode `opt-in`
- **WHEN** consent is granted twice
- **THEN** the SDK module is loaded and initialised once, PostHog is opted in with no opt-in
  event, its flags are left as the SDK loads them, the grant is recorded and the status reads
  `granted`
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "grant loads PostHog once, opts it in without an opt-in event and reads granted"

#### Scenario: a grant from an earlier visit

- **GIVEN** a key, the consent mode `opt-in` and a grant recorded by an earlier visit
- **WHEN** the status is read
- **THEN** it is `granted`
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "reads granted after a grant from an earlier visit"

#### Scenario: a revoke

- **GIVEN** a key, the consent mode `opt-in` and a grant
- **WHEN** consent is revoked, and an error is captured after it
- **THEN** PostHog is opted out, then reset with a new device id, the record is gone, the error
  never reaches PostHog and the status reads `denied`
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "revoke opts PostHog out, resets it with a new device id, stops it and reads denied"

#### Scenario: no flags after a revoke

- **GIVEN** a key, the consent mode `opt-in` and a grant
- **WHEN** consent is revoked
- **THEN** the flags are paused before the reset and are not reloaded
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a revoke pauses the flags before the reset, so it requests none"

#### Scenario: a call during a revoke's load

- **GIVEN** a key, the consent mode `opt-in` and a grant recorded by an earlier visit, so the SDK
  loads at start
- **WHEN** consent is revoked while the SDK loads, and an error is captured after it
- **THEN** the error never reaches PostHog, the SDK is opted out once it loads, the record is gone
  and the status reads `denied`
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "drops every call made after a revoke while the SDK loads"

#### Scenario: a grant while the browser blocks site data

- **GIVEN** a key, the consent mode `opt-in` and a browser that blocks site data
- **WHEN** consent is granted
- **THEN** PostHog is opted in and the status reads `granted`
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "reads granted after a grant while the browser blocks site data"

#### Scenario: a grant after a revoke

- **GIVEN** a key, the consent mode `opt-in`, a grant and a revoke
- **WHEN** consent is granted again
- **THEN** PostHog is opted in again, the SDK module was loaded and initialised once, and the
  status reads `granted`
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "grants again after a revoke with the SDK it already loaded"

#### Scenario: the flags after a grant that follows a revoke

- **GIVEN** a key, the consent mode `opt-in`, a grant and a revoke
- **WHEN** consent is granted again
- **THEN** the flags are resumed after PostHog is opted in and reloaded once
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a grant after a revoke resumes the flags and reloads them once"

#### Scenario: a revoke and a grant during a load

- **GIVEN** a key, the consent mode `opt-in` and a grant recorded by an earlier visit, so the SDK
  loads at start
- **WHEN** consent is revoked and then granted before the load ends
- **THEN** PostHog is not opted out, the grant stays recorded and the status reads `granted`
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "keeps a grant made while a revoke waits for the load"

#### Scenario: a mode that asks no consent

- **GIVEN** a key and the consent mode `granted`, then `memory`
- **WHEN** consent is granted, revoked and read
- **THEN** PostHog receives no consent call and the status reads `not-required`
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "changes nothing and reads not-required outside opt-in mode"

#### Scenario: no client

- **GIVEN** the consent mode `opt-in` and no key, then a key and no `window`
- **WHEN** consent is granted, revoked and read
- **THEN** nothing throws, the SDK module is never loaded and the status reads `not-required`
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "changes nothing and reads not-required without a key"
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "changes nothing and reads not-required on the server"

#### Scenario: the composition root

- **GIVEN** a key, the consent mode `opt-in` and the SDK replaced at its module
- **WHEN** consent is granted through the barrel's `consent`
- **THEN** PostHog is opted in
- **Test:** `apps/web/src/lib/observability/__tests__/consent.adapter.test.ts` › "binds the PostHog consent by default"

<!-- region i18n -->

### Requirement: WEB-58 — A client block translates through the app's translator

The web app SHALL give every client component one translator, `useAppTranslator()` of
`apps/web/src/lib/i18n/`, that implements IAppTranslator of packages/i18n over the translation
context `AppI18nProvider` gives: `t` returns the message of a key in the active locale's catalog
with its ICU values filled, `has` tells a key that catalog holds from a string it lacks, and
`locale` is the active supported language. `AppI18nProvider` gives its children the locale and the
catalog it is handed, formatting in the UTC time zone.

**Evidence:** `apps/web/src/lib/i18n/useAppTranslator.hook.ts:11-21`, `apps/web/src/lib/i18n/AppI18nProvider.provider.tsx:14-26`, `apps/web/src/lib/i18n/AppI18nProvider.type.ts:5`, `apps/web/src/lib/i18n/locale.helper.ts:15-22`

#### Scenario: a message with a value

- **GIVEN** a block inside `AppI18nProvider` given the Spanish locale and its catalog
- **WHEN** it calls `t` with a key and an ICU value
- **THEN** it gets the Spanish message with the value in place
- **Test:** `apps/web/src/lib/i18n/__tests__/useAppTranslator.hook.test.tsx` › "formats a message of the active catalog with its values"

#### Scenario: a key the catalog lacks

- **GIVEN** the same block
- **WHEN** it calls `has` with a key of the catalog and with a string the catalog lacks
- **THEN** the first is true and the second false
- **Test:** `apps/web/src/lib/i18n/__tests__/useAppTranslator.hook.test.tsx` › "tells a key the active catalog holds from one it lacks"

#### Scenario: the active locale

- **GIVEN** the same block
- **WHEN** it reads `locale`
- **THEN** it is the Spanish language code
- **Test:** `apps/web/src/lib/i18n/__tests__/useAppTranslator.hook.test.tsx` › "reports the active locale"

#### Scenario: the provider

- **GIVEN** `AppI18nProvider` given a locale and its catalog
- **WHEN** a block inside it renders a message
- **THEN** the block shows that catalog's message
- **Test:** `apps/web/src/lib/i18n/__tests__/AppI18nProvider.provider.test.tsx` › "gives its children the locale and the catalog it is given"

### Requirement: WEB-59 — A server component translates through the same shape

The web app SHALL give every server component `getAppTranslator()` of
`apps/web/src/lib/i18n/appTranslator.adapter.ts`, an IAppTranslator of the request's locale and
catalog, and SHALL read the request's locale, reduced to a supported language, through
`getAppLocale()` and its catalog through `getAppMessages()`, the values the request config
resolves (WEB-14).

**Evidence:** `apps/web/src/lib/i18n/appTranslator.adapter.ts:15-36`, `apps/web/src/app/LocaleProviders.tsx:12-24`, `.agents/contracts/dependencies.json:85-90`

#### Scenario: a server component translates

- **GIVEN** a request whose locale is Spanish
- **WHEN** a server component awaits `getAppTranslator()` and calls `t`, `has` and `locale`
- **THEN** it gets the Spanish message with its values, true for a catalog key and false for
  another string, and the Spanish code
- **Test:** `apps/web/src/lib/i18n/__tests__/appTranslator.adapter.test.ts` › "gives a server component the translator of the request's locale"

#### Scenario: an unsupported request locale

- **GIVEN** a request locale the app does not support
- **WHEN** `getAppLocale()` resolves
- **THEN** it is the default language
- **Test:** `apps/web/src/lib/i18n/__tests__/appTranslator.adapter.test.ts` › "reduces the request's locale to a supported language"

#### Scenario: the request's catalog

- **GIVEN** a request whose catalog is the Spanish one
- **WHEN** `getAppMessages()` resolves
- **THEN** it is that catalog
- **Test:** `apps/web/src/lib/i18n/__tests__/appTranslator.adapter.test.ts` › "hands the request's catalog over"

### Requirement: WEB-60 — Only lib/i18n and the framework config files import next-intl

The web app SHALL import next-intl only in `apps/web/src/lib/i18n/**`, which holds the request
config `apps/web/src/lib/i18n/request.config.ts` that next-intl loads by path, and in
`apps/web/next.config.ts`, which loads its plugin; every other file, tests included, reaches
translation through `@/lib/i18n/…`, and a test of any other unit mocks that module or renders
through `renderWithIntl`, never next-intl.

**Evidence:** `.agents/contracts/dependencies.json:72-81`, `apps/web/src/lib/i18n/request.config.ts:1-7`, `apps/web/next.config.ts:5`, `apps/web/next.config.ts:16-18`, `eslint-dependency-seam-allowlist.json:1`

#### Scenario: a block outside the seam imports next-intl

- **GIVEN** a component, screen, hook or test outside those files that imports or mocks next-intl
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

<!-- endregion i18n -->

### Requirement: WEB-61 — The sampled screens keep their messages in both languages

The web app SHALL render the sign-in screen, the items dashboard with items, the items summary
and the error, empty, confirmation and offline blocks with the catalog messages, in the order
and with the values, that the record in `apps/web/src/test/__tests__/intl.helper.test.tsx` holds
for each language, taken at `571d25b`, and each of those messages SHALL show the copy its
language's catalog holds.

**Evidence:** `apps/web/src/test/__tests__/intl.helper.test.tsx:128-171`, `apps/web/src/test/__tests__/intl.helper.test.tsx:173-269`, `apps/web/src/test/intl.helper.tsx:53-62`

#### Scenario: the messages behind the text

- **GIVEN** a catalog whose every message is its own key, in English and in Spanish
- **WHEN** each sample renders with it
- **THEN** its visible text and accessible labels equal the record for that language
- **Test:** `apps/web/src/test/__tests__/intl.helper.test.tsx` › "every sample shows the messages it showed at the base, in both languages"

#### Scenario: the copy of each language

- **GIVEN** the real English and Spanish catalogs
- **WHEN** each sample renders with one of them
- **THEN** its visible text and accessible labels are the record with every message in that
  catalog's copy
- **Test:** `apps/web/src/test/__tests__/intl.helper.test.tsx` › "every sample shows the copy its catalog holds, in both languages"

### Requirement: WEB-62 — PostHog calls wait for the SDK in a bounded queue, or are dropped

The web app's PostHog observability adapter SHALL scrub every payload with `scrubPII` when it is
called, and then: hand the call to the SDK at once while the SDK is loaded; while the SDK is
loading, hold it in a queue of at most `POSTHOG_PENDING_CALLS_LIMIT` calls, dropping the oldest
when the queue is full, and hand every held call to the SDK in order once it loads, each on its
own, so a held call that throws drops only itself and the start still resolves to the client, or
drop them all if it fails to load; and drop it while no load has started: without a key, on the
server, in `opt-in` mode before a grant and after a revoke.

**Evidence:** `apps/web/src/lib/observability/createPostHogObservability.adapter.ts:30-80`, `apps/web/src/lib/posthog/deferredClient.helper.ts:18-100`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:65-66`, `apps/web/src/lib/posthog/posthogClient.constant.ts:56`

#### Scenario: the SDK loading

- **GIVEN** a key, the consent mode `granted` and an SDK that has not loaded yet
- **WHEN** an error, a message, a breadcrumb and a user are captured with an email, and the SDK
  then loads
- **THEN** the SDK receives each of them in the order they were made, with the email redacted
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "hands the calls made while PostHog loads to it in order, scrubbed"

#### Scenario: a held call that throws

- **GIVEN** a load in flight and three held calls, the second of which throws
- **WHEN** the load ends
- **THEN** the first and the third reach the client in order, and the start resolves to it
- **Test:** `apps/web/src/lib/posthog/__tests__/deferredClient.helper.test.ts` › "runs each held call on its own when one throws"

#### Scenario: a full queue

- **GIVEN** a key, the consent mode `granted` and an SDK that has not loaded yet
- **WHEN** one error more than `POSTHOG_PENDING_CALLS_LIMIT` is captured, and the SDK then loads
- **THEN** the SDK receives the last `POSTHOG_PENDING_CALLS_LIMIT` errors in order, and not the
  first
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "drops the oldest call when the queue is full"

#### Scenario: a failed load

- **GIVEN** a key, the consent mode `granted` and an SDK whose module fails to load
- **WHEN** an error is captured before the failure and another after it
- **THEN** nothing throws and nothing is delivered
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "drops the held calls when PostHog fails to load"

#### Scenario: before a grant

- **GIVEN** a key and the consent mode `opt-in`
- **WHEN** an error is captured, and consent is then granted
- **THEN** the SDK loads and receives no exception
- **Test:** `apps/web/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "drops every call in opt-in mode before a grant"

### Requirement: WEB-63 — The query hooks take and return the app's own types

The web app SHALL give every query and mutation one API of its own in `apps/web/src/lib/query/`:
`useAppQuery` takes `IAppQueryParams`, a `key`, a `query` that is a function or `undefined`
(WEB-95), an optional `adapter` called as `adapter({ dto })` whose result the cache keeps and the
view reads, and the optional `staleTime`, `retry`, `networkMode` (`online`, `always` or
`offlineFirst`) and `keepPreviousData`, each forwarded to the query, and returns
`IAppQueryResult`, only `data`, `error`, `isError`, `isFetching` (a fetch in flight: the first
load, or a reload over the data shown), `isLoading`, `isSuccess` and `refetch`; `useAppMutation`
takes `IAppMutationParams`, a `key`, a `mutation` and the optional `invalidates` (WEB-96), `gcTime`,
an `adapter` called as `adapter({ dto })` whose result the cache keeps and the callbacks receive,
and `onMutate`, `onSuccess`, `onError` and `onSettled` callbacks, each called with one object
holding the `params` and the `result` or the `error`, and returns `IAppMutationResult`, only
`data`, `error`, `isError`, `isPending`, `isSuccess`, `mutate` and `reset`. The generics SHALL be
inferred from the arguments, an option left out SHALL keep the query client's default, each hook
SHALL return the same result object while none of its fields changed, and no type of TanStack
Query is part of either, nor of any public type of `apps/web/src/lib/query/` (SEAM-17).

**Evidence:** `apps/web/src/lib/query/useAppQuery.type.ts:23-57`, `apps/web/src/lib/query/useAppQuery.hook.ts:25-77`, `apps/web/src/lib/query/useAppMutation.type.ts:36-78`, `apps/web/src/lib/query/useAppMutation.hook.ts:28-93`

#### Scenario: a query's result

- **GIVEN** a query that resolves
- **WHEN** `useAppQuery` settles
- **THEN** its result holds exactly the fields of `IAppQueryResult`, the data among them
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "returns only the fields of the app's own query result"

#### Scenario: an adapter maps the DTO

- **GIVEN** a query whose DTO is a list of rows, and an adapter to their count
- **WHEN** it settles
- **THEN** the view reads the count, and the adapter received `{ dto }`
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands the view what its adapter makes of the DTO"

#### Scenario: an adapter whose input is not the query's output

- **GIVEN** an adapter whose `dto` type differs from the query's result
- **WHEN** the call is type-checked
- **THEN** it does not compile
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "refuses at compile time an adapter whose input is not the query's output"

#### Scenario: a retried query

- **GIVEN** a query with `retry: 1`, on a client that retries none, whose source fails once
- **WHEN** it settles
- **THEN** it ran twice and holds the second run's data
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "retries a failed query as many times as retry says"

#### Scenario: the previous data while a new key loads

- **GIVEN** a query with `keepPreviousData` that loaded one key
- **WHEN** it moves to a key whose query has not resolved
- **THEN** it still holds the first key's data and is not loading
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the previous key's data while the next key loads, with keepPreviousData"

#### Scenario: the freshness and the network mode

- **GIVEN** a query with a `staleTime` of a minute and `networkMode: 'always'`
- **WHEN** it settles
- **THEN** the cached query holds both options and is still fresh
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands staleTime and networkMode to the query"

#### Scenario: an option left out

- **GIVEN** a query that passes none of the optional options, on the app's query client
- **WHEN** it settles
- **THEN** the cached query holds every default of that client
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the client's defaults for every option it leaves out"

#### Scenario: a stable query result

- **GIVEN** a settled query
- **WHEN** its component renders again with nothing changed
- **THEN** it reads the same result object
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged"

#### Scenario: a mutation's result

- **GIVEN** a mutation that resolves
- **WHEN** `useAppMutation` settles
- **THEN** its result holds exactly the fields of `IAppMutationResult`, the data among them
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "returns only the fields of the app's own mutation result"

#### Scenario: the caller's callbacks

- **GIVEN** a mutation with an `onSuccess` and an `onError` callback, run once to success and
  once to failure
- **WHEN** each run settles
- **THEN** `onSuccess` receives one object with the result and the params, and `onError` one
  object with the error and the params
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller's callbacks one object with the outcome and the params"

#### Scenario: a mutation's adapter

- **GIVEN** a mutation whose service resolves to a DTO with a secret, and an adapter that keeps
  only the user id
- **WHEN** it succeeds
- **THEN** the result and the `onSuccess` callback hold only what the adapter made
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller what its adapter makes of the result"

#### Scenario: the library's argument lists

- **GIVEN** the callbacks `toMutationCallbacks` builds from callbacks that each take one object
- **WHEN** TanStack Query calls them with its own argument lists, and an `onMutate` was left out
- **THEN** each callback receives one object holding the error, the result and the params it was handed, and the built callbacks hold no `onMutate`
- **Test:** `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onError the error and the params TanStack Query passes as arguments"
- **Test:** `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onMutate the params TanStack Query passes as an argument"
- **Test:** `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "leaves onMutate out when none is given, so the client default stays"
- **Test:** `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSettled the result, the error and the params TanStack Query passes as arguments"
- **Test:** `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSuccess the result and the params TanStack Query passes as arguments"

#### Scenario: before the mutation and once it settles

- **GIVEN** a mutation with an `onMutate` and an `onSettled` callback, run once to success and
  once to failure
- **WHEN** each run settles
- **THEN** `onMutate` received the params before the mutation ran, and `onSettled` the result,
  the error and the params of each run
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the caller's onMutate with the params first, and onSettled with the outcome"

#### Scenario: the mutation key

- **GIVEN** a mutation with a `key`
- **WHEN** it runs
- **THEN** the mutation cache holds it under that key
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "caches the mutation under its key"

#### Scenario: the callbacks of one call

- **GIVEN** a mutation run with an `onSettled` for that call
- **WHEN** the call settles
- **THEN** that `onSettled` runs once
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the onSettled of one mutate call once that call settles"

#### Scenario: a reset

- **GIVEN** a mutation that succeeded
- **WHEN** `reset` is called
- **THEN** it holds no data and is neither a success nor an error
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "reset clears the outcome of the last run"

#### Scenario: a stable mutation result

- **GIVEN** a mutation
- **WHEN** its component renders again with nothing changed
- **THEN** it reads the same result object
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged"

### Requirement: WEB-64 — The app provides its query client and tells a keyed mutation runs

The web app SHALL give a tree the query client `createQueryClient` builds through `AppQueryProvider`
of `apps/web/src/lib/query/`, as the opaque `AppQueryClientType` that only
`apps/web/src/lib/query/appQueryClient.adapter.ts` turns into TanStack's client and back, and
SHALL give every hook `useIsAppMutating`, true while a mutation whose key equals the one it is
handed runs, and false for a mutation under a longer key and once that mutation settled. A hook
SHALL refresh data after a write only through the `invalidates` of its mutation (WEB-96).

**Evidence:** `apps/web/src/lib/query/AppQueryProvider.provider.tsx:15-24`, `apps/web/src/lib/query/appQueryClient.type.ts:10-12`, `apps/web/src/lib/query/appQueryClient.adapter.ts:6-17`, `apps/web/src/lib/query/useIsAppMutating.hook.ts:11-12`

#### Scenario: the provider

- **GIVEN** `AppQueryProvider` handed a query client
- **WHEN** a hook inside it runs a query through `useAppQuery`
- **THEN** the query's data is cached in that client
- **Test:** `apps/web/src/lib/query/__tests__/AppQueryProvider.provider.test.tsx` › "gives its tree the query client it is handed"

#### Scenario: the opaque client

- **GIVEN** a TanStack client wrapped as the app's client
- **WHEN** it is unwrapped
- **THEN** it is the same client
- **Test:** `apps/web/src/lib/query/__tests__/appQueryClient.adapter.test.ts` › "hands back the client it wrapped"

#### Scenario: a running keyed mutation

- **GIVEN** a mutation under the key `['items', 'detail']` whose mutation has not resolved
- **WHEN** `useIsAppMutating` reads that key and its prefix `['items']`, and then the mutation
  resolves
- **THEN** it is true for the exact key and false for the prefix while it runs, and false for
  the key once it settled
- **Test:** `apps/web/src/lib/query/__tests__/useIsAppMutating.hook.test.ts` › "is true while a mutation of exactly that key runs, and false once it settles"

### Requirement: WEB-65 — Every store is created through createAppStore

The web app SHALL create every store under `apps/web/src/stores/` through `createAppStore` of
`apps/web/src/lib/store/createAppStore.helper.ts`, whose initializer receives `{ get, set }` and
whose store is a hook that returns the value its selector reads and renders again when that value
changes, with `getState`, `setState` and `getInitialState`, and a `useShallow` that returns the
same object for a selection while each of its fields is unchanged; a store created with `persist`
SHALL keep the fields its `partialize` names in local storage under its `name`, and a store
created later with that name SHALL start with them.

**Evidence:** `apps/web/src/lib/store/createAppStore.helper.ts:17-59`, `apps/web/src/lib/store/createAppStore.type.ts:49-61`, `apps/web/src/stores/ui.store.ts:48-54`, `apps/web/src/stores/auth.store.ts:36-41`

#### Scenario: a selector's reader

- **GIVEN** a component reading one value of a store through a selector
- **WHEN** an action of the store changes that value
- **THEN** the component reads the new value
- **Test:** `apps/web/src/lib/store/__tests__/createAppStore.helper.test.ts` › "re-renders a selector's reader when its value changes"

#### Scenario: a shallow selection

- **GIVEN** a component reading an object of two fields through `useShallow`
- **WHEN** it renders again, and then another field of the store changes
- **THEN** it reads the same object each time, and a new one once a selected field changes
- **Test:** `apps/web/src/lib/store/__tests__/createAppStore.helper.test.ts` › "keeps the same object for a shallow selection while its fields are unchanged"

#### Scenario: the state outside React

- **GIVEN** a store whose action reads the state through `get`
- **WHEN** `setState` changes a field and the action runs
- **THEN** `getState` reads both changes, and `getInitialState` still reads the initial state
- **Test:** `apps/web/src/lib/store/__tests__/createAppStore.helper.test.ts` › "reads and updates the state outside React"

#### Scenario: a persisted store

- **GIVEN** a store created with `persist`, a name and a `partialize` that keeps one field
- **WHEN** both fields change, and a store is created again with that name
- **THEN** local storage holds only the kept field under the name, and the new store starts
  with it
- **Test:** `apps/web/src/lib/store/__tests__/createAppStore.helper.test.ts` › "keeps the fields partialize names in local storage, and starts from them"

### Requirement: WEB-66 — Only lib/query imports TanStack Query, and only createAppStore zustand

The web app SHALL import `@tanstack/react-query` only in `apps/web/src/lib/query/**` and zustand
only in `apps/web/src/lib/store/createAppStore.helper.ts`; every other file, the providers, the
hooks, the stores and their tests included, reaches them through `@/lib/query/…` and
`createAppStore`, and a test of any other unit renders through `createQueryWrapper` of
`apps/web/src/test/query.helper.tsx` or mocks the project module.

**Evidence:** `.agents/contracts/dependencies.json:109-113`, `.agents/contracts/dependencies.json:115-118`

#### Scenario: a file outside the seams imports either library

- **GIVEN** a provider, hook, store, screen or test outside those files that imports or mocks
  `@tanstack/react-query` or zustand
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

### Requirement: WEB-70 — A ui block's variant props are its own unions, held to its tv config

The web app SHALL type the variant props of every `ui/` block whose props pick an option of a
variant built with the shared `tv` (Avatar, Button, Chip, ConfirmDialog, GlassCard, IconButton,
LoadingSkeleton, Modal, StatusBadge, StatusMessage and Text) with unions its `*.type.ts`
declares, each derived from an `as const` object its `*.constant.ts` holds of the option names of
one variant of its `tv` config (Avatar's sizes from the `AVATAR_SIZES` tuple, a list of numbers),
so the block's public type names no type of
`tailwind-variants`; typecheck SHALL fail when a union and its config disagree, through the
`VariantUnionsType` of `src/components/ui/variants.type.ts`; `variants.helper.ts` beside it is the one file that imports
`tailwind-variants`, type-only imports included.

**Evidence:** `apps/web/src/components/ui/variants.helper.ts:2`, `apps/web/src/components/ui/variants.type.ts:14`, `apps/web/src/components/ui/Button/Button.constant.ts:4-8`, `apps/web/src/components/ui/Button/Button.type.ts:8-36`, `apps/web/src/components/ui/Text/Text.type.ts:26`, `.agents/contracts/dependencies.json:165-168`

#### Scenario: a block's unions match its config

- **GIVEN** a `ui/` block whose props took the kit's variant props
- **WHEN** its unions and option objects are compared with the variants its `tv` config takes
- **THEN** each union equals the options of its variant, each object's values (and Avatar's size
  tuple) list them, and no variant is left out
- **Test:** `apps/web/src/components/ui/Avatar/__tests__/Avatar.constant.test.ts` › "its variant unions are the variants of its tv config"
- **Test:** `apps/web/src/components/ui/Button/__tests__/Button.constant.test.ts` › "its variant unions are the variants of its tv config"
- **Test:** `apps/web/src/components/ui/Chip/__tests__/Chip.constant.test.ts` › "its variant unions are the variants of its tv config"
- **Test:** `apps/web/src/components/ui/ConfirmDialog/__tests__/ConfirmDialog.constant.test.ts` › "its variant unions are the variants of its tv config"
- **Test:** `apps/web/src/components/ui/GlassCard/__tests__/GlassCard.constant.test.ts` › "its variant unions are the variants of its tv config"
- **Test:** `apps/web/src/components/ui/IconButton/__tests__/IconButton.constant.test.ts` › "its variant unions are the variants of its tv config"
- **Test:** `apps/web/src/components/ui/LoadingSkeleton/__tests__/LoadingSkeleton.constant.test.ts` › "its variant unions are the variants of its tv config"
- **Test:** `apps/web/src/components/ui/Modal/__tests__/Modal.constant.test.ts` › "its variant unions are the variants of its tv config"
- **Test:** `apps/web/src/components/ui/StatusBadge/__tests__/StatusBadge.constant.test.ts` › "its variant unions are the variants of its tv config"
- **Test:** `apps/web/src/components/ui/Text/__tests__/Text.constant.test.ts` › "its variant unions are the variants of its tv config"

#### Scenario: a union that disagrees with its config

- **GIVEN** a `tv` config and a union that drops one of its options, or adds one it lacks
- **WHEN** the union is compared with `VariantUnionsType` of the config
- **THEN** it is not equal, so the comparison a block's test makes fails the type check
- **Test:** `apps/web/src/components/ui/__tests__/variants.helper.test.ts` › "reads the variants a tv config takes, and tells a union that drops or adds an option from them"

#### Scenario: a file outside the helper imports the kit

- **GIVEN** a `ui/` type file that imports `VariantProps` from `tailwind-variants`
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

#### Scenario: the ui blocks keep their classes

- **GIVEN** the resolved class string of every `tv` export of every `ui/` style file, for every
  combination of its variants
- **WHEN** it is resolved after the change
- **THEN** it equals the string resolved before
- **Test:** Not covered — no committed test records every block's strings; the verify report
  records a one-off comparison before and after the change

### Requirement: WEB-72 — An image renders through the ui Image block

The web app SHALL render an image through the `Image` block of `src/components/ui/Image/`, which
takes a source, an alternative text, a width and a height, and optionally classes, a load-error
handler and priority, and renders them through `next/image`, a priority image loaded eagerly and
any other lazily; the logo SHALL render its asset through it, and only
`src/components/ui/Image/Image.component.tsx` SHALL import `next/image`, tests included.

**Evidence:** `apps/web/src/components/ui/Image/Image.component.tsx:1`, `apps/web/src/components/ui/Image/Image.component.tsx:17`, `apps/web/src/components/ui/Logo/Logo.component.tsx:5`, `apps/web/src/components/ui/Logo/Logo.component.tsx:32`, `.agents/contracts/dependencies.json:159-162`

#### Scenario: an image renders

- **GIVEN** the `Image` block with a source, an alternative text, a width and a height
- **WHEN** it renders
- **THEN** an image named by that text shows that source at that width and height
- **Test:** `apps/web/src/components/ui/Image/__tests__/Image.component.test.tsx` › "renders its source at its size under its alternative text"

#### Scenario: the image fails to load

- **GIVEN** the `Image` block with a load-error handler
- **WHEN** the image fails to load
- **THEN** the handler runs once
- **Test:** `apps/web/src/components/ui/Image/__tests__/Image.component.test.tsx` › "calls its error handler when the image fails to load"

#### Scenario: a priority image

- **GIVEN** one `Image` with priority and one without
- **WHEN** they render
- **THEN** the first is not lazy-loaded and the second is
- **Test:** `apps/web/src/components/ui/Image/__tests__/Image.component.test.tsx` › "loads a priority image eagerly and any other lazily"

#### Scenario: the logo renders its asset

- **GIVEN** the logo, with its asset slot
- **WHEN** it renders, and when its asset fails to load
- **THEN** it shows the asset named by the logo label, then the brand wordmark
- **Test:** `apps/web/src/components/ui/Logo/__tests__/Logo.component.test.tsx` › "renders the asset slot image by default"
- **Test:** `apps/web/src/components/ui/Logo/__tests__/Logo.component.test.tsx` › "falls back to the brand wordmark when the asset errors"

#### Scenario: a file outside the block imports next/image

- **GIVEN** a component, screen or test outside the `Image` block that imports or mocks `next/image`
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

### Requirement: WEB-73 — A client block navigates through the app's router

The web app SHALL give a client block its router through `useAppRouter` of
`src/lib/routing/`, typed by the app's own `IAppRouter`: `push(href)` navigates to a route of the
app adding a history entry, `replace(href)` navigates replacing the current one, and `refresh()`
renders the current route again on the server, each handed to Next's router with that one
argument; it SHALL expose only those three methods, and return the same router across renders
while Next's router is the same. An `href` is an `AppRouteType`, a path the typed routes of
`next.config.ts` check. The sign-in mutation replaces the route and the language switcher
refreshes it through this router (WEB-13, WEB-16).

**Evidence:** `apps/web/src/lib/routing/useAppRouter.hook.ts:13-24`, `apps/web/src/lib/routing/appRouter.type.ts:8-18`, `apps/web/src/lib/routing/index.ts:1-2`, `apps/web/src/components/ui/LanguageSwitcher/useLanguageSwitcher.hook.ts:35`, `apps/web/src/components/ui/LanguageSwitcher/useLanguageSwitcher.hook.ts:45`, `apps/web/src/screens/Login/hooks/useSignIn.hook.ts:26`, `apps/web/src/screens/Login/hooks/useSignIn.hook.ts:35`, `apps/web/src/test/routing.helper.ts:17-26`

#### Scenario: a navigation reaches Next's router

- **GIVEN** the app's router over a Next router whose methods are spies
- **WHEN** a block pushes `/login`, replaces the route with `/` and refreshes
- **THEN** Next's `push` receives `/login` once, its `replace` receives `/` once, and its
  `refresh` runs once with no argument
- **Test:** `apps/web/src/lib/routing/__tests__/useAppRouter.hook.test.ts` › "pushes and replaces a route and refreshes the current one through the Next router"

#### Scenario: only the app's own methods

- **GIVEN** the app's router over a Next router that also has `prefetch`, `back` and `forward`
- **WHEN** its methods are listed and its type is read
- **THEN** it has `push`, `refresh` and `replace` only, and its type is `IAppRouter`
- **Test:** `apps/web/src/lib/routing/__tests__/useAppRouter.hook.test.ts` › "exposes only push, refresh and replace, typed by the app"

#### Scenario: the router is stable

- **GIVEN** a block that reads the app's router
- **WHEN** it renders again with the same Next router
- **THEN** it receives the same router object
- **Test:** `apps/web/src/lib/routing/__tests__/useAppRouter.hook.test.ts` › "returns the same router across renders"

#### Scenario: the callers keep their navigation

- **GIVEN** the sign-in mutation and the language switcher, with `@/lib/routing` mocked through
  `createRoutingDouble` of `apps/web/src/test/routing.helper.ts`
- **WHEN** a sign-in succeeds, and when the language button is pressed
- **THEN** the route is replaced with `/` once, and the router refreshes once
- **Test:** `apps/web/src/screens/Login/hooks/__tests__/useSignIn.hook.test.ts` › "replaces the route with the home page and keeps no token"
- **Test:** `apps/web/src/components/ui/LanguageSwitcher/__tests__/useLanguageSwitcher.hook.test.ts` › "cycling from en advances to es and writes the cookie"

### Requirement: WEB-74 — A cached function sets its cache policy through lib/cache

The web app SHALL set the life profile and the tags of a function under `'use cache'` through
`applyCachePolicy({ life, tags })` of `src/lib/cache/`, which the function calls once while it
runs: `life` is one of the app's `CACHE_LIFE` profiles, the seven Next ships (`default`,
`seconds`, `minutes`, `hours`, `days`, `weeks` and `max`), and `tags` the strings an on-demand
revalidation purges the result by; it SHALL hand the profile to Next's `cacheLife` once and every
tag to Next's `cacheTag` in one call.

**Evidence:** `apps/web/src/lib/cache/cachePolicy.adapter.ts:11-19`, `apps/web/src/lib/cache/cachePolicy.adapter.ts:26-29`, `apps/web/src/lib/cache/cachePolicy.constant.ts:6-14`, `apps/web/src/lib/cache/cachePolicy.type.ts:3-11`, `apps/web/src/lib/cache/index.ts:1-2`

#### Scenario: a policy reaches the framework cache

- **GIVEN** `next/cache` replaced at its module by spies
- **WHEN** `applyCachePolicy` runs with the `hours` profile and two tags
- **THEN** `cacheLife` receives `hours` once and `cacheTag` receives both tags in one call
- **Test:** `apps/web/src/lib/cache/__tests__/cachePolicy.adapter.test.ts` › "hands its life profile and every tag to the framework cache, once each"

#### Scenario: every profile under its own name

- **GIVEN** `next/cache` replaced at its module by spies
- **WHEN** `applyCachePolicy` runs once with each profile of `CACHE_LIFE`
- **THEN** `cacheLife` receives each profile's own name, in that order
- **Test:** `apps/web/src/lib/cache/__tests__/cachePolicy.adapter.test.ts` › "sets every profile of the app under its own name"

#### Scenario: the profiles are the app's own

- **GIVEN** the app's `CACHE_LIFE`
- **WHEN** its values and the type `applyCachePolicy` takes are read
- **THEN** they are the seven profiles Next ships, and the policy names no type of `next/cache`
- **Test:** `apps/web/src/lib/cache/__tests__/cachePolicy.adapter.test.ts` › "takes one of the seven life profiles Next ships, under the app's own type"

### Requirement: WEB-75 — Only lib/routing imports next/navigation, and only lib/cache next/cache

The web app SHALL import `next/navigation` only in `apps/web/src/lib/routing/useAppRouter.hook.ts`
and `next/cache` only in `apps/web/src/lib/cache/cachePolicy.adapter.ts`, type-only imports
included; every other file, tests included, reaches them through `@/lib/routing` and
`@/lib/cache`, and a test of any other unit mocks that module, the router through
`createRoutingDouble` of `apps/web/src/test/routing.helper.ts`, never the framework's.

**Evidence:** `.agents/contracts/dependencies.json:61-64`, `.agents/contracts/dependencies.json:67-70`, `eslint-dependency-seam-allowlist.json:1`

#### Scenario: a file outside the seams imports either subpath

- **GIVEN** a component, hook, service, screen or test outside those files that imports or mocks
  `next/navigation` or `next/cache`
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

<!-- region supabase -->

### Requirement: WEB-80 — The Supabase clients are the opaque backend client

The web app SHALL type the clients of `src/lib/supabase/` as the opaque `BackendClientType` of
packages/supabase (SUPABASE-30): `getSupabaseClient` of `client.adapter.ts` returns one and
`createServerClient` of `server.adapter.ts` resolves to one, so no type of the app names the
Supabase client or a Supabase generic; the browser's auth gateway SHALL be built over the very
client `getSupabaseClient` creates (WEB-20).

**Evidence:** `apps/web/src/lib/supabase/client.adapter.ts:23-27`, `apps/web/src/lib/supabase/server.adapter.ts:15`, `apps/web/src/lib/supabase/authGateway.adapter.ts:98-100`, `packages/supabase/src/backendClient.type.ts:9-11`

#### Scenario: the browser client's type

- **GIVEN** the browser client adapter
- **WHEN** the type of the client it returns is read
- **THEN** it is `BackendClientType`
- **Test:** `apps/web/src/lib/supabase/__tests__/client.adapter.test.ts` › "types the client as the opaque backend client"

#### Scenario: the server client's type

- **GIVEN** the server client adapter
- **WHEN** the type of the client it resolves to is read
- **THEN** it is `BackendClientType`
- **Test:** `apps/web/src/lib/supabase/__tests__/server.adapter.test.ts` › "types the server client as the opaque backend client"

#### Scenario: the gateway over the browser client

- **GIVEN** a browser with both public Supabase settings
- **WHEN** the gateway is requested
- **THEN** the Supabase auth gateway is created over the same client the browser client adapter
  created and returns
- **Test:** `apps/web/src/lib/supabase/__tests__/authGateway.adapter.test.ts` › "hands the gateway the very client the browser client adapter creates"

<!-- endregion supabase -->

<!-- region sentry -->

### Requirement: WEB-81 — The Sentry adapter scrubs PII and stays silent without a DSN

The web app's Sentry adapter, the optional provider of the `sentry` capability, SHALL send
errors, messages, breadcrumbs and the user to Sentry only when `NEXT_PUBLIC_SENTRY_DSN` is set,
passing every context, breadcrumb payload and user through `scrubPII` from packages/core first.

**Evidence:** `apps/web/src/lib/observability/createSentryObservability.adapter.ts:14-55`

#### Scenario: an error is captured

- **GIVEN** a DSN is set
- **WHEN** an error is captured with a context holding an email
- **THEN** Sentry receives the error with the email redacted
- **Test:** `apps/web/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "captureError forwards the exception to Sentry"
- **Test:** `apps/web/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "captureError scrubs PII from the context before sending"

#### Scenario: the user and breadcrumbs are scrubbed

- **GIVEN** a DSN is set
- **WHEN** a user or a breadcrumb holding an email is sent
- **THEN** Sentry receives it with the email redacted
- **Test:** `apps/web/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "setUser scrubs PII from the user payload"
- **Test:** `apps/web/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "addBreadcrumb scrubs PII from breadcrumb data"

#### Scenario: no DSN

- **GIVEN** no DSN
- **WHEN** every observability method is called
- **THEN** Sentry receives nothing
- **Test:** `apps/web/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "all methods no-op when the DSN is absent"

### Requirement: WEB-82 — The Sentry SDK scrubs every event in every runtime

The web app SHALL initialise Sentry in the browser, Node and edge runtimes, the last two loaded by
the instrumentation hook, enabled only when `NEXT_PUBLIC_SENTRY_DSN` is set, with every event and
breadcrumb passed through `scrubPII` before sending.

**Evidence:** `apps/web/sentry.client.config.ts:6-12`, `apps/web/sentry.server.config.ts:6-12`, `apps/web/sentry.edge.config.ts:6-12`, `apps/web/instrumentation.ts:3-10`

#### Scenario: an event leaves the app

- **GIVEN** a DSN is set
- **WHEN** the SDK sends an event or a breadcrumb holding personal data
- **THEN** the personal data is redacted
- **Test:** Not covered — no test loads the Sentry config files; check 42 of `scripts/verify-security-static.mjs` reads in the three that `beforeSend` and `beforeBreadcrumb` return only what `scrubPII` returns.

### Requirement: WEB-83 — The Sentry capability's file wraps the Next config

The web app's `next-sentry.config.ts`, which `next.config.ts` applies as it applies every
`next-<capability>.config.ts` beside it (WEB-53), SHALL wrap the config with `withSentryConfig`,
silent, uploading source maps only from a Vercel production build, one whose `VERCEL_ENV` is
`production`, that has `SENTRY_AUTH_TOKEN` set. The root `turbo.json` SHALL declare both
variables in the `env` of its `build` task, so a build run through turbo's strict environment
mode reads them.

**Evidence:** `apps/web/next-sentry.config.ts:17-27`, `turbo.json:18`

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

### Requirement: WEB-84 — The Sentry adapter keeps the port contract

The web app's Sentry adapter SHALL pass the observability port contract of packages/tooling with
its SDK replaced at its module.

**Evidence:** `apps/web/src/lib/observability/createSentryObservability.adapter.ts:16-55`

#### Scenario: the Sentry adapter

- **GIVEN** the Sentry adapter, with and without a DSN
- **WHEN** the port contract runs against it
- **THEN** every case passes
- **Test:** `apps/web/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "the observability port contract"

<!-- endregion sentry -->

### Requirement: WEB-85 — An opt-in start with no recorded grant removes what PostHog stored

The web app SHALL, when its client module loads in the browser with a key in `opt-in` mode and no
grant recorded by the consent API, remove every value `posthog-js` keeps for that key: each local
and session storage key that starts with `ph_<key>_`, the consent key `__ph_opt_in_out_<key>`, and
the cookies of those names on the host and on every parent domain of it, so what a project stored
under `granted` before it switched to `opt-in` does not outlive the switch. It SHALL keep the key's
local and session storage when a grant is recorded and in every other mode, where WEB-99 expires
its cookies, keep every value of another key or of the app, and throw nothing when the browser
blocks site data.

**Evidence:** `apps/web/src/lib/posthog/posthogClient.adapter.ts:141-156`, `apps/web/src/lib/posthog/sdkStorage.adapter.ts:14-107`, `apps/web/src/lib/posthog/sdkStorage.constant.ts:1-31`, `apps/web/src/lib/posthog/grantRecord.adapter.ts:23-28`

#### Scenario: a switch from `granted`

- **GIVEN** a key, the consent mode `opt-in`, no recorded grant, the values `posthog-js` keeps for
  that key in a cookie and in local and session storage, and values of another key and of the app
- **WHEN** the client module loads in the browser
- **THEN** the values of that key are gone and the others stay
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "removes what PostHog stored before at an opt-in start with no grant"

#### Scenario: a recorded grant

- **GIVEN** a key, the consent mode `opt-in`, a recorded grant and the values `posthog-js` keeps
- **WHEN** the client module loads in the browser
- **THEN** its local and session storage stay, and its cookie is gone (WEB-99)
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps what PostHog stored in web storage at an opt-in start after a grant"

#### Scenario: a mode that asks no consent

- **GIVEN** a key, the consent mode `granted` and the values `posthog-js` keeps
- **WHEN** the client module loads in the browser
- **THEN** its local and session storage stay, and its cookie is gone (WEB-99)
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps what PostHog stored in web storage outside opt-in mode"

#### Scenario: a cookie on a parent domain

- **GIVEN** a page on a subdomain and the `posthog-js` cookie set on its parent domain
- **WHEN** the values of the key are removed
- **THEN** the cookie is gone
- **Test:** `apps/web/src/lib/posthog/__tests__/sdkStorage.adapter.test.ts` › "expires the cookie PostHog set on a parent domain"

#### Scenario: blocked site data

- **GIVEN** a browser that throws on reading its local and session storage
- **WHEN** the values of the key are removed
- **THEN** nothing throws
- **Test:** `apps/web/src/lib/posthog/__tests__/sdkStorage.adapter.test.ts` › "throws nothing when the browser blocks site data"

### Requirement: WEB-86 — The auth gateway comes from the backend the project keeps

The web app SHALL hand the auth provider and the auth service the gateway
`src/lib/auth/authGateway.adapter.ts` serves: the gateway of the first backend capability it
lists, each listed inside that capability's region, or, when the project keeps none, a no-op
gateway whose session is none and whose sign-in rejects with the `NOT_CONFIGURED` failure and the
`auth.error.notConfigured` key. Every sign-in failure the app names SHALL have its `auth.error`
message key in every catalog.

<!-- region supabase -->

**Evidence:** `apps/web/src/lib/auth/authGateway.adapter.ts:12-23`, `apps/web/src/lib/auth/noopAuthGateway.helper.ts:10-44`, `apps/web/src/lib/auth/authGateway.type.ts:1-7`, `apps/web/src/lib/auth/authGateway.constant.ts:3-16`, `apps/web/src/services/Auth/auth.service.ts:7`, `apps/web/src/app/AuthProviders.tsx:17`

<!-- endregion supabase -->

#### Scenario: no backend is kept

- **GIVEN** the no-op gateway
- **WHEN** its session is read and a sign-in is attempted through it
- **THEN** the session is none, and the sign-in rejects with the `NOT_CONFIGURED` failure and the
  `auth.error.notConfigured` key
- **Test:** `apps/web/src/lib/auth/__tests__/noopAuthGateway.helper.test.ts` › "has no session and rejects a sign-in with the not-configured failure"

#### Scenario: the served gateway keeps the port

- **GIVEN** the auth gateway adapter, whatever backend the project keeps
- **WHEN** the gateway is requested
- **THEN** it has every method of the `IAuthGateway` port
- **Test:** `apps/web/src/lib/auth/__tests__/authGateway.adapter.test.ts` › "serves a gateway with every method of the auth gateway port"

<!-- region supabase -->

#### Scenario: the Supabase gateway is listed

- **GIVEN** the `supabase` capability, whose region lists the Supabase part's gateway
- **WHEN** the gateway is requested
- **THEN** it is the gateway `src/lib/supabase/authGateway.adapter.ts` serves
- **Test:** `apps/web/src/lib/auth/__tests__/authGateway.adapter.test.ts` › "serves the gateway the supabase capability builds"

<!-- endregion supabase -->

#### Scenario: every failure has its message

- **GIVEN** the message key of every sign-in failure the app names
- **WHEN** every catalog is searched for it
- **THEN** each catalog holds a value for every key
- **Test:** `apps/web/src/lib/auth/__tests__/authGateway.constant.test.ts` › "names a message every catalog holds for each sign-in failure"

### Requirement: WEB-87 — A campaign label leaves only as a label, and an ad click id never leaves

The web app SHALL run, before PostHog sends an event and after the URL scrub, a hook that keeps a
`utm_source`, `utm_medium`, `utm_campaign`, `utm_content` or `utm_term` property only while its
value is a string of lowercase letters, digits, `_` and `-` of at most 64 characters, and drops
every other `utm_` key and every ad click id posthog-js saves from the landing URL. The rule SHALL
apply to a key under its own name and under the `$initial_` and `$session_entry_` copies
posthog-js writes, on the event's properties, `$set` and `$set_once`, and it SHALL keep every
other property and an event an earlier hook dropped.

**Evidence:** `apps/web/src/lib/posthog/scrubCampaignParams.helper.ts:18-75`, `apps/web/src/lib/posthog/scrubCampaignParams.constant.ts:1-50`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:107`

#### Scenario: a label-shaped campaign

- **GIVEN** an event whose `utm_source` is `newsletter` and whose `$initial_utm_campaign` is `black_friday-2026`
- **WHEN** the event is scrubbed
- **THEN** both leave as they are
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "keeps a utm label whose value is a campaign label"

#### Scenario: a label that carries something else

- **GIVEN** a `utm_term` that holds an email, a `utm_content` with an uppercase letter and a `utm_campaign` of 65 characters
- **WHEN** the event is scrubbed
- **THEN** each of them is dropped
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "drops a utm label whose value is not a campaign label"

#### Scenario: an ad click id and another utm key

- **GIVEN** an event and its person holding `gclid`, `$session_entry_fbclid`, `$initial_msclkid` and `utm_id`
- **WHEN** the event is scrubbed
- **THEN** none of them leaves, and every other property is kept
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "drops every ad click id and every other utm key, under each prefix"

#### Scenario: a dropped event

- **GIVEN** an event an earlier hook dropped
- **WHEN** it is scrubbed
- **THEN** it stays dropped
- **Test:** `apps/web/src/lib/posthog/__tests__/scrubCampaignParams.helper.test.ts` › "passes a dropped event through as dropped"

<!-- region e2e-playwright -->

### Requirement: WEB-88 — An e2e build sends nothing to PostHog

The web app SHALL hold no PostHog client in a build made with `NEXT_PUBLIC_E2E_BUILD` set to `1`,
whatever key it reads, so a local end-to-end run reaches no PostHog project. The root script
`build:e2e` SHALL make that build, and the end-to-end guide SHALL build with it.

**Evidence:** `apps/web/src/lib/posthog/posthogClient.constant.ts:5-12`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:57-58`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:131-139`, `package.json:24`, `docs/e2e.md:29`

#### Scenario: an e2e build with a key

- **GIVEN** a build with a PostHog key and `NEXT_PUBLIC_E2E_BUILD=1`
- **WHEN** the client module loads in the browser
- **THEN** PostHog is not available and the client never loads the SDK
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "an e2e build holds no PostHog client, whatever key it reads"

#### Scenario: any other build

- **GIVEN** a build with a PostHog key and no e2e marker
- **WHEN** the client module loads in the browser
- **THEN** PostHog is available
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "a build with a key and no e2e marker holds a PostHog client"

<!-- endregion e2e-playwright -->

### Requirement: WEB-89 — Product events leave through one analytics seam, allowlisted and scrubbed

The web app SHALL send every product event through one seam, `analytics` in
`src/lib/analytics/analytics.adapter.ts`, bound to a PostHog adapter that captures on the client
the observability adapter uses. Before an event leaves, the adapter SHALL keep only the
properties its event's shape allows (`pickTrackedProperties`) and then run `scrubPII` over them.
Where PostHog is unavailable (no key, or the server), the event SHALL be dropped.

**Evidence:** `apps/web/src/lib/analytics/createPostHogAnalytics.adapter.ts:24`, `apps/web/src/lib/analytics/analytics.adapter.ts:7`

#### Scenario: an event with a key outside its shape

- **GIVEN** a tracked `screen_viewed` whose properties carry `screen` and an undeclared key
- **WHEN** the adapter sends it
- **THEN** PostHog captures `screen_viewed` with `screen` only
- **Test:** `apps/web/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "an event leaves with only the properties its shape allows"

#### Scenario: the scrub runs over what the shape kept

- **GIVEN** a tracked event whose properties carry a declared key and an undeclared one
- **WHEN** the adapter sends it
- **THEN** `scrubPII` reads the declared key only, and PostHog captures what `scrubPII` returns
- **Test:** `apps/web/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "the properties that survive the shape pass through scrubPII"

#### Scenario: PostHog unavailable

- **GIVEN** a run where PostHog is unavailable
- **WHEN** an event is tracked
- **THEN** nothing is captured and nothing throws
- **Test:** `apps/web/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "with PostHog unavailable the event is dropped"

### Requirement: WEB-90 — The look and the hosts a template composes live in ui blocks

The app's `ui/` SHALL hold every look and every host primitive a template composes:
`Screen` with a `safeArea` prop; `ScreenList`, a list with a header slot whose data state renders under the header; `ScreenHeader` with an `elevated` variant;
`ScreenFooter`; a section shape of `LoadingSkeleton`; `AuthCard`, the brand, title and form card
of the sign-in screen; `BulletList`, short statements in one list, which an info section of
bullets renders; and `StatusMessage` with a `tone` of `success`, `info`, `wall`, `empty`
or `error`, which `EmptyState` and `ErrorState` render under their own props.

**Evidence:** `apps/web/src/components/ui/Screen/Screen.type.ts:3-8`, `apps/web/src/components/ui/ScreenList/ScreenList.component.tsx:12-33`, `apps/web/src/components/ui/ScreenHeader/ScreenHeader.style.ts:4-16`, `apps/web/src/components/ui/ScreenFooter/ScreenFooter.component.tsx:6-10`, `apps/web/src/components/ui/LoadingSkeleton/LoadingSkeleton.constant.ts:11-15`, `apps/web/src/components/ui/AuthCard/AuthCard.component.tsx:21-40`, `apps/web/src/components/ui/BulletList/BulletList.component.tsx:6-18`, `apps/web/src/components/ui/StatusMessage/StatusMessage.constant.ts:5-11`

#### Scenario: a status message per tone

- **GIVEN** a `StatusMessage` with each tone, a heading, a message and a primary action
- **WHEN** it renders
- **THEN** the heading, the message and the action are shown, styled by the tone
- **Test:** `apps/web/src/components/ui/StatusMessage/__tests__/StatusMessage.component.test.tsx` › "renders the heading, the message and the action for each tone"

#### Scenario: the empty and error states keep their props

- **GIVEN** an `EmptyState` with a title and an `ErrorState` with an `onRetry`
- **WHEN** they render and the retry is clicked
- **THEN** both show their content through `StatusMessage`, and `onRetry` is called once
- **Test:** `apps/web/src/components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` › "renders through the status message and calls its retry"

#### Scenario: a bullet list

- **GIVEN** a `BulletList` with three items
- **WHEN** it renders
- **THEN** each item is shown, in order, as an entry of one list
- **Test:** `apps/web/src/components/ui/BulletList/__tests__/BulletList.component.test.tsx` › "renders each item, in order, as an entry of one list"

#### Scenario: an elevated header

- **GIVEN** a `ScreenHeader` with `elevated`
- **WHEN** it renders
- **THEN** its elevated variant is applied
- **Test:** `apps/web/src/components/ui/ScreenHeader/__tests__/ScreenHeader.component.test.tsx` › "applies the elevated variant"

#### Scenario: a list keeps its header while its data is empty

- **GIVEN** a `ScreenList` with a search box as its header and an `empty` data state
- **WHEN** it renders
- **THEN** the search box and the empty message are shown, and no item is
- **Test:** `apps/web/src/components/ui/ScreenList/__tests__/ScreenList.component.test.tsx` › "keeps its header while its data state renders in place of the items"

### Requirement: WEB-91 — One base template positions a screen

`src/templates/ScreenTemplate` SHALL export the named parts `Root`, `Header`,
`Content`, `List` and `Footer`, each positioning the `ui/` blocks of WEB-90 with no look of its
own: `Header` elevates once the window scrolls, `Content` takes the `scroll` or `static` variant
of its contract and renders one `main` for both, the window being the web's one scroll host,
`List` renders `ScreenList` with its data state, and `Footer` is `docked` or `floating`, a
floating footer leaving room under the content with no prop on `Content`.

**Evidence:** `apps/web/src/templates/ScreenTemplate/index.ts:1-12`, `apps/web/src/templates/ScreenTemplate/ScreenTemplateHeader.component.tsx:10-33`, `apps/web/src/templates/ScreenTemplate/ScreenTemplateContent.component.tsx:6-10`, `apps/web/src/templates/ScreenTemplate/ScreenTemplateFooter.component.tsx:8-22`, `apps/web/src/templates/ScreenTemplate/ScreenTemplateList.component.tsx:8-24`

#### Scenario: a screen with a header and content

- **GIVEN** a `Root` with a `Header` titled "Items" and a `Content` holding a paragraph
- **WHEN** it renders
- **THEN** the heading "Items" and the paragraph are shown
- **Test:** `apps/web/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "renders the header and the content"

#### Scenario: a floating footer clears the content

- **GIVEN** a `Root` with a `Content` and a `Footer` whose `variant` is `floating`
- **WHEN** it renders
- **THEN** the content leaves room at its bottom for the footer
- **Test:** `apps/web/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a floating footer leaves room under the content"

#### Scenario: a list part in error

- **GIVEN** a `List` with a header and an `error` data state with an `onRetry`
- **WHEN** it renders and the retry is clicked
- **THEN** the header and the error are shown, and `onRetry` is called once
- **Test:** `apps/web/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a list renders its data state under its header"

<!-- region screen-templates -->

### Requirement: WEB-92 — The info and status presets are filled only by props

`src/templates/InfoTemplate` (a hero, sections of rows, bullets, links or text, and a
footer with a meta line and a primary action) and `src/templates/StatusTemplate` (a
`tone` of `success`, `info` or `wall`, a heading, a message, an illustration slot, a primary
and an optional secondary action in a docked footer) SHALL be built on `ScreenTemplate`, take
their props from `@app/ui-contracts`, render only what their props carry, and each be rendered
by a demo screen of the app.

**Evidence:** `apps/web/src/templates/InfoTemplate/InfoTemplate.component.tsx:10-44`, `apps/web/src/templates/StatusTemplate/StatusTemplate.component.tsx:13-49`, `apps/web/src/screens/About/About.screen.tsx:6-19`, `apps/web/src/screens/UpdateWall/UpdateWall.screen.tsx:9-24`

#### Scenario: an info screen from props

- **GIVEN** an `InfoTemplate` with a hero titled "App", a rows section "Version" holding "Build"
  and "1.2.3", and a bullets section
- **WHEN** it renders
- **THEN** the hero, the section heading, the label, the value and each bullet are shown
- **Test:** `apps/web/src/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "renders the hero and each kind of section"

#### Scenario: an info link

- **GIVEN** an `InfoTemplate` with a links section holding "Privacy"
- **WHEN** the link is clicked
- **THEN** its handler is called once
- **Test:** `apps/web/src/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "a link of a links section calls its handler"

#### Scenario: a wall with its action

- **GIVEN** a `StatusTemplate` with `tone` `wall`, a heading, a message and a primary action
- **WHEN** the primary action is clicked
- **THEN** its handler is called once, and no back or close control is rendered
- **Test:** `apps/web/src/templates/StatusTemplate/__tests__/StatusTemplate.component.test.tsx` › "a wall offers its primary action and no way back"

<!-- endregion screen-templates -->

### Requirement: WEB-93 — A route renders one screen, and every screen renders a template

Every route entry under `src/app/` SHALL render exactly one screen, and every
`src/screens/**/*.screen.tsx` SHALL render a template of `src/templates/` at its root,
its JSX made only of template elements, its own `components/`, `Suspense` and fragments.

**Evidence:** `apps/web/src/app/page.tsx:9-17`, `apps/web/src/app/login/page.tsx:3`, `eslint-local-rules/screen-templates.detect.mjs:374-433`

#### Scenario: the home route

- **GIVEN** the home route
- **WHEN** it renders
- **THEN** it renders `ItemsDashboardScreen` alone, with the items summary handed to it as a prop
- **Test:** `apps/web/src/app/__tests__/page.test.tsx` › "the home route renders one screen with the summary as its part"

#### Scenario: the app's screens

- **GIVEN** the screens of the app
- **WHEN** `pnpm lint` runs
- **THEN** `local/screen-imports-templates` reports nothing
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "the screens of the repository import only templates"

### Requirement: WEB-94 — One block renders every data state, the project's or the block's own

`ui/AsyncBoundary` SHALL render a `DataStateType` of `@app/ui-contracts`: its children when the
data is `ready` or `refreshing`, and otherwise the project's `LoadingSkeleton`, `EmptyState`
(with its call to action) or `ErrorState` (with its code, title, message and retry), or the
block's own fallback for that state when the block passes one. Without a `state` it SHALL be a
Suspense and error boundary: the project's `LoadingSkeleton`, or the block's own loading
fallback, while its children suspend, and the project's `ErrorState`, or the block's own error
fallback, when they throw, the retry of `ErrorState` resetting the boundary so its children
render again. Only `src/components/ui/AsyncBoundary/AsyncBoundary.component.tsx` SHALL import
`react-error-boundary`, and the block's public type SHALL name none of its types. Every block of
the app that draws data SHALL take one `state` and render it through `AsyncBoundary` (TMPL-06).

**Evidence:** `apps/web/src/components/ui/AsyncBoundary/AsyncBoundary.component.tsx:22-96`, `apps/web/src/components/ui/AsyncBoundary/AsyncBoundary.type.ts:1-16`, `.agents/contracts/dependencies.json:212-219`, `eslint-local-rules/data-state.detect.mjs:444-480`

#### Scenario: the project's fallback for each state

- **GIVEN** an `AsyncBoundary` with children, once per state `loading`, `empty` and `error`
- **WHEN** it renders
- **THEN** the skeleton, the empty message and the error are shown in turn, and the children never are
- **Test:** `apps/web/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders the project's fallback for each data state"

#### Scenario: a block's own fallback

- **GIVEN** an `AsyncBoundary` in the `empty` state with an own empty fallback
- **WHEN** it renders
- **THEN** the own fallback is shown instead of the project's empty message
- **Test:** `apps/web/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders a block's own fallback in place of the project's"

#### Scenario: a child throws and is retried

- **GIVEN** an `AsyncBoundary` with no `state`, around a child that throws once
- **WHEN** it renders and the retry of the error is clicked
- **THEN** the project's error state is shown, and after the retry the child renders
- **Test:** `apps/web/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders the project's error state when a child throws, and its children again after a retry"

#### Scenario: refreshing data stays shown

- **GIVEN** an `AsyncBoundary` with children in the `refreshing` state
- **WHEN** it renders
- **THEN** the children are shown
- **Test:** `apps/web/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders its children while the data refreshes"

#### Scenario: a card in error keeps its frame

- **GIVEN** the dashboard's items list card in the `error` state
- **WHEN** it renders
- **THEN** its title and search box are shown with the error under them
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "keeps its title and search while its data state is an error"

### Requirement: WEB-95 — A query whose input is unknown does not run

The web app SHALL hold a query passed to `useAppQuery` as `query: undefined`: its source is not
called, the result holds no data and is not loading, and its `refetch` runs nothing; once the
query is a function, it SHALL run with the input the function closes over. No source file of the
app SHALL fall back to an empty string for an identifier named `*Id`, `*_id` or `id` through
`?? ''` or `|| ''`, so a query never runs with an invented id.

**Evidence:** `apps/web/src/lib/query/useAppQuery.type.ts:35`, `apps/web/src/lib/query/useAppQuery.hook.ts:55-63`, `eslint-local-rules/data-access.detect.mjs:127-130`, `eslint-local-rules/index.mjs:1224-1248`, `eslint-local-rules/rule-sets.constant.mjs:567-571`

#### Scenario: a query passed as undefined

- **GIVEN** a query passed as `undefined`
- **WHEN** it mounts and every pending timer runs
- **THEN** no source is called, and the result holds no data and is not loading
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "never runs a query passed as undefined"

#### Scenario: the input arrives

- **GIVEN** a hook whose query is `undefined` until an id is known
- **WHEN** the id is set
- **THEN** the source is called once, with that id, and the result holds its data
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "runs the query once it is defined, with the input it closes over"

#### Scenario: a refetch before the input arrives

- **GIVEN** a query passed as `undefined`
- **WHEN** its `refetch` is called
- **THEN** it resolves and no source is called
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "refetch of a query passed as undefined runs nothing"

#### Scenario: an empty string in place of an id

- **GIVEN** a source file that writes `tenantId ?? ''`, `item.author_id || ''` or `id ?? ''`
- **WHEN** ESLint runs
- **THEN** `local/no-empty-id-fallback` reports each, and `name ?? ''` passes
- **Test:** `eslint-local-rules/data-access.cases.mjs` › "no-empty-id-fallback refuses an empty string in place of an id"

### Requirement: WEB-96 — A mutation refreshes the keys it names once it succeeds

The web app SHALL, when a mutation made through `useAppMutation` succeeds, invalidate every key
its `invalidates` lists, a key matching each cached query it is a prefix of, before the caller's
`onSuccess` runs; a mutation that fails SHALL invalidate none.

**Evidence:** `apps/web/src/lib/query/useAppMutation.hook.ts:72-86`

#### Scenario: a mutation succeeds and then one fails

- **GIVEN** a cached items list, a cached query of another key, and a mutation that invalidates
  the items key
- **WHEN** it succeeds, and later a run of it fails
- **THEN** after the success the items list is stale and the other query is not, and the failure
  leaves both as they were
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "refreshes every key it invalidates once it succeeds, and none on failure"

### Requirement: WEB-97 — A service is one runner call and throws only an AppError

The web app SHALL build every `*.service.ts` read or write as a call of `runQuery` or `runCall`
of packages/core (CORE-31, CORE-32), or of another service, naming its error; no `*.service.ts`
SHALL hold a `throw`, a `try`, a `new AppError`, a `new Error`, an `Error()` call or an
`if (error)` branch. A failed items request SHALL reject with the `ITEMS_FETCH_FAILED`
`AppError` of message key `items.error.fetch`.

<!-- region i18n -->

Both catalogs SHALL hold the `items.error.fetch` message:
`packages/i18n/src/locales/en.json:149`, `packages/i18n/src/locales/es.json:149`.

<!-- endregion i18n -->

**Evidence:** `apps/web/src/services/Items/items.service.ts:19-34`, `apps/web/src/services/Items/items.constant.ts:43-46`, `apps/web/src/services/Auth/auth.service.ts:15-18`, `eslint-local-rules/data-access.detect.mjs:68-75`, `eslint-local-rules/index.mjs:1125-1168`, `eslint-local-rules/rule-sets.constant.mjs:552-556`

#### Scenario: the items endpoint fails

- **GIVEN** the items endpoint answering 500
- **WHEN** `fetchItems` runs
- **THEN** it rejects with an `AppError` of code `ITEMS_FETCH_FAILED` and key `items.error.fetch`
- **Test:** `apps/web/src/services/Items/__tests__/items.service.test.ts` › "rejects with the items fetch AppError when the endpoint fails"

#### Scenario: the auth gateway throws before it returns

- **GIVEN** an auth gateway whose `signIn` throws a plain error before it returns a promise
- **WHEN** `signInWithPassword` runs
- **THEN** it rejects with an `AppError` of key `helper.error.generic` whose cause is that error
- **Test:** `apps/web/src/services/Auth/__tests__/auth.service.test.ts` › "rejects with an AppError when the gateway throws before it returns"

#### Scenario: an error a service builds itself

- **GIVEN** a `*.service.ts` of either app that throws, catches, builds an `AppError` or an
  `Error`, or branches on `error`
- **WHEN** ESLint runs
- **THEN** `local/service-calls-runner` reports each, and a one-line `runQuery` call passes
- **Test:** `eslint-local-rules/data-access.cases.mjs` › "service-calls-runner refuses an error a service builds itself"

### Requirement: WEB-98 — Every service domain sits in the one service layer

The web app SHALL keep every service domain in `apps/web/src/services/<Domain>/`, PascalCase,
with a barrel `index.ts`, every service paired with its adapter, and the DTO and view-model types
it maps in its own `*.type.ts`, so no service imports a screen; no folder under
`apps/web/src/screens/` SHALL be named `services`. In a hook or a view, an adapter name
(`adapt*`) imported from a services module SHALL appear only as the value of an `adapter`
property of a lib/query wrapper.

**Evidence:** `apps/web/src/services/Items/index.ts`, `apps/web/src/services/Auth/index.ts`, `scripts/verify-pairing.mjs:70-91`, `scripts/verify-pairing.mjs:101-178`, `scripts/verify-pairing.mjs:201-235`, `eslint-local-rules/data-access.detect.mjs:83-106`, `eslint-local-rules/index.mjs:1180-1213`, `eslint-local-rules/rule-sets.constant.mjs:557-566`

#### Scenario: a services folder under a screen

- **GIVEN** a `services/` folder under `src/screens/<Screen>/`
- **WHEN** `verify:pairing` runs
- **THEN** it fails, naming the folder
- **Test:** `scripts/verify-pairing.test.mjs` › "fails a services folder under a screen"

#### Scenario: a paired domain

- **GIVEN** a domain under `src/services/` with its barrel, a service and its adapter
- **WHEN** `verify:pairing` runs
- **THEN** it passes
- **Test:** `scripts/verify-pairing.test.mjs` › "a domain with its barrel, service and adapter passes"

#### Scenario: a service with no adapter

- **GIVEN** a domain under `src/services/` with a service and no adapter
- **WHEN** `verify:pairing` runs
- **THEN** it fails, naming the service
- **Test:** `scripts/verify-pairing.test.mjs` › "a service with no adapter fails"

#### Scenario: an adapter called by hand

- **GIVEN** a hook that calls `adaptItems(dtos)` imported from a services module
- **WHEN** ESLint runs
- **THEN** `local/adapter-only-in-wrapper` reports it, and `adapter: adaptItems` passes
- **Test:** `eslint-local-rules/data-access.cases.mjs` › "adapter-only-in-wrapper refuses an adapter a hook calls by hand"

### Requirement: WEB-100 — A mutation's toast reaches the toast store through the root's notifier

The web app SHALL hand each toast `useAppMutation` raises, an error with its resolved message or
a success with its success message, to the notifier its root providers give `AppQueryProvider`,
which they bind to the toast store, so `src/lib/query/` imports no store (harness/architecture
ARCH-04).

**Evidence:** `apps/web/src/lib/query/useAppMutation.hook.ts:44-82`, `apps/web/src/lib/query/useAppQueryNotifier.hook.ts:10-16`, `apps/web/src/lib/query/AppQueryProvider.provider.tsx:21`, `apps/web/src/app/providers.tsx:44`

#### Scenario: the hook and the notifier it is given

- **GIVEN** `useAppMutation` rendered under an `AppQueryProvider` given a notifier, and a mutation
  that rejects with an `AppError`
- **WHEN** the mutation runs
- **THEN** the notifier receives one error toast with the error's resolved message
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "a failed mutation hands its error toast to the provider's notifier"

#### Scenario: the root binds the notifier to the toast store

- **GIVEN** the root providers
- **WHEN** a mutation under them fails
- **THEN** the toast store holds one error toast with its message
- **Test:** `apps/web/src/app/__tests__/providers.test.tsx` › "the root providers queue a mutation's toast in the toast store"

## Open questions

### Requirement: WEB-99 — PostHog on web keeps nothing in a cookie

The web app SHALL initialise PostHog with `persistence: 'localStorage'`, or `'memory'` when a
write to local storage throws, since posthog-js otherwise falls back to its cookie store; `memory`
mode keeps its `'memory'` (WEB-56). At every load of its client module in the browser with a key
that does not remove the key's values (WEB-85), it SHALL expire every `ph_<key>_` cookie an
earlier version of `posthog-js` persisted to for that key, on the host and on every parent domain
of it, and keep the SDK's stored consent, every other cookie and the key's local and session
storage.

**Evidence:** `apps/web/src/lib/posthog/posthogClient.adapter.ts:68-83`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:116-118`, `apps/web/src/lib/posthog/posthogClient.adapter.ts:141-156`, `apps/web/src/lib/posthog/sdkStorage.adapter.ts:109-117`, `apps/web/src/lib/posthog/posthogClient.constant.ts:63-73`

#### Scenario: a capture on a landing URL

- **GIVEN** the real SDK initialised with the client's options on a landing URL
- **WHEN** it captures an event
- **THEN** no cookie of PostHog is on the page
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps nothing PostHog persists in a cookie"

#### Scenario: blocked local storage

- **GIVEN** a key and a browser that throws on a local storage write
- **WHEN** the client is initialised
- **THEN** its persistence is `memory`
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "persists in memory when the browser blocks local storage"

#### Scenario: a cookie an earlier version left

- **GIVEN** a key, a page on a subdomain, the `ph_<key>_posthog` cookie on its parent domain and a
  cookie of the app
- **WHEN** the client module loads in the browser in `granted` mode
- **THEN** the PostHog cookie is gone and the app's cookie stays
- **Test:** `apps/web/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "expires the PostHog cookies an earlier version left, and keeps the app's own cookies"

<!-- region cloudflare -->

- **Q1** — `docs/infrastructure.md:134-139` recommends an `X-XSS-Protection` and a
  `Content-Security-Policy`, which `apps/web/next.config.ts:20` does not send, and
  `docs/infrastructure.md:99-100` puts HSTS at Cloudflare, while the app adds
  `Strict-Transport-Security` itself (WEB-34). Are the first two owed, and is the third owed twice?
- **Q2** — `docs/infrastructure.md:158` names the Cloudflare Images or R2 adapters as the default
  image delivery, but `apps/web/src/lib/image-delivery/imageDelivery.adapter.ts:4` defaults to the
  public delivery (WEB-36).

<!-- endregion cloudflare -->

<!-- region template-maintainer -->

- **Q3** — Closed on 2026-11-16 by `openspec/changes/archive/2026-11-15-app-behaviour/`: a
  failed query queues no toast and the dashboard shows its error state (WEB-07, WEB-26).
- **Q4** — Closed on 2026-11-14 by `openspec/changes/archive/2026-11-14-error-surfacing/`: the
  root providers mount the toast viewport (WEB-37), and `error.tsx` and `global-error.tsx` catch
  render crashes (WEB-38).
- **Q5** — Closed on 2026-11-16 by `openspec/changes/archive/2026-11-15-i18n/`: the async
  boundary, the toast and the busy labels read their copy from the catalogs (WEB-27, WEB-37,
  WEB-47).
- **Q6** — Closed on 2026-11-16 by `openspec/changes/archive/2026-11-15-i18n/`: client
  components render in the active locale, the document language follows it, and the language
  button switches back (WEB-15, WEB-16).

<!-- endregion template-maintainer -->
