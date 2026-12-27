# Delta: harness/dependency-seams

> **Change:** `2026-12-05-lint-hardening`

SEAM-09 is written over the version the change `2026-12-05-src-structure-and-layer-contract`
(#108) gives it, which this change applies after. It changes three things:
- the suffix-contract override goes;
- the hardening rules of harness/lint-rules join the shared rule sets;
- two scenarios change: "the base rules", whose interface would now also break
  `local/type-placement`, and "the suffix contract", which becomes "the placement rules".

## MODIFIED Requirements

### Requirement: SEAM-09 — A new app inherits every shared rule by pattern

The ESLint config SHALL apply every rule set more than one workspace shares by pattern, never by
naming a workspace. It SHALL register every plugin a rule set names: `local` and `vitest`, which
the shared rule sets name, once for every file, and any other in the block that uses it, so an app
added under `apps/` is judged by every shared rule with no config change. The rule sets and their
reach:
- the base rules and the filename suffix rules: every TypeScript file of `apps/*/**` and
  `packages/*/**`;
- the rules harness/lint-rules states: every JavaScript and TypeScript file of `apps/*/**` and
  `packages/*/**`, and the root tooling;
- the casing of `src/components/ui/`, `src/templates/` and `src/providers/` folders, the styling
  pillar, the screen-template rules and `local/layer-imports`: every app;
- the fractal, logic-in-hook and test overrides: every file of their suffix,
  `*.provider.tsx` among them;
- `local/dependency-seam` at `error`: every JavaScript and TypeScript file of `apps/*/**` and
  `packages/*/**`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the base rules

- **GIVEN** the fixture app `eslint-local-rules/__fixtures__/apps/fixture/`, whose `package.json`
  declares `react` and neither `next` nor `expo`, linted through the config `eslint.config.mjs`
  builds for the fixture's folder, as apps/fixture/; and a type file of it that declares an
  interface without the `I` prefix
- **WHEN** ESLint lints the type file
- **THEN** `@typescript-eslint/naming-convention` reports it at error, and nothing else
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the base rules"

#### Scenario: the React rules

- **GIVEN** a component of the fixture app whose JSX props are not sorted
- **WHEN** ESLint lints it
- **THEN** `react/jsx-sort-props` reports it at error, and nothing else
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a new app that declares react inherits the React rules"

#### Scenario: the filename rules

- **GIVEN** a source file of the fixture app with no fractal suffix, and a block under its
  `src/components/ui/` whose folder is not PascalCase
- **WHEN** ESLint lints them
- **THEN** `check-file/filename-naming-convention` reports the first and
  `check-file/folder-naming-convention` the second, at error
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the filename and folder rules"

#### Scenario: the styling pillar

- **GIVEN** a screen style of the fixture app holding a palette colour, and a screen helper that
  re-exports `tailwind-variants`
- **WHEN** ESLint lints them
- **THEN** `local/style-positions-only` and `local/style-token-values` report the colour and
  `local/ui-kit-boundary` the re-export, at error
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the styling pillar"

#### Scenario: the logic-in-hook rules

- **GIVEN** a component of the fixture app that calls `useEffect`
- **WHEN** ESLint lints it
- **THEN** `no-restricted-syntax` reports it at error, and nothing else
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the logic-in-hook rules"

#### Scenario: the placement rules

- **GIVEN** a component of the fixture app that declares a top-level SCREAMING_SNAKE const and an
  interface
- **WHEN** ESLint lints it
- **THEN** `local/constant-placement` reports the const and `local/type-placement` the interface,
  at error, and nothing else
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "a new app inherits the placement rules"

#### Scenario: the dependency seam

- **GIVEN** the seam files of the fixture app
- **WHEN** ESLint lints them
- **THEN** an unregistered package and a registered package outside its seam are reported at
  error, and its seam files report nothing
- **Test:** `eslint-local-rules/dependency-seam.cases.mjs` › "a new app under apps/ inherits the rule with no config change"

#### Scenario: no block names an app

- **GIVEN** `eslint.config.mjs`, `eslint.rules.mjs`, `scripts/eslint-config.detect.mjs` and the
  detection modules under `eslint-local-rules/`
- **WHEN** their text is read
- **THEN** none names a folder under `apps/`
- **Test:** `eslint-local-rules/eslint-config.cases.mjs` › "no ESLint config or rule names an app"
