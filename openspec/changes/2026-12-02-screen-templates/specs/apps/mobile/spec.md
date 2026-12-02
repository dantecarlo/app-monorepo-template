# Delta: apps/mobile

> **Change:** `2026-12-02-screen-templates`

## ADDED Requirements

### Requirement: MOBILE-85 — The look a template composes lives in ui blocks

The app's `ui/` SHALL hold every look a template composes: `Screen` with a `safeArea` prop,
`ScreenHeader` with an `elevated` variant, `ScreenFooter`, a section shape of `LoadingSkeleton`,
and `StatusMessage` with a `tone` of `success`, `wall`, `empty` or `error`, which `EmptyState`
and `ErrorState` render under their own unchanged props.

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

#### Scenario: an elevated header

- **GIVEN** a `ScreenHeader` with `elevated`
- **WHEN** it renders
- **THEN** its elevated variant is applied
- **Test:** `apps/mobile/src/components/ui/ScreenHeader/__tests__/ScreenHeader.component.test.tsx` › "applies the elevated variant"

### Requirement: MOBILE-86 — One base template lays out a screen, and each section carries its own data state

`src/components/templates/ScreenTemplate` SHALL export the named parts `Root`, `Header`,
`Content`, `Footer` and `Section`, position the `ui/` blocks of MOBILE-85 with no look of its own,
elevate the header once the content scrolls, keep the `Footer` above the keyboard when asked,
and render in each `Section` its children when its
`state` is `ready`, or the section skeleton, the empty message or the error with its retry when
the `state` is `loading`, `empty` or `error`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: ready sections

- **GIVEN** a `Root` with a `Header` titled "Items" and a `Section` whose `state` is `ready`
- **WHEN** it renders
- **THEN** the heading "Items" and the section's children are shown
- **Test:** `apps/mobile/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "renders the header and a ready section's children"

#### Scenario: one section loading, another in error

- **GIVEN** a `Section` whose `state` is `loading` and another whose `state` is `error` with an `onRetry`
- **WHEN** they render and the retry is pressed
- **THEN** the first shows the section skeleton, the second the error, `onRetry` is called once,
  and neither shows its children
- **Test:** `apps/mobile/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "each section renders its own data state"

#### Scenario: an empty section keeps the rest of the screen

- **GIVEN** a search `Section` that is `ready` and a results `Section` whose `state` is `empty`
- **WHEN** they render
- **THEN** the search is shown and the results section shows its empty message
- **Test:** `apps/mobile/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "an empty section leaves the other sections in place"

### Requirement: MOBILE-87 — The info and status presets are filled only by props

`src/components/templates/InfoTemplate` (titled sections of label and value rows, and a link
section) and `src/components/templates/StatusTemplate` (a `tone` of `success` or `wall`, a
heading, a message, an illustration slot, a primary and an optional secondary action) SHALL be
built on `ScreenTemplate`, render only what their props carry, and each be rendered by a demo
screen of the app.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an info screen from props

- **GIVEN** an `InfoTemplate` with a section "Version" holding the row "Build" and "1.2.3"
- **WHEN** it renders
- **THEN** the section heading, the label and the value are shown
- **Test:** `apps/mobile/src/components/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "renders each section with its label and value rows"

#### Scenario: a wall with its action

- **GIVEN** a `StatusTemplate` with `tone` `wall`, a heading, a message and a primary action
- **WHEN** the primary action is pressed
- **THEN** its handler is called once, and no back or close control is rendered
- **Test:** `apps/mobile/src/components/templates/StatusTemplate/__tests__/StatusTemplate.component.test.tsx` › "a wall offers its primary action and no way back"

### Requirement: MOBILE-88 — A route renders one screen, and every screen renders a template

Every route entry under `src/app/` SHALL render exactly one screen, and every
`src/screens/**/*.screen.tsx` SHALL render a template of `src/components/templates/` at its root.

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
