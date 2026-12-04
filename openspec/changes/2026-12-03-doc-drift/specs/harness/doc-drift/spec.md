# Delta: harness/doc-drift

> **Change:** `2026-12-03-doc-drift`

A new living spec. At archive it is written from `openspec/templates/spec.md` with the ID prefix
`DOCDRIFT`, governing `scripts/report-doc-drift.mjs`, `scripts/doc-drift.detect.mjs`,
`scripts/verify-doc-paths.mjs`, `scripts/doc-paths.detect.mjs`, `scripts/docs-generate.mjs` and
`scripts/docs-generators`; its `Derived from` line names `docs/harness.md` and
`openspec/README.md`. The generator registry (DOCDRIFT-05) is the part of `scripts/docs-generate.mjs`
that harness/screen-templates states as TMPL-07, which this change modifies; the two specs
govern the one file.

## ADDED Requirements

### Requirement: DOCDRIFT-01 — A doc in scope declares what it governs and when it was verified

A doc of the scope SHALL hold, in the blockquote under its title, the lines
`> **Governs:**` with at least one backticked repository path and
`> **Verified against the code:** <date> at \`<sha>\``, read by the one anchor reader the living
specs use. The scope is every Markdown file under `docs/` except `docs/audits/`, `docs/decisions/`
and `docs/maps/screen-map.template.md`; `AGENTS.md`, `README.md` and the `SKILL.md` files are
outside it. A `Governs` line a pruned capability removes sits in a region of the doc, with the
grammar of `docs/manifest.md` § Regions, and the reader reads every `Governs` line, regions
included.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the anchor of a doc

- **GIVEN** a doc whose header holds two `Governs` lines and a `Verified against the code` line
- **WHEN** the anchor reader reads it
- **THEN** it returns the governed paths of both lines in order, and the commit
- **Test:** `scripts/report-doc-drift.test.mjs` › "the anchor of a doc reads every governed path and the verified commit"

#### Scenario: a doc with no anchor

- **GIVEN** a doc in scope whose header has no `Governs` line
- **WHEN** the report runs
- **THEN** it lists the doc as unmeasurable and exits 1
- **Test:** `scripts/report-doc-drift.test.mjs` › "a doc in scope with no anchor cannot be measured"

#### Scenario: a doc outside the scope

- **GIVEN** an audit, an ADR and the screen-map template with no anchor
- **WHEN** the report runs
- **THEN** it lists none of them
- **Test:** `scripts/report-doc-drift.test.mjs` › "audits, decisions and the screen map template are outside the scope"

### Requirement: DOCDRIFT-02 — A doc whose governed paths changed after its verified commit is listed as behind

`pnpm report:doc-drift` SHALL print a WARN line naming each doc with a file under its governed
paths that differs from its verified commit, committed, uncommitted or untracked, with a sample of
the changed files and the sync that clears it, and SHALL exit 1 when it prints any line.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a governed file changed

- **GIVEN** a doc verified at a commit, and a governed file changed since
- **WHEN** the report runs
- **THEN** it lists the doc as behind, naming the file, and exits 1
- **Test:** `scripts/report-doc-drift.test.mjs` › "a doc with a governed file changed since its commit is behind"

#### Scenario: nothing governed changed

- **GIVEN** a doc whose governed files match its verified commit
- **WHEN** the report runs
- **THEN** it lists nothing and exits 0
- **Test:** `scripts/report-doc-drift.test.mjs` › "a doc whose governed files match its commit is not reported"

#### Scenario: committed, uncommitted and untracked change

- **GIVEN** a scratch repository with one governed file committed, one edited and one untracked
  since the doc's commit
- **WHEN** the drift is measured
- **THEN** all three are listed
- **Test:** `scripts/report-doc-drift.test.mjs` › "measureDocDrift sees committed, uncommitted and untracked change through git"

#### Scenario: the report as a process

- **GIVEN** a tree with two docs behind
- **WHEN** `node scripts/report-doc-drift.mjs --root <tree>` runs
- **THEN** it prints one WARN per doc and exits 1, and exits 0 over a tree whose docs match
- **Test:** `scripts/report-doc-drift.test.mjs` › "the report lists each doc behind and exits 1"

### Requirement: DOCDRIFT-03 — A doc that cannot be measured is a finding, and a derived project is measured from its birth

