# harness/doc-drift — living spec

> **Governs:** `scripts/report-doc-drift.mjs`, `scripts/report-doc-drift.constant.mjs`, `scripts/doc-drift.detect.mjs`, `scripts/doc-drift.constant.mjs`, `scripts/verify-doc-paths.mjs`, `scripts/verify-doc-paths.constant.mjs`, `scripts/doc-paths.detect.mjs`, `scripts/doc-paths.constant.mjs`, `scripts/docs-generate.mjs`, `scripts/docs-generate.constant.mjs`, `scripts/docs-generators`
> **ID prefix:** `DOCDRIFT`
> **Derived from:** `docs/harness.md`, `openspec/README.md`
> **Verified against the code:** 2026-12-19 at `12960320`

## Purpose

The doc-drift harness keeps the prose of the repository in step with its code. A doc declares the
code it governs and the commit it was verified at, and a report lists the docs behind; a check
refuses a repository path a doc cites that is gone or a cited line out of range; the lists a
source can state are generated between markers instead of kept by hand; and the docs that remain
after a capability is pruned cite only what remains. The anchor reader and the drift measure are
shared with harness/ticket-flow (spec drift) and the generator registry with
harness/screen-templates (TMPL-07); the rule that a ticket reaches Ready for QA with its docs in
step is harness/ticket-flow (TICKET-39).

## Requirements
### Requirement: DOCDRIFT-01 — A doc in scope declares what it governs and when it was verified

A doc of the scope SHALL hold, in the blockquote under its title, the lines
`> **Governs:**` with at least one backticked repository path and
`> **Verified against the code:** <date> at \`<sha>\``, read by the one anchor reader the living
specs use. The scope is every Markdown file under `docs/` except docs/audits/, `docs/decisions/`
and `docs/maps/screen-map.template.md`; `AGENTS.md`, `README.md` and the `SKILL.md` files are
outside it. A `Governs` line a pruned capability removes sits in a region of the doc, with the
grammar of `docs/manifest.md` § Regions, and the reader reads every `Governs` line, regions
included.

**Evidence:** `scripts/doc-drift.constant.mjs:8-12`, `scripts/doc-drift.detect.mjs:18-27`, `scripts/report-doc-drift.mjs:76-82`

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

**Evidence:** `scripts/doc-drift.detect.mjs:30`, `scripts/report-doc-drift.mjs:122-165`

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

**Evidence:** `scripts/report-doc-drift.mjs:125-128`, `scripts/report-doc-drift.mjs:156-162`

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

**Evidence:** `scripts/report-doc-drift.mjs:88-115`, `scripts/report-doc-drift.mjs:131-140`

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

**Evidence:** `scripts/docs-generate.mjs:63-85`, `scripts/docs-generate.mjs:89-130`, `scripts/docs-generators/index.constant.mjs:8-14`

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

The registry SHALL hold, besides the screen-templates generator (TMPL-07) and the layers
generator (harness/architecture ARCH-07), three generators: the skills list, a table of each `.claude/skills/<name>/SKILL.md` with its name and the first sentence of its
description; the agents list, the same for each `.agents/agents/<name>.agent.md`; and the gate
steps list, a table of each step of `.agents/contracts/gates.json` with its id, stage, profile
and cost; each written between markers in the document that held that listing by hand, one
table per owner of its entries, the core one first and each capability's inside a region of that
capability, as a block of its own, so the prune of a capability drops its entries with its
region and what is left equals what the generator then writes; built on shared renderers for a
table, a folder tree and a frontmatter read, which the generator of a later contract reuses.

**Evidence:** `scripts/docs-generators/index.constant.mjs:8-14`, `scripts/docs-generators/inventories.mjs:88-127`, `scripts/docs-generators/inventories.mjs:131-165`, `scripts/docs-generators/inventories.mjs:167-207`, `scripts/docs-generators/render.mjs:31-43`, `scripts/docs-generators/render.mjs:92`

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

### Requirement: DOCDRIFT-07 — Every repository path a doc cites exists, and every cited line is in range

`pnpm verify:doc-paths` SHALL fail on a backticked repository path in `docs/**`, `AGENTS.md`,
`README.md`, a `SKILL.md` or a living spec under `openspec/specs/` that does not exist, and on a `path:line` or `path:a-b` whose line
the file does not have or whose range is reversed, naming the file, the line of the doc and the
citation. A token is a repository path when its first segment is an entry of the repository root
and it holds none of `<`, `*`, `{`, `$` or a space; in a `SKILL.md` it is also one when its
first segment is an entry of the skill's own folder, which is where Claude Code resolves a
skill's relative paths from, and a citation there resolves against the root first and then
against that folder. Text inside a fenced code block, the files of docs/audits/ and
`docs/decisions/` and the archived changes are not read. A path that exists only in a
checked-out or downstream project, such as a local `.env` file, the project layer of the ticket
flow or a file upstream removed from a vendored skill, is written without backticks, as a
neighbour spec is. A path that two prunes remove, an app's and a capability's inside it, is
cited in backticks like any other, in a passage whose region names both capabilities
(`region i18n+web-next`, docs/manifest.md § Regions).

**Evidence:** `scripts/doc-paths.detect.mjs:29-37`, `scripts/doc-paths.detect.mjs:39-65`, `scripts/doc-paths.detect.mjs:77-131`, `scripts/verify-doc-paths.mjs:46-79`

#### Scenario: a path that is gone

- **GIVEN** a doc that cites scripts/gone.mjs, a file the tree lacks
- **WHEN** the check runs
- **THEN** it names the doc, its line and the path, and exits 1
- **Test:** `scripts/verify-doc-paths.test.mjs` › "a cited path that does not exist is refused"

