# Delta: packages/ui-contracts

> **Change:** `2026-12-05-src-structure-and-layer-contract`

## MODIFIED Requirements

<!-- region screen-templates -->

### Requirement: UIC-02 — Every template's props are declared once, for both apps

`@app/ui-contracts` SHALL declare the props contract of every template and of each part of
`ScreenTemplate`, with no import of a framework but React's types, and the type file of every
template under `apps/*/src/templates/` SHALL take its props from that contract,
adding only the props its own platform has.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a template that declares its own props

- **GIVEN** a template whose type file declares its props without its contract
- **WHEN** `pnpm docs:generate --check` runs
- **THEN** it names the template and fails
- **Test:** `scripts/docs-generate.test.mjs` › "a template whose type file does not take its contract is named"

<!-- endregion screen-templates -->
