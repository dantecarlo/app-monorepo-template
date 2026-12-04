# Delta: harness/screen-templates

> **Change:** `2026-12-03-doc-drift`

## MODIFIED Requirements

### Requirement: TMPL-07 — Generated documentation is written between markers and checked

`pnpm docs:generate` SHALL run every generator registered in `scripts/docs-generators/` and
write its output between its `generated` markers in the documents it names, leaving the text
around them as it is; a block whose source and markers a pruned capability removed, or whose
document the prune removed, is not reported. Both modes SHALL fail on a generator's finding, a
block with no markers and markers no block fills, and `pnpm docs:generate --check` SHALL also
fail, as a step of the gate, naming every stale block. How a generator names several documents,
and the generators that list the skills, the agents and the gate steps, are DOCDRIFT-05 and
DOCDRIFT-06 (harness/doc-drift).

**Evidence:** `scripts/docs-generate.mjs:45-109`, `scripts/docs-generate.mjs:111-125`, `scripts/docs-generators/index.mjs:10-12`, `.agents/contracts/gates.json:413-418`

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
