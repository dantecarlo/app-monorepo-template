# Delta: harness/skills

> **Change:** `2026-12-05-skill-completeness`

A new living spec. At archive it is written from `openspec/templates/spec.md` with the ID prefix
`SKILL`, governing `scripts/verify-skill-completeness.mjs`, `scripts/verify-skill-frontmatter.mjs`,
`scripts/prune-boundary.skills.test.mjs`, `.claude/skills/new-skill` and
`.claude/skills/improve-skill`; its `Derived from` line names `docs/INIT_AND_HARNESS_PLAN.md`
(decision 29) and `docs/harness.md`. The skills themselves are governed by the specs of their
units where they have one (harness/ticket-flow, harness/analytics); this spec states the bar
every skill meets and the checks that hold it.

## ADDED Requirements

### Requirement: SKILL-01 — Every skill folder holds a SKILL.md

`verify:skill-completeness` SHALL report every folder under `.claude/skills/` that holds no
`SKILL.md`, naming the folder, rather than judging the skills it found.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a healthy skill

- **GIVEN** a skill whose description, evals and Output section meet the bar
- **WHEN** the gate's `run` judges it
- **THEN** it finds nothing
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a healthy skill passes"

#### Scenario: a folder with no SKILL.md

- **GIVEN** a folder under `.claude/skills/` holding only `evals/evals.json`
- **WHEN** the gate's `run` judges the tree
- **THEN** it reports one finding naming the folder
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a skill folder with no SKILL.md is refused"

### Requirement: SKILL-02 — A skill's frontmatter parses and names its folder

`verify:skill-frontmatter` SHALL report a `SKILL.md` with no frontmatter between `---` fences, a
frontmatter its reader cannot parse (a line that is no key, a repeated key, a plain value holding
`: `, a tab in the indent) with the line, and a `name` that is not the skill's folder. It SHALL
judge no description rule, every skill alike, and read no skills lock.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a name that is not its folder

- **GIVEN** a skill in the folder `lint-copy` whose frontmatter says `name: lint`
- **WHEN** the frontmatter gate runs
- **THEN** it reports one finding naming the folder and the name
- **Test:** `scripts/verify-skill-frontmatter.test.mjs` › "a skill whose name is not its folder is refused"

#### Scenario: a frontmatter that does not parse

- **GIVEN** a description written as a plain value holding a colon and a space
- **WHEN** the frontmatter gate runs
- **THEN** it reports one finding naming the line
- **Test:** `scripts/verify-skill-frontmatter.test.mjs` › "a plain description holding a colon and a space does not parse"

#### Scenario: a description past any limit is not this gate's

- **GIVEN** a skill whose frontmatter parses and names its folder, with a description of 2,000
  characters and no triggers
- **WHEN** the frontmatter gate runs
- **THEN** it finds nothing: the description is `verify:skill-completeness`'s
- **Test:** `scripts/verify-skill-frontmatter.test.mjs` › "a description is judged by the completeness gate, not here"

### Requirement: SKILL-03 — The description fits 500 characters

`verify:skill-completeness` SHALL report a skill with no description, a description that is a
mapping or a list, and a description longer than 500 characters once parsed, the line break a
folded `>` block keeps counted, naming the length it found.

**Evidence:** written at apply time, when the code exists.

#### Scenario: exactly at the limit

- **GIVEN** a healthy skill whose description is 500 characters once parsed
- **WHEN** the gate's `run` judges it
- **THEN** it finds nothing
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a description of exactly 500 characters passes"

#### Scenario: one past the limit

- **GIVEN** the same skill with a description of 501 characters
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding naming 501 and the limit
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a description of 501 characters is refused"

#### Scenario: no description

- **GIVEN** a skill whose frontmatter has no `description`
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a skill with no description is refused"

### Requirement: SKILL-04 — The description leads with the user's words, then says what the skill does

A skill's description SHALL open with `USE WHEN:` followed by a double-quoted phrase, and SHALL
hold, after the clause that ends at the first full stop followed by a space, a sentence the docs
generator's `summaryOf` (`scripts/docs-generators/inventories.mjs`) reads as what the skill does.
`verify:skill-completeness` SHALL report a description that opens otherwise, and one whose
summary is empty.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a description that opens with what the skill does

