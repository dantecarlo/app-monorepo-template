# Delta: harness/doc-drift

> **Change:** `2026-12-04-deterministic-prune`

## MODIFIED Requirements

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

**Evidence:** written at apply time; today `scripts/doc-paths.detect.mjs:31-39`, `scripts/doc-paths.detect.mjs:41-67`, `scripts/doc-paths.detect.mjs:78-130`, `scripts/verify-doc-paths.mjs:50-83`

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

**Evidence:** written at apply time, when the code exists.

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
