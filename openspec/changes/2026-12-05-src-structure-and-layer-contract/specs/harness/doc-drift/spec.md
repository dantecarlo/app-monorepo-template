# Delta: harness/doc-drift

> **Change:** `2026-12-05-src-structure-and-layer-contract`

## MODIFIED Requirements

### Requirement: DOCDRIFT-06 — The skill, agent and gate step lists of the docs are generated

The registry SHALL hold, besides the screen-templates generator (TMPL-07) and the layers
generator (harness/architecture ARCH-07), three generators: the skills list, a table of each `.claude/skills/<name>/SKILL.md` with its name and the first sentence of its
description; the agents list, the same for each `.agents/agents/<name>.agent.md`; and the gate
steps list, a table of each step of `.agents/contracts/gates.json` with its id, stage, profile
and cost; each written between markers in the document that held that listing by hand, one
table per owner of its entries, the core one first and each capability's inside a region of that
capability, as a block of its own, so the prune of a capability drops its entries with its
region and what is left equals what the generator then writes; built on shared renderers for a
table, a folder tree and a frontmatter read, which the generator of a later contract reuses.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the lists match their sources

- **GIVEN** the repository
- **WHEN** `pnpm docs:generate --check` runs
- **THEN** every block of the three generators is current and it exits 0
- **Test:** `scripts/docs-generate.test.mjs` › "the skill, agent and gate step lists match their sources"

#### Scenario: a skill added with no regeneration

- **GIVEN** a skill folder the skills list does not hold
- **WHEN** `pnpm docs:generate --check` runs
- **THEN** it names the skills block as stale and exits 1
- **Test:** `scripts/docs-generate.test.mjs` › "a skill missing from the generated skills list is named stale"

#### Scenario: a list that holds the entries of two owners

- **GIVEN** skills of the core and of a capability
- **WHEN** the skills generator runs
- **THEN** it writes one block per owner, `skills/core` and `skills/<capability>`, each a table of that owner's skills
- **Test:** `scripts/docs-generate.test.mjs` › "the inventories write one block per owner of their entries"

#### Scenario: the renderers

- **GIVEN** a nested folder listing and a set of rows
- **WHEN** the tree and table renderers run
- **THEN** each returns the same Markdown text on every run, sorted, with no trailing spaces
- **Test:** `scripts/docs-generate.test.mjs` › "the tree and table renderers are deterministic"
