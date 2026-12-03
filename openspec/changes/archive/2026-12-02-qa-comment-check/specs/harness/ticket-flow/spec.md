# Delta: harness/ticket-flow

> **Change:** `2026-12-02-qa-comment-check`

## ADDED Requirements

### Requirement: TICKET-38 — QA reads every comment of a pull request against its code

`qa-ticket` SHALL read, on every pull request it checks, each comment the diff adds or keeps in
a hunk it touches against the lines it describes (`docs/code-standards.md` §1.2), and fail the
check on one that disagrees with its code or only restates it, naming its file and line, what it
said and what the code does. The structural check SHALL hold `qa-ticket` § Step 3 to cite §1.2.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the checks step cites the comment rule

- **GIVEN** the template's `qa-ticket`
- **WHEN** `pnpm verify:skills` runs
- **THEN** it finds §1.2 cited in § Step 3 and exits 0
- **Test:** `scripts/verify-skills.test.mjs` › "the seven ticket skills of the repository pass"

#### Scenario: a checks step that drops the comment rule

- **GIVEN** a `qa-ticket` whose § Step 3 does not cite §1.2
- **WHEN** `pnpm verify:skills` runs
- **THEN** it names the missing mention and exits 1
- **Test:** `scripts/verify-skills.test.mjs` › "a qa-ticket whose checks step does not read the comments against their code is refused"

#### Scenario: a comment that disagrees with its code

- **GIVEN** a pull request whose diff keeps a comment that says what the code no longer does
- **WHEN** QA checks it
- **THEN** the ticket moves to Changes requested with that comment's file and line, what it
  said and what the code does
- **Test:** Not covered — a QA session's reading of a diff has no runner; the structural check
  holds only that the step asks for it.
