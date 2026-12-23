# apps/mobile — living spec

> **Governs:** `apps/mobile/src`, `apps/mobile/app.json`

<!-- region sentry -->
> **Governs:** `apps/mobile/src/lib/observability/createSentryObservability.adapter.ts`

<!-- endregion sentry -->

<!-- region supabase -->
> **Governs:** `apps/mobile/src/lib/supabase`

<!-- endregion supabase -->

> **ID prefix:** `MOBILE`
> **Derived from:** `docs/architecture/mobile.md`, `docs/architecture/shared.md`, `docs/code-standards.md`, `docs/observability.md`, `AGENTS.md`, `docs/manifest.md`, `docs/decisions/0001-pluggable-providers.md`, `docs/decisions/0006-data-access-layering.md`

<!-- region e2e-playwright -->
> **Derived from:** `docs/e2e.md`, `docs/responsive.md`

<!-- endregion e2e-playwright -->
> **Verified against the code:** 2026-12-23 at `01030b05`

## Purpose

The mobile app is the Expo Router client of the template. It owns two routes with no guard: the
items dashboard, backed by a sample service, and a sign-in form that validates its fields but
signs no one in. It also owns the theme and language controls and their persistence, the
light and dark themes painted from the root, the translator its blocks read their copy
through, over react-i18next behind its lib/i18n, the stores, created through its lib/store over
zustand, a query layer of its own types over TanStack Query behind its lib/query that shows a
failed query on its screen, toasts a failed mutation and captures both through the
observability port, the boot of its root layout behind its lib/bootstrap (the fonts, the splash
screen and the safe area), and the environment wiring of Supabase, whose client it holds as the
opaque backend client and whose auth gateway it builds in its lib/supabase, of PostHog, the
default observability provider, with its consent mode and the consent API, and the device's
key-value storage. It leaves the error, PII-scrubbing, query-key,
auth-gateway, consent and key-value storage contracts to packages/core, the catalogs and language constants to packages/i18n, the
Supabase client and auth gateway to packages/supabase, the theme values to packages/tokens, and
the web counterpart to apps/web.

<!-- region sentry -->

The optional Sentry part of the mobile app, the error-monitoring provider of the `sentry`
capability beside the PostHog default, sits in this region and in the one that closes the
requirements: the adapter of the observability port, which starts the Sentry SDK at module
scope (MOBILE-80 to MOBILE-82). The `sentry` prune drops these regions and the one of the
header, which names the file the part governs, and the `mobile-expo` prune removes the whole
spec.

<!-- endregion sentry -->

## Requirements

### Requirement: MOBILE-01 — Two routes with no guard

The mobile app SHALL render the items dashboard at the root route (/) and the login screen at
/login, under one root stack that checks no session before either renders.

**Evidence:** `apps/mobile/src/app/index.tsx:7`, `apps/mobile/src/app/login.tsx:7`, `apps/mobile/src/app/_layout.tsx:44-53`

#### Scenario: the root route shows the dashboard

- **GIVEN** the app has finished loading its fonts
- **WHEN** the user opens the root route
- **THEN** the items dashboard screen renders
- **Test:** Not covered — no test renders a route file or the root stack; the opt-in mobile-web e2e opens the root route but asserts only layout bounds

#### Scenario: /login shows the login screen

- **GIVEN** the app has finished loading its fonts
- **WHEN** the user opens /login
- **THEN** the login screen renders
- **Test:** Not covered — no test renders `apps/mobile/src/app/login.tsx`

#### Scenario: a signed-out user is not redirected

- **GIVEN** the auth store holds no session
- **WHEN** the user opens the root route
- **THEN** the dashboard renders and no redirect to /login happens
- **Test:** Not covered — no test renders the root stack with a session state

### Requirement: MOBILE-02 — Splash held until the fonts settle

The mobile app SHALL keep the native splash screen up and render no route until the Inter and
Montserrat fonts have loaded or failed to load: `useAppBootstrap` of
`src/lib/bootstrap/useAppBootstrap.hook.ts` loads the seven faces `APP_FONTS` of
`useAppBootstrap.constant.ts` names (Inter 400 and 500, Montserrat 400 to 800), hides the splash
screen once they settle, and tells the root layout when it may render.

**Evidence:** `apps/mobile/src/lib/bootstrap/useAppBootstrap.hook.ts:14-24`, `apps/mobile/src/lib/bootstrap/useAppBootstrap.constant.ts:14-22`, `apps/mobile/src/app/_layout.tsx:26`, `apps/mobile/src/app/_layout.tsx:34-39`

#### Scenario: the faces the app loads

- **GIVEN** the app has just launched
- **WHEN** the bootstrap starts
- **THEN** it loads Inter 400 and 500 and Montserrat 400, 500, 600, 700 and 800
- **Test:** `apps/mobile/src/lib/bootstrap/__tests__/useAppBootstrap.constant.test.ts` › "holds the Inter and Montserrat faces the app uses"
- **Test:** `apps/mobile/src/lib/bootstrap/__tests__/useAppBootstrap.hook.test.ts` › "loads the faces the app renders its text in"

#### Scenario: fonts still loading

- **GIVEN** the app has just launched
- **WHEN** the fonts have neither loaded nor failed
- **THEN** the bootstrap is not ready, the splash screen stays visible, and the root layout renders
  nothing
- **Test:** `apps/mobile/src/lib/bootstrap/__tests__/useAppBootstrap.hook.test.ts` › "keeps the splash screen up and the routes back while the fonts load"
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "renders no route until the bootstrap is ready"

#### Scenario: the fonts load

- **GIVEN** the app has just launched
- **WHEN** the fonts load
- **THEN** the splash screen hides and the bootstrap is ready
- **Test:** `apps/mobile/src/lib/bootstrap/__tests__/useAppBootstrap.hook.test.ts` › "hides the splash screen and lets the routes render once the fonts load"

#### Scenario: a font fails to load

- **GIVEN** the app has just launched
- **WHEN** loading a font fails
- **THEN** the splash screen hides and the routes render with the fallback font
- **Test:** `apps/mobile/src/lib/bootstrap/__tests__/useAppBootstrap.hook.test.ts` › "hides the splash screen and lets the routes render when a font fails to load"

### Requirement: MOBILE-03 — Initial theme from storage, then the device

The mobile app SHALL start in the theme stored under the app.theme key of the device storage,
read through `keyValueStorage` (MOBILE-56), else in the device appearance when it is light or
dark, else in the dark default of packages/tokens.

**Evidence:** `apps/mobile/src/lib/theme/theme.config.ts:12-15`, `apps/mobile/src/lib/theme/theme.config.ts:30-50`

#### Scenario: a stored theme wins

- **GIVEN** the user chose light in an earlier session
- **WHEN** the app launches on a device set to dark
- **THEN** the app applies the light theme
- **Test:** `apps/mobile/src/lib/theme/__tests__/theme.config.test.ts` › "starts in the theme the device storage holds"

#### Scenario: no stored theme and no device preference

- **GIVEN** nothing is stored and the device reports no color scheme
- **WHEN** the app launches
- **THEN** the app applies the dark theme
- **Test:** `apps/mobile/src/lib/theme/__tests__/theme.config.test.ts` › "starts in the dark default when nothing is stored and the device has no appearance"

### Requirement: MOBILE-04 — Theme toggle persists the choice

The mobile app SHALL show the theme switch on while the light theme is active, and on a flip
store the matching theme under the app.theme key, through `keyValueStorage` (MOBILE-56), and
apply it to the NativeWind color scheme.

**Evidence:** `apps/mobile/src/components/ui/ThemeToggle/useThemeToggle.hook.ts:14-18`, `apps/mobile/src/lib/theme/theme.config.ts:23-28`

#### Scenario: switching to light

- **GIVEN** the dark theme is active and the switch is off
- **WHEN** the user turns the switch on
- **THEN** light is stored and applied, and every theme-token consumer re-renders in light
- **Test:** Not covered — no test calls useThemeToggle; `setTheme`, which the switch calls, is
  tested alone in MOBILE-56

### Requirement: MOBILE-05 — The root frame follows the theme

The mobile app SHALL paint the navigator background with the active theme's base background, show
dark status bar glyphs under the light theme and light glyphs under the dark one, and wrap the
routes in a view that carries the active theme's `THEME_VARS` from packages/tokens, through
NativeWind's `vars()`.

**Evidence:** `apps/mobile/src/lib/theme/useRootTheme.hook.ts:20`, `apps/mobile/src/lib/theme/useRootTheme.hook.ts:27`, `apps/mobile/src/app/_layout.tsx:33`, `apps/mobile/src/app/_layout.tsx:45`

#### Scenario: the light theme is active

- **GIVEN** the NativeWind color scheme is light
- **WHEN** the root theme is derived
- **THEN** the status bar style is dark, the content background is the light base colour, and the theme style carries the light theme's variables
- **Test:** `apps/mobile/src/lib/theme/__tests__/useRootTheme.hook.test.ts` › "derives the light base, dark glyphs and the light variables under the light theme"

#### Scenario: the root layout renders

- **GIVEN** the light theme is active and the fonts have loaded
- **WHEN** the root layout renders
- **THEN** the routes sit inside a view whose style holds the light theme's variables
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "wraps the routes in the variables of the active theme"

<!-- region i18n -->

### Requirement: MOBILE-06 — Initial language from storage, then the device

The mobile app SHALL start in the language stored under the app.language key of the device
storage, read through `keyValueStorage` (MOBILE-56), when packages/i18n supports it, else in the
device locale reduced to its language code when supported, else in the default language.

**Evidence:** `apps/mobile/src/lib/i18n/i18n.config.ts:26-36`, `apps/mobile/src/lib/i18n/i18n.config.ts:48-79`

#### Scenario: a regional tag maps to its language

- **GIVEN** no language is stored
- **WHEN** the language is resolved from the tag en-US
- **THEN** a supported language is returned
- **Test:** `apps/mobile/src/lib/i18n/__tests__/i18n.config.test.ts` › "normalizes BCP-47 tag to a supported language"

#### Scenario: an unsupported device language

- **GIVEN** no language is stored
- **WHEN** the language is resolved from an unsupported tag
- **THEN** the default language is returned
- **Test:** `apps/mobile/src/lib/i18n/__tests__/i18n.config.test.ts` › "falls back to default for an unsupported language tag"

#### Scenario: no device language at all

- **GIVEN** no language is stored
- **WHEN** the device reports no language code
- **THEN** the default language is returned
- **Test:** `apps/mobile/src/lib/i18n/__tests__/i18n.config.test.ts` › "returns the default language for null input"

#### Scenario: a stored language wins

- **GIVEN** the user picked a supported language in an earlier session
- **WHEN** the app launches on a device in the other language
- **THEN** i18next starts in the stored language
- **Test:** `apps/mobile/src/lib/i18n/__tests__/i18n.config.test.ts` › "starts i18next in the language the device storage holds"

### Requirement: MOBILE-07 — Language switcher cycles and persists

The mobile app SHALL show the active language code on the language switcher and, on each press,
move to the next language of packages/i18n in order, wrapping to the first, storing it under the
app.language key, through `keyValueStorage` (MOBILE-56), before switching i18next.

**Evidence:** `apps/mobile/src/components/ui/LanguageSwitcher/useLanguageSwitcher.hook.ts:15-31`, `apps/mobile/src/lib/i18n/i18n.config.ts:38-46`

#### Scenario: pressing on the last language

- **GIVEN** the active language is the last supported one
- **WHEN** the user presses the language switcher
- **THEN** the first supported language is stored and applied, and the switcher shows its code
- **Test:** Not covered — no test calls useLanguageSwitcher; `setLanguage`, which the switcher
  calls, is tested alone in MOBILE-56

### Requirement: MOBILE-08 — Plural rules polyfilled for Hermes

The mobile app SHALL install the Intl.PluralRules polyfill with English and Spanish locale data
before i18next and its ICU plugin initialise.

**Evidence:** `apps/mobile/src/lib/i18n/i18n.config.ts:1`, `apps/mobile/src/lib/i18n/intlPolyfill.config.ts:5-7`

#### Scenario: a plural message on Hermes

- **GIVEN** the app runs on the Hermes engine
- **WHEN** a catalog message with a plural for a count of one renders
- **THEN** the singular form shows instead of the other form
- **Test:** Not covered — the polyfill matters only on Hermes, and no test runs on a device or asserts a plural form

<!-- endregion i18n -->

### Requirement: MOBILE-09 — Dashboard data keyed by the search term and the limit

The mobile app SHALL load the dashboard items through useAppQuery under the query key
`itemsQueryKeys.list({ search, limit })` of the Items domain, which holds the current search
term and the item limit, 50 by default, so two limits never share a cache entry, fetching at most
that many items from the items service and adapting them to view models through the query's
`adapter`.

**Evidence:** `apps/mobile/src/screens/ItemsDashboard/hooks/useItems.hook.ts:44-48`, `apps/mobile/src/services/Items/items.constant.ts:70-74`, `apps/mobile/src/services/Items/itemsSource.helper.ts:39-49`

#### Scenario: the user types a search term

- **GIVEN** the dashboard hook loaded with a limit of 10
- **WHEN** the search text changes to a term
- **THEN** the items service is called with that term and the limit
- **Test:** `apps/mobile/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "forwards search and limit to the service when search changes"

#### Scenario: two limits

- **GIVEN** two dashboard hooks under one query client, with limits of 1 and 2
- **WHEN** both settle
- **THEN** each lists the items its own limit fetched, the items service is called once per limit, and the client holds one items list query per limit, keyed by `itemsQueryKeys.list({ search, limit })`
- **Test:** `apps/mobile/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "keeps one cache entry per limit, each with its own items"

### Requirement: MOBILE-10 — The items service serves sample data

The mobile app SHALL serve the items list from an in-memory list of five sample items after a
simulated delay, returning at most the requested limit, 50 by default, with no network call.

**Evidence:** `apps/mobile/src/services/Items/itemsSource.constant.ts:11-70`, `apps/mobile/src/services/Items/itemsSource.helper.ts:39-49`, `apps/mobile/src/services/Items/items.service.ts:18-25`

#### Scenario: no search term

- **GIVEN** the sample list
- **WHEN** the list is fetched with no search term
- **THEN** the sample items resolve, the first being item_001
- **Test:** `apps/mobile/src/services/Items/__tests__/items.service.test.ts` › "getItems resolves the full list when no search is given"

#### Scenario: a limit below the list size

- **GIVEN** the sample list of five items
- **WHEN** the list is fetched with a limit of 2
- **THEN** exactly two items resolve
- **Test:** `apps/mobile/src/services/Items/__tests__/items.service.test.ts` › "getItems respects the limit"

### Requirement: MOBILE-11 — Case-insensitive search

The mobile app SHALL keep only the items whose title, description or category contains the
search term, ignoring case.

**Evidence:** `apps/mobile/src/services/Items/itemsSource.helper.ts:27-36`, `apps/mobile/src/services/Items/itemsSource.helper.ts:44-47`

#### Scenario: an upper-case term

- **GIVEN** the sample list holds one item about dark mode
- **WHEN** the list is fetched with the term DARK
- **THEN** that one item resolves
- **Test:** `apps/mobile/src/services/Items/__tests__/items.service.test.ts` › "getItems filters by a case-insensitive search term"

### Requirement: MOBILE-12 — One item by id

The mobile app SHALL return the sample item whose id matches, or null when no item has that id.

**Evidence:** `apps/mobile/src/services/Items/itemsSource.helper.ts:52-60`, `apps/mobile/src/services/Items/items.service.ts:28-34`

#### Scenario: a known id

- **GIVEN** the sample list
- **WHEN** item_002 is fetched
- **THEN** the item with that id resolves
- **Test:** `apps/mobile/src/services/Items/__tests__/items.service.test.ts` › "getItem returns the matching item by id"

#### Scenario: an unknown id

- **GIVEN** the sample list
- **WHEN** an id no item has is fetched
- **THEN** null resolves
- **Test:** `apps/mobile/src/services/Items/__tests__/items.service.test.ts` › "getItem returns null for an unknown id (null-guard)"

### Requirement: MOBILE-13 — Item view model mapping

The mobile app SHALL map each item record to a view model, in input order, keeping its id,
title, description, category and status, with the author's label and the initials of the first
two words of the author name, or an empty label and a question mark when there is no author.

**Evidence:** `apps/mobile/src/services/Items/Items.adapter.ts:21-27`, `apps/mobile/src/services/Items/Items.adapter.ts:55-75`

#### Scenario: a two-word author name

- **GIVEN** an item whose author is Alice Brown
- **WHEN** it is adapted
- **THEN** its initials are AB
- **Test:** `apps/mobile/src/services/Items/__tests__/Items.adapter.test.ts` › "builds initials from a two-word author name"

#### Scenario: no author

- **GIVEN** an item with no author name
- **WHEN** it is adapted
- **THEN** its initials are a question mark and its author label is empty
- **Test:** `apps/mobile/src/services/Items/__tests__/Items.adapter.test.ts` › "falls back to "?" initials when author_name is null (null-guard)"

#### Scenario: several items

- **GIVEN** two items in a given order
- **WHEN** they are adapted together
- **THEN** the view models keep that order
- **Test:** `apps/mobile/src/services/Items/__tests__/Items.adapter.test.ts` › "maps all DTOs preserving order"

### Requirement: MOBILE-14 — The item card shows the age and the status in the active language

The mobile app SHALL describe each item's age as a unit and a count, just now under one minute,
then whole minutes, hours or days, and the item card SHALL show that age as the `items.age`
message of its unit and the item's status as the `items.status` message of that status, in the
active language.

**Evidence:** `apps/mobile/src/services/Items/Items.adapter.ts:31-49`, `apps/mobile/src/services/Items/Items.adapter.ts:58`, `apps/mobile/src/services/Items/items.type.ts:3-8`, `apps/mobile/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx:56-59`, `apps/mobile/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx:65`

#### Scenario: the age of an item

- **GIVEN** items created under a minute, forty minutes, five hours and three days ago
- **WHEN** they are adapted
- **THEN** their ages are just now with a count of zero, 40 minutes, 5 hours and 3 days, each as a unit and a count
- **Test:** `apps/mobile/src/services/Items/__tests__/Items.adapter.test.ts` › "describes the age as a unit and a count"

