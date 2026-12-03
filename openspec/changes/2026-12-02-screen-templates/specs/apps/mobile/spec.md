# Delta: apps/mobile

> **Change:** `2026-12-02-screen-templates`

## ADDED Requirements

### Requirement: MOBILE-85 — The look and the hosts a template composes live in ui blocks

The app's `ui/` SHALL hold every look and every host primitive a template composes:
`Screen` with `safeArea` and `avoidKeyboard`, the only block of `src/components` that reads the safe area; `ScreenScroll`, the scroll with its position and an optional pull-to-refresh, and `ScreenList`, a list with a header slot, pull-to-refresh and a data state rendered under the header; `ScreenHeader` with an `elevated` variant;
`ScreenFooter`; a section shape of `LoadingSkeleton`; `AuthCard`, the brand, title and form card
of the sign-in screen; `BulletList`, short statements in one list, which an info section of
bullets renders; and `StatusMessage` with a `tone` of `success`, `info`, `wall`, `empty`
or `error`, which `EmptyState` and `ErrorState` render under their own props.

**Evidence:** written at apply time, when the code exists.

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

`src/components/templates/ScreenTemplate` SHALL export the named parts `Root`, `Header`,
`Content`, `List` and `Footer`, each positioning the `ui/` blocks of MOBILE-85 with no look of its
own: `Header` elevates once the content scrolls, `Content` is a `scroll` or `static` region,
`List` renders `ScreenList` with its data state, and `Footer` is `docked` or `floating`, a
floating footer leaving room under the content with no prop on `Content`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a screen with a header and content

- **GIVEN** a `Root` with a `Header` titled "Items" and a `Content` holding a paragraph
- **WHEN** it renders
- **THEN** the heading "Items" and the paragraph are shown
- **Test:** `apps/mobile/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "renders the header and the content"

#### Scenario: a floating footer clears the content

- **GIVEN** a `Root` with a `Content` and a `Footer` whose `variant` is `floating`
- **WHEN** it renders
- **THEN** the content leaves room at its bottom for the footer
- **Test:** `apps/mobile/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a floating footer leaves room under the content"

#### Scenario: a list part in error

- **GIVEN** a `List` with a header and an `error` data state with an `onRetry`
- **WHEN** it renders and the retry is pressed
- **THEN** the header and the error are shown, and `onRetry` is called once
- **Test:** `apps/mobile/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a list renders its data state under its header"

### Requirement: MOBILE-87 — The info and status presets are filled only by props

`src/components/templates/InfoTemplate` (a hero, sections of rows, bullets, links or text, and a
footer with a meta line and a primary action) and `src/components/templates/StatusTemplate` (a
`tone` of `success`, `info` or `wall`, a heading, a message, an illustration slot, a primary
and an optional secondary action in a docked footer) SHALL be built on `ScreenTemplate`, take
their props from `@app/ui-contracts`, render only what their props carry, and each be rendered
by a demo screen of the app.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an info screen from props

- **GIVEN** an `InfoTemplate` with a hero titled "App", a rows section "Version" holding "Build"
  and "1.2.3", and a bullets section
- **WHEN** it renders
- **THEN** the hero, the section heading, the label, the value and each bullet are shown
- **Test:** `apps/mobile/src/components/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "renders the hero and each kind of section"

#### Scenario: an info link

- **GIVEN** an `InfoTemplate` with a links section holding "Privacy"
- **WHEN** the link is pressed
- **THEN** its handler is called once
- **Test:** `apps/mobile/src/components/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "a link of a links section calls its handler"

#### Scenario: a wall with its action

- **GIVEN** a `StatusTemplate` with `tone` `wall`, a heading, a message and a primary action
- **WHEN** the primary action is pressed
- **THEN** its handler is called once, and no back or close control is rendered
- **Test:** `apps/mobile/src/components/templates/StatusTemplate/__tests__/StatusTemplate.component.test.tsx` › "a wall offers its primary action and no way back"

### Requirement: MOBILE-88 — A route renders one screen, and every screen renders a template

Every route entry under `src/app/` SHALL render exactly one screen, and every
`src/screens/**/*.screen.tsx` SHALL render a template of `src/components/templates/` at its root,
its JSX made only of template elements, its own `components/`, `Suspense` and fragments.

**Evidence:** written at apply time, when the code exists.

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

**Evidence:** written at apply time, when the code exists.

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

## MODIFIED Requirements

### Requirement: MOBILE-15 — Dashboard totals

The mobile app SHALL show on the stats card the number of loaded items and the number of them
whose status is active, and the project's skeleton in place of them while loading, through
`AsyncBoundary` (MOBILE-89).

**Evidence:** written at apply time, when the code exists.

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

**Evidence:** written at apply time, when the code exists.

#### Scenario: the first load

- **GIVEN** the list card in the `loading` state
- **WHEN** it renders
- **THEN** the list shows the activity indicator and the caption shows an ellipsis
- **Test:** `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the activity indicator and an ellipsis while loading"

### Requirement: MOBILE-17 — Empty state of the list

The mobile app SHALL show the project's empty state, with the components.emptyState title and
message from the catalogs, when the items query resolves no items.

**Evidence:** written at apply time, when the code exists.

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

**Evidence:** written at apply time, when the code exists.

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

### Requirement: MOBILE-20 — A failed query shows the error state and raises no toast

