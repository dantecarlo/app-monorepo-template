# Delta: harness/screen-templates

> **Change:** `2026-12-04-deterministic-prune`

## MODIFIED Requirements

### Requirement: TMPL-01 — The catalog's tables are generated from the contracts

The tables of `docs/architecture/screen-templates.md` SHALL be generated from `@app/ui-contracts`
and the apps' template type files by the TypeScript compiler, one table per template with a row
per part holding the props its contract declares and, per app the generator is given (every app
present under the root when none is given), the props only that app adds; the page SHALL hold the
decision tree a screen walks by hand, so a stale table or a template that does not take its
contract fails `pnpm docs:generate --check`.

**Evidence:** written at apply time; today `scripts/docs-generators/screen-templates.mjs:86-149`, `scripts/docs-generators/screen-templates.mjs:178-216`, `scripts/docs-generate.mjs:114-119`, `docs/architecture/screen-templates.md:38-51`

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
