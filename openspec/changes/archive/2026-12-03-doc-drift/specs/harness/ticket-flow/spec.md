# Delta: harness/ticket-flow

> **Change:** `2026-12-03-doc-drift`

## ADDED Requirements

### Requirement: TICKET-39 — A ticket reaches Ready for QA with the docs its diff touches in step

`dev-ticket` SHALL run `pnpm report:doc-drift --touched-by origin/<base>` before it moves a
ticket to Ready for QA, `<base>` being the branch the ticket's branch was cut from, and SHALL
neither move the ticket nor message the architect while the report lists a doc: it syncs each
listed doc in the same branch, test first where the doc holds a generated block, and runs the
validation gate again. The structural check SHALL hold `dev-ticket` § Step 7 to name
`report:doc-drift`.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the skills of the repository

- **GIVEN** the repository's seven ticket skills
- **WHEN** `pnpm verify:skills:test` runs
- **THEN** the structural check finds nothing: § Step 7 of `dev-ticket` names the report
- **Test:** `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass"

#### Scenario: a Ready for QA step that never runs the report

- **GIVEN** a `dev-ticket` whose § Step 7 does not name `report:doc-drift`
- **WHEN** the structural check runs
- **THEN** it reports one finding, naming the skill and the step
- **Test:** `scripts/verify-skills.test.mjs` › "a dev-ticket whose Ready for QA step does not run report:doc-drift is refused"

#### Scenario: a doc the diff reaches is behind

- **GIVEN** a ticket whose diff changes a file a doc governs, the doc not synced
- **WHEN** the dev session reaches Step 7
- **THEN** it syncs the doc and runs the report again before moving the ticket
- **Test:** Not covered — the rule is a procedure a dev session follows; no runner drives a
  session, and the report's own cases are DOCDRIFT-04

## MODIFIED Requirements

### Requirement: TICKET-11 — Ready to merge means green, conflict-free, current and in step with its docs, and QA stops there

`qa-ticket` SHALL move a ticket to Ready to merge only when its pull request's CI is green, it has
no conflict with its base branch (the default branch, or the production branch the layer names for
a hotfix), its branch contains that base's current tip, brought current and re-checked by QA, and
`pnpm report:doc-drift --touched-by origin/<base>` lists no doc on that current branch, with its
evidence on the pull request; a listed doc sends the ticket to Changes requested, naming the doc
and the changed files. That is QA's one bring-current of the pull request: every
later one is the architect's (TICKET-33). QA SHALL stop there: it SHALL neither ask the owner nor
merge, SHALL message the architect `<id> ready to merge, PR #<n>`, or
`<id> ready to merge, hotfix` for a hotfix (TICKET-24), and SHALL make no move from Ready to
merge. The architect merges it (TICKET-25). The structural check SHALL hold `qa-ticket` § Step 6
to name `ready to merge, PR #`, `qa-ticket` § Step 5 to name `report:doc-drift`, and `qa-ticket`
to hold no `Ready to merge → Done` and no `Ready to merge → Changes requested`.

**Evidence:** `.claude/skills/qa-ticket/SKILL.md:66`, `.claude/skills/qa-ticket/SKILL.md:85`,
`.claude/skills/qa-ticket/SKILL.md:89`, `.claude/skills/qa-ticket/SKILL.md:96`,
`.claude/skills/qa-ticket/SKILL.md:134`, `.claude/skills/ticket-flow/SKILL.md:97`,
`.claude/skills/ticket-flow/SKILL.md:351`, `scripts/verify-skills.mjs:220`,
`scripts/verify-skills.mjs:225`, `scripts/verify-skills.mjs:283`, `scripts/verify-skills.mjs:472`,
`scripts/verify-skills.mjs:491`

#### Scenario: the skills of the repository

- **GIVEN** the repository's seven ticket skills
- **WHEN** `pnpm verify:skills:test` runs
- **THEN** the structural check finds nothing: QA hands a ticket to the architect and moves none
  from Ready to merge
- **Test:** `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass"

#### Scenario: QA's hand-off sends no message

- **GIVEN** a `qa-ticket` whose Step 6 never names `ready to merge, PR #`
- **WHEN** the structural check runs
- **THEN** it reports one finding
- **Test:** `scripts/verify-skills.test.mjs` › "a qa-ticket whose hand-off step names no ready to merge message is refused"

#### Scenario: QA's hand-off step is gone

- **GIVEN** a `qa-ticket` with no Step 6
- **WHEN** the structural check runs
- **THEN** it reports the missing section, rather than judging what it would name
- **Test:** `scripts/verify-skills.test.mjs` › "a qa-ticket without its hand-off step is refused"

#### Scenario: QA moves a ticket to Done

- **GIVEN** a `qa-ticket` that holds the move `Ready to merge → Done`
- **WHEN** the structural check runs
- **THEN** it reports one finding, naming the file and the move
- **Test:** `scripts/verify-skills.test.mjs` › "a qa-ticket that moves a ticket to Done is refused"

#### Scenario: QA moves a ticket back from Ready to merge

- **GIVEN** a `qa-ticket` that holds the move `Ready to merge → Changes requested`
- **WHEN** the structural check runs
- **THEN** it reports one finding
- **Test:** `scripts/verify-skills.test.mjs` › "a qa-ticket that moves a ticket back from Ready to merge is refused"

#### Scenario: a decide step that never runs the report

- **GIVEN** a `qa-ticket` whose § Step 5 does not name `report:doc-drift`
- **WHEN** the structural check runs
- **THEN** it reports one finding, naming the skill and the step
- **Test:** `scripts/verify-skills.test.mjs` › "a qa-ticket whose decide step does not run report:doc-drift is refused"

#### Scenario: a green branch behind its base

- **GIVEN** a ticket whose checks passed on a branch the default branch has moved past
- **WHEN** QA would hand it to the architect
- **THEN** QA brings the branch current, re-runs the checks, and messages the architect
  `<id> ready to merge, PR #<n>` only once they pass
- **Test:** Not covered — the rule is a procedure a QA session follows; no runner drives a
  session

#### Scenario: a green branch with a doc behind

- **GIVEN** a ticket whose checks passed and whose diff changes a file a doc governs, the doc
  not synced
- **WHEN** QA reaches Step 5
- **THEN** the ticket moves to Changes requested with the doc and the changed files
- **Test:** Not covered — the rule is a procedure a QA session follows; no runner drives a
  session, and the report's own cases are DOCDRIFT-04