- **GIVEN** a description that starts `Generates a component. USE WHEN: "new component".`
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding: the description does not lead with the user's words
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a description that does not open with USE WHEN and a quoted phrase is refused"

#### Scenario: a description that says only when

- **GIVEN** a description `USE WHEN: "lint the copy". DO NOT USE: new copy (use \`copy-write\`).`
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding: no sentence says what the skill does
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a description with no sentence after its USE WHEN clause is refused"

### Requirement: SKILL-05 — The description names an installed DO NOT USE sibling

A skill's description SHALL hold `DO NOT USE:` and, after it, at least one backticked name of a
skill under `.claude/skills/` other than its own; every backticked word after `DO NOT USE:` that
has the shape of a skill name (lowercase words joined by hyphens) SHALL be such a skill.
`verify:skill-completeness` SHALL report a description with no `DO NOT USE:`, one that names no
installed sibling, and each name there that is not installed, naming it.

**Evidence:** written at apply time, when the code exists.

#### Scenario: no DO NOT USE

- **GIVEN** a description with `USE WHEN:` and a summary and no `DO NOT USE:`
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a description with no DO NOT USE is refused"

#### Scenario: a DO NOT USE that names no sibling

- **GIVEN** a description whose DO NOT USE clause names no skill in backticks, or only the skill
  itself
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding: no installed sibling is named
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a DO NOT USE that names no installed sibling is refused"

#### Scenario: a sibling that is not installed

- **GIVEN** a description whose DO NOT USE clause names `copy-write`, and no `copy-write` folder
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding naming `copy-write`
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a DO NOT USE that names a skill that is not installed is refused"

### Requirement: SKILL-06 — Every skill has evals of at least three whole cases

Every skill SHALL hold `evals/evals.json`, a JSON object whose `skill_name` is the skill's folder
and whose `evals` is a list of at least three cases; each case SHALL have an integer `id` no other
case of the file has, a non-blank `prompt`, a non-blank `expected_output` and an `assertions` list
of at least one non-blank string. `verify:skill-completeness` SHALL report a missing file, a file
that does not parse, and each of those rules a file breaks, naming the case.

**Evidence:** written at apply time, when the code exists.

#### Scenario: no evals

- **GIVEN** a healthy skill with its `evals/` folder removed
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding naming `evals/evals.json`
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a skill with no evals/evals.json is refused"

#### Scenario: evals that do not parse

- **GIVEN** an `evals/evals.json` holding a trailing comma
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding naming the file
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "evals that do not parse are refused"

#### Scenario: evals of another skill

- **GIVEN** evals whose `skill_name` is `lint`, in the folder `lint-copy`
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding naming both
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "evals whose skill_name is not the folder are refused"

#### Scenario: two cases

- **GIVEN** evals with two whole cases
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding naming two and the three required
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "evals with fewer than three cases are refused"

#### Scenario: a case missing a part

- **GIVEN** evals whose second case has a blank `expected_output` and an empty `assertions`
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding per missing part, each naming the case
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a case missing its prompt, expected output or assertions is refused"

#### Scenario: a repeated id

- **GIVEN** evals whose first and third cases both have `id` 1
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding naming the id
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "two cases with one id are refused"

### Requirement: SKILL-07 — Every skill has a template its evals assert

Every skill SHALL have a template, a file under its `templates/` folder or an Output section in
its `SKILL.md`, a level-two heading outside a code fence whose first word is `Output` (`## Output`,
`## Output Format`), and at least one assertion of its evals SHALL name it: the path
`templates/<file>` of one of its template files, or the words `Output section` for its Output
heading. `verify:skill-completeness` SHALL report a skill with no template, and a skill whose
assertions name none.

**Evidence:** written at apply time, when the code exists.

#### Scenario: no template

- **GIVEN** a healthy skill with its `## Output` section removed and no `templates/` folder
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding: the skill has no template
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a skill with neither a templates/ file nor an Output section is refused"

#### Scenario: a template no assertion names

- **GIVEN** a skill with an Output section whose assertions never say `Output section`
- **WHEN** the gate's `run` judges it
- **THEN** it reports one finding: its evals do not assert its template
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "evals that never name the template are refused"

#### Scenario: a templates file

- **GIVEN** a skill with no Output section, a file `templates/report.md`, and an assertion that
  names `templates/report.md`
- **WHEN** the gate's `run` judges it
- **THEN** it finds nothing
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a template under templates/ that an assertion names passes"