#### Scenario: an item created three hours ago

- **GIVEN** an active item three hours old, under the English or the Spanish language
- **WHEN** its card renders
- **THEN** its age and status read that language's `items.age.hours` message for three and `items.status.active` message
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/ItemCard/__tests__/ItemCard.component.test.tsx` › "shows the status and the age in the active language"

### Requirement: MOBILE-15 — Dashboard totals

The mobile app SHALL show on the stats card the number of loaded items and the number of them
whose status is active, and the project's skeleton in place of them while loading, through
`AsyncBoundary` (MOBILE-89).

**Evidence:** `apps/mobile/src/screens/ItemsDashboard/components/StatsCard/StatsCard.component.tsx:46-75`, `apps/mobile/src/screens/ItemsDashboard/hooks/useItems.hook.ts:50-56`, `apps/mobile/src/screens/ItemsDashboard/hooks/useItems.hook.ts:75`, `apps/mobile/src/components/ui/AsyncBoundary/AsyncBoundary.component.tsx:20-25`

#### Scenario: the sample list has loaded

- **GIVEN** the stats card in the `ready` state with ten items, three of them active
- **WHEN** it renders
- **THEN** it shows 10 above the total items label and 3 in the active count
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "shows the total and the active count once the items have loaded"

#### Scenario: the items are loading

- **GIVEN** the stats card in the `loading` state
- **WHEN** it renders
- **THEN** it shows its overview label and the project's skeleton, and no count
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "shows the project's skeleton in place of its counts while loading"

### Requirement: MOBILE-16 — Loading state of the list

The mobile app SHALL show the list card's own activity indicator, labelled by the common.loading
message, in the items list, and an ellipsis in place of the result count, while the items query is
loading.

**Evidence:** `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component.tsx:41-53`, `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component.tsx:63-74`

#### Scenario: the first load

- **GIVEN** the list card in the `loading` state
- **WHEN** it renders
- **THEN** the list shows the activity indicator and the caption shows an ellipsis
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the activity indicator and an ellipsis while loading"

### Requirement: MOBILE-17 — Empty state of the list

The mobile app SHALL show the project's empty state, with the components.emptyState title and
message from the catalogs, when the items query resolves no items.

**Evidence:** `apps/mobile/src/components/ui/AsyncBoundary/AsyncBoundary.component.tsx:37-55`, `apps/mobile/src/components/ui/EmptyState/EmptyState.component.tsx:8-20`, `apps/mobile/src/screens/ItemsDashboard/hooks/useItems.hook.ts:67-71`

#### Scenario: no item matches

- **GIVEN** the list card in the `empty` state
- **WHEN** it renders
- **THEN** the list shows the empty state title and message
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the project's empty state when no item matches"

### Requirement: MOBILE-18 — Results list and count

The mobile app SHALL render one item card per loaded item, in order, each with the author
initials, title, description, category, author label, age and status label (MOBILE-14), under a
caption holding the items.dashboard.listResults message for the item count, which states the count
once.

**Evidence:** `apps/mobile/src/screens/ItemsDashboard/components/ItemCard/ItemCard.component.tsx:17-70`, `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component.tsx:41-53`, `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component.tsx:75-81`

#### Scenario: items have loaded

- **GIVEN** the list card in the `ready` state with two items
- **WHEN** it renders
- **THEN** the two item cards show in order, under the count caption
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "renders one item card per item, in order, under the count caption"

#### Scenario: the count caption

- **GIVEN** two loaded items
- **WHEN** the list card renders
- **THEN** the caption is the listResults message for two, with the count written once
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the result count once"

### Requirement: MOBILE-19 — Dashboard bottom navigation

The mobile app SHALL show a bottom tab bar with the home, items, search and settings tabs, the
home tab selected on mount, and mark a pressed tab as selected without navigating.

**Evidence:** `apps/mobile/src/screens/ItemsDashboard/components/DashboardNav/DashboardNav.component.tsx:14-43`, `apps/mobile/src/screens/ItemsDashboard/hooks/useItems.hook.ts:36`, `apps/mobile/src/components/ui/NavBar/NavBar.component.tsx:38-52`

#### Scenario: the user presses the search tab

- **GIVEN** the home tab is selected
- **WHEN** the user presses the search tab
- **THEN** the search tab reports itself selected and the route stays the same
- **Test:** Not covered — the DashboardNav test mocks the nav bar away and asserts only a non-null return

### Requirement: MOBILE-20 — A failed query shows the error state and raises no toast

The mobile app SHALL add no toast when a query made through useAppQuery fails, however many
components observe it; the dashboard SHALL show the project's error state with its generic copy in
the items list, in place of the items and the empty state, with a retry control that runs the items
query again, no result count in the list caption, and on the stats card its own
items.dashboard.statsUnavailable line in place of its counts (no total, no active count, neither of
their labels, and no second error state).

**Evidence:** `apps/mobile/src/components/ui/AsyncBoundary/AsyncBoundary.component.tsx:56-66`, `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.component.tsx:41-53`, `apps/mobile/src/screens/ItemsDashboard/components/StatsCard/StatsCard.component.tsx:46-54`, `apps/mobile/src/screens/ItemsDashboard/hooks/useItems.hook.ts:58-75`, `apps/mobile/src/lib/query/useAppQuery.hook.ts:23-74`

#### Scenario: a failing query

- **GIVEN** two components observing one query whose function throws
- **WHEN** the query settles in error
- **THEN** no toast is added
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "adds no toast when the query fails, however many components observe it"

#### Scenario: the dashboard fails to load

- **GIVEN** the items service rejects
- **WHEN** the dashboard hook settles
- **THEN** its list and counts states are `error` with an empty item list, and the list state's retry calls the items service again
- **Test:** `apps/mobile/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "reports the failure and runs the query again on retry"

#### Scenario: the list shows the failure

- **GIVEN** the list card in the `error` state with a retry
- **WHEN** it renders and its retry control is pressed
- **THEN** it shows the error state alert, no empty state, and the retry handler runs once
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the error state with a retry when the items failed to load"

#### Scenario: the caption shows no count

- **GIVEN** the list card in the `error` state
- **WHEN** it renders
- **THEN** it shows the error state alert with its generic title, and no result count
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the error state and no result count when the items failed to load"

#### Scenario: the dashboard's stats card shows no total

- **GIVEN** the dashboard hook reports that the items failed to load
- **WHEN** the dashboard renders
- **THEN** the stats card shows its overview label, and no total, no total items label and no active count
- **Test:** `apps/mobile/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "shows no total on the stats card when the items failed to load"

#### Scenario: the stats card shows its own line

- **GIVEN** the stats card in the `error` state
- **WHEN** it renders
- **THEN** it shows its overview label, its live pill and its unavailable line, and no total, no total items label, no active count, no updated label and no alert
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "shows no total and no active count when the items failed to load"

### Requirement: MOBILE-21 — Error message precedence

The mobile app SHALL resolve a user-facing error message from, in order, the caller's override,
the translated message key of an AppError from packages/core when the catalog has it, the error's
own message, and the helper.error.generic copy.

**Evidence:** `apps/mobile/src/lib/query/resolveErrorMessage.helper.ts:5-25`, `apps/mobile/src/lib/query/useAppQuery.constant.ts:1`

#### Scenario: an override is given

- **GIVEN** an AppError with a known message key and an override message
- **WHEN** the message is resolved
- **THEN** the override is returned
- **Test:** `apps/mobile/src/lib/query/__tests__/resolveErrorMessage.helper.test.ts` › "prefers the explicit errorMessage override"

#### Scenario: a known message key

- **GIVEN** an AppError whose message key the catalog has, and no override
- **WHEN** the message is resolved
- **THEN** the translated copy is returned
- **Test:** `apps/mobile/src/lib/query/__tests__/resolveErrorMessage.helper.test.ts` › "resolves AppError.messageKey via i18n when no override"

#### Scenario: a message key the catalog lacks

- **GIVEN** an AppError whose message key the catalog does not have
- **WHEN** the message is resolved
- **THEN** the error's own message is returned
- **Test:** `apps/mobile/src/lib/query/__tests__/resolveErrorMessage.helper.test.ts` › "falls back to error.message when the key is missing from catalog"

#### Scenario: a thrown value that is not an Error

- **GIVEN** a thrown string
- **WHEN** the message is resolved
- **THEN** the generic fallback is returned
- **Test:** `apps/mobile/src/lib/query/__tests__/resolveErrorMessage.helper.test.ts` › "uses the generic fallback for a non-Error value"

### Requirement: MOBILE-22 — Mutation toasts

The mobile app SHALL add an error toast with the resolved message when a mutation made through
useAppMutation fails, and a success toast when it succeeds with a success message given, then
run the caller's own callback.

**Evidence:** `apps/mobile/src/lib/query/useAppMutation.hook.ts:46-85`, `apps/mobile/src/lib/query/mutationCallbacks.adapter.ts:12-26`

#### Scenario: a failing mutation

- **GIVEN** a mutation whose function throws and whose caller passes an override message
- **WHEN** it runs
- **THEN** an error toast with the override message is added
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "shows an error toast with the override message on failure"

#### Scenario: a successful mutation with a success message

- **GIVEN** a mutation that resolves and a success message
- **WHEN** it runs
- **THEN** a success toast with that message is added
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "shows a success toast when successMessage is provided"

#### Scenario: the caller's callback

- **GIVEN** a mutation with its own success callback
- **WHEN** it succeeds
- **THEN** the callback runs once
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "still runs the caller onSuccess callback"

### Requirement: MOBILE-23 — Toast lifetime

The mobile app SHALL drop each toast from the toast store 4 seconds after it is added, or
earlier when it is removed by its id.

**Evidence:** `apps/mobile/src/stores/toast.store.ts:20-37`

#### Scenario: no one dismisses the toast

- **GIVEN** a toast was just added
- **WHEN** 4 seconds pass
- **THEN** the toast store is empty
- **Test:** `apps/mobile/src/stores/__tests__/toast.store.test.ts` › "toast auto-dismisses after 4 seconds"

#### Scenario: the toast is removed by id

- **GIVEN** one toast in the store
- **WHEN** it is removed by its id
- **THEN** the toast store is empty
- **Test:** `apps/mobile/src/stores/__tests__/toast.store.test.ts` › "remove removes a toast by id"

### Requirement: MOBILE-24 — Query client defaults

The mobile app SHALL treat query data as fresh for 30 seconds, retry a failed query once and
never retry a failed mutation.

**Evidence:** `apps/mobile/src/lib/query/createQueryClient.constant.ts:1`, `apps/mobile/src/lib/query/createQueryClient.helper.ts:21-25`

#### Scenario: the stale time

- **GIVEN** a query client built with the defaults
- **WHEN** its query defaults are read
- **THEN** the stale time is 30000 ms
- **Test:** `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "applies 30s stale time by default"

#### Scenario: query retries

- **GIVEN** a query client built with the defaults
- **WHEN** its query defaults are read
- **THEN** a query retries once
- **Test:** `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "applies retry: 1 for queries"

#### Scenario: mutation retries

- **GIVEN** a query client built with the defaults
- **WHEN** its mutation defaults are read
- **THEN** a mutation never retries
- **Test:** `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "applies retry: 0 for mutations"

### Requirement: MOBILE-25 — Every failed query and mutation is captured

The mobile app SHALL report every failed query and mutation once, from the query cache and mutation
cache error handlers, to the observability port, passing the query key through
`sanitizeQueryKey` from packages/core with the values of `QueryKeySegmentEnum` as its structural
segments, so the trailing params object of a key (MOBILE-43) is always redacted, whatever it holds.

**Evidence:** `apps/mobile/src/lib/query/createQueryClient.helper.ts:26-49`

#### Scenario: a query fails

- **GIVEN** a query whose key holds an identifier
- **WHEN** it fails
- **THEN** the capture sink is called once, from the query cache, with the identifier redacted
- **Test:** `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "calls onCaptureError with sanitized queryKey on query failure"

#### Scenario: a query keyed by a search text

- **GIVEN** a query keyed by `itemsQueryKeys.list({ limit, search: 'alice' })`
- **WHEN** it fails
- **THEN** the capture sink receives the key `['items', 'list', '[redacted]']`
- **Test:** `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "redacts the search text of an items list key on query failure"

#### Scenario: a typed value equal to a registered word

- **GIVEN** a query keyed by `itemsQueryKeys.list({ limit, search: 'list' })`
- **WHEN** it fails
- **THEN** the capture sink receives the key `['items', 'list', '[redacted]']`
- **Test:** `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "redacts a list search that equals a registered segment on query failure"

#### Scenario: a mutation fails

- **GIVEN** a mutation
- **WHEN** it fails
- **THEN** the capture sink is called from the mutation cache
- **Test:** `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "calls onCaptureError with mutationCache source on mutation failure"

#### Scenario: the sink reaches the observability port

- **GIVEN** the capture sink built over an observability port
- **WHEN** it is called with an error and its context
- **THEN** the port's error capture receives both, once
- **Test:** `apps/mobile/src/lib/observability/__tests__/toCaptureError.helper.test.ts` › "forwards error and context to captureError"

<!-- region supabase -->

### Requirement: MOBILE-28 — Supabase client from the environment

The mobile app SHALL build its Supabase client from EXPO_PUBLIC_SUPABASE_URL and
EXPO_PUBLIC_SUPABASE_ANON_KEY, and fall back to placeholder values with one console warning when
either is unset.

**Evidence:** `apps/mobile/src/lib/supabase/client.constant.ts:3`, `apps/mobile/src/lib/supabase/client.adapter.ts:12-22`, `apps/mobile/src/lib/supabase/client.adapter.ts:31-34`

#### Scenario: both values set

- **GIVEN** both variables are set
- **WHEN** the client module loads
- **THEN** the client is created with them and no warning is logged
- **Test:** `apps/mobile/src/lib/supabase/__tests__/client.adapter.test.ts` › "creates the client with env credentials when present"

#### Scenario: no values set

- **GIVEN** neither variable is set
- **WHEN** the client module loads
- **THEN** the client is created with the placeholder URL and key, and one warning is logged
- **Test:** `apps/mobile/src/lib/supabase/__tests__/client.adapter.test.ts` › "falls back to placeholders and warns when env is absent"

### Requirement: MOBILE-29 — Session bootstrap from the auth gateway

The mobile app SHALL set the auth status to loading on mount, then store the session the auth
gateway of its root layout returns (MOBILE-83) with the status authenticated or unauthenticated,
and keep both in step with every later auth state change until unmount.


**Evidence:** `apps/mobile/src/providers/AuthProvider/useAuthBootstrap.hook.ts:17-43`, `apps/mobile/src/lib/auth/authGateway.adapter.ts:22-23`, `apps/mobile/src/app/_layout.tsx:46`

#### Scenario: before the gateway answers

- **GIVEN** the app has just launched
- **WHEN** the auth store is read
- **THEN** the status is loading and there is no session
- **Test:** `apps/mobile/src/stores/__tests__/auth.store.test.ts` › "starts in loading status with no session"

#### Scenario: the provider starts the bootstrap

- **GIVEN** an auth gateway
- **WHEN** the auth provider renders with it
- **THEN** the bootstrap runs with that gateway
- **Test:** `apps/mobile/src/providers/AuthProvider/__tests__/AuthProvider.provider.test.tsx` › "calls getSession on mount via bootstrap"

#### Scenario: a stored session exists

- **GIVEN** the gateway returns a session
- **WHEN** the bootstrap settles
- **THEN** the store holds that session with the status authenticated
- **Test:** Not covered — the useAuthBootstrap tests replay its steps by hand on the store and never call the hook

#### Scenario: the user signs out elsewhere

- **GIVEN** an authenticated session
- **WHEN** the gateway reports a change with no session
- **THEN** the store clears the session and the status becomes unauthenticated
- **Test:** Not covered — the useAuthBootstrap tests replay its steps by hand on the store and never call the hook

<!-- endregion supabase -->

### Requirement: MOBILE-30 — Login fields validated inline

The mobile app SHALL, on submit, reject an email that does not match the address pattern and a
password shorter than 8 characters, showing each field's catalog error under that field.

**Evidence:** `apps/mobile/src/screens/Login/hooks/useLoginForm.hook.ts:15-29`, `apps/mobile/src/screens/Login/Login.constant.ts:6-15`, `apps/mobile/src/screens/Login/Login.screen.tsx:22-49`

#### Scenario: a short password

- **GIVEN** a valid email and a seven-character password
- **WHEN** the user presses the sign-in button
- **THEN** the password field shows the auth.login.errors.password copy and the email field shows none
- **Test:** Not covered — the useLoginForm test submits nothing, and the LoginScreen test mocks it away

### Requirement: MOBILE-31 — The login screen signs no one in

The mobile app SHALL make no authentication request from the login screen: a valid submit only
puts the sign-in button in its loading state, and the screen offers no social sign-in button,
since the template has no provider for it.

**Evidence:** `apps/mobile/src/screens/Login/hooks/useLoginForm.hook.ts:56-60`, `apps/mobile/src/screens/Login/Login.screen.tsx:51`, `apps/mobile/src/screens/Login/Login.screen.tsx:19-57`

#### Scenario: a valid submit

- **GIVEN** a valid email and an eight-character password
- **WHEN** the user presses the sign-in button
- **THEN** the button shows its loading indicator and no gateway call is made
- **Test:** Not covered — the useLoginForm test submits nothing

#### Scenario: the login screen renders

- **GIVEN** the login screen
- **WHEN** it renders
- **THEN** no Google sign-in button and no "or" divider are shown
- **Test:** `apps/mobile/src/screens/Login/__tests__/Login.screen.test.tsx` › "renders no social sign-in button"

### Requirement: MOBILE-32 — Password reveal toggle

The mobile app SHALL mask the password field's entry and show a reveal button labelled with the
show-password copy, switching to plain entry and the hide-password label on each press.

**Evidence:** `apps/mobile/src/components/ui/AuthField/useAuthField.hook.ts:25-28`, `apps/mobile/src/components/ui/AuthField/useAuthField.hook.ts:37`, `apps/mobile/src/components/ui/AuthField/AuthField.component.tsx:61-76`

