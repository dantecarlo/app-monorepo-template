# Delta: apps/mobile

> **Change:** `2026-12-05-src-structure-and-layer-contract`

## ADDED Requirements

### Requirement: MOBILE-94 — A mutation's toast reaches the toast store through the root's notifier

The mobile app SHALL hand each toast `useAppMutation` raises, an error with its resolved message
or a success with its success message, to the notifier its root layout gives `AppQueryProvider`,
which it binds to the toast store, so `src/lib/query/` imports no store (harness/architecture
ARCH-04).

**Evidence:** written at apply time, when the code exists.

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

## MODIFIED Requirements

### Requirement: MOBILE-72 — The status bar renders through the ui StatusBar block

The mobile app SHALL set the status bar's glyphs through the `StatusBar` block of
`src/components/ui/StatusBar/`, whose style is `StatusBarStyleType`, dark or light, which the
theme seam `src/lib/theme/` declares beside `useRootTheme`, and which renders it through
`expo-status-bar`; the root layout SHALL render it with the style `useRootTheme` derives
(MOBILE-05), typed by that union, and only
`src/components/ui/StatusBar/StatusBar.component.tsx` SHALL import `expo-status-bar`, tests
included.

**Evidence:** written at apply time, when the code exists.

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

### Requirement: MOBILE-86 — One base template positions a screen

`src/templates/ScreenTemplate` SHALL export the named parts `Root`, `Header`,
`Content`, `List` and `Footer`, each positioning the `ui/` blocks of MOBILE-85 with no look of its
own: `Header` elevates once the content scrolls, `Content` is a `scroll` or `static` region,
`List` renders `ScreenList` with its data state, and `Footer` is `docked` or `floating`, a
floating footer leaving room under the content with no prop on `Content`.

**Evidence:** written at apply time, when the code exists.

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

**Evidence:** written at apply time, when the code exists.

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
