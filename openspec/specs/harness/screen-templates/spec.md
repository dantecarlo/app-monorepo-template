# harness/screen-templates — living spec

> **Governs:** `docs/architecture/screen-templates.md`, `eslint-local-rules/screen-templates.detect.mjs`, `eslint-local-rules/screen-templates.constant.mjs`, `eslint-local-rules/data-state.detect.mjs`, `eslint-local-rules/data-state.constant.mjs`, `scripts/docs-generate.mjs`, `scripts/docs-generate.constant.mjs`, `scripts/docs-generators`

<!-- region screen-templates -->
> **Governs:** `scripts/prune-boundary.screen-templates.test.mjs`

<!-- endregion screen-templates -->
> **ID prefix:** `TMPL`
> **Derived from:** `docs/decisions/0004-screens-are-templates.md`, `docs/architecture/screen-templates.md`, `docs/code-standards.md`, `docs/manifest.md`, `AGENTS.md`
> **Verified against the code:** 2026-12-19 at `d32d3c6e`

## Purpose

The screen-templates harness holds the two levels a screen is built on: a screen renders a
template, and a template composes ui blocks; and it holds the one data state a block that draws
data takes. Three ESLint rules check the screens, the templates and the data states, and the
docs generator writes the catalog's tables from the contracts, its check step failing a stale
one. The templates and the ui blocks are apps/web's and apps/mobile's, and the contracts are
packages/ui-contracts'; the preset templates are the capability `screen-templates`, whose part
of this spec sits in a region the capability owns.

## Requirements

### Requirement: TMPL-01 — The catalog's tables are generated from the contracts

The tables of `docs/architecture/screen-templates.md` SHALL be generated from `@app/ui-contracts`
and the apps' template type files by the TypeScript compiler, one table per template with a row
per part holding the props its contract declares and, per app the generator is given (every app
present under the root when none is given), the props only that app adds; the page SHALL hold the
decision tree a screen walks by hand, so a stale table or a template that does not take its
contract fails `pnpm docs:generate --check`.

**Evidence:** `scripts/docs-generators/screen-templates.mjs:106-170`, `scripts/docs-generators/screen-templates.mjs:197-237`, `scripts/docs-generators/screen-templates.mjs:239-267`, `scripts/docs-generate.mjs:114-119`, `docs/architecture/screen-templates.md:38-51`

#### Scenario: the templates of both apps

- **GIVEN** the repository
- **WHEN** the screen-templates generator runs in check mode
- **THEN** every table matches the contracts and nothing is reported
- **Test:** `scripts/docs-generate.test.mjs` › "the screen-templates tables match the contracts"

#### Scenario: a prop the table does not know

- **GIVEN** a contract that gains a prop its table does not list
- **WHEN** the generator runs in check mode
- **THEN** it names the stale table and fails
- **Test:** `scripts/docs-generate.test.mjs` › "a stale generated table is named"

#### Scenario: the apps it is given

- **GIVEN** the repository and the generator given only `web`
- **WHEN** it runs
- **THEN** each table holds the contract's column and the web column, and no mobile column
- **Test:** `scripts/docs-generate.test.mjs` › "the screen-templates generator reads only the apps it is given"

### Requirement: TMPL-02 — A screen renders only templates

`local/screen-imports-templates` SHALL report, at `error`, in an app that has a `src/templates/`
folder, the folder of the templates layer of `.agents/contracts/architecture.json`, a `*.screen.tsx`
under `src/screens/` that: exports no component it can find (a function, `memo` or `forwardRef`
of one, `export { X }` or `export default X`); imports anything from `@/components/`, where no
template lives; returns anything but a template element or `null`; or renders an element that is
not a template's, its own `components/`, `Suspense` or a fragment.

**Evidence:** `eslint-local-rules/screen-templates.detect.mjs:255-264`, `eslint-local-rules/screen-templates.detect.mjs:374-433`, `eslint-local-rules/index.mjs:1052-1083`, `eslint.rules.mjs:75-83`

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

**Evidence:** `eslint-local-rules/screen-templates.detect.mjs:69-78`, `eslint-local-rules/screen-templates.constant.mjs:20-34`, `eslint-local-rules/screen-templates.detect.mjs:152-174`, `eslint-local-rules/index.mjs:1086-1112`, `eslint.rules.mjs:75-83`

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

### Requirement: TMPL-04 — The screen skill picks a template before it writes, and only the component skill adds one

The `screen` skill SHALL walk the catalog's decision tree and name the template a new screen
renders before it writes a file, and send a screen no template fits to the `component` skill,
which adds the template with its contract in the same change.

**Evidence:** `.claude/skills/screen/SKILL.md:28-49`, `.claude/skills/component/SKILL.md:82-101`

#### Scenario: a new screen