#### Scenario: revealing the password

- **GIVEN** a masked password field
- **WHEN** the user presses the reveal button
- **THEN** the entry shows in plain text and the button is labelled with the hide-password copy
- **Test:** `apps/mobile/src/components/ui/AuthField/__tests__/AuthField.component.test.tsx` › "masks a password until the reveal button is pressed"

<!-- region e2e-playwright -->

### Requirement: MOBILE-33 — Web export fits every viewport

The mobile app's web export SHALL render the root route in a centred column at most 428 px wide,
with no horizontal overflow and every interactive control that is not fixed or sticky inside the
viewport, at 390, 768, 1280 and 1920 px wide.

**Evidence:** `apps/mobile/src/helpers/layout.style.ts:12-16`, `apps/mobile/src/templates/ScreenTemplate/ScreenTemplate.style.ts:10-18`, `apps/mobile/src/templates/ScreenTemplate/ScreenTemplateContent.component.tsx:18-26`, `apps/mobile/src/screens/ItemsDashboard/ItemsDashboard.screen.tsx:24-45`

#### Scenario: the four viewport widths

- **GIVEN** the web export served on port 3001 and the opt-in mobile-web projects enabled
- **WHEN** the root route loads at each of the four widths
- **THEN** the document and body scroll widths stay within the client width plus 1 px, and no button or link lies outside it
- **Test:** `e2e/mobile-web.e2e.ts` › "no horizontal overflow and interactive controls within viewport"

#### Scenario: the column at desktop width

- **GIVEN** the web export at 1280 px wide
- **WHEN** the root route loads
- **THEN** the dashboard column is 428 px wide and centred
- **Test:** Not covered — the mobile-web e2e measures overflow and control bounds, not the column width

<!-- endregion e2e-playwright -->

### Requirement: MOBILE-34 — Portrait only

The mobile app SHALL lock its native builds to portrait orientation, with no tablet layout on
iOS.

**Evidence:** `apps/mobile/app.json:7`, `apps/mobile/app.json:18`

#### Scenario: the device is rotated

- **GIVEN** the app runs in a native build
- **WHEN** the user rotates the device to landscape
- **THEN** the app stays in portrait
- **Test:** Not covered — orientation applies only in a native build, and no test reads the Expo config

### Requirement: MOBILE-35 — Dark native shell

The mobile app SHALL declare a dark native interface style, with the splash screen and the
Android adaptive icon on the #0A0B0D background.

**Evidence:** `apps/mobile/app.json:9-14`, `apps/mobile/app.json:30-36`

#### Scenario: the app launches

- **GIVEN** a native build on a device set to light appearance
- **WHEN** the app launches
- **THEN** the splash screen shows on the #0A0B0D background
- **Test:** Not covered — the native shell applies only in a native build, and no test reads the Expo config

### Requirement: MOBILE-36 — The root layout shows the toast viewport

The mobile app SHALL mount the toast viewport in the root layout, over every route, rendering each
toast of the toast store as an alert with its message and a dismiss control, labelled with the
`common.dismiss` message of the active language, that removes it.

**Evidence:** `apps/mobile/src/app/_layout.tsx:54`, `apps/mobile/src/components/Toast/Toast.component.tsx:10-20`, `apps/mobile/src/components/ui/Toast/Toast.component.tsx:16-54`, `apps/mobile/src/components/ui/Toast/Toast.component.tsx:45`

#### Scenario: a toast is added while a route is shown

- **GIVEN** the root layout rendered with its fonts loaded
- **WHEN** an error toast is added to the toast store
- **THEN** its message is shown
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "shows a toast added to the store over the routes"

#### Scenario: the toast is dismissed

- **GIVEN** one toast in the viewport
- **WHEN** its dismiss control is pressed
- **THEN** the toast is shown in an alert, and after the press it is gone
- **Test:** `apps/mobile/src/components/Toast/__tests__/Toast.component.test.tsx` › "removes a toast when its dismiss control is pressed"

#### Scenario: the dismiss label in another language

- **GIVEN** one toast in the viewport, under the Spanish language
- **WHEN** it renders
- **THEN** its dismiss control is named with the Spanish dismiss message
- **Test:** `apps/mobile/src/components/ui/Toast/__tests__/Toast.component.test.tsx` › "labels the dismiss control in the active language"

### Requirement: MOBILE-37 — A render crash shows the error state and is reported once

The mobile app SHALL export an `ErrorBoundary` from the root layout, which Expo Router wraps
around the layout and every route below it, rendering the error state with its generic copy on
the theme background and a retry control that re-renders the route, and reporting the error it
caught to the observability port once, through `reportBoundaryError` under
`src/lib/observability/`, however often it renders.

**Evidence:** `apps/mobile/src/app/_layout.tsx:23`, `apps/mobile/src/providers/RootErrorBoundary/RootErrorBoundary.provider.tsx:14`, `apps/mobile/src/lib/observability/reportBoundaryError.helper.ts:20`, `apps/mobile/src/lib/observability/reportBoundaryError.helper.ts:23`, `apps/mobile/src/components/ui/Screen/Screen.component.tsx:25`

#### Scenario: a route crashes while rendering

- **GIVEN** a route throws while rendering
- **WHEN** the root error boundary renders and its retry control is pressed
- **THEN** the generic error title and message are shown in an alert, and the route is re-rendered once
- **Test:** `apps/mobile/src/providers/RootErrorBoundary/__tests__/RootErrorBoundary.provider.test.tsx` › "renders the generic error state for a render crash"
- **Test:** `apps/mobile/src/providers/RootErrorBoundary/__tests__/RootErrorBoundary.provider.test.tsx` › "calls retry when the retry control is pressed"

#### Scenario: the crash is reported

- **GIVEN** the root error boundary holding a caught error
- **WHEN** it renders, and renders again with the same error
- **THEN** the observability port captures that error once, with the boundary source
- **Test:** `apps/mobile/src/providers/RootErrorBoundary/__tests__/RootErrorBoundary.provider.test.tsx` › "reports the crash to observability once"

#### Scenario: the report helper

- **GIVEN** the boundary report helper over an observability port
- **WHEN** one error is reported twice and another once
- **THEN** the port captures each error once
- **Test:** `apps/mobile/src/lib/observability/__tests__/reportBoundaryError.helper.test.ts` › "captures an error once however often it is reported"
- **Test:** `apps/mobile/src/lib/observability/__tests__/reportBoundaryError.helper.test.ts` › "captures each distinct error"

#### Scenario: the root layout exports the boundary

- **GIVEN** the root layout module
- **WHEN** Expo Router reads its exports
- **THEN** its `ErrorBoundary` is the root error boundary
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "exports the root error boundary as its ErrorBoundary"

### Requirement: MOBILE-38 — A screen or section only positions