`pnpm report:doc-drift` SHALL list, beside the docs behind, a doc verified at a commit the
repository does not hold and a doc that governs a path that does not exist, and in a project
made from the template SHALL measure each doc from the project's birth commit, or from its own
commit when that one descends from the birth, exactly as `pnpm report:spec-drift` measures a
spec.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an unknown commit

- **GIVEN** a doc verified at a commit the repository lacks
- **WHEN** the report runs
- **THEN** it lists the doc as unmeasurable
- **Test:** `scripts/report-doc-drift.test.mjs` › "a doc verified at a commit the repository lacks is reported"

#### Scenario: a governed path that is gone

- **GIVEN** a doc that governs a path absent from the tree
- **WHEN** the report runs
- **THEN** it lists the missing path beside any drift
- **Test:** `scripts/report-doc-drift.test.mjs` › "a governed path that does not exist is reported beside the drift"

#### Scenario: a project right after init

- **GIVEN** a project made from the template, with fresh history, that has not committed its init
- **WHEN** the report runs
- **THEN** it exits 0, and after its birth commit it fails a real drift
- **Test:** `scripts/report-doc-drift.test.mjs` › "a project with fresh history passes right after init, and fails a real drift after its birth commit"

### Requirement: DOCDRIFT-04 — The report can be narrowed to the docs a diff touches

`pnpm report:doc-drift --touched-by <ref>` SHALL list only the docs behind that have a changed
file under their governed paths among the files of the diff from `<ref>` to the working tree, and
SHALL exit 1 only when it lists one, so a ticket is judged on the docs its own diff reaches.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the diff touches a doc's governed path

- **GIVEN** a doc behind and a branch whose diff against `<ref>` changes a file it governs
- **WHEN** the report runs with `--touched-by <ref>`
- **THEN** it lists that doc and exits 1
- **Test:** `scripts/report-doc-drift.test.mjs` › "touched-by lists the docs behind that the diff reaches"

#### Scenario: a doc behind that the diff does not touch

- **GIVEN** a doc behind through a change already on `<ref>`, and a diff that touches none of its governed paths
- **WHEN** the report runs with `--touched-by <ref>`
- **THEN** it lists nothing and exits 0
- **Test:** `scripts/report-doc-drift.test.mjs` › "touched-by leaves out a doc behind that the diff does not reach"

### Requirement: DOCDRIFT-05 — A generator names every document it writes into

`pnpm docs:generate` SHALL run every generator of the registry, each naming the documents it
writes into and returning its blocks keyed `<generator id>/<name>`, and SHALL write each block
between the `generated` markers of whichever of the generator's documents holds them, leaving the
text around them as it is. It SHALL fail on a generator's finding, a block that none of the
generator's documents has markers for, and markers under the generator's id that no block fills;
`pnpm docs:generate --check` SHALL also fail on a block whose text differs from what the
generator writes. A document that does not exist, because a pruned capability removed it, is
skipped, with its blocks.

**Evidence:** written at apply time, when the code exists.

#### Scenario: one generator, two documents

- **GIVEN** a generator naming two documents, and a block of each
- **WHEN** the generators run
- **THEN** each block is written in its own document and nothing else changes
- **Test:** `scripts/docs-generate.test.mjs` › "one generator writes blocks into each of its documents"

#### Scenario: a block no document marks

- **GIVEN** a generator whose block has markers in none of its documents
- **WHEN** the generators run
- **THEN** the run names the block and fails
- **Test:** `scripts/docs-generate.test.mjs` › "a block that none of the generator's documents marks is named"

#### Scenario: a document a prune removed

- **GIVEN** a generator naming a document absent from the tree
- **WHEN** the generators run in check mode
- **THEN** nothing is reported for that document
- **Test:** `scripts/docs-generate.test.mjs` › "a generator's document that is not in the tree is skipped"

### Requirement: DOCDRIFT-06 — The skill, agent and gate step lists of the docs are generated

The registry SHALL hold three generators besides the screen-templates one: the skills list, a
table of each `.claude/skills/<name>/SKILL.md` with its name and the first sentence of its
description; the agents list, the same for each `.agents/agents/<name>.agent.md`; and the gate
steps list, a table of each step of `.agents/contracts/gates.json` with its id, stage, profile
and cost; each written between markers in the document that held that listing by hand, and
built on shared renderers for a table, a folder tree and a frontmatter read, which the generator
of a later contract reuses.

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

#### Scenario: the renderers

