# Delta: apps/web

> **Change:** `2026-12-05-src-structure-and-layer-contract`

## ADDED Requirements

### Requirement: WEB-100 — A mutation's toast reaches the toast store through the root's notifier

The web app SHALL hand each toast `useAppMutation` raises, an error with its resolved message or
a success with its success message, to the notifier its root providers give `AppQueryProvider`,
which they bind to the toast store, so `src/lib/query/` imports no store (harness/architecture
ARCH-04).

**Evidence:** written at apply time, when the code exists.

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

## MODIFIED Requirements

<!-- region i18n -->

### Requirement: WEB-60 — Only lib/i18n and the framework config files import next-intl

The web app SHALL import next-intl only in `apps/web/src/lib/i18n/**`, which holds the request
config `apps/web/src/lib/i18n/request.config.ts` that next-intl loads by path, and in
`apps/web/next.config.ts`, which loads its plugin; every other file, tests included, reaches
translation through `@/lib/i18n/…`, and a test of any other unit mocks that module or renders
through `renderWithIntl`, never next-intl.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a block outside the seam imports next-intl

- **GIVEN** a component, screen, hook or test outside those files that imports or mocks next-intl
- **WHEN** ESLint and `pnpm verify:dependency-seams` run
- **THEN** the import is reported as outside its seam, and no allowlist entry excuses it
- **Test:** Not covered — no test of this app reads its imports; `local/dependency-seam` refuses
  such an import (harness/dependency-seams SEAM-03) and `pnpm verify:dependency-seams` fails an
  allowlist entry or a violation for it (SEAM-07), both inside `pnpm validate`

<!-- endregion i18n -->

### Requirement: WEB-91 — One base template positions a screen

`src/templates/ScreenTemplate` SHALL export the named parts `Root`, `Header`,
`Content`, `List` and `Footer`, each positioning the `ui/` blocks of WEB-90 with no look of its
own: `Header` elevates once the window scrolls, `Content` takes the `scroll` or `static` variant
of its contract and renders one `main` for both, the window being the web's one scroll host,
`List` renders `ScreenList` with its data state, and `Footer` is `docked` or `floating`, a
floating footer leaving room under the content with no prop on `Content`.

**Evidence:** written at apply time, when the code exists.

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

**Evidence:** written at apply time, when the code exists.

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