The mobile app SHALL keep the look of a screen, a route entry and a container outside the
component blocks in a component block (`src/components/ui/`, or a screen's own `components/`):
their NativeWind classes, StyleSheet entries and style slots carry only layout, spacing, size,
position, overflow and visibility.

**Evidence:** `eslint-local-rules/style-positioning.detect.mjs:114`, `eslint-local-rules/rule-sets.constant.mjs:581`, `apps/mobile/src/helpers/layout.style.ts:8`, `apps/mobile/src/providers/RootErrorBoundary/RootErrorBoundary.provider.tsx:10`

#### Scenario: a screen StyleSheet entry carries a colour

- **GIVEN** a mobile screen style file whose StyleSheet entry sets a text colour
- **WHEN** it is linted
- **THEN** `local/style-positions-only` reports the declaration key
- **Test:** `eslint-local-rules/index.test.mjs` › "export const S = StyleSheet.create({ title: { color: colors.text.primary, marginTop: 4 } })"

#### Scenario: a container paints its background inline

- **GIVEN** the root error boundary container with an inline background colour
- **WHEN** it is linted
- **THEN** the declaration key is reported
- **Test:** `eslint-local-rules/index.test.mjs` › "const B = () => <View style={{ backgroundColor: bg, flex: 1 }} />"

### Requirement: MOBILE-39 — Every mobile style value is a token

The mobile app SHALL take every colour of its style files and views from `@app/tokens`, and every
NativeWind class value from the tokens preset or Tailwind's scale: no raw colour, no Tailwind
palette colour and no arbitrary value.

**Evidence:** `eslint-local-rules/style-positioning.detect.mjs:482`, `apps/mobile/src/components/ui/AccentGradient/AccentGradient.style.ts:5`

#### Scenario: a style file spells a raw colour

- **GIVEN** a mobile style file holding two hex colours
- **WHEN** it is linted
- **THEN** `local/style-token-values` reports each of them
- **Test:** `eslint-local-rules/index.test.mjs` › "export const GRADIENT = ['#FF8A3D', '#FF6A1A'] as const"

### Requirement: MOBILE-40 — Text, Divider and Screen carry the look screens used to hold

The mobile app SHALL render text through the `Text` block, whose variant sets its typography and
colour, a labelled rule through the `Divider` block, and a screen's surface through the `Screen`
block, which fills its parent and paints the active theme's base background.

**Evidence:** `apps/mobile/src/components/ui/Text/Text.style.ts:9`, `apps/mobile/src/components/ui/Divider/Divider.component.tsx:7`, `apps/mobile/src/components/ui/Screen/Screen.component.tsx:25`

#### Scenario: a text variant renders

- **GIVEN** the `Text` block with the caption variant
- **WHEN** it renders
- **THEN** its style holds the caption size, line height and tertiary colour of the tokens
- **Test:** `apps/mobile/src/components/ui/Text/__tests__/Text.component.test.tsx` › "renders a variant's typography"

#### Scenario: a labelled divider renders

- **GIVEN** the `Divider` block with a label
- **WHEN** it renders
- **THEN** the label is shown between two hairline rules
- **Test:** `apps/mobile/src/components/ui/Divider/__tests__/Divider.component.test.tsx` › "renders the label between two rules"

#### Scenario: a screen surface renders

- **GIVEN** the `Screen` block under the light theme, with and without a positioning style
- **WHEN** it renders
- **THEN** both surfaces paint the light base background and keep the style they were given
- **Test:** `apps/mobile/src/components/ui/Screen/__tests__/Screen.component.test.tsx` › "paints the active theme's base background"

### Requirement: MOBILE-41 — Only the ui blocks import a UI kit

The mobile app SHALL import a UI kit or the drawing primitives the blocks wrap
(`expo-linear-gradient`, `expo-blur`, `react-native-svg`, a future `react-native-paper`) only from
a block under `src/components/ui/`, so a kit is swapped by rewriting that folder alone.

**Evidence:** `eslint-local-rules/ui-kit.constant.mjs:1`, `apps/mobile/src/components/ui/Gradient/Gradient.component.tsx:1`, `apps/mobile/src/components/ui/AccentGradient/AccentGradient.component.tsx:12`

#### Scenario: a screen-local component imports the gradient

- **GIVEN** a screen's own component that imports `expo-linear-gradient`
- **WHEN** it is linted
- **THEN** `local/ui-kit-boundary` reports the import
- **Test:** `eslint-local-rules/index.test.mjs` › "import { LinearGradient } from 'expo-linear-gradient'"

#### Scenario: the gradient renders through its block

- **GIVEN** the `AccentGradient` block around content
- **WHEN** it renders
- **THEN** it paints the light accent to the accent behind the content
- **Test:** `apps/mobile/src/components/ui/AccentGradient/__tests__/AccentGradient.component.test.tsx` › "paints the accent gradient behind its children"

<!-- region design-tokens -->

### Requirement: MOBILE-42 — Every block paints the active theme

The mobile app SHALL paint every themed colour of its blocks, the text, surfaces, borders, icons
and indicators of `src/components/ui/` and of a screen's own `components/`, from the active
theme: a StyleSheet through `createThemedStyles` and `useThemedStyles`, a view through
`useThemeTokens`, and a NativeWind colour class through the preset's `var(--c-*)` read of the
variable the root frame declares (MOBILE-05, TOKENS-12), the preset of packages/tokens its Tailwind
config SHALL load, so switching to the light theme repaints the whole app; a colour the tokens
share between the themes MAY still be read from the static palette.

**Evidence:** `apps/mobile/src/lib/theme/createThemedStyles.helper.ts:16`, `apps/mobile/src/lib/theme/createThemedStyles.helper.ts:24`, `apps/mobile/src/lib/theme/useThemedStyles.hook.ts:7`, `apps/mobile/src/components/ui/Text/Text.component.tsx:13`, `apps/mobile/src/components/ui/Icon/Icon.component.tsx:23`, `packages/tokens/tailwind-preset.cjs:22`, `apps/mobile/src/lib/theme/useRootTheme.hook.ts:27`, `apps/mobile/tailwind.config.js:5-8`

#### Scenario: a text variant under the light theme

- **GIVEN** the light theme is active
- **WHEN** the `Text` block renders the caption variant
- **THEN** its colour is the light theme's tertiary text colour
- **Test:** `apps/mobile/src/components/ui/Text/__tests__/Text.component.test.tsx` › "paints a variant in the active theme's colour"

#### Scenario: a class-styled block under the light theme

- **GIVEN** the light theme is active
- **WHEN** a block paints through a NativeWind colour class, such as the secondary `Button`'s `text-text-primary`
- **THEN** the class reads `var(--c-text-primary)` from the preset, and the root frame declares that variable with the light value
- **Test:** `packages/tokens/__tests__/tailwind-preset.test.ts` › "the preset reads every themed colour from its --c- variable, declared in both themes"
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "wraps the routes in the variables of the active theme"

#### Scenario: a themed style sheet

- **GIVEN** a style builder over a palette
- **WHEN** it is turned into themed styles and read under each theme
- **THEN** each theme's sheet holds that theme's colours, and the hook returns the active one
- **Test:** `apps/mobile/src/lib/theme/__tests__/createThemedStyles.helper.test.ts` › "builds one style sheet per theme from its palette"
- **Test:** `apps/mobile/src/lib/theme/__tests__/useThemedStyles.hook.test.ts` › "returns the sheet of the active theme"

#### Scenario: no block reads the static dark palette

- **GIVEN** every style file, constant file and view under `src/components/ui/` and under the screens' `components/`
- **WHEN** their reads of the static `COLORS` palette are listed
- **THEN** none of them reads a themed colour
- **Test:** `apps/mobile/src/lib/theme/__tests__/createThemedStyles.helper.test.ts` › "leaves no block reading a themed colour from the static dark palette"

<!-- endregion design-tokens -->

### Requirement: MOBILE-43 — A query key keeps its dynamic values in a trailing params object

The mobile app SHALL build every query and mutation key with `toQueryKey` of
`apps/mobile/src/lib/query/queryKey.helper.ts`, from `QueryKeySegmentEnum` values followed, when the
key carries a dynamic value, by one trailing params object that holds every such value, so that
no string segment of a key is a value the user typed or the data supplied. A domain SHALL own its
keys in its `<domain>.constant.ts`, beside its service, and its `all` key SHALL be a prefix of
each of its keys.

**Evidence:** `apps/mobile/src/lib/query/queryKey.helper.ts:12-24`, `apps/mobile/src/lib/query/queryKeys.type.ts:14-18`, `apps/mobile/src/lib/query/queryKeys.constant.ts:3-5`, `apps/mobile/src/services/Items/items.constant.ts:62-75`

#### Scenario: a key is built

- **GIVEN** segments and a params object, and segments alone
- **WHEN** `toQueryKey` builds each
- **THEN** the first is the segments followed by the params object, the second the segments alone, each element keeping its type
- **Test:** `apps/mobile/src/lib/query/__tests__/queryKey.helper.test.ts` › "builds the segments followed by one params object"
- **Test:** `apps/mobile/src/lib/query/__tests__/queryKey.helper.test.ts` › "a key with no params is its segments alone"
- **Test:** `apps/mobile/src/lib/query/__tests__/queryKey.helper.test.ts` › "keeps the type of each element"

#### Scenario: every key of a domain is walked

- **GIVEN** every key of `itemsQueryKeys`
- **WHEN** their string segments are read
- **THEN** each is a value of `QueryKeySegmentEnum`
- **Test:** `apps/mobile/src/services/Items/__tests__/items.constant.test.ts` › "builds every items key from QueryKeySegmentEnum segments"

#### Scenario: the list search and limit and the detail id

- **GIVEN** a list search, a list limit and an item id
- **WHEN** the list and detail keys are built
- **THEN** they are `['items', 'list', { limit, search }]` and `['items', 'detail', { id }]`, and a list key with no search holds the empty search beside its limit
- **Test:** `apps/mobile/src/services/Items/__tests__/items.constant.test.ts` › "puts the list search and limit and the detail id in a trailing params object"
- **Test:** `apps/mobile/src/services/Items/__tests__/items.constant.test.ts` › "keeps the limit in the list key when no search is given"

#### Scenario: the items prefix is invalidated

- **GIVEN** a cached list query and a cached detail query of the items
- **WHEN** the query client invalidates `itemsQueryKeys.all`
- **THEN** both queries are invalidated
- **Test:** `apps/mobile/src/services/Items/__tests__/items.constant.test.ts` › "invalidates every items query through the items all key"

### Requirement: MOBILE-44 — The session hook returns one object while the session is unchanged

The mobile app SHALL return, from `useSession`, the same object on every read while the session
and the auth status of the auth store are unchanged, and a new object holding them after either
changes.

**Evidence:** `apps/mobile/src/hooks/useSession.hook.ts:5-10`

#### Scenario: a component re-renders

- **GIVEN** a component reading `useSession`
- **WHEN** it renders again with the store unchanged
- **THEN** it reads the same object both times
- **Test:** `apps/mobile/src/hooks/__tests__/useSession.hook.test.ts` › "returns the same object across renders while the session is unchanged"

#### Scenario: the session changes

- **GIVEN** a component reading `useSession` while signed out
- **WHEN** the store receives a session with the authenticated status
- **THEN** it reads a new object holding that session and status
- **Test:** `apps/mobile/src/hooks/__tests__/useSession.hook.test.ts` › "returns a new object holding the new session after a change"

### Requirement: MOBILE-45 — The dashboard shows no control without an action

The mobile app SHALL show on the dashboard only controls with an action: no View all button under
the list and no settings button in the header, since the template has no screen for either; the
search bar and the navigation tabs remain.

**Evidence:** `apps/mobile/src/screens/ItemsDashboard/ItemsDashboard.screen.tsx:23-46`, `apps/mobile/src/screens/ItemsDashboard/components/DashboardHeader/DashboardHeader.component.tsx:17`

#### Scenario: the dashboard renders

- **GIVEN** the dashboard screen
- **WHEN** it renders
- **THEN** no View all button is shown
- **Test:** `apps/mobile/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "shows no View all button"

#### Scenario: the header renders

- **GIVEN** the dashboard header
- **WHEN** it renders
- **THEN** it shows the welcome text and the title, and no settings button
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/DashboardHeader/__tests__/DashboardHeader.component.test.tsx` › "shows no settings button"

### Requirement: MOBILE-46 — The busy labels come from the catalogs

The mobile app SHALL label the busy indicator of `Button`, and the `LoadingSkeleton` the async
boundary renders while its children load, with the `common.loading` message, in the active
language.

**Evidence:** `apps/mobile/src/components/ui/Button/Button.component.tsx:65-70`, `apps/mobile/src/components/ui/LoadingSkeleton/LoadingSkeleton.component.tsx:36-38`, `apps/mobile/src/components/ui/AsyncBoundary/AsyncBoundary.component.tsx:20-25`

#### Scenario: a busy button

- **GIVEN** a button whose action is running, under the Spanish language
- **WHEN** it renders
- **THEN** its busy indicator is named with the Spanish loading message
- **Test:** `apps/mobile/src/components/ui/Button/__tests__/Button.component.test.tsx` › "labels its busy indicator in the active language"

#### Scenario: a skeleton

- **GIVEN** a loading skeleton, under the Spanish language
- **WHEN** it renders
- **THEN** it is named with the Spanish loading message
- **Test:** `apps/mobile/src/components/ui/LoadingSkeleton/__tests__/LoadingSkeleton.component.test.tsx` › "labels the skeleton in the active language"

### Requirement: MOBILE-47 — PostHog is the default observability provider

The mobile app SHALL bind its observability port to the PostHog adapter in its composition root,
so every error, message, breadcrumb and user the app reports goes to PostHog unless that one line
binds another adapter.

**Evidence:** `apps/mobile/src/lib/observability/observability.adapter.ts:7-8`

#### Scenario: a captured error reaches PostHog

- **GIVEN** a PostHog key and the PostHog SDK replaced at its module
- **WHEN** an error is captured through the composition root
- **THEN** the client's exception capture receives it
- **Test:** `apps/mobile/src/lib/observability/__tests__/observability.adapter.test.ts` › "binds the PostHog adapter by default"

### Requirement: MOBILE-48 — The PostHog adapter maps the port through scrubPII

The mobile app SHALL send an error as a PostHog exception, a message as a PostHog log record at
the mapped level, a breadcrumb as an exception step and a user as an `identify` by id, passing
every context, breadcrumb payload and person property through the scrubPII helper of
packages/core, and SHALL reset the PostHog identity on `setUser(null)`. It SHALL make no
`identify` call and no reset for a user whose id is not a string holding a character other than
whitespace, so the identity PostHog holds stays as it was.

**Evidence:** `apps/mobile/src/lib/observability/createPostHogObservability.adapter.ts:15-85`, `apps/mobile/src/lib/observability/createPostHogObservability.constant.ts:10-19`

#### Scenario: an error

- **GIVEN** a PostHog key
- **WHEN** an error is captured with a context holding an email
- **THEN** PostHog's exception capture receives the error and the context with the email redacted
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "captureError sends the exception with the scrubbed context"

#### Scenario: a message

- **GIVEN** a PostHog key
- **WHEN** a warning message is captured with a context holding an email
- **THEN** PostHog receives a log record whose body is the message, whose level is `warn` and
  whose attributes have the email redacted
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "captureMessage sends a log record at the mapped level"

#### Scenario: a breadcrumb

- **GIVEN** a PostHog key
- **WHEN** a breadcrumb is added with a category and data holding an email
- **THEN** PostHog adds an exception step named by the message, with the email redacted
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "addBreadcrumb adds an exception step with the scrubbed data"

#### Scenario: a user, then none

- **GIVEN** a PostHog key
- **WHEN** a user with an id and an email is set, then `null`
- **THEN** PostHog identifies the id with the email redacted, then resets the identity
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "setUser identifies the id with the scrubbed rest"
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "setUser(null) resets the identity"

#### Scenario: a blank id

- **GIVEN** a PostHog key, and a user identified by an id
- **WHEN** a user whose id is empty, only whitespace or not a string is set, with an email
- **THEN** PostHog receives no further `identify` and no reset, and the method does not throw
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "setUser identifies nobody for a blank id"

### Requirement: MOBILE-49 — The PostHog client is constructed only when it may run

The mobile app SHALL construct its one PostHog client only when `EXPO_PUBLIC_POSTHOG_KEY` is set:
at launch in `granted` and `memory` mode, and in `opt-in` mode only once consent is granted
(MOBILE-53, MOBILE-55), never holding more than one client; it sends to
`EXPO_PUBLIC_POSTHOG_HOST` or, without it, to the US ingestion host. Without a key it SHALL
construct none, so every observability call is a no-op and no request leaves the app.

**Evidence:** `apps/mobile/src/lib/posthog/posthogClient.constant.ts:4-11`, `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:62`, `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:87-95`, `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:132-134`

#### Scenario: no key

- **GIVEN** no PostHog key
- **WHEN** the client module loads and is started
- **THEN** no client is constructed
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "does not construct a client without a key"

#### Scenario: a key and a host

- **GIVEN** a key and a host
- **WHEN** the client module loads and is started again
- **THEN** one client is constructed with that key and that host
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "constructs one client with the key and the host from the environment"

#### Scenario: a key and no host

- **GIVEN** a key and no host
- **WHEN** the client module loads
- **THEN** the client sends to `https://us.i.posthog.com`
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "falls back to the US ingestion host"

### Requirement: MOBILE-50 — The PostHog client starts with privacy defaults

The mobile app SHALL construct PostHog, under every consent mode, with session replay off, app
lifecycle events off, console errors off, unhandled rejections captured, and uncaught exceptions
captured only on native, never in a web bundle.

**Evidence:** `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:21-40`, `apps/mobile/src/lib/posthog/posthogClient.constant.ts:22-28`, `apps/mobile/src/lib/posthog/posthogClient.constant.ts:50-54`

#### Scenario: replay and lifecycle events

- **GIVEN** a key
- **WHEN** the client is constructed
- **THEN** session replay and app lifecycle events are off
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "turns session replay and lifecycle events off"

#### Scenario: automatic exception capture on native

- **GIVEN** a key and a native bundle
- **WHEN** the client is constructed
- **THEN** uncaught exceptions and unhandled rejections are captured and console errors are not
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "captures uncaught exceptions and unhandled rejections on native, not console errors"

#### Scenario: automatic exception capture on web

- **GIVEN** a key and a web bundle
- **WHEN** the client is constructed
- **THEN** uncaught exceptions are not captured and unhandled rejections are
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "leaves uncaught exception capture off in a web bundle"

#### Scenario: every consent mode

- **GIVEN** a key and each consent mode
- **WHEN** the client is constructed
- **THEN** session replay, lifecycle events and console errors are off, and unhandled rejections
  and native uncaught exceptions are captured
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps the privacy defaults under every consent mode"

### Requirement: MOBILE-51 — The PostHog adapter keeps the port contract

The mobile app SHALL ship a PostHog adapter that passes the observability port contract of
packages/tooling with its SDK replaced at its module.

**Evidence:** `apps/mobile/src/lib/observability/createPostHogObservability.adapter.ts:31-85`

#### Scenario: the PostHog adapter

- **GIVEN** the PostHog adapter, with and without a key
- **WHEN** the port contract runs against it
- **THEN** every case passes
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "the observability port contract"

### Requirement: MOBILE-52 — One setting chooses the PostHog consent mode

The mobile app SHALL read its PostHog consent mode from `EXPO_PUBLIC_POSTHOG_CONSENT` through its
constant file: `granted` when the value is absent or empty, and `granted`, `opt-in` or `memory`
when it names one, constructing PostHog in `granted` mode with the options it had before this
setting existed. It SHALL throw a configuration error that names the variable and the accepted
values when, with a key set, the value names anything else.

**Evidence:** `apps/mobile/src/lib/posthog/posthogClient.constant.ts:33-42`, `apps/mobile/src/lib/posthog/resolveConsentMode.helper.ts:15-24`, `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:46-48`

#### Scenario: no setting

- **GIVEN** a key and no consent mode
- **WHEN** the client is constructed
- **THEN** its options are exactly the ones it had before the setting existed
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps the granted options when no consent mode is set"

#### Scenario: `granted` named

- **GIVEN** a key and the consent mode `granted`
- **WHEN** the client is constructed
- **THEN** its options equal those of no setting
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "starts the granted mode with the same options as no setting"

#### Scenario: reading the value

- **GIVEN** an absent, an empty and each known value
- **WHEN** the mode is resolved
- **THEN** absent and empty read as `granted`, and each known value as itself
- **Test:** `apps/mobile/src/lib/posthog/__tests__/resolveConsentMode.helper.test.ts` › "reads an absent or empty consent mode as granted"
- **Test:** `apps/mobile/src/lib/posthog/__tests__/resolveConsentMode.helper.test.ts` › "reads each consent mode it knows"

#### Scenario: an unknown value

- **GIVEN** an unknown value
- **WHEN** the mode is resolved, and when the client module loads with a key
- **THEN** each throws an error naming `EXPO_PUBLIC_POSTHOG_CONSENT`, the value and the three
  accepted modes, and no client is constructed
- **Test:** `apps/mobile/src/lib/posthog/__tests__/resolveConsentMode.helper.test.ts` › "throws a configuration error for an unknown consent mode"
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "refuses to load with an unknown consent mode"

### Requirement: MOBILE-53 — Each consent mode maps onto the SDK's options

The mobile app SHALL construct no PostHog client in `opt-in` mode until consent is granted,
through the consent API (MOBILE-55) or by a grant from an earlier launch held in the consent
storage of MOBILE-54, which constructs it at launch and opts it in, a failure of that opt-in
rejecting nothing and leaving it opted out; it SHALL construct it with `defaultOptIn: false` and
that consent storage as its `customStorage`, so it captures and stores nothing until it is opted
in. Every `opt-in` launch SHALL remove what posthog-react-native kept on the device when it
persisted on its own, as under `granted`: the files `.posthog-rn.json` and
`.posthog-rn-logs.json` of the document directory on a native platform, through
`expo-file-system`, which only `sdkStorage.adapter.ts` imports, and the keys of those names in the
device's key-value storage, keeping every other value and rejecting nothing; no other mode, and no
launch without a key, removes them. In `memory` mode it SHALL construct PostHog with `persistence: 'memory'`, so it captures but
keeps nothing on the device. Each mode adds nothing else to the `granted` options.

**Evidence:** `apps/mobile/src/lib/posthog/posthogClient.constant.ts:50-54`, `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:21-40`, `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:54-57`, `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:119-149`, `apps/mobile/src/lib/posthog/sdkStorage.adapter.ts:1-32`, `apps/mobile/src/lib/posthog/sdkStorage.constant.ts:1-10`, `.agents/contracts/dependencies.json:299-305`

#### Scenario: `opt-in` before a grant

- **GIVEN** a key, the consent mode `opt-in` and no grant from an earlier launch
- **WHEN** the client module loads
- **THEN** no client is constructed
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "constructs no client in opt-in mode before a grant"

#### Scenario: `opt-in`

- **GIVEN** a key and the consent mode `opt-in`
- **WHEN** the client is started, as a grant starts it
- **THEN** its options are the `granted` ones opted out by default and writing through the
  consent storage
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "starts opt-in mode opted out, writing through the consent storage"

#### Scenario: a grant from an earlier launch

- **GIVEN** a key, the consent mode `opt-in` and a grant stored by an earlier launch
- **WHEN** the client module loads
- **THEN** one client is constructed and opted in
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "opts in at launch after a grant from an earlier launch"

#### Scenario: a launch whose opt-in fails

- **GIVEN** a key, the consent mode `opt-in`, a grant stored by an earlier launch and an SDK whose
  opt-in rejects
- **WHEN** the client module loads
- **THEN** no rejection is left unhandled
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "rejects nothing when the launch fails to opt in again"

#### Scenario: a switch from `granted`

- **GIVEN** a key, the consent mode `opt-in` and no grant from an earlier launch
- **WHEN** the client module loads
- **THEN** what PostHog stored on its own is removed, and no client is constructed
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "removes what PostHog stored on its own at an opt-in launch"

#### Scenario: an `opt-in` launch after a grant

- **GIVEN** a key, the consent mode `opt-in` and a grant stored by an earlier launch
- **WHEN** the client module loads
- **THEN** the client is opted in again, and what PostHog stored on its own is removed
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "removes what PostHog stored on its own at an opt-in launch after a grant"

#### Scenario: a mode that removes nothing

- **GIVEN** a key and the consent mode `granted`, then `memory`, then `opt-in` and no key
- **WHEN** the client module loads
- **THEN** nothing is removed
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "keeps what PostHog stored outside opt-in mode and without a key"

#### Scenario: the files on a native platform

- **GIVEN** a native platform whose document directory holds both files, and a device storage that
  holds their keys, a consent storage value and an app value
- **WHEN** what PostHog stored on its own is removed
- **THEN** both files of the document directory are deleted, both keys are gone, and the other
  values stay
- **Test:** `apps/mobile/src/lib/posthog/__tests__/sdkStorage.adapter.test.ts` › "removes the files PostHog kept in the document directory on a native platform"

#### Scenario: no file to delete

- **GIVEN** a native platform whose document directory holds neither file
- **WHEN** what PostHog stored on its own is removed
- **THEN** no file is deleted and nothing rejects
- **Test:** `apps/mobile/src/lib/posthog/__tests__/sdkStorage.adapter.test.ts` › "deletes no file the document directory does not hold"

#### Scenario: a web bundle

- **GIVEN** a web bundle and a device storage that holds the keys of both files and an app value
- **WHEN** what PostHog stored on its own is removed
- **THEN** no file is read, both keys are gone and the app value stays
- **Test:** `apps/mobile/src/lib/posthog/__tests__/sdkStorage.adapter.test.ts` › "removes only the key-value storage in a web bundle"

#### Scenario: a removal the device refuses

- **GIVEN** a native platform whose file deletes and key removals all fail
- **WHEN** what PostHog stored on its own is removed
- **THEN** nothing rejects
- **Test:** `apps/mobile/src/lib/posthog/__tests__/sdkStorage.adapter.test.ts` › "rejects nothing when the device refuses a removal"

#### Scenario: `memory`

- **GIVEN** a key and the consent mode `memory`
- **WHEN** the client is constructed
- **THEN** its options are the `granted` ones with memory persistence
- **Test:** `apps/mobile/src/lib/posthog/__tests__/posthogClient.adapter.test.ts` › "starts memory mode with memory persistence"

### Requirement: MOBILE-54 — The consent storage writes to the device only after a grant

The mobile app SHALL give PostHog, in `opt-in` mode, a storage that keeps nothing while consent is
not granted, reading no value and dropping every value it is handed; on a grant removes PostHog's
two files under its prefix and every key a revoke could not remove, then writes a grant marker to
the device's key-value storage, `keyValueStorage` of MOBILE-56, and once the device holds it writes
every later value there under its own prefix; when the device refuses one of those removals or the
marker, keeps the grant and every later value in memory for this launch only, reading nothing from
the device; reads the marker back at the next launch; and on a revoke stops writing to the device,
forgets every value it holds, waits for every device write it already issued and then removes the
marker, PostHog's two files under its prefix whether or not this launch read them, and every key
it wrote or read, going on past a removal the device refuses and keeping it for the next grant,
and SHALL write to the device again on a later grant.

**Evidence:** `apps/mobile/src/lib/posthog/consentStorage.adapter.ts:38-186`, `apps/mobile/src/lib/posthog/consentStorage.constant.ts:3-8`, `apps/mobile/src/lib/posthog/sdkStorage.constant.ts:1-10`

#### Scenario: before a grant

- **GIVEN** a consent storage with no earlier grant
- **WHEN** PostHog writes a value and reads it back
- **THEN** it reads nothing back, and the device storage holds nothing
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "keeps every value off the device before a grant"

#### Scenario: a grant

- **GIVEN** a consent storage with no earlier grant
- **WHEN** it is opened, and PostHog writes a value
- **THEN** the device storage holds the marker and the value under the storage's prefix
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "writes the grant marker and every later value to the device after a grant"

#### Scenario: a grant the device refuses

- **GIVEN** a consent storage whose device refuses the marker
- **WHEN** it is opened, and PostHog writes a value and reads it back
- **THEN** nothing throws, the storage reads as granted, the value reads back from memory, the
  device holds nothing and a new consent storage reads as not granted
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "keeps the grant in memory for this launch when the device refuses it"

#### Scenario: the next launch

- **GIVEN** a grant and a value written by an earlier consent storage
- **WHEN** a new consent storage is created
- **THEN** it reads as granted and returns the stored value
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "reads a grant from an earlier launch back from the device"

#### Scenario: a revoke

- **GIVEN** a granted consent storage with values on the device
- **WHEN** it is closed, and PostHog writes another value
- **THEN** the device storage holds nothing, and the storage reads as not granted
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "removes every value it wrote on a revoke and writes none after"

#### Scenario: a write in flight at a revoke

- **GIVEN** a granted consent storage with a device write still in flight
- **WHEN** it is closed, and the write then lands
- **THEN** the device storage holds nothing
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "removes every key only after the writes it already issued land"

#### Scenario: a removal the device refuses

- **GIVEN** a granted consent storage with values on the device, whose device refuses the removal
  of one key
- **WHEN** it is closed
- **THEN** nothing throws, the other keys are removed and the storage reads as not granted
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "goes on removing the other keys when the device refuses one"

#### Scenario: a grant after a revoke

- **GIVEN** a consent storage granted, written to and closed, then handed a value
- **WHEN** it is opened again, and PostHog writes another value
- **THEN** the device holds the marker and the later value, and neither value of before the
  second grant
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "writes to the device again on a grant after a revoke"

#### Scenario: PostHog's files on a revoke

- **GIVEN** a device that holds a marker and both of PostHog's files under the prefix, from an earlier launch, and a consent storage that read neither
- **WHEN** it is closed
- **THEN** the device holds neither the marker nor the files
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "removes the PostHog files under its prefix on a revoke, read or not"

#### Scenario: a grant on a device with no marker

- **GIVEN** a device that holds one of PostHog's files under the prefix and no marker
- **WHEN** the storage is opened
- **THEN** the file reads nothing and is gone, and the device holds the marker
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "clears the PostHog files under its prefix before a grant on a device with no marker"

#### Scenario: a key a revoke could not remove

- **GIVEN** a revoke whose device refused the removal of one of PostHog's files, and still refuses it
- **WHEN** the storage is opened, and PostHog writes another value
- **THEN** it reads as granted, the refused file reads nothing, the new value reads back from memory, and the device holds neither the marker nor the new value
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "keeps a grant in memory while a key a revoke could not remove stays on the device"

#### Scenario: that key gone

- **GIVEN** a revoke whose device refused one removal once
- **WHEN** the storage is opened
- **THEN** the removal is made again, the file reads nothing, and the device holds the marker
- **Test:** `apps/mobile/src/lib/posthog/__tests__/consentStorage.adapter.test.ts` › "writes to the device again once the key a revoke could not remove goes"

### Requirement: MOBILE-55 — The consent API grants, revokes and reads the status

The mobile app SHALL export a consent API, the `IConsentPort` of packages/core, from its
observability barrel, bound to PostHog in the composition root `consent.adapter.ts`. In `opt-in`
mode with a key, `grant` SHALL open the consent storage, construct the client (MOBILE-49) and then
opt PostHog in; `revoke` SHALL drop the client at once, so later calls are dropped (MOBILE-60), a
call made while the storage closes included, and a launch's restore of an earlier grant still
reading it back constructs none; then opt it out, drop every event and log record it still queues
and shut it down, so nothing captured before the revoke is sent after it and its flush timers
stop, while it closes the consent storage, a device storage that refuses a removal included; a
later grant SHALL construct a new client, which reads nothing the dropped one stored and nothing an
earlier grant left under the consent prefix, a refused removal included; and `getStatus` SHALL read `granted` while the storage holds a grant, `denied` after a
revoke in the same launch, and `pending` otherwise. In `granted` and `memory` mode and without a
key, `getStatus` SHALL read `not-required`, and `grant` and `revoke` SHALL construct nothing and
call nothing on PostHog.

**Evidence:** `apps/mobile/src/lib/observability/createPostHogConsent.adapter.ts:25-53`, `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:59-74`, `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:87-130`, `apps/mobile/src/lib/posthog/posthogClient.constant.ts:43-45`, `apps/mobile/src/lib/observability/consent.adapter.ts:7`, `apps/mobile/src/lib/observability/index.ts:1`

#### Scenario: before a choice

- **GIVEN** a key and the consent mode `opt-in`
- **WHEN** the status is read before any grant or revoke
- **THEN** it is `pending`, no client was constructed and the device holds no grant
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "reads pending and constructs no client before a choice in opt-in mode"

#### Scenario: a grant

- **GIVEN** a key and the consent mode `opt-in`
- **WHEN** consent is granted twice
- **THEN** one client is constructed, the consent storage holds a grant, PostHog is opted in and
  the status reads `granted`
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "grant constructs the client once, opens the consent storage, opts PostHog in and reads granted"

#### Scenario: the client's first write

- **GIVEN** a key, the consent mode `opt-in` and a client that writes to its storage as it is
  constructed
- **WHEN** consent is granted
- **THEN** the device holds that write under the consent storage's prefix
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "grant opens the consent storage before it constructs the client, so its first write reaches the device"

#### Scenario: a revoke

- **GIVEN** a key, the consent mode `opt-in` and a grant
- **WHEN** consent is revoked, and an error is captured after it
- **THEN** the device storage holds nothing, PostHog is opted out, its event and log queues are
  emptied before it is shut down, it is not reset, the error never reaches PostHog and the status
  reads `denied`
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "revoke closes the consent storage, drops the client, opts it out, empties its queues, shuts it down and reads denied"

#### Scenario: a revoke the device storage fails

- **GIVEN** a key, the consent mode `opt-in`, a grant and a device storage that refuses every
  removal
- **WHEN** consent is revoked, and an error is captured after it
- **THEN** nothing throws, PostHog is opted out and shut down, the error never reaches PostHog and
  the status reads `denied`
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a revoke whose storage removals fail still stops the client and reads denied"

#### Scenario: a revoke while the launch restores an earlier grant

- **GIVEN** a key, the consent mode `opt-in` and a grant from an earlier launch, still being read back
- **WHEN** consent is revoked before that read ends
- **THEN** the launch constructs no client and opts nothing in, the device holds no grant and the status reads `denied`
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a revoke while the launch restores an earlier grant keeps PostHog from starting"

#### Scenario: a grant after a revoke

- **GIVEN** a key, the consent mode `opt-in`, a grant and a revoke
- **WHEN** consent is granted again
- **THEN** a second client is constructed and opted in, and the status reads `granted`
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a grant after a revoke constructs a new client and opts it in"

#### Scenario: what the dropped client stored

- **GIVEN** a key, the consent mode `opt-in`, a grant and a client that writes its state while it
  shuts down
- **WHEN** consent is revoked and granted again
- **THEN** the new client reads nothing back from the consent storage
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a grant after a revoke starts a client that reads nothing the dropped one stored"

#### Scenario: what the earlier launch stored, at a revoke during its restore

- **GIVEN** a key, the consent mode `opt-in` and a grant with both of PostHog's files from an earlier launch, still being read back
- **WHEN** consent is revoked before that read ends
- **THEN** the device holds neither the marker nor the files
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a revoke during the launch restore removes what the earlier launch stored"

#### Scenario: a grant after that revoke

- **GIVEN** the same launch, after that revoke
- **WHEN** consent is granted
- **THEN** the new client reads nothing back from either file
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a grant after a revoke during the launch restore reads nothing the earlier launch stored"

#### Scenario: what the earlier launch stored, at a revoke after its restore

- **GIVEN** a key, the consent mode `opt-in` and a grant with both of PostHog's files from an earlier launch, restored
- **WHEN** consent is revoked
- **THEN** the device holds neither file
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a revoke after the launch settled removes what the earlier launch stored"

#### Scenario: a re-grant after a refused removal

- **GIVEN** a launch that restored an earlier grant and a revoke whose device refuses the removal of PostHog's events file
- **WHEN** consent is granted again
- **THEN** the new client reads nothing back from either file and the status reads `granted`
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a re-grant in the same launch after a refused removal reads nothing from before the revoke"

#### Scenario: a call while the storage closes

- **GIVEN** a key, the consent mode `opt-in`, a grant and a device that holds every removal
- **WHEN** consent is revoked, and an error is captured before the removals end
- **THEN** the status reads `denied` and the error never reaches PostHog
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a call made while the revoke closes the storage never reaches PostHog"

#### Scenario: an opt-in launch after a grant

- **GIVEN** a key, the consent mode `opt-in` and a grant with both of PostHog's files from an earlier launch
- **WHEN** the client module loads
- **THEN** the client reads both files back, and the device keeps them and the marker
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "an opt-in launch after a grant keeps the consent storage values"

#### Scenario: what a revoked earlier launch left

- **GIVEN** a key, the consent mode `opt-in` and both of PostHog's files under the prefix with no marker
- **WHEN** consent is granted
- **THEN** the new client reads nothing back from either file
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a later launch that grants reads nothing a revoked earlier launch left on the device"

#### Scenario: one file a revoked earlier grant left

- **GIVEN** a key, the consent mode `opt-in` and PostHog's events file under the prefix with no marker
- **WHEN** consent is granted
- **THEN** the new client reads nothing back from it
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "a grant reads nothing a revoked earlier grant left under the consent prefix"

#### Scenario: a mode that asks no consent

- **GIVEN** a key and the consent mode `granted`, then `memory`
- **WHEN** consent is granted, revoked and read
- **THEN** PostHog receives no consent call and the status reads `not-required`
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "changes nothing and reads not-required outside opt-in mode"

#### Scenario: no key

- **GIVEN** the consent mode `opt-in` and no key
- **WHEN** consent is granted, revoked and read
- **THEN** nothing throws, no client is constructed and the status reads `not-required`
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogConsent.adapter.test.ts` › "changes nothing and reads not-required without a key"

#### Scenario: the composition root

- **GIVEN** a key, the consent mode `opt-in` and the SDK replaced at its module
- **WHEN** consent is granted through the barrel's `consent`
- **THEN** PostHog is opted in
- **Test:** `apps/mobile/src/lib/observability/__tests__/consent.adapter.test.ts` › "binds the PostHog consent by default"

#### Scenario: a revoke through the composition root

- **GIVEN** a key, the consent mode `opt-in`, the shared stand-in of the SDK and a grant
- **WHEN** consent is revoked through the barrel's `consent`
- **THEN** the client is shut down and the status reads `denied`
- **Test:** `apps/mobile/src/lib/observability/__tests__/consent.adapter.test.ts` › "revokes through the barrel and shuts the client down on the shared stand-in"

<!-- region i18n -->

### Requirement: MOBILE-56 — The device keeps key-value data through one adapter

The mobile app SHALL implement the `IKeyValueStoragePort` of packages/core over AsyncStorage in
`keyValueStorage`, exported from `src/lib/storage/`, SHALL keep every value it holds on the
device through it, the theme choice under app.theme and the language choice under app.language
included, and SHALL import AsyncStorage only there, the seam the dependency registry names for
it.

**Evidence:** `apps/mobile/src/lib/storage/keyValueStorage.adapter.ts:13-22`, `apps/mobile/src/lib/storage/index.ts:1`, `apps/mobile/src/lib/theme/theme.config.ts:26`, `apps/mobile/src/lib/i18n/i18n.config.ts:41`, `.agents/contracts/dependencies.json:126-129`

#### Scenario: a value on the device

- **GIVEN** AsyncStorage replaced by its in-memory mock
- **WHEN** a value is set, read and removed through `keyValueStorage`
- **THEN** AsyncStorage holds the value, it reads back, and after the removal AsyncStorage holds
  nothing
- **Test:** `apps/mobile/src/lib/storage/__tests__/keyValueStorage.adapter.test.ts` › "writes, reads and removes a value on the device storage"

#### Scenario: a missing key

- **GIVEN** AsyncStorage replaced by its in-memory mock, holding nothing
- **WHEN** a key is read through `keyValueStorage`
- **THEN** it reads `null`
- **Test:** `apps/mobile/src/lib/storage/__tests__/keyValueStorage.adapter.test.ts` › "reads null for a key the device storage does not hold"

#### Scenario: the theme choice

- **GIVEN** `keyValueStorage` replaced by an in-memory storage
- **WHEN** a theme is chosen through `setTheme`
- **THEN** the storage holds it under app.theme, and NativeWind's color scheme is that theme
- **Test:** `apps/mobile/src/lib/theme/__tests__/theme.config.test.ts` › "stores a chosen theme in the device storage and applies it"

#### Scenario: the language choice

- **GIVEN** `keyValueStorage` replaced by an in-memory storage
- **WHEN** a language is chosen through `setLanguage`
- **THEN** the storage holds it under app.language, and i18next switches to it
- **Test:** `apps/mobile/src/lib/i18n/__tests__/i18n.config.test.ts` › "stores a chosen language in the device storage and switches i18next to it"

#### Scenario: the seam

- **GIVEN** every file under `apps/` and `packages/`
- **WHEN** the dependency seams are checked
- **THEN** only `keyValueStorage.adapter.ts` and its test import AsyncStorage
- **Test:** Not covered — `pnpm verify:dependency-seams` and the `local/dependency-seam` lint rule hold it, a gate and a rule rather than a test

### Requirement: MOBILE-57 — A block translates through the app's translator

The mobile app SHALL give every block one translator, `useAppTranslator()` of
`apps/mobile/src/lib/i18n/`, that implements IAppTranslator of packages/i18n over the active
i18next instance: `t` returns the message of a key in the active language with its ICU values
filled, `has` tells a key the catalog holds from a string it lacks, and `locale` is the active
language, reduced to a supported one.

**Evidence:** `apps/mobile/src/lib/i18n/useAppTranslator.hook.ts:14-19`, `apps/mobile/src/lib/i18n/useAppTranslator.hook.ts:26-36`

#### Scenario: a message with a value

- **GIVEN** a block under an i18next instance started in Spanish on the real catalogs
- **WHEN** it calls `t` with a key and an ICU value
- **THEN** it gets the Spanish message with the value in place
- **Test:** `apps/mobile/src/lib/i18n/__tests__/useAppTranslator.hook.test.tsx` › "formats a message of the active catalog with its values"

#### Scenario: a key the catalog lacks

- **GIVEN** the same block
- **WHEN** it calls `has` with a key of the catalog and with a string the catalog lacks
- **THEN** the first is true and the second false
- **Test:** `apps/mobile/src/lib/i18n/__tests__/useAppTranslator.hook.test.tsx` › "tells a key the active catalog holds from one it lacks"

#### Scenario: the active locale

- **GIVEN** the same block
- **WHEN** it reads `locale`
- **THEN** it is the Spanish language code
- **Test:** `apps/mobile/src/lib/i18n/__tests__/useAppTranslator.hook.test.tsx` › "reports the active locale"

### Requirement: MOBILE-58 — Only lib/i18n imports the i18n libraries

The mobile app SHALL import react-i18next, i18next, i18next-icu, @formatjs/intl-pluralrules and
expo-localization only in `apps/mobile/src/lib/i18n/**`; every other file, tests included,
reaches translation through `@/lib/i18n/…`, and a test of any other unit mocks that module or
renders through `renderWithI18n`, never one of those libraries.

**Evidence:** `.agents/contracts/dependencies.json:82-107`, `eslint-dependency-seam-allowlist.json:1`

#### Scenario: a block outside the seam imports react-i18next

- **GIVEN** a component, screen, hook or test outside `apps/mobile/src/lib/i18n/` that imports or
  mocks react-i18next
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

<!-- endregion i18n -->

### Requirement: MOBILE-59 — The sampled screens keep their messages in both languages

The mobile app SHALL render the sign-in screen, the items dashboard with items and the error,
empty, confirmation and offline blocks with the catalog messages, in the order and with the
values, that the record in `apps/mobile/src/test/__tests__/i18n.helper.test.tsx` holds for each
language, and each of those messages SHALL show the copy its language's catalog holds. The record
was taken at `571d25b`. It holds every visible text, accessible label and placeholder, those of the
text fields included: the email and password fields are named by their visible label, and the
dashboard's search field by its own.

**Evidence:** `apps/mobile/src/test/__tests__/i18n.helper.test.tsx:89-114`, `apps/mobile/src/test/__tests__/i18n.helper.test.tsx:118-204`, `apps/mobile/src/test/i18n.helper.tsx:44-53`

#### Scenario: the messages behind the text

- **GIVEN** a catalog whose every message is its own key, in English and in Spanish
- **WHEN** each sample renders with it
- **THEN** its visible text, accessible labels and placeholders equal the record for that language
- **Test:** `apps/mobile/src/test/__tests__/i18n.helper.test.tsx` › "every sample shows the messages it showed at the base, in both languages"

#### Scenario: the copy of each language

- **GIVEN** the real English and Spanish catalogs
- **WHEN** each sample renders with one of them
- **THEN** its visible text, accessible labels and placeholders are the record with every message
  in that catalog's copy
- **Test:** `apps/mobile/src/test/__tests__/i18n.helper.test.tsx` › "every sample shows the copy its catalog holds, in both languages"

### Requirement: MOBILE-60 — PostHog calls made while no client exists are dropped

The mobile app's PostHog observability adapter SHALL drop every call while the app holds no
PostHog client, without a key and in `opt-in` mode before a grant and after a revoke, and SHALL
hold none of them for a later client.

**Evidence:** `apps/mobile/src/lib/observability/createPostHogObservability.adapter.ts:31-85`, `apps/mobile/src/lib/posthog/posthogClient.adapter.ts:77-78`

#### Scenario: before a grant

- **GIVEN** a key and the consent mode `opt-in`
- **WHEN** an error, a message, a breadcrumb, a user and a cleared user are reported, and consent is
  then granted
- **THEN** a client is constructed, and none of its capture calls, its identify or its reset
  receives anything
- **Test:** `apps/mobile/src/lib/observability/__tests__/createPostHogObservability.adapter.test.ts` › "drops every call in opt-in mode before a grant"

### Requirement: MOBILE-61 — The query hooks take and return the app's own types

The mobile app SHALL give every query and mutation one API of its own in `apps/mobile/src/lib/query/`:
`useAppQuery` takes `IAppQueryParams`, a `key`, a `query` that is a function or `undefined`
(MOBILE-90), an optional `adapter` called as `adapter({ dto })` whose result the cache keeps and the
view reads, and the optional `staleTime`, `retry`, `networkMode` (`online`, `always` or
`offlineFirst`) and `keepPreviousData`, each forwarded to the query, and returns
`IAppQueryResult`, only `data`, `error`, `isError`, `isFetching` (a fetch in flight: the first
load, or a reload over the data shown), `isLoading`, `isSuccess` and `refetch`; `useAppMutation`
takes `IAppMutationParams`, a `key`, a `mutation` and the optional `invalidates` (MOBILE-91), `gcTime`,
an `adapter` called as `adapter({ dto })` whose result the cache keeps and the callbacks receive,
and `onMutate`, `onSuccess`, `onError` and `onSettled` callbacks, each called with one object
holding the `params` and the `result` or the `error`, and returns `IAppMutationResult`, only
`data`, `error`, `isError`, `isPending`, `isSuccess`, `mutate` and `reset`. The generics SHALL be
inferred from the arguments, an option left out SHALL keep the query client's default, each hook
SHALL return the same result object while none of its fields changed, and no type of TanStack
Query is part of either, nor of any public type of `apps/mobile/src/lib/query/` (SEAM-17).

**Evidence:** `apps/mobile/src/lib/query/useAppQuery.type.ts:23-57`, `apps/mobile/src/lib/query/useAppQuery.hook.ts:23-74`, `apps/mobile/src/lib/query/useAppMutation.type.ts:36-78`, `apps/mobile/src/lib/query/useAppMutation.hook.ts:26-91`

#### Scenario: a query's result

- **GIVEN** a query that resolves
- **WHEN** `useAppQuery` settles
- **THEN** its result holds exactly the fields of `IAppQueryResult`, the data among them
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "returns only the fields of the app's own query result"

#### Scenario: an adapter maps the DTO

- **GIVEN** a query whose DTO is a list of rows, and an adapter to their count
- **WHEN** it settles
- **THEN** the view reads the count, and the adapter received `{ dto }`
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands the view what its adapter makes of the DTO"

#### Scenario: an adapter whose input is not the query's output

- **GIVEN** an adapter whose `dto` type differs from the query's result
- **WHEN** the call is type-checked
- **THEN** it does not compile
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "refuses at compile time an adapter whose input is not the query's output"

#### Scenario: a retried query

- **GIVEN** a query with `retry: 1`, on a client that retries none, whose source fails once
- **WHEN** it settles
- **THEN** it ran twice and holds the second run's data
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "retries a failed query as many times as retry says"

#### Scenario: the previous data while a new key loads

- **GIVEN** a query with `keepPreviousData` that loaded one key
- **WHEN** it moves to a key whose query has not resolved
- **THEN** it still holds the first key's data and is not loading
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the previous key's data while the next key loads, with keepPreviousData"

#### Scenario: the freshness and the network mode

- **GIVEN** a query with a `staleTime` of a minute and `networkMode: 'always'`
- **WHEN** it settles
- **THEN** the cached query holds both options and is still fresh
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands staleTime and networkMode to the query"

#### Scenario: an option left out

- **GIVEN** a query that passes none of the optional options, on the app's query client
- **WHEN** it settles
- **THEN** the cached query holds every default of that client
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the client's defaults for every option it leaves out"

#### Scenario: a stable query result

- **GIVEN** a settled query
- **WHEN** its component renders again with nothing changed
- **THEN** it reads the same result object
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged"

#### Scenario: a mutation's result

- **GIVEN** a mutation that resolves
- **WHEN** `useAppMutation` settles
- **THEN** its result holds exactly the fields of `IAppMutationResult`, the data among them
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "returns only the fields of the app's own mutation result"

#### Scenario: the caller's callbacks

- **GIVEN** a mutation with an `onSuccess` and an `onError` callback, run once to success and
  once to failure
- **WHEN** each run settles
- **THEN** `onSuccess` receives one object with the result and the params, and `onError` one
  object with the error and the params
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller's callbacks one object with the outcome and the params"

#### Scenario: a mutation's adapter

- **GIVEN** a mutation whose service resolves to a DTO with a secret, and an adapter that keeps
  only the user id
- **WHEN** it succeeds
- **THEN** the result and the `onSuccess` callback hold only what the adapter made
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller what its adapter makes of the result"

#### Scenario: the library's argument lists

- **GIVEN** the callbacks `toMutationCallbacks` builds from callbacks that each take one object
- **WHEN** TanStack Query calls them with its own argument lists, and an `onMutate` was left out
- **THEN** each callback receives one object holding the error, the result and the params it was handed, and the built callbacks hold no `onMutate`
- **Test:** `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onError the error and the params TanStack Query passes as arguments"
- **Test:** `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onMutate the params TanStack Query passes as an argument"
- **Test:** `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "leaves onMutate out when none is given, so the client default stays"
- **Test:** `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSettled the result, the error and the params TanStack Query passes as arguments"
- **Test:** `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSuccess the result and the params TanStack Query passes as arguments"

#### Scenario: before the mutation and once it settles

- **GIVEN** a mutation with an `onMutate` and an `onSettled` callback, run once to success and
  once to failure
- **WHEN** each run settles
- **THEN** `onMutate` received the params before the mutation ran, and `onSettled` the result,
  the error and the params of each run
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the caller's onMutate with the params first, and onSettled with the outcome"

#### Scenario: the mutation key

- **GIVEN** a mutation with a `key`
- **WHEN** it runs
- **THEN** the mutation cache holds it under that key
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "caches the mutation under its key"

#### Scenario: the callbacks of one call

- **GIVEN** a mutation run with an `onSettled` for that call
- **WHEN** the call settles
- **THEN** that `onSettled` runs once
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the onSettled of one mutate call once that call settles"

#### Scenario: a reset

- **GIVEN** a mutation that succeeded
- **WHEN** `reset` is called
- **THEN** it holds no data and is neither a success nor an error
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "reset clears the outcome of the last run"

#### Scenario: a stable mutation result

- **GIVEN** a mutation
- **WHEN** its component renders again with nothing changed
- **THEN** it reads the same result object
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged"

### Requirement: MOBILE-62 — The app provides its query client and tells a keyed mutation runs

The mobile app SHALL give a tree the query client `createQueryClient` builds through `AppQueryProvider`
of `apps/mobile/src/lib/query/`, as the opaque `AppQueryClientType` that only
`apps/mobile/src/lib/query/appQueryClient.adapter.ts` turns into TanStack's client and back, and
SHALL give every hook `useIsAppMutating`, true while a mutation whose key equals the one it is
handed runs, and false for a mutation under a longer key and once that mutation settled. A hook
SHALL refresh data after a write only through the `invalidates` of its mutation (MOBILE-91).

**Evidence:** `apps/mobile/src/lib/query/AppQueryProvider.provider.tsx:13-22`, `apps/mobile/src/lib/query/appQueryClient.type.ts:10-12`, `apps/mobile/src/lib/query/appQueryClient.adapter.ts:6-17`, `apps/mobile/src/lib/query/useIsAppMutating.hook.ts:9-10`

#### Scenario: the provider

- **GIVEN** `AppQueryProvider` handed a query client
- **WHEN** a hook inside it runs a query through `useAppQuery`
- **THEN** the query's data is cached in that client
- **Test:** `apps/mobile/src/lib/query/__tests__/AppQueryProvider.provider.test.tsx` › "gives its tree the query client it is handed"

#### Scenario: the opaque client

- **GIVEN** a TanStack client wrapped as the app's client
- **WHEN** it is unwrapped
- **THEN** it is the same client
- **Test:** `apps/mobile/src/lib/query/__tests__/appQueryClient.adapter.test.ts` › "hands back the client it wrapped"

#### Scenario: a running keyed mutation

- **GIVEN** a mutation under the key `['items', 'detail']` whose mutation has not resolved
- **WHEN** `useIsAppMutating` reads that key and its prefix `['items']`, and then the mutation
  resolves
- **THEN** it is true for the exact key and false for the prefix while it runs, and false for
  the key once it settled
- **Test:** `apps/mobile/src/lib/query/__tests__/useIsAppMutating.hook.test.ts` › "is true while a mutation of exactly that key runs, and false once it settles"

### Requirement: MOBILE-63 — Every store is created through createAppStore

The mobile app SHALL create every store under `apps/mobile/src/stores/` through `createAppStore`
of `apps/mobile/src/lib/store/createAppStore.helper.ts`, the same factory as the web app's
(apps/web WEB-65): its initializer receives `{ get, set }`, and its store is a hook that returns
the value its selector reads and renders again when that value changes, with `getState`,
`setState` and `getInitialState`, and a `useShallow` that returns the same object for a selection
while each of its fields is unchanged; a store created with `persist` SHALL keep the fields its
`partialize` names through the key-value storage port, `keyValueStorage` of `src/lib/storage/`,
under its `name`, and a store created later with that name SHALL start with them.

**Evidence:** `apps/mobile/src/lib/store/createAppStore.helper.ts:20-25`, `apps/mobile/src/lib/store/createAppStore.helper.ts:33-69`, `apps/mobile/src/lib/store/createAppStore.type.ts:49-61`, `apps/mobile/src/hooks/useSession.hook.ts:5-10`

#### Scenario: a selector's reader

- **GIVEN** a component reading one value of a store through a selector
- **WHEN** an action of the store changes that value
- **THEN** the component reads the new value
- **Test:** `apps/mobile/src/lib/store/__tests__/createAppStore.helper.test.ts` › "re-renders a selector's reader when its value changes"

#### Scenario: a shallow selection

- **GIVEN** a component reading an object of two fields through `useShallow`
- **WHEN** it renders again, and then another field of the store changes
- **THEN** it reads the same object each time, and a new one once a selected field changes
- **Test:** `apps/mobile/src/lib/store/__tests__/createAppStore.helper.test.ts` › "keeps the same object for a shallow selection while its fields are unchanged"

#### Scenario: the state outside React

- **GIVEN** a store whose action reads the state through `get`
- **WHEN** `setState` changes a field and the action runs
- **THEN** `getState` reads both changes, and `getInitialState` still reads the initial state
- **Test:** `apps/mobile/src/lib/store/__tests__/createAppStore.helper.test.ts` › "reads and updates the state outside React"

#### Scenario: a persisted store

- **GIVEN** a store created with `persist`, a name and a `partialize` that keeps one field, over
  an in-memory device storage
- **WHEN** both fields change, and a store is created again with that name
- **THEN** the device storage holds only the kept field under the name, and the new store starts
  with it
- **Test:** `apps/mobile/src/lib/store/__tests__/createAppStore.helper.test.ts` › "keeps the fields partialize names in the device storage, and starts from them"

### Requirement: MOBILE-64 — Only lib/query imports TanStack Query, and only createAppStore zustand

The mobile app SHALL import `@tanstack/react-query` only in `apps/mobile/src/lib/query/**` and
zustand only in `apps/mobile/src/lib/store/createAppStore.helper.ts`; every other file, the root
layout, the hooks, the stores and their tests included, reaches them through `@/lib/query/…` and
`createAppStore`, and a test of any other unit renders through `createQueryWrapper` of
`apps/mobile/src/test/query.helper.tsx` or mocks the project module.

**Evidence:** `.agents/contracts/dependencies.json:109-113`, `.agents/contracts/dependencies.json:115-118`

#### Scenario: a file outside the seams imports either library

- **GIVEN** the root layout, a hook, a store, a screen or a test outside those files that imports
  or mocks `@tanstack/react-query` or zustand
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

### Requirement: MOBILE-71 — Every gradient renders through the ui Gradient block

The mobile app SHALL paint every gradient through the `Gradient` block of
`src/components/ui/Gradient/`, which takes its colour stops and optionally a start and an end
point, a style, an accessibility label and children, and renders them through
`expo-linear-gradient`; the accent gradient, the loading skeleton's shimmer and the toggle's track
SHALL render it, and only `src/components/ui/Gradient/Gradient.component.tsx` SHALL import
`expo-linear-gradient`, tests included.

**Evidence:** `apps/mobile/src/components/ui/Gradient/Gradient.component.tsx:1`, `apps/mobile/src/components/ui/Gradient/Gradient.component.tsx:15`, `apps/mobile/src/components/ui/AccentGradient/AccentGradient.component.tsx:12`, `apps/mobile/src/components/ui/LoadingSkeleton/LoadingSkeleton.component.tsx:54`, `apps/mobile/src/components/ui/Toggle/Toggle.component.tsx:31`, `.agents/contracts/dependencies.json:195-200`

#### Scenario: a gradient renders

- **GIVEN** the `Gradient` block with stops, a start and an end point, a style, a label and a child
- **WHEN** it renders
- **THEN** the gradient it draws receives those stops, points, style and label, and holds the
  child
- **Test:** `apps/mobile/src/components/ui/Gradient/__tests__/Gradient.component.test.tsx` › "hands its stops, its direction and its style to the gradient, behind its children"

#### Scenario: the blocks that paint a gradient

- **GIVEN** the accent gradient around content, a loading skeleton, and a toggle on and off
- **WHEN** each renders
- **THEN** the accent gradient paints the light accent to the accent behind the content, the
  skeleton sweeps its shimmer stops across itself, and the toggle paints its track with the accent
  gradient only while on
- **Test:** `apps/mobile/src/components/ui/AccentGradient/__tests__/AccentGradient.component.test.tsx` › "paints the accent gradient behind its children"
- **Test:** `apps/mobile/src/components/ui/LoadingSkeleton/__tests__/LoadingSkeleton.component.test.tsx` › "sweeps its shimmer gradient across the skeleton"
- **Test:** `apps/mobile/src/components/ui/Toggle/__tests__/Toggle.component.test.tsx` › "paints its track with the accent gradient only while on"

#### Scenario: a file outside the block imports the gradient

- **GIVEN** a component, screen or test outside the `Gradient` block that imports or mocks
  `expo-linear-gradient`
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

### Requirement: MOBILE-72 — The status bar renders through the ui StatusBar block

The mobile app SHALL set the status bar's glyphs through the `StatusBar` block of
`src/components/ui/StatusBar/`, whose style is `StatusBarStyleType`, dark or light, which the
theme seam `src/lib/theme/` declares beside `useRootTheme`, and which renders it through
`expo-status-bar`; the root layout SHALL render it with the style `useRootTheme` derives
(MOBILE-05), typed by that union, and only
`src/components/ui/StatusBar/StatusBar.component.tsx` SHALL import `expo-status-bar`, tests
included.

**Evidence:** `apps/mobile/src/lib/theme/useRootTheme.type.ts:4`, `apps/mobile/src/components/ui/StatusBar/StatusBar.type.ts:1`, `apps/mobile/src/components/ui/StatusBar/StatusBar.component.tsx:1`, `apps/mobile/src/components/ui/StatusBar/StatusBar.component.tsx:8`, `apps/mobile/src/app/_layout.tsx:46`, `apps/mobile/src/lib/theme/useRootTheme.type.ts:9`, `.agents/contracts/dependencies.json:222-227`

#### Scenario: the block sets the glyphs

- **GIVEN** the `StatusBar` block with the dark and with the light style
- **WHEN** it renders
- **THEN** the status bar it draws receives that style
- **Test:** `apps/mobile/src/components/ui/StatusBar/__tests__/StatusBar.component.test.tsx` › "sets the status bar to the glyph style it is given"

#### Scenario: the style type of the theme seam

- **GIVEN** the props of the `StatusBar` block and the result of `useRootTheme`
- **WHEN** the type of the block's style and of the derived style are read
- **THEN** both are `StatusBarStyleType` of `src/lib/theme/`, the union of dark and light
- **Test:** `apps/mobile/src/components/ui/StatusBar/__tests__/StatusBar.component.test.tsx` › "takes the glyph style of the theme seam"

#### Scenario: a file outside the block imports the status bar

- **GIVEN** a route, a theme file or a test outside the `StatusBar` block that imports or mocks
  `expo-status-bar`
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

### Requirement: MOBILE-73 — A theme is applied through lib/theme

The mobile app SHALL apply a theme to NativeWind's live color scheme, without storing it, through
`applyTheme` of `src/lib/theme/colorScheme.adapter.ts`, so every theme-token consumer reads that
theme; the theme config SHALL apply the start-up theme and a chosen one through it, and a block's
or a route's test SHALL switch the theme through it, never through `nativewind`.

**Evidence:** `apps/mobile/src/lib/theme/colorScheme.adapter.ts:10`, `apps/mobile/src/lib/theme/colorScheme.adapter.ts:11`, `apps/mobile/src/lib/theme/theme.config.ts:27`, `apps/mobile/src/lib/theme/theme.config.ts:49`, `apps/mobile/src/components/ui/Text/__tests__/Text.component.test.tsx:33`, `apps/mobile/src/components/ui/Text/__tests__/Text.component.test.tsx:70`, `apps/mobile/src/app/__tests__/layout.route.test.tsx:135`, `.agents/contracts/dependencies.json:154-162`

#### Scenario: a theme is applied

- **GIVEN** the dark theme is active
- **WHEN** `applyTheme` applies the light theme, then the dark one
- **THEN** the theme tokens read the light theme and its palette, then the dark ones
- **Test:** `apps/mobile/src/lib/theme/__tests__/colorScheme.adapter.test.ts` › "applies a theme to the live color scheme"

#### Scenario: the theme config

- **GIVEN** a light theme in the device storage
- **WHEN** the theme config starts, then the dark theme is chosen
- **THEN** it applies the light theme, then the dark one, each through `applyTheme`
- **Test:** `apps/mobile/src/lib/theme/__tests__/theme.config.test.ts` › "applies the start-up theme and a chosen one through applyTheme"

#### Scenario: a block under the light theme

- **GIVEN** the light theme applied through `applyTheme`
- **WHEN** the `Text` block renders a caption and the `Screen` block a surface
- **THEN** each paints the light theme's colour
- **Test:** `apps/mobile/src/components/ui/Text/__tests__/Text.component.test.tsx` › "paints a variant in the active theme's colour"
- **Test:** `apps/mobile/src/components/ui/Screen/__tests__/Screen.component.test.tsx` › "paints the active theme's base background"

#### Scenario: the root layout under the light theme

- **GIVEN** the light theme applied through `applyTheme`
- **WHEN** the root layout renders
- **THEN** the routes sit inside a view whose style holds the light theme's variables
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "wraps the routes in the variables of the active theme"

#### Scenario: a block or route test imports nativewind

- **GIVEN** a `ui/` block test or the root layout's test that imports `nativewind`
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

### Requirement: MOBILE-74 — The root layout boots through lib/bootstrap

The mobile app SHALL hold the native splash screen when the root layout loads, through
`holdSplashScreen` of `src/lib/bootstrap/splashScreen.adapter.ts`, load its fonts and hide the
splash through `useAppBootstrap` of `src/lib/bootstrap/useAppBootstrap.hook.ts` (MOBILE-02), and
give its tree the device's safe area through `AppSafeAreaProvider` of
`src/lib/bootstrap/AppSafeAreaProvider.provider.tsx`. Only `splashScreen.adapter.ts` SHALL import
`expo-splash-screen`, only `useAppBootstrap.constant.ts`, which names the faces, and
`useAppBootstrap.hook.ts`, which loads them, the `@expo-google-fonts` packages, and only
`AppSafeAreaProvider.provider.tsx` and `ui/Screen` `react-native-safe-area-context`, so the
root layout imports project modules only and its test mocks project modules, never a vendor.

**Evidence:** `apps/mobile/src/lib/bootstrap/splashScreen.adapter.ts:8-10`, `apps/mobile/src/lib/bootstrap/splashScreen.adapter.ts:13-15`, `apps/mobile/src/app/_layout.tsx:26`, `apps/mobile/src/app/_layout.tsx:46`, `apps/mobile/src/lib/bootstrap/AppSafeAreaProvider.provider.tsx:11-15`, `.agents/contracts/dependencies.json:153-159`, `.agents/contracts/dependencies.json:160-168`, `.agents/contracts/dependencies.json:169-178`, `.agents/contracts/dependencies.json:241-250`, `eslint-dependency-seam-allowlist.json:1`

#### Scenario: the splash screen is held, then hidden

- **GIVEN** the native splash screen
- **WHEN** `holdSplashScreen` runs, then `hideSplashScreen`
- **THEN** the splash screen is kept up once, then hidden once
- **Test:** `apps/mobile/src/lib/bootstrap/__tests__/splashScreen.adapter.test.ts` › "keeps the native splash screen up until it is hidden"
- **Test:** `apps/mobile/src/lib/bootstrap/__tests__/splashScreen.adapter.test.ts` › "hides the native splash screen"

#### Scenario: the root layout loads

- **GIVEN** the root layout's module
- **WHEN** it loads
- **THEN** it holds the splash screen through `lib/bootstrap`, once
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "holds the splash screen through lib/bootstrap as it loads"

#### Scenario: the safe area

- **GIVEN** a tree
- **WHEN** `AppSafeAreaProvider` renders around it
- **THEN** the tree renders inside the device's safe-area provider
- **Test:** `apps/mobile/src/lib/bootstrap/__tests__/AppSafeAreaProvider.provider.test.tsx` › "renders its tree inside the device's safe-area provider"

#### Scenario: the root layout or its test reaches a vendor

- **GIVEN** the root layout or its test importing or mocking `expo-splash-screen`, a font package,
  `react-native-safe-area-context`, `nativewind` or `posthog-react-native`
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

<!-- region supabase -->

### Requirement: MOBILE-75 — The auth gateway is built in lib/supabase

The mobile app SHALL build the Supabase auth gateway in `src/lib/supabase/authGateway.adapter.ts`,
over the very client `src/lib/supabase/client.adapter.ts` creates, or, without
`EXPO_PUBLIC_SUPABASE_URL` or `EXPO_PUBLIC_SUPABASE_ANON_KEY`, the no-op gateway of `src/lib/auth/`,
whose sign-in rejects naming both settings; it SHALL list that gateway in the `supabase` region of
`src/lib/auth/authGateway.adapter.ts` (MOBILE-83); only the `*.adapter.ts` files of
`src/lib/supabase/` SHALL import `@app/supabase`, tests included.

**Evidence:** `apps/mobile/src/lib/supabase/authGateway.constant.ts:2-3`, `apps/mobile/src/lib/supabase/authGateway.adapter.ts:17-19`, `apps/mobile/src/lib/auth/authGateway.adapter.ts:4-16`, `.agents/contracts/dependencies.json:313-318`

#### Scenario: the gateway over the app's client

- **GIVEN** the app's Supabase client, with both public Supabase settings
- **WHEN** the auth gateway module loads
- **THEN** one Supabase auth gateway is created over that same client, and it is the gateway the
  module exports
- **Test:** `apps/mobile/src/lib/supabase/__tests__/authGateway.adapter.test.ts` › "builds the auth gateway over the client the client adapter creates"

#### Scenario: the Supabase settings are missing

- **GIVEN** no `EXPO_PUBLIC_SUPABASE_URL` and no `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- **WHEN** the auth gateway module loads and a sign-in is attempted through it
- **THEN** no Supabase gateway is created, and the sign-in rejects with an error naming both
  settings
- **Test:** `apps/mobile/src/lib/supabase/__tests__/authGateway.adapter.test.ts` › "names the Supabase settings in the rejection of a sign-in without them"

#### Scenario: a file outside lib/supabase imports the package

- **GIVEN** the root layout or its test importing or mocking `@app/supabase`
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

### Requirement: MOBILE-76 — The Supabase client is the opaque backend client

The mobile app SHALL type its Supabase client, `supabase` of `src/lib/supabase/client.adapter.ts`,
as the opaque `BackendClientType` of packages/supabase (SUPABASE-30), so no type of the app names
the Supabase client or a Supabase generic.

**Evidence:** `apps/mobile/src/lib/supabase/client.adapter.ts:31-34`, `packages/supabase/src/backendClient.type.ts:9-11`

#### Scenario: the client's type

- **GIVEN** the client adapter
- **WHEN** the type of the client it exports is read
- **THEN** it is `BackendClientType`
- **Test:** `apps/mobile/src/lib/supabase/__tests__/client.adapter.test.ts` › "types the client as the opaque backend client"

<!-- endregion supabase -->

### Requirement: MOBILE-77 — The Text block takes the classes and the role a block sets

The `Text` block of `src/components/ui/Text/` SHALL hand the native text the NativeWind classes
(`className`) and the accessibility role (`accessibilityRole`) it is given, beside its variant,
its style and its line limit as before; without them it SHALL hand the native text neither.

**Evidence:** `apps/mobile/src/components/ui/Text/Text.component.tsx:11-30`, `apps/mobile/src/components/ui/Text/Text.type.ts:11-17`

#### Scenario: a role

- **GIVEN** the `Text` block with the accessibility role `header`
- **WHEN** it renders
- **THEN** the text it draws carries the role `header`
- **Test:** `apps/mobile/src/components/ui/Text/__tests__/Text.component.test.tsx` › "hands its accessibility role to the native text"

#### Scenario: classes

- **GIVEN** the `Text` block with the classes `font-bold text-accent-ink`, and another with none
- **WHEN** each renders
- **THEN** the first native text receives those classes, and the second receives no `className`
- **Test:** `apps/mobile/src/components/ui/Text/__tests__/Text.component.test.tsx` › "hands the classes a block sets to the native text"

#### Scenario: a block marks its title as a header

- **GIVEN** the screen header and the auth card, each with a title
- **WHEN** each renders
- **THEN** its title is the one text with the role `header`
- **Test:** `apps/mobile/src/components/ui/ScreenHeader/__tests__/ScreenHeader.component.test.tsx` › "marks its title as a header"
- **Test:** `apps/mobile/src/components/ui/AuthCard/__tests__/AuthCard.component.test.tsx` › "marks its title as a header"

### Requirement: MOBILE-78 — Every text renders through the Text block

The mobile app SHALL render every text of a block, a screen or a test through the `Text` block;
only files under `src/components/ui/Text/`, and the test infrastructure under `src/test/`, SHALL
import `Text` from `react-native`. The same SHALL hold for every `react-native` primitive a block
of `src/components/ui/` is named after: `Modal` is imported only under `src/components/ui/Modal/`,
and `Button` and `StatusBar` of `react-native` by no file.

**Evidence:** `eslint-local-rules/wrapped-import.detect.mjs:60-71`, `eslint-local-rules/wrapped-import.detect.mjs:315-340`, `eslint-local-rules/index.mjs:796-843`, `eslint.rules.mjs:66-73`, `.agents/contracts/dependencies.json:3`

#### Scenario: the blocks keep the text they show

- **GIVEN** the sign-in screen, the items dashboard, the error, empty and offline states and the
  confirmation dialog, rendered in both languages
- **WHEN** their visible text is read
- **THEN** it is the text recorded at the base of the i18n seam
- **Test:** `apps/mobile/src/test/__tests__/i18n.helper.test.tsx` › "every sample shows the messages it showed at the base, in both languages"

#### Scenario: a block's text keeps its behaviour

- **GIVEN** a toast, a busy button and an async boundary whose child throws, each rendering its
  text through the `Text` block
- **WHEN** the toast's dismiss control is pressed, the button renders, and the boundary's retry
  is pressed
- **THEN** the toast goes, the busy indicator is labelled in the active language, and the
  boundary shows the project's error state and then its children again
- **Test:** `apps/mobile/src/components/Toast/__tests__/Toast.component.test.tsx` › "removes a toast when its dismiss control is pressed"
- **Test:** `apps/mobile/src/components/ui/Button/__tests__/Button.component.test.tsx` › "labels its busy indicator in the active language"
- **Test:** `apps/mobile/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders the project's error state when a child throws, and its children again after a retry"

#### Scenario: the native text receives what it received before

- **GIVEN** every block that renders text, in its variants, in both themes
- **WHEN** it renders before and after its text moves onto the `Text` block
- **THEN** every native text receives the same classes, role, line limit, flattened style and
  children, and the markup is the same
- **Test:** Not covered — a one-off record, in the verify report: no committed test may stand in
  for `react-native`'s `Text` outside the `Text` block (SEAM-13)

#### Scenario: a file outside the Text block imports react-native's Text

- **GIVEN** a block, a screen or a test outside `src/components/ui/Text/` that imports or mocks
  `Text` of `react-native`
- **WHEN** ESLint runs
- **THEN** the import is reported, naming the `Text` block
- **Test:** Not covered — no test of this app reads its imports; `local/wrapped-import` refuses
  such an import (harness/dependency-seams SEAM-11, SEAM-13), inside `pnpm validate`

### Requirement: MOBILE-79 — The expo-router hooks go through lib/routing

The mobile app SHALL call an `expo-router` hook, or its `router` object, only from
`src/lib/routing/`, under the app's own types, as the web's `useAppRouter` does; its routes SHALL
use `expo-router`'s layout components and types directly. The app calls no hook today, so
`src/lib/routing/` holds no module: the root layout renders `Stack`, and the root error boundary
is typed by `ErrorBoundaryProps`.

**Evidence:** `apps/mobile/src/app/_layout.tsx:5`, `apps/mobile/src/providers/RootErrorBoundary/RootErrorBoundary.provider.tsx:1`, `.agents/contracts/dependencies.json:36`

#### Scenario: the root layout uses expo-router directly

- **GIVEN** the root layout, with `expo-router`'s `Stack` replaced by a stand-in in its test
- **WHEN** it renders before the bootstrap is ready, and its `ErrorBoundary` export is read
- **THEN** it renders no route, and its `ErrorBoundary` is the root error boundary
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "renders no route until the bootstrap is ready"
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "exports the root error boundary as its ErrorBoundary"

#### Scenario: a file outside lib/routing calls a hook

- **GIVEN** a screen, a hook or a block that imports `useRouter`, `useLocalSearchParams` or
  `router` from `expo-router`
- **WHEN** ESLint runs
- **THEN** the import is reported, naming `src/lib/routing/`
- **Test:** Not covered — no test of this app reads its imports; `local/wrapped-import` refuses
  such an import (harness/dependency-seams SEAM-12), inside `pnpm validate`

<!-- region sentry -->

### Requirement: MOBILE-80 — PII scrubbed before Sentry

The mobile app SHALL pass every error context, message context, breadcrumb, user and
automatically captured event through the scrubPII helper of packages/core before the Sentry SDK
receives it.

**Evidence:** `apps/mobile/src/lib/observability/createSentryObservability.adapter.ts:21-28`, `apps/mobile/src/lib/observability/createSentryObservability.adapter.ts:31-68`

#### Scenario: an error context with an email

- **GIVEN** a configured DSN
- **WHEN** an error is captured with a context holding an email and a screen name
- **THEN** the context handed to the Sentry SDK has the email redacted and the screen name kept
- **Test:** `apps/mobile/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "captureError scrubs PII from the context"

#### Scenario: the user payload

- **GIVEN** a configured DSN
- **WHEN** the user is set with an email and an id
- **THEN** the user handed to the Sentry SDK has the email redacted and the id kept
- **Test:** `apps/mobile/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "setUser scrubs PII from the user payload"

#### Scenario: an automatically captured event

- **GIVEN** the Sentry SDK was initialised by the adapter
- **WHEN** an event carrying Authorization and Cookie headers reaches its beforeSend hook
- **THEN** both headers come back redacted
- **Test:** `apps/mobile/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "Sentry.init registers beforeSend that scrubs auto-captured events"

#### Scenario: an automatically captured breadcrumb

- **GIVEN** the Sentry SDK was initialised by the adapter
- **WHEN** a breadcrumb with an email reaches its beforeBreadcrumb hook
- **THEN** the email comes back redacted
- **Test:** `apps/mobile/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "Sentry.init registers beforeBreadcrumb that scrubs auto-captured breadcrumbs"

#### Scenario: delivery from a native build

- **GIVEN** a native dev build with a DSN
- **WHEN** an error is captured
- **THEN** Sentry receives the scrubbed event
- **Test:** Not covered — every test replaces the Sentry SDK with a mock, which proves the payload the adapter hands over, not what the native SDK sends; real capture needs a native dev build

### Requirement: MOBILE-81 — Sentry off without a DSN

The mobile app SHALL initialise Sentry disabled and make every observability call a no-op when
EXPO_PUBLIC_SENTRY_DSN is unset, tagging events with EXPO_PUBLIC_APP_ENV, else development.

**Evidence:** `apps/mobile/src/lib/observability/createSentryObservability.adapter.ts:17-28`, `apps/mobile/src/lib/observability/createSentryObservability.adapter.ts:37`

#### Scenario: no DSN

- **GIVEN** EXPO_PUBLIC_SENTRY_DSN is unset
- **WHEN** an error is captured and a user is set
- **THEN** the Sentry SDK receives neither
- **Test:** `apps/mobile/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "methods no-op when the DSN is absent"

#### Scenario: no environment tag

- **GIVEN** a DSN and no EXPO_PUBLIC_APP_ENV
- **WHEN** the adapter loads
- **THEN** Sentry is initialised with the development environment
- **Test:** Not covered — no test asserts the environment passed to the Sentry init

### Requirement: MOBILE-82 — The Sentry adapter keeps the port contract

The mobile app's Sentry adapter SHALL pass the observability port contract of packages/tooling
with its SDK replaced at its module.

**Evidence:** `apps/mobile/src/lib/observability/createSentryObservability.adapter.ts:30-69`

#### Scenario: the Sentry adapter

- **GIVEN** the Sentry adapter, with and without a DSN
- **WHEN** the port contract runs against it
- **THEN** every case passes
- **Test:** `apps/mobile/src/lib/observability/__tests__/createSentryObservability.adapter.test.ts` › "the observability port contract"

<!-- endregion sentry -->

### Requirement: MOBILE-83 — The auth gateway comes from the backend the project keeps

The mobile app SHALL hand the auth provider, from its root layout, the gateway
`src/lib/auth/authGateway.adapter.ts` serves: the gateway of the first backend capability it
lists, each listed inside that capability's region, or, when the project keeps none, a no-op
gateway whose session is none and whose sign-in rejects.

<!-- region supabase -->

**Evidence:** `apps/mobile/src/lib/auth/authGateway.adapter.ts:11-16`, `apps/mobile/src/lib/auth/authGateway.adapter.ts:22-23`, `apps/mobile/src/lib/auth/noopAuthGateway.helper.ts:10-19`, `apps/mobile/src/app/_layout.tsx:10`, `apps/mobile/src/app/_layout.tsx:46`

<!-- endregion supabase -->

#### Scenario: no backend is kept

- **GIVEN** the no-op gateway
- **WHEN** its session is read and a sign-in is attempted through it
- **THEN** the session is none and the sign-in rejects
- **Test:** `apps/mobile/src/lib/auth/__tests__/noopAuthGateway.helper.test.ts` › "has no session and rejects a sign-in"

#### Scenario: the served gateway keeps the port

- **GIVEN** the auth gateway adapter, whatever backend the project keeps
- **WHEN** it loads
- **THEN** its gateway has every method of the `IAuthGateway` port
- **Test:** `apps/mobile/src/lib/auth/__tests__/authGateway.adapter.test.ts` › "serves a gateway with every method of the auth gateway port"

<!-- region supabase -->

#### Scenario: the Supabase gateway is listed

- **GIVEN** the `supabase` capability, whose region lists the Supabase part's gateway
- **WHEN** the adapter loads
- **THEN** its gateway is the one `src/lib/supabase/authGateway.adapter.ts` builds
- **Test:** `apps/mobile/src/lib/auth/__tests__/authGateway.adapter.test.ts` › "serves the gateway the supabase capability builds"

<!-- endregion supabase -->

#### Scenario: the root layout renders

- **GIVEN** the gateway of `lib/auth`
- **WHEN** the root layout renders
- **THEN** the auth provider bootstraps the session from that gateway
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "hands the auth provider the gateway lib/auth serves"

### Requirement: MOBILE-84 — Product events leave through one analytics seam, allowlisted and scrubbed

The mobile app SHALL send every product event through one seam, `analytics` in
`src/lib/analytics/analytics.adapter.ts`, bound to a PostHog adapter that captures on the client
the observability adapter uses. Before an event leaves, the adapter SHALL keep only the
properties its event's shape allows (`pickTrackedProperties`) and then run `scrubPII` over them.
With no PostHog client (no key, or consent not given), the event SHALL be dropped.

**Evidence:** `apps/mobile/src/lib/analytics/createPostHogAnalytics.adapter.ts:23`, `apps/mobile/src/lib/analytics/analytics.adapter.ts:7`

#### Scenario: an event with a key outside its shape

- **GIVEN** a tracked `screen_viewed` whose properties carry `screen` and an undeclared key
- **WHEN** the adapter sends it
- **THEN** PostHog captures `screen_viewed` with `screen` only
- **Test:** `apps/mobile/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "an event leaves with only the properties its shape allows"

#### Scenario: the scrub runs over what the shape kept

- **GIVEN** a tracked event whose properties carry a declared key and an undeclared one
- **WHEN** the adapter sends it
- **THEN** `scrubPII` reads the declared key only, and PostHog captures what `scrubPII` returns
- **Test:** `apps/mobile/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "the properties that survive the shape pass through scrubPII"

#### Scenario: no PostHog client

- **GIVEN** a run with no PostHog client
- **WHEN** an event is tracked
- **THEN** nothing is captured and nothing throws
- **Test:** `apps/mobile/src/lib/analytics/__tests__/createPostHogAnalytics.adapter.test.ts` › "with no PostHog client the event is dropped"

### Requirement: MOBILE-85 — The look and the hosts a template composes live in ui blocks

The app's `ui/` SHALL hold every look and every host primitive a template composes:
`Screen` with `safeArea` and `avoidKeyboard`, the only block of `src/components` that reads the safe area; `ScreenScroll`, the scroll with its position and an optional pull-to-refresh, and `ScreenList`, a list with a header slot, pull-to-refresh and a data state rendered under the header; `ScreenHeader` with an `elevated` variant;
`ScreenFooter`; a section shape of `LoadingSkeleton`; `AuthCard`, the brand, title and form card
of the sign-in screen; `BulletList`, short statements in one list, which an info section of
bullets renders; and `StatusMessage` with a `tone` of `success`, `info`, `wall`, `empty`
or `error`, which `EmptyState` and `ErrorState` render under their own props.

**Evidence:** `apps/mobile/src/components/ui/Screen/Screen.component.tsx:12-47`, `apps/mobile/src/components/ui/ScreenScroll/ScreenScroll.component.tsx:13-40`, `apps/mobile/src/components/ui/ScreenList/ScreenList.component.tsx:15-55`, `apps/mobile/src/components/ui/ScreenHeader/ScreenHeader.style.ts:9-13`, `apps/mobile/src/components/ui/StatusMessage/StatusMessage.constant.ts:4-20`, `apps/mobile/src/components/ui/LoadingSkeleton/LoadingSkeleton.style.ts:29-30`, `.agents/contracts/dependencies.json:242-249`

#### Scenario: a status message per tone

- **GIVEN** a `StatusMessage` with each tone, a heading, a message and a primary action
- **WHEN** it renders
- **THEN** the heading, the message and the action are shown, styled by the tone
- **Test:** `apps/mobile/src/components/ui/StatusMessage/__tests__/StatusMessage.component.test.tsx` › "renders the heading, the message and the action for each tone"

#### Scenario: the empty and error states keep their props

- **GIVEN** an `EmptyState` with a title and an `ErrorState` with an `onRetry`
- **WHEN** they render and the retry is pressed
- **THEN** both show their content through `StatusMessage`, and `onRetry` is called once
- **Test:** `apps/mobile/src/components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` › "renders through the status message and calls its retry"

#### Scenario: a bullet list

- **GIVEN** a `BulletList` with three items
- **WHEN** it renders
- **THEN** each item is shown, in order, behind an accent dot
- **Test:** `apps/mobile/src/components/ui/BulletList/__tests__/BulletList.component.test.tsx` › "renders each item, in order, behind an accent dot"

#### Scenario: an elevated header

- **GIVEN** a `ScreenHeader` with `elevated`
- **WHEN** it renders
- **THEN** its elevated variant is applied
- **Test:** `apps/mobile/src/components/ui/ScreenHeader/__tests__/ScreenHeader.component.test.tsx` › "applies the elevated variant"

#### Scenario: a list keeps its header while its data is empty

- **GIVEN** a `ScreenList` with a search box as its header and an `empty` data state
- **WHEN** it renders
- **THEN** the search box and the empty message are shown, and no item is
- **Test:** `apps/mobile/src/components/ui/ScreenList/__tests__/ScreenList.component.test.tsx` › "keeps its header while its data state renders in place of the items"

#### Scenario: a pull refreshes the content

- **GIVEN** a `ScreenScroll` with an `onRefresh`
- **WHEN** the user pulls the content down
- **THEN** `onRefresh` is called once
- **Test:** `apps/mobile/src/components/ui/ScreenScroll/__tests__/ScreenScroll.component.test.tsx` › "calls its refresh when the content is pulled"

### Requirement: MOBILE-86 — One base template positions a screen

`src/templates/ScreenTemplate` SHALL export the named parts `Root`, `Header`,
`Content`, `List` and `Footer`, each positioning the `ui/` blocks of MOBILE-85 with no look of its
own: `Header` elevates once the content scrolls, `Content` is a `scroll` or `static` region,
`List` renders `ScreenList` with its data state, and `Footer` is `docked` or `floating`, a
floating footer leaving room under the content with no prop on `Content`.

**Evidence:** `apps/mobile/src/templates/ScreenTemplate/index.ts:1-12`, `apps/mobile/src/templates/ScreenTemplate/ScreenTemplateContent.component.tsx:10-34`, `apps/mobile/src/templates/ScreenTemplate/ScreenTemplateFooter.component.tsx:11-23`, `apps/mobile/src/templates/ScreenTemplate/ScreenTemplateHeader.component.tsx:5-26`, `apps/mobile/src/templates/ScreenTemplate/ScreenTemplateList.component.tsx:8-34`

#### Scenario: a screen with a header and content

- **GIVEN** a `Root` with a `Header` titled "Items" and a `Content` holding a paragraph
- **WHEN** it renders
- **THEN** the heading "Items" and the paragraph are shown
- **Test:** `apps/mobile/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "renders the header and the content"

#### Scenario: a floating footer clears the content

- **GIVEN** a `Root` with a `Content` and a `Footer` whose `variant` is `floating`
- **WHEN** it renders
- **THEN** the content leaves room at its bottom for the footer
- **Test:** `apps/mobile/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a floating footer leaves room under the content"

#### Scenario: a list part in error

- **GIVEN** a `List` with a header and an `error` data state with an `onRetry`
- **WHEN** it renders and the retry is pressed
- **THEN** the header and the error are shown, and `onRetry` is called once
- **Test:** `apps/mobile/src/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a list renders its data state under its header"

<!-- region screen-templates -->

### Requirement: MOBILE-87 — The info and status presets are filled only by props

`src/templates/InfoTemplate` (a hero, sections of rows, bullets, links or text, and a
footer with a meta line and a primary action) and `src/templates/StatusTemplate` (a
`tone` of `success`, `info` or `wall`, a heading, a message, an illustration slot, a primary
and an optional secondary action in a docked footer) SHALL be built on `ScreenTemplate`, take
their props from `@app/ui-contracts`, render only what their props carry, and each be rendered
by a demo screen of the app.

**Evidence:** `apps/mobile/src/templates/InfoTemplate/InfoTemplate.component.tsx:8-42`, `apps/mobile/src/templates/StatusTemplate/StatusTemplate.component.tsx:13-53`, `apps/mobile/src/screens/About/About.screen.tsx:4-17`, `apps/mobile/src/screens/UpdateWall/UpdateWall.screen.tsx:7-22`

#### Scenario: an info screen from props

- **GIVEN** an `InfoTemplate` with a hero titled "App", a rows section "Version" holding "Build"
  and "1.2.3", and a bullets section
- **WHEN** it renders
- **THEN** the hero, the section heading, the label, the value and each bullet are shown
- **Test:** `apps/mobile/src/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "renders the hero and each kind of section"

#### Scenario: an info link

- **GIVEN** an `InfoTemplate` with a links section holding "Privacy"
- **WHEN** the link is pressed
- **THEN** its handler is called once
- **Test:** `apps/mobile/src/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "a link of a links section calls its handler"

#### Scenario: a wall with its action

- **GIVEN** a `StatusTemplate` with `tone` `wall`, a heading, a message and a primary action
- **WHEN** the primary action is pressed
- **THEN** its handler is called once, and no back or close control is rendered
- **Test:** `apps/mobile/src/templates/StatusTemplate/__tests__/StatusTemplate.component.test.tsx` › "a wall offers its primary action and no way back"

<!-- endregion screen-templates -->

### Requirement: MOBILE-88 — A route renders one screen, and every screen renders a template

Every route entry under `src/app/` SHALL render exactly one screen, and every
`src/screens/**/*.screen.tsx` SHALL render a template of `src/templates/` at its root,
its JSX made only of template elements, its own `components/`, `Suspense` and fragments.

**Evidence:** `apps/mobile/src/app/index.tsx:7`, `apps/mobile/src/app/login.tsx:7`, `eslint-local-rules/screen-templates.detect.mjs:374-433`

#### Scenario: the index route

- **GIVEN** the index route
- **WHEN** it renders
- **THEN** it renders `ItemsDashboardScreen` alone
- **Test:** `apps/mobile/src/app/__tests__/index.route.test.tsx` › "the index route renders one screen"

#### Scenario: the app's screens

- **GIVEN** the screens of the app
- **WHEN** `pnpm lint` runs
- **THEN** `local/screen-imports-templates` reports nothing
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "the screens of the repository import only templates"

### Requirement: MOBILE-89 — One block renders every data state, the project's or the block's own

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

**Evidence:** `apps/mobile/src/components/ui/AsyncBoundary/AsyncBoundary.component.tsx:20-94`, `apps/mobile/src/components/ui/AsyncBoundary/AsyncBoundary.type.ts:1-16`, `.agents/contracts/dependencies.json:212-219`, `eslint-local-rules/data-state.detect.mjs:444-480`

#### Scenario: the project's fallback for each state

- **GIVEN** an `AsyncBoundary` with children, once per state `loading`, `empty` and `error`
- **WHEN** it renders
- **THEN** the skeleton, the empty message and the error are shown in turn, and the children never are
- **Test:** `apps/mobile/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders the project's fallback for each data state"

#### Scenario: a block's own fallback

- **GIVEN** an `AsyncBoundary` in the `empty` state with an own empty fallback
- **WHEN** it renders
- **THEN** the own fallback is shown instead of the project's empty message
- **Test:** `apps/mobile/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders a block's own fallback in place of the project's"

#### Scenario: a child throws and is retried

- **GIVEN** an `AsyncBoundary` with no `state`, around a child that throws once
- **WHEN** it renders and the retry of the error is pressed
- **THEN** the project's error state is shown, and after the retry the child renders
- **Test:** `apps/mobile/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders the project's error state when a child throws, and its children again after a retry"

#### Scenario: refreshing data stays shown

- **GIVEN** an `AsyncBoundary` with children in the `refreshing` state
- **WHEN** it renders
- **THEN** the children are shown
- **Test:** `apps/mobile/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders its children while the data refreshes"

#### Scenario: a card in error keeps its frame

- **GIVEN** the dashboard's items list card in the `error` state
- **WHEN** it renders
- **THEN** its title and search box are shown with the error under them
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "keeps its title and search while its data state is an error"

### Requirement: MOBILE-90 — A query whose input is unknown does not run

The mobile app SHALL hold a query passed to `useAppQuery` as `query: undefined`: its source is not
called, the result holds no data and is not loading, and its `refetch` runs nothing; once the
query is a function, it SHALL run with the input the function closes over. No source file of the
app SHALL fall back to an empty string for an identifier named `*Id`, `*_id` or `id` through
`?? ''` or `|| ''`, so a query never runs with an invented id.

**Evidence:** `apps/mobile/src/lib/query/useAppQuery.type.ts:35`, `apps/mobile/src/lib/query/useAppQuery.hook.ts:52-60`, `eslint-local-rules/data-access.detect.mjs:127-130`, `eslint-local-rules/index.mjs:1224-1248`, `eslint-local-rules/rule-sets.constant.mjs:567-571`

#### Scenario: a query passed as undefined

- **GIVEN** a query passed as `undefined`
- **WHEN** it mounts and every pending timer runs
- **THEN** no source is called, and the result holds no data and is not loading
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "never runs a query passed as undefined"

#### Scenario: the input arrives

- **GIVEN** a hook whose query is `undefined` until an id is known
- **WHEN** the id is set
- **THEN** the source is called once, with that id, and the result holds its data
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "runs the query once it is defined, with the input it closes over"

#### Scenario: a refetch before the input arrives

- **GIVEN** a query passed as `undefined`
- **WHEN** its `refetch` is called
- **THEN** it resolves and no source is called
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "refetch of a query passed as undefined runs nothing"

#### Scenario: an empty string in place of an id

- **GIVEN** a source file that writes `tenantId ?? ''`, `item.author_id || ''` or `id ?? ''`
- **WHEN** ESLint runs
- **THEN** `local/no-empty-id-fallback` reports each, and `name ?? ''` passes
- **Test:** `eslint-local-rules/data-access.cases.mjs` › "no-empty-id-fallback refuses an empty string in place of an id"

### Requirement: MOBILE-91 — A mutation refreshes the keys it names once it succeeds

The mobile app SHALL, when a mutation made through `useAppMutation` succeeds, invalidate every key
its `invalidates` lists, a key matching each cached query it is a prefix of, before the caller's
`onSuccess` runs; a mutation that fails SHALL invalidate none.

**Evidence:** `apps/mobile/src/lib/query/useAppMutation.hook.ts:70-84`

#### Scenario: a mutation succeeds and then one fails

- **GIVEN** a cached items list, a cached query of another key, and a mutation that invalidates
  the items key
- **WHEN** it succeeds, and later a run of it fails
- **THEN** after the success the items list is stale and the other query is not, and the failure
  leaves both as they were
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "refreshes every key it invalidates once it succeeds, and none on failure"

### Requirement: MOBILE-92 — A service is one runner call and throws only an AppError

The mobile app SHALL build every `*.service.ts` read or write as a call of `runQuery` or `runCall`
of packages/core (CORE-31, CORE-32), or of another service, naming its error; no `*.service.ts`
SHALL hold a `throw`, a `try`, a `new AppError`, a `new Error`, an `Error()` call or an
`if (error)` branch. A failed items read SHALL reject with the `ITEMS_FETCH_FAILED` `AppError`
of message key `items.error.fetch`.

<!-- region i18n -->

Both catalogs SHALL hold the `items.error.fetch` message:
`packages/i18n/src/locales/en.json:149`, `packages/i18n/src/locales/es.json:149`.

<!-- endregion i18n -->

**Evidence:** `apps/mobile/src/services/Items/items.service.ts:18-34`, `apps/mobile/src/services/Items/items.constant.ts:38-41`, `eslint-local-rules/data-access.detect.mjs:68-75`, `eslint-local-rules/index.mjs:1125-1168`, `eslint-local-rules/rule-sets.constant.mjs:552-556`

#### Scenario: the items source answers an error

- **GIVEN** the items source answering an error
- **WHEN** `getItems` runs
- **THEN** it rejects with an `AppError` of code `ITEMS_FETCH_FAILED` and key `items.error.fetch`
- **Test:** `apps/mobile/src/services/Items/__tests__/items.service.test.ts` › "rejects with the items fetch AppError when the source answers an error"

#### Scenario: an error a service builds itself

- **GIVEN** a `*.service.ts` of either app that throws, catches, builds an `AppError` or an
  `Error`, or branches on `error`
- **WHEN** ESLint runs
- **THEN** `local/service-calls-runner` reports each, and a one-line `runQuery` call passes
- **Test:** `eslint-local-rules/data-access.cases.mjs` › "service-calls-runner refuses an error a service builds itself"

### Requirement: MOBILE-93 — Every service domain sits in the one service layer

The mobile app SHALL keep every service domain in `apps/mobile/src/services/<Domain>/`, PascalCase,
with a barrel `index.ts`, every service paired with its adapter, and the DTO and view-model types
it maps in its own `*.type.ts`, so no service imports a screen; no folder under
`apps/mobile/src/screens/` SHALL be named `services`. In a hook or a view, an adapter name
(`adapt*`) imported from a services module SHALL appear only as the value of an `adapter`
property of a lib/query wrapper.

**Evidence:** `apps/mobile/src/services/Items/index.ts`, `scripts/verify-pairing.mjs:70-91`, `scripts/verify-pairing.mjs:101-178`, `scripts/verify-pairing.mjs:201-235`, `eslint-local-rules/data-access.detect.mjs:83-106`, `eslint-local-rules/index.mjs:1180-1213`, `eslint-local-rules/rule-sets.constant.mjs:557-566`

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

### Requirement: MOBILE-94 — A mutation's toast reaches the toast store through the root's notifier

The mobile app SHALL hand each toast `useAppMutation` raises, an error with its resolved message
or a success with its success message, to the notifier its root layout gives `AppQueryProvider`,
which it binds to the toast store, so `src/lib/query/` imports no store (harness/architecture
ARCH-04).

**Evidence:** `apps/mobile/src/lib/query/useAppMutation.hook.ts:42-80`, `apps/mobile/src/lib/query/useAppQueryNotifier.hook.ts:8-14`, `apps/mobile/src/lib/query/AppQueryProvider.provider.tsx:19`, `apps/mobile/src/app/_layout.tsx:45`

#### Scenario: the hook and the notifier it is given

- **GIVEN** `useAppMutation` rendered under an `AppQueryProvider` given a notifier, and a mutation
  that rejects with an `AppError`
- **WHEN** the mutation runs
- **THEN** the notifier receives one error toast with the error's resolved message
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "a failed mutation hands its error toast to the provider's notifier"

#### Scenario: the root binds the notifier to the toast store

- **GIVEN** the root layout
- **WHEN** a mutation under it fails
- **THEN** the toast store holds one error toast with its message
- **Test:** `apps/mobile/src/app/__tests__/layout.route.test.tsx` › "the root layout queues a mutation's toast in the toast store"

## Open questions

<!-- region template-maintainer -->

- **Q1** — Closed on 2026-11-16 by `openspec/changes/archive/2026-11-15-app-behaviour/`: a
  failed query adds no toast and the dashboard shows its error state (MOBILE-20).
- **Q2** — Closed on 2026-11-14 by `openspec/changes/archive/2026-11-14-error-surfacing/`: the
  root layout mounts the toast viewport (MOBILE-36).
- **Q3** — Closed on 2026-11-14 by `openspec/changes/archive/2026-11-14-error-surfacing/`: the
  root layout exports `RootErrorBoundary` as its `ErrorBoundary` (MOBILE-37).
- **Q4** — Closed on 2026-11-16 by `openspec/changes/archive/2026-11-15-i18n/`: the relative
  time, the toast dismiss label, the retry and loading labels and the item status are read from
  the catalogs in the active language (MOBILE-14, MOBILE-36, MOBILE-46).
- **Q5** — Closed on 2026-11-16 by `openspec/changes/archive/2026-11-15-app-behaviour/`: the
  dashboard hook passes no override message (MOBILE-20).

<!-- endregion template-maintainer -->
