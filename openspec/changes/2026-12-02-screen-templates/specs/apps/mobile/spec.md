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
