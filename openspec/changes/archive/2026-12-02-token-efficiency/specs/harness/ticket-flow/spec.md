# Delta: harness/ticket-flow

> **Change:** `2026-12-02-token-efficiency`

## ADDED Requirements

### Requirement: TICKET-37 — A session messages only on a state change, and a dev, QA or CI/CD session lives one ticket or release

`ticket-flow` SHALL hold, as rule 8 of § Rules every role follows, that every message costs a full re-read: a session sends only the lines of § Messages, once per state change, and no acknowledgement, thanks, "going idle" or "are you done?" message; a dev, QA or CI/CD session works one ticket or release and is archived when it closes; and the project layer names each role's model and effort. § Roles SHALL point at `docs/model-selection.md` for the model, effort and lifetime of each role, and `process-intake` SHALL ask them and record them in the process layer.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a ticket-flow with no message-cost rule

- **GIVEN** a `ticket-flow` skill whose § Rules every role follows lacks the message-cost rule
- **WHEN** `pnpm verify:skills` runs
- **THEN** it reports one finding
- **Test:** `scripts/verify-skills.test.mjs` › "a ticket-flow whose rules drop the message-cost rule is refused"

#### Scenario: a ticket-flow whose roles name no model selection

- **GIVEN** a `ticket-flow` skill whose § Roles does not name `docs/model-selection.md`
- **WHEN** `pnpm verify:skills` runs
- **THEN** it reports one finding
- **Test:** `scripts/verify-skills.test.mjs` › "a ticket-flow whose roles name no model selection is refused"