- **GIVEN** a nested folder listing and a set of rows
- **WHEN** the tree and table renderers run
- **THEN** each returns the same Markdown text on every run, sorted, with no trailing spaces
- **Test:** `scripts/docs-generate.test.mjs` › "the tree and table renderers are deterministic"

### Requirement: DOCDRIFT-07 — Every repository path a doc cites exists, and every cited line is in range

`pnpm verify:doc-paths` SHALL fail on a backticked repository path in `docs/**`, `AGENTS.md`,
`README.md`, a `SKILL.md` or a living spec under `openspec/specs/` that does not exist, and on a `path:line` or `path:a-b` whose line
the file does not have or whose range is reversed, naming the file, the line of the doc and the
citation. A token is a repository path when its first segment is an entry of the repository root
and it holds none of `<`, `*`, `{`, `$` or a space; text inside a fenced code block, the
files of `docs/audits/` and `docs/decisions/`, the archived changes and the `SKILL.md` of a
vendored skill, one `.claude/skills-lock.json` lists, are not read. A path that exists only in a
checked-out or downstream project, such as a local `.env` file or the project layer of the ticket
flow, is written without backticks, as a neighbour spec is.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a path that is gone

- **GIVEN** a doc that cites `scripts/gone.mjs`, a file the tree lacks
- **WHEN** the check runs
- **THEN** it names the doc, its line and the path, and exits 1
- **Test:** `scripts/verify-doc-paths.test.mjs` › "a cited path that does not exist is refused"

#### Scenario: a line past the end

- **GIVEN** a doc that cites `scripts/a.mjs:900` of a file with ten lines
- **WHEN** the check runs
- **THEN** it names the citation and the file's line count
- **Test:** `scripts/verify-doc-paths.test.mjs` › "a cited line past the end of the file is refused"

#### Scenario: a reversed range

- **GIVEN** a doc that cites `scripts/a.mjs:8-3`
- **WHEN** the check runs
- **THEN** it reports the range
- **Test:** `scripts/verify-doc-paths.test.mjs` › "a cited range whose end precedes its start is refused"

#### Scenario: what is not a path

- **GIVEN** a doc whose backticks hold a placeholder path, a glob, an app-relative `src/` path and a fenced block of examples
- **WHEN** the check runs
- **THEN** it finds nothing
- **Test:** `scripts/verify-doc-paths.test.mjs` › "placeholders, globs, app-relative paths and fenced examples are not read"

#### Scenario: a vendored skill

- **GIVEN** a skill the lock lists, whose `SKILL.md` cites a path the tree lacks
- **WHEN** the check runs
- **THEN** it finds nothing for that file and still reads the other skills
- **Test:** `scripts/verify-doc-paths.test.mjs` › "a vendored skill is not read"

#### Scenario: the files outside the check

- **GIVEN** an audit, an ADR and an archived change that cite a path the tree lacks
- **WHEN** the check runs
- **THEN** it finds nothing
- **Test:** `scripts/verify-doc-paths.test.mjs` › "audits, ADRs and archived changes are not read"

#### Scenario: a living spec's evidence

- **GIVEN** a living spec whose evidence cites a path the tree lacks
- **WHEN** the check runs
- **THEN** it names the spec, its line and the path, and exits 1
- **Test:** `scripts/verify-doc-paths.test.mjs` › "a living spec's evidence is read like a doc"

#### Scenario: the repository's own docs

- **GIVEN** the repository
- **WHEN** `node scripts/verify-doc-paths.mjs` runs
- **THEN** it exits 0 with a line that states what it read and what it does not cover
- **Test:** `scripts/verify-doc-paths.test.mjs` › "the check exits 0 over the repository and states what it read"

### Requirement: DOCDRIFT-08 — The checks of this unit are steps of the gate

`pnpm validate` SHALL run `verify:doc-paths:test`, `verify:doc-paths`, `report:doc-drift:test`
and `report:doc-drift` as steps of `.agents/contracts/gates.json`, the path check owned by the
`core` capability and the report by `sdd`, whose scripts it imports, so a doc behind its code, a cited path that is gone and a stale generated block each
stop the gate.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the registry of this repository

- **GIVEN** the four steps in the registry and their scripts in the root `package.json`
- **WHEN** the registry gate runs
- **THEN** it passes: every verify and test script is a step or listed outside
- **Test:** `scripts/validate.test.mjs` › "the registry of this repository passes its gate"