### Requirement: SKILL-08 — A vendored skill is held to the same bar, its completion recorded in the lock

`verify:skill-completeness` SHALL judge a skill `.claude/skills-lock.json` lists exactly as any
other. A vendored skill's completion SHALL be recorded in its lock entry: a change to its
`SKILL.md` as an adaptation, with `computedHash`, `localHash` and its `fileHashes` entry set to
the new file, and a file upstream does not have, such as its evals, as a local addition.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a vendored skill that misses the bar

- **GIVEN** a skill the lock lists, with a 700-character description and no evals
- **WHEN** the gate's `run` judges it
- **THEN** it reports the length and the missing evals, as for a first-party skill
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "a vendored skill is held to the same bar"

#### Scenario: the lock records the adapted SKILL.md

- **GIVEN** `archify`'s `SKILL.md` with its rewritten description
- **WHEN** the vendor check hashes every file the lock lists
- **THEN** each matches its recorded sha256
- **Test:** `scripts/archify-vendor.test.mjs` › "every file the lock hashes matches its recorded sha256"

### Requirement: SKILL-09 — What a prune leaves is complete, for every selection `/init` offers

After the prune of each capability `template.manifest.json` declares, alone and with
`template-maintainer`, and of each preset's unchosen capabilities together, every skill that
remains SHALL pass `verify:skill-completeness`'s `run`, each file read for the selection with the
rule of the manifest engine: in particular, no remaining skill names after `DO NOT USE:` a skill
the prune removed.

**Evidence:** written at apply time, when the code exists.

#### Scenario: every selection

- **GIVEN** this repository and each selection of capabilities `/init` offers
- **WHEN** the skills that remain are judged
- **THEN** none has a finding
- **Test:** `scripts/prune-boundary.skills.test.mjs` › "every skill a prune leaves is complete"

#### Scenario: a core skill that names a capability's skill

- **GIVEN** a synthetic core skill whose DO NOT USE names a skill the `diagrams` capability owns
- **WHEN** `diagrams` is pruned and the skills that remain are judged
- **THEN** the core skill is reported, naming the pruned sibling
- **Test:** `scripts/prune-boundary.skills.test.mjs` › "a core skill that names a pruned sibling is caught"

### Requirement: SKILL-10 — The authoring skills write and audit the bar

`.claude/skills/new-skill/SKILL.md` SHALL have its author write, for a new skill, a description
within SKILL-03 to SKILL-05, an `evals/evals.json` within SKILL-06 and a template within SKILL-07,
and run `pnpm verify:skill-completeness`; `.claude/skills/improve-skill/SKILL.md` SHALL audit an
existing skill against the same parts.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a skill written by new-skill

- **GIVEN** a skill authored by following `new-skill`
- **WHEN** `verify:skill-completeness` runs
- **THEN** it passes
- **Test:** Not covered — no gate reads whether an agent follows a skill's steps; the gate refuses the skill those steps produce when it misses the bar, and review reads the steps

### Requirement: SKILL-11 — The checks of this unit are steps of the gate

`pnpm validate` SHALL run `verify:skill-frontmatter:test`, `verify:skill-frontmatter`,
`verify:skill-completeness:test` and `verify:skill-completeness` as steps of
`.agents/contracts/gates.json`, owned by the `core` capability, each gate blinded by its exported
cases, so a skill that misses the bar stops the gate.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the registry of this repository

- **GIVEN** the four steps in the registry and their scripts in the root `package.json`
- **WHEN** the registry gate runs
- **THEN** it passes: every verify and test script is a step or listed outside
- **Test:** `scripts/validate.test.mjs` › "the registry of this repository passes its gate"

#### Scenario: the gate over this repository

- **GIVEN** the repository itself
- **WHEN** `node scripts/verify-skill-completeness.mjs` runs
- **THEN** it exits 0 with a line that states how many skills it judged and what it does not cover
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "the gate exits 0 over the repository and states what it judged"

#### Scenario: the gate as a process, refusing

- **GIVEN** a scratch tree whose one skill has no evals
- **WHEN** `node scripts/verify-skill-completeness.mjs --root <tree>` runs
- **THEN** it exits 1, naming the skill
- **Test:** `scripts/verify-skill-completeness.test.mjs` › "the gate run over a tree with an incomplete skill exits 1 and names it"