The mobile app SHALL add no toast when a query made through useAppQuery fails, however many
components observe it; the dashboard SHALL show the project's error state with its generic copy in
the items list, in place of the items and the empty state, with a retry control that runs the items
query again, no result count in the list caption, and on the stats card its own
items.dashboard.statsUnavailable line in place of its counts (no total, no active count, neither of
their labels, and no second error state).

**Evidence:** written at apply time, when the code exists.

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

### Requirement: MOBILE-46 — The busy labels come from the catalogs

The mobile app SHALL label the busy indicator of `Button`, and the `LoadingSkeleton` the async
boundary renders while its children load, with the `common.loading` message, in the active
language.

**Evidence:** written at apply time, when the code exists.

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

### Requirement: MOBILE-61 — The query hooks take and return the app's own types

The mobile app SHALL give every query and mutation one API of its own in
`apps/mobile/src/lib/query/`, the same as the web app's (apps/web WEB-63): `useAppQuery` takes
`IAppQueryOptions`, a `queryKey`, a `queryFn`, an optional `adapter` and the optional `enabled`,
`staleTime`, `retry`, `networkMode` (`online`, `always` or `offlineFirst`) and `keepPreviousData`,
each forwarded to the query, and returns `IAppQueryResult`, only `data`, `error`, `isError`,
`isFetching` (a fetch in flight: the first load, or a reload over the data shown),
`isLoading`, `isSuccess` and `refetch`; `useAppMutation` takes `IAppMutationOptions`, a `mutationFn`
and the optional `mutationKey`, `gcTime` and `onMutate`, `onSuccess`, `onError` and `onSettled`
callbacks, each called with one object holding the variables and the data or the error, and returns
`IAppMutationResult`, only `data`, `error`, `isError`, `isPending`, `isSuccess`, `mutate` and
`reset`. An option left out SHALL keep the query client's default, each hook SHALL return the same
result object while none of its fields changed, and no type of TanStack Query is part of either.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a query's result

- **GIVEN** a query that resolves
- **WHEN** `useAppQuery` settles
- **THEN** its result holds exactly the fields of `IAppQueryResult`, the data among them
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "returns only the fields of the app's own query result"

#### Scenario: a held query

- **GIVEN** a query with `enabled: false`
- **WHEN** it mounts and every pending timer runs
- **THEN** its `queryFn` never runs, and it holds no data and is not loading
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "never runs the queryFn while enabled is false"

#### Scenario: a retried query

- **GIVEN** a query with `retry: 1`, on a client that retries none, whose `queryFn` fails once
- **WHEN** it settles
- **THEN** it ran twice and holds the second run's data
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "retries a failed queryFn as many times as retry says"

#### Scenario: the previous data while a new key loads

- **GIVEN** a query with `keepPreviousData` that loaded one key
- **WHEN** it moves to a key whose `queryFn` has not resolved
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
- **THEN** `onSuccess` receives one object with the data and the variables, and `onError` one
  object with the error and the variables
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller's callbacks one object with the outcome and the variables"

#### Scenario: the library's argument lists

- **GIVEN** the callbacks `toMutationCallbacks` builds from callbacks that each take one object
- **WHEN** TanStack Query calls them with its own argument lists, and an `onMutate` was left out
- **THEN** each callback receives one object holding the error, the data and the variables it was handed, and the built callbacks hold no `onMutate`
- **Test:** `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onError the error and the variables TanStack Query passes as arguments"
- **Test:** `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onMutate the variables TanStack Query passes as an argument"
- **Test:** `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "leaves onMutate out when none is given, so the client default stays"
- **Test:** `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSettled the data, the error and the variables TanStack Query passes as arguments"
- **Test:** `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSuccess the data and the variables TanStack Query passes as arguments"

#### Scenario: before the mutation and once it settles

- **GIVEN** a mutation with an `onMutate` and an `onSettled` callback, run once to success and
  once to failure
- **WHEN** each run settles
- **THEN** `onMutate` received the variables before `mutationFn` ran, and `onSettled` the data,
  the error and the variables of each run
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the caller's onMutate with the variables first, and onSettled with the outcome"

#### Scenario: the mutation key

- **GIVEN** a mutation with a `mutationKey`
- **WHEN** it runs
- **THEN** the mutation cache holds it under that key
- **Test:** `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "caches the mutation under its mutationKey"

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

### Requirement: MOBILE-77 — The Text block takes the classes and the role a block sets

The `Text` block of `src/components/ui/Text/` SHALL hand the native text the NativeWind classes
(`className`) and the accessibility role (`accessibilityRole`) it is given, beside its variant,
its style and its line limit as before; without them it SHALL hand the native text neither.

**Evidence:** written at apply time, when the code exists.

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

**Evidence:** written at apply time, when the code exists.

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
- **Test:** `apps/mobile/src/components/ui/Toast/__tests__/Toast.component.test.tsx` › "removes a toast when its dismiss control is pressed"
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

## REMOVED Requirements

### Requirement: MOBILE-70 — The async boundary takes a fallback typed by its own props

**Reason:** a block's own fallbacks are now nodes, one per data state, so no fallback component and
no fallback props type remain; MOBILE-89 keeps `react-error-boundary` inside
`AsyncBoundary.component.tsx` and its types out of the block's public type.
