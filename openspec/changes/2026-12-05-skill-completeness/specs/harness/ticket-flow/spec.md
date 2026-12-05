# Delta: harness/ticket-flow

> **Change:** `2026-12-05-skill-completeness`

## MODIFIED Requirements

### Requirement: TICKET-03 — Every ticket skill has the shape of a template skill

Each of the seven ticket skills SHALL have a `SKILL.md` with a `## CONTRACT` and an `## Output`
section. Its frontmatter `name` is held by `verify:skill-frontmatter` (SKILL-02) and its
description by `verify:skill-completeness` (SKILL-03 to SKILL-05), for every skill alike, so the
structural check does not judge them again.

**Evidence:** written at apply time, when the code exists.

#### Scenario: healthy skills

- **GIVEN** seven synthetic ticket skills with every section
- **WHEN** the structural check runs
- **THEN** it finds nothing
- **Test:** `scripts/verify-skills.test.mjs` › "healthy ticket skills pass"

#### Scenario: a Windows checkout

- **GIVEN** the same skills with CRLF line endings
- **WHEN** the structural check runs
- **THEN** it finds nothing
- **Test:** `scripts/verify-skills.test.mjs` › "a skill checked out with CRLF line endings passes"

#### Scenario: the name and the description are the general gates'

- **GIVEN** a `refine-ticket` whose frontmatter says `name: refine` and whose description has no
  `DO NOT USE:`
- **WHEN** the structural check runs
- **THEN** it finds nothing: those are `verify:skill-frontmatter`'s and
  `verify:skill-completeness`'s
- **Test:** `scripts/verify-skills.test.mjs` › "a ticket skill's name and description are left to the general skill gates"

#### Scenario: no CONTRACT

- **GIVEN** a `qa-ticket` with no `## CONTRACT` section
- **WHEN** the structural check runs
- **THEN** it reports one finding
- **Test:** `scripts/verify-skills.test.mjs` › "a ticket skill without its CONTRACT section is refused"

#### Scenario: a skill that is gone

- **GIVEN** a tree with no `dev-ticket` folder
- **WHEN** the structural check runs
- **THEN** it reports the missing `SKILL.md`, rather than judging six skills green
- **Test:** `scripts/verify-skills.test.mjs` › "a missing ticket skill is caught, not skipped"

#### Scenario: the check as a process, refusing

- **GIVEN** a scratch tree that lacks a ticket skill
- **WHEN** `node scripts/verify-skills.mjs --root <tree>` runs
- **THEN** it exits 1, naming the missing skill
- **Test:** `scripts/verify-skills.test.mjs` › "the check run over a tree that lacks a ticket skill exits 1 and names it"

#### Scenario: the check as a process, passing

- **GIVEN** the repository itself
- **WHEN** `node scripts/verify-skills.mjs` runs
- **THEN** it exits 0 with a line that states what it judged and what it does not cover
- **Test:** `scripts/verify-skills.test.mjs` › "the check exits 0 over the repository and states what it judged"
