# Delta: harness/screen-templates

> **Change:** `2026-12-05-src-structure-and-layer-contract`

## MODIFIED Requirements

### Requirement: TMPL-02 — A screen renders only templates

`local/screen-imports-templates` SHALL report, at `error`, in an app that has a `src/templates/`
folder, the folder of the templates layer of `.agents/contracts/architecture.json`, a `*.screen.tsx`
under `src/screens/` that: exports no component it can find (a function, `memo` or `forwardRef`
of one, `export { X }` or `export default X`); imports anything from `@/components/`, where no
template lives; returns anything but a template element or `null`; or renders an element that is
not a template's, its own `components/`, `Suspense` or a fragment.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a screen that reaches ui directly

- **GIVEN** a `Settings.screen.tsx` that imports `@/components/ui/Button`
- **WHEN** the rule runs
- **THEN** it reports the import
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a screen that imports a ui block is refused"

#### Scenario: a screen on a template

- **GIVEN** an `About.screen.tsx` that renders `InfoTemplate` at its root and imports its own `components/`
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a screen that renders a template passes"

#### Scenario: a screen exported through memo

- **GIVEN** a screen exported as `memo` of a component that returns a `div`, and another exported through `export { X }`
- **WHEN** the rule runs
- **THEN** it reports both returns
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a screen exported through memo or a later export is judged"

#### Scenario: hand layout inside a template

- **GIVEN** a screen whose template root holds a `div`, or on mobile a `View` of `react-native`
- **WHEN** the rule runs
- **THEN** it reports the element
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a screen that renders its own element inside its template is refused"

#### Scenario: a screen file with no component

- **GIVEN** a `*.screen.tsx` whose only export is a constant
- **WHEN** the rule runs
- **THEN** it reports the file
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a screen file with no component is refused"

#### Scenario: an app with no templates folder

- **GIVEN** an app with no `src/templates/` folder and a screen that imports `ui/`
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "an app without templates is not judged"

### Requirement: TMPL-03 — A template imports only ui

`local/template-imports-ui` SHALL report, at `error`, a file anywhere under `src/templates/`, a
template's `hooks/` and `models/` included, that imports anything but `@/components/ui/*`, its
own template's files, another template through its barrel (`@/templates/<Name>`), `react`,
`@app/ui-contracts`, the tokens, the layout constants, `View`, `StyleSheet` or `Platform` of
`react-native`, or a type.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a template that reads data

- **GIVEN** a template that imports a query hook, a store, the i18n runtime or the router
- **WHEN** the rule runs
- **THEN** it reports each import
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a template that imports a data, copy or routing module is refused"

#### Scenario: a template on ui blocks

- **GIVEN** a template that imports `@/components/ui/ScreenHeader`, `View` and its own parts
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a template that composes ui blocks passes"

#### Scenario: a preset on the base template

- **GIVEN** an `InfoTemplate` that imports `@/templates/ScreenTemplate`
- **WHEN** the rule runs
- **THEN** it reports nothing, while an import of `ScreenTemplate/ScreenTemplate.style` is still reported
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a preset that builds on the base template through its barrel passes"

#### Scenario: a template's hook and a host primitive

- **GIVEN** a file in a template's `hooks/` that imports a store, and a template that imports `ScrollView`
- **WHEN** the rule runs
- **THEN** it reports both
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a template's hooks and a host primitive are judged"
