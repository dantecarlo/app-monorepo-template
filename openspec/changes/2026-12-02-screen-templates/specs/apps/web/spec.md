# Delta: apps/web

> **Change:** `2026-12-02-screen-templates`

## ADDED Requirements

### Requirement: WEB-90 — The look and the hosts a template composes live in ui blocks

The app's `ui/` SHALL hold every look and every host primitive a template composes:
`Screen` with a `safeArea` prop; `ScreenList`, a list with a header slot whose data state renders under the header; `ScreenHeader` with an `elevated` variant;
`ScreenFooter`; a section shape of `LoadingSkeleton`; `AuthCard`, the brand, title and form card
of the sign-in screen; `BulletList`, short statements in one list, which an info section of
bullets renders; and `StatusMessage` with a `tone` of `success`, `info`, `wall`, `empty`
or `error`, which `EmptyState` and `ErrorState` render under their own props.

**Evidence:** written at apply time, when the code exists.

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

`src/components/templates/ScreenTemplate` SHALL export the named parts `Root`, `Header`,
`Content`, `List` and `Footer`, each positioning the `ui/` blocks of WEB-90 with no look of its
own: `Header` elevates once the content scrolls, `Content` is a `scroll` or `static` region,
`List` renders `ScreenList` with its data state, and `Footer` is `docked` or `floating`, a
floating footer leaving room under the content with no prop on `Content`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a screen with a header and content

- **GIVEN** a `Root` with a `Header` titled "Items" and a `Content` holding a paragraph
- **WHEN** it renders
- **THEN** the heading "Items" and the paragraph are shown
- **Test:** `apps/web/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "renders the header and the content"

#### Scenario: a floating footer clears the content

- **GIVEN** a `Root` with a `Content` and a `Footer` whose `variant` is `floating`
- **WHEN** it renders
- **THEN** the content leaves room at its bottom for the footer
- **Test:** `apps/web/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a floating footer leaves room under the content"

#### Scenario: a list part in error

- **GIVEN** a `List` with a header and an `error` data state with an `onRetry`
- **WHEN** it renders and the retry is clicked
- **THEN** the header and the error are shown, and `onRetry` is called once
- **Test:** `apps/web/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a list renders its data state under its header"

### Requirement: WEB-92 — The info and status presets are filled only by props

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
- **Test:** `apps/web/src/components/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "renders the hero and each kind of section"

#### Scenario: an info link

- **GIVEN** an `InfoTemplate` with a links section holding "Privacy"
- **WHEN** the link is clicked
- **THEN** its handler is called once
- **Test:** `apps/web/src/components/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "a link of a links section calls its handler"

#### Scenario: a wall with its action

- **GIVEN** a `StatusTemplate` with `tone` `wall`, a heading, a message and a primary action
- **WHEN** the primary action is clicked
- **THEN** its handler is called once, and no back or close control is rendered
- **Test:** `apps/web/src/components/templates/StatusTemplate/__tests__/StatusTemplate.component.test.tsx` › "a wall offers its primary action and no way back"

### Requirement: WEB-93 — A route renders one screen, and every screen renders a template

Every route entry under `src/app/` SHALL render exactly one screen, and every
`src/screens/**/*.screen.tsx` SHALL render a template of `src/components/templates/` at its root,
its JSX made only of template elements, its own `components/`, `Suspense` and fragments.

**Evidence:** written at apply time, when the code exists.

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

**Evidence:** written at apply time, when the code exists.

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

## MODIFIED Requirements

### Requirement: WEB-01 — The home route composes the summary and the dashboard

The web app SHALL render, at the root route, the client items dashboard screen alone, handing it
the items summary inside a Suspense boundary as its `summary` part; the route starts the summary's
load on the server and the part reads that promise with `use()` (WEB-93).

**Evidence:** written at apply time, when the code exists.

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

### Requirement: WEB-02 — The items summary shows four counts

The web app SHALL load, on the server, the total, active, draft and archived item counts computed
from the items service, and SHALL render them in a summary card labelled with the `items.summary`
translation keys.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the counts follow the item statuses

- **GIVEN** the items service returns one active, one archived and one draft item
- **WHEN** the summary service runs
- **THEN** it returns a total of 3 and a count of 1 for each status
- **Test:** `apps/web/src/services/ItemsSummary/__tests__/itemsSummary.service.test.ts` › "returns summary counts that reflect the mocked item list"

#### Scenario: the loader forwards the summary

- **GIVEN** the summary service resolves a view model
- **WHEN** the summary's loader runs
- **THEN** it returns that view model unchanged
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemsSummary/__tests__/loadItemsSummary.service.test.ts` › "returns the summary view model from the domain service"

#### Scenario: the card renders the counts

- **GIVEN** a promise of a summary view model
- **WHEN** the summary part renders under Suspense and the promise resolves
- **THEN** the card shows each of the four counts
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemsSummary/__tests__/ItemsSummary.component.test.tsx` › "renders each count of the summary it streams in"

### Requirement: WEB-12 — The login form validates its fields before submitting

The web app SHALL reject a login submit whose email does not match the email pattern or whose
password is shorter than 8 characters, and show the `auth.login.errors.email` or
`auth.login.errors.password` message on the offending field. The sign-in template SHALL submit its
form in place, the browser never reloading the page, and hand the screen's hook a submit that
carries no DOM event.

**Evidence:** written at apply time, when the code exists.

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
- **Test:** `apps/web/src/components/templates/AuthTemplate/__tests__/useAuthTemplate.hook.test.ts` › "prevents the page reload and calls the submit"

### Requirement: WEB-59 — A server component translates through the same shape

The web app SHALL give every server component `getAppTranslator()` of
`apps/web/src/lib/i18n/appTranslator.adapter.ts`, an IAppTranslator of the request's locale and
catalog, and SHALL read the request's locale, reduced to a supported language, through
`getAppLocale()` and its catalog through `getAppMessages()`, the values the request config
resolves (WEB-14).

**Evidence:** written at apply time, when the code exists.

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

## REMOVED Requirements

### Requirement: WEB-27 — The async boundary shows a loading status and a retryable error

**Reason:** the async boundary renders the project's `LoadingSkeleton` and `ErrorState` in place
of loading and error fallbacks of its own, which are deleted; WEB-94 states what it renders, and
WEB-28 the error state's translated copy.

### Requirement: WEB-71 — The async boundary takes a fallback typed by its own props

**Reason:** a block's own fallbacks are now nodes, one per data state, so no fallback component and
no fallback props type remain; WEB-94 keeps `react-error-boundary` inside
`AsyncBoundary.component.tsx` and its types out of the block's public type.
