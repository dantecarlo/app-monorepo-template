# Delta: harness/screen-templates

> **Change:** `2026-12-02-screen-templates`

A new living spec. At archive it is written from `openspec/templates/spec.md` with the ID prefix
`TMPL`, governing `docs/architecture/screen-templates.md`,
`eslint-local-rules/screen-templates.detect.mjs`, the catalog's test and the prune-boundary test
of the capability.

## ADDED Requirements

### Requirement: TMPL-01 — One catalog lists every template, and it matches the type files

`docs/architecture/screen-templates.md` SHALL list every template under
`src/components/templates/` of both apps with its parts and props and hold the decision tree a
screen walks before a new template is created, so a template with no row, or a row whose parts
or props differ from the template's `*.type.ts`, fails a test.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the templates of both apps

- **GIVEN** the templates of both apps
- **WHEN** the catalog's test runs
- **THEN** every template has its row, its parts and props match, and the test passes
- **Test:** `scripts/screen-templates-catalog.test.mjs` › "every template of both apps has a row that matches its type file"

#### Scenario: a template added without its row

- **GIVEN** a `templates/ListTemplate` the catalog does not list
- **WHEN** the catalog's test runs
- **THEN** it names `ListTemplate` and fails
- **Test:** `scripts/screen-templates-catalog.test.mjs` › "a template missing from the catalog is named"

#### Scenario: a prop the catalog does not know

- **GIVEN** an `InfoTemplate` whose type file gains a prop its row does not list
- **WHEN** the catalog's test runs
- **THEN** it names the template and the prop, and fails
- **Test:** `scripts/screen-templates-catalog.test.mjs` › "a prop that differs from the catalog row is named"

### Requirement: TMPL-02 — A screen imports only templates

`local/screen-imports-templates` SHALL report, at `error`, in an app that has a
`src/components/templates/` folder, a `*.screen.tsx` under `src/screens/` that imports from
`@/components/ui/`, or that renders no template of `src/components/templates/` at its root.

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

#### Scenario: an app with no templates folder

- **GIVEN** an app with no `src/components/templates/` folder and a screen that imports `ui/`
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "an app without templates is not judged"

### Requirement: TMPL-03 — A template imports only ui

`local/template-imports-ui` SHALL report, at `error`, a file under `src/components/templates/`
that imports anything but `@/components/ui/*`, its own template's parts, another template through
its barrel (a preset builds on the base `ScreenTemplate`; never another template's files), a
layout primitive no `ui/` block is named after, the layout constants or a type.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a template that reads data

- **GIVEN** a template that imports a query hook, a store, the i18n runtime or the router
- **WHEN** the rule runs
- **THEN** it reports each import
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a template that imports a data, copy or routing module is refused"

#### Scenario: a template on ui blocks

- **GIVEN** a template that imports `@/components/ui/ScreenHeader`, `ScrollView` and its own parts
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a template that composes ui blocks passes"

#### Scenario: a preset on the base template

- **GIVEN** an `InfoTemplate` that imports `@/components/templates/ScreenTemplate`
- **WHEN** the rule runs
- **THEN** it reports nothing, while an import of `ScreenTemplate/ScreenTemplate.style` is still reported
- **Test:** `eslint-local-rules/screen-templates.cases.mjs` › "a preset that builds on the base template through its barrel passes"

### Requirement: TMPL-04 — The screen skill picks a template before it writes, and only the component skill adds one

The `screen` skill SHALL walk the catalog's decision tree and name the template a new screen
renders before it writes a file, and send a screen no template fits to the `component` skill,
which adds the template with its catalog row in the same change.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a new screen

- **GIVEN** a request for an About screen
- **WHEN** the `screen` skill runs
- **THEN** it names `InfoTemplate` from the catalog before it writes a file
- **Test:** Not covered — a skill's reading has no runner; `verify:router-coverage` and review
  hold the skill's text.

### Requirement: TMPL-05 — The preset templates are a capability, pruned without leaving an import behind

The manifest SHALL declare the capability `screen-templates`, on by default, owning the preset
templates, their demo screens and routes, their catalog rows and their spec regions, and keep the
base `ScreenTemplate` and `AuthTemplate` in the core, so that once the capability is pruned no
kept file imports a preset.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the capability pruned

- **GIVEN** the repository with the capability `screen-templates` pruned
- **WHEN** the prune-boundary test runs
- **THEN** no kept file imports `InfoTemplate` or `StatusTemplate`
- **Test:** `scripts/prune-boundary.screen-templates.test.mjs` › "no kept file imports a preset template once the capability is pruned"
