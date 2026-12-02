# Verify report: token-efficiency

> **Verified:** 2026-12-02 at `a05314a7`

## Scenarios

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| TICKET-37 | a ticket-flow with no message-cost rule | `scripts/verify-skills.test.mjs` › "a ticket-flow whose rules drop the message-cost rule is refused" | green |
| TICKET-37 | a ticket-flow whose roles name no model selection | `scripts/verify-skills.test.mjs` › "a ticket-flow whose roles name no model selection is refused" | green |

## Gate

- `pnpm validate`: exit 0, 2026-12-02.

## Not verified

- Whether sessions follow rule 8: it is a procedure sessions follow, and no runner drives one.