- **GIVEN** a request for an About screen
- **WHEN** the `screen` skill runs
- **THEN** it names `InfoTemplate` from the catalog before it writes a file
- **Test:** Not covered — a skill's reading has no runner; `verify:router-coverage` and review
  hold the skill's text.

<!-- region screen-templates -->

### Requirement: TMPL-05 — The preset templates are a capability, pruned without leaving an import behind

The manifest SHALL declare the capability `screen-templates`, on by default, owning the preset
templates, their contracts, their demo screens and routes, their catalog rows and their spec
regions, and keep the base `ScreenTemplate` and `AuthTemplate` in the core, so that once the
capability is pruned no kept file imports a preset.

**Evidence:** `template.manifest.json:563-613`, `template.manifest.json:835-882`, `docs/architecture/screen-templates.md:98-129`, `packages/ui-contracts/src/index.ts:28-40`

#### Scenario: the capability pruned

- **GIVEN** the repository with the capability `screen-templates` pruned
- **WHEN** the prune-boundary test runs
- **THEN** no kept file imports `InfoTemplate` or `StatusTemplate`
- **Test:** `scripts/prune-boundary.screen-templates.test.mjs` › "no kept file imports a preset template once the capability is pruned"

<!-- endregion screen-templates -->

### Requirement: TMPL-06 — A data state travels as one state and is always rendered

`local/data-state-contract` SHALL report, at `error`, in `apps/*/src/components/` and
`apps/*/src/screens/`: an interface or object type that declares two or more of `isLoading`,
`isError` and `isEmpty`; and a component whose props declare a `DataStateType` but that hands
that prop to no element, neither `AsyncBoundary` nor the block that renders it there.
`ui/AsyncBoundary` is the renderer, so it draws the state instead of handing it on.

**Evidence:** `eslint-local-rules/data-state.detect.mjs:335-353`, `eslint-local-rules/data-state.detect.mjs:444-480`, `eslint-local-rules/index.mjs:1133-1166`, `eslint.rules.mjs:75-83`

#### Scenario: loading and error flags

- **GIVEN** a card's props interface with `isLoading` and `isError`
- **WHEN** the rule runs
- **THEN** it reports the interface
- **Test:** `eslint-local-rules/data-state.cases.mjs` › "a props interface with loading and error flags is refused"

#### Scenario: a button's own loading

- **GIVEN** a button's props interface with a lone `isLoading`
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/data-state.cases.mjs` › "a lone loading flag passes"

#### Scenario: a dropped state

- **GIVEN** a component whose props declare `state: DataStateType` and that renders only its items
- **WHEN** the rule runs
- **THEN** it reports the component
- **Test:** `eslint-local-rules/data-state.cases.mjs` › "a component that drops its data state is refused"

#### Scenario: a rendered or handed state

- **GIVEN** a component that renders its `state` through `AsyncBoundary`, and another that hands it to a child
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/data-state.cases.mjs` › "a component that renders or hands on its data state passes"

#### Scenario: the apps' own code

- **GIVEN** the components and screens of both apps
- **WHEN** the rule runs
- **THEN** it reports nothing
- **Test:** `eslint-local-rules/data-state.cases.mjs` › "the apps hold every data state in one state"

### Requirement: TMPL-07 — Generated documentation is written between markers and checked

`pnpm docs:generate` SHALL run every generator registered in `scripts/docs-generators/` and
write its output between its `generated` markers in the documents it names, leaving the text
around them as it is; a block whose source and markers a pruned capability removed, or whose
document the prune removed, is not reported. Both modes SHALL fail on a generator's finding, a
block with no markers and markers no block fills, and `pnpm docs:generate --check` SHALL also
fail, as a step of the gate, naming every stale block. How a generator names several documents,
and the generators that list the skills, the agents and the gate steps, are DOCDRIFT-05 and
DOCDRIFT-06 (harness/doc-drift).

**Evidence:** `scripts/docs-generate.constant.mjs:7-10`, `scripts/docs-generate.mjs:47-83`, `scripts/docs-generate.mjs:89-130`, `scripts/docs-generators/index.constant.mjs:8-14`, `.agents/contracts/gates.json:515-520`

#### Scenario: hand text around a table

- **GIVEN** a document with prose around a generated table
- **WHEN** the generator writes the table
- **THEN** the prose is unchanged
- **Test:** `scripts/docs-generate.test.mjs` › "writes only between the markers"

#### Scenario: a pruned table

- **GIVEN** a document whose preset table and its markers were pruned
- **WHEN** the generator runs in check mode
- **THEN** nothing is reported for the missing table
- **Test:** `scripts/docs-generate.test.mjs` › "a table whose markers are gone is skipped"

#### Scenario: a pruned document

- **GIVEN** a generator whose document a prune removed
- **WHEN** the generators run in check mode
- **THEN** nothing is reported for that document
- **Test:** `scripts/docs-generate.test.mjs` › "a generator's document that is not in the tree is skipped"