#### Scenario: a line past the end

- **GIVEN** a doc that cites scripts/a.mjs:900 of a file with ten lines
- **WHEN** the check runs
- **THEN** it names the citation and the file's line count
- **Test:** `scripts/verify-doc-paths.test.mjs` › "a cited line past the end of the file is refused"

#### Scenario: a reversed range

- **GIVEN** a doc that cites scripts/a.mjs:8-3
- **WHEN** the check runs
- **THEN** it reports the range
- **Test:** `scripts/verify-doc-paths.test.mjs` › "a cited range whose end precedes its start is refused"

#### Scenario: what is not a path

- **GIVEN** a doc whose backticks hold a placeholder path, a glob, an app-relative `src/` path and a fenced block of examples
- **WHEN** the check runs
- **THEN** it finds nothing
- **Test:** `scripts/verify-doc-paths.test.mjs` › "placeholders, globs, app-relative paths and fenced examples are not read"

#### Scenario: a skill's own relative path

- **GIVEN** a `SKILL.md` that cites a file of its own folder by its path from that folder
- **WHEN** the check runs
- **THEN** it finds nothing, and it still refuses the same citation in a doc outside the skill
- **Test:** `scripts/verify-doc-paths.test.mjs` › "a skill's own relative path resolves from its folder"

#### Scenario: a skill path that resolves nowhere

- **GIVEN** a `SKILL.md` that cites a path found neither at the root nor in its folder
- **WHEN** the check runs
- **THEN** it names the path as missing
- **Test:** `scripts/verify-doc-paths.test.mjs` › "a skill path that resolves from neither the root nor its folder is refused"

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

**Evidence:** `.agents/contracts/gates.json:231-244`, `.agents/contracts/gates.json:494-508`

#### Scenario: the registry of this repository

- **GIVEN** the four steps in the registry and their scripts in the root `package.json`
- **WHEN** the registry gate runs
- **THEN** it passes: every verify and test script is a step or listed outside
- **Test:** `scripts/validate.test.mjs` › "the registry of this repository passes its gate"

### Requirement: DOCDRIFT-09 — What a prune leaves passes every documentation check, for every selection `/init` offers

For each capability that `template.manifest.json` declares, pruned alone together with
`template-maintainer`, which `/init` always prunes (`docs/manifest.md` § `onAbsent` holes), and
for each preset, whose unchosen capabilities are pruned together with `template-maintainer`, the
files that remain, each read for that selection with the rule of the manifest engine
(MANIFEST-04), SHALL pass four checks: `verify:doc-paths` finds nothing; every kept living spec
under `openspec/specs/` has the format `verify:specs` reads, its `Governs`, `ID prefix` and
`Verified against the code` lines included; every kept doc in the scope of DOCDRIFT-01 keeps its
anchor; and every generator of the registry runs over what remains with no finding, no block
without markers and no markers without a block, so that `pnpm docs:generate` there leaves
`pnpm docs:generate:check` green, while the blocks of the inventory generators equal their
regeneration with no run. A passage that cites the files of a capability sits in a region whose condition
names that capability, a header line or sentence that holds the core's text and a capability's
citation is split so that only the citation sits in the region, a path that two prunes remove
sits in a region whose condition names both, and the inventory generators write each entry inside
the region of the capability that owns its source. A `path:line` citation of lines a region of
the cited file holds, or shifts past its end, sits in a region whose condition names that
region's owner. The check iterates the capabilities and presets the manifest declares and names
none, so a project runs it for those it still declares.

**Evidence:** `scripts/prune-boundary.docs.test.mjs:83-99`, `scripts/prune-boundary.docs.test.mjs:119-128`, `scripts/prune-boundary.docs.test.mjs:134-154`, `scripts/prune-boundary.docs.test.mjs:186-245`, `scripts/prune-boundary.docs.test.mjs:259-277`, `scripts/manifest-owners.mjs:228-235`, `scripts/docs-generators/inventories.mjs:114-127`, `scripts/docs-generate.mjs:89-130`

#### Scenario: every selection `/init` offers

- **GIVEN** each capability the manifest declares, pruned alone with `template-maintainer`, and
  each preset, its unchosen capabilities pruned with `template-maintainer`
- **WHEN** what remains is checked
- **THEN** no citation names a file the prune removed, every kept spec keeps a valid header, every
  kept doc keeps its anchor, every generator runs clean, and no inventory block differs from its
  regeneration
- **Test:** `scripts/prune-boundary.docs.test.mjs` › "every selection /init offers leaves docs that pass every documentation check"

#### Scenario: a header drawn inside a region

- **GIVEN** a living spec whose whole header sits in a region of a capability, and a doc whose
  anchor does
- **WHEN** that capability is pruned and what remains is checked
- **THEN** the spec is named for its missing `Governs`, `ID prefix` and `Verified against the code`
  lines, and the doc for its missing anchor
- **Test:** `scripts/prune-boundary.docs.test.mjs` › "a header or anchor that a prune removes is named"

#### Scenario: the catalog after an app's prune

- **GIVEN** the catalog of screen templates and the prune of `mobile-expo`
- **WHEN** the screen-templates generator runs for the apps that remain
- **THEN** it reports no finding and writes every block the catalog has markers for, with no
  column for the pruned app, which is what the executor's `pnpm docs:generate` writes
- **Test:** `scripts/prune-boundary.docs.test.mjs` › "the generators run clean over what an app's prune leaves"
