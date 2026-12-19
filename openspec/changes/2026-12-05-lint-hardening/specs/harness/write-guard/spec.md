# Delta: harness/write-guard

> **Change:** `2026-12-05-lint-hardening`

The hook's entry, `claude-hook.mjs`, becomes a thin starter that holds no module constant and
imports nothing at its top (Q9 of the proposal), so the constants of its body live in a constant
file like any module's. One behaviour changes: an error before the hook has read its payload, a
body or a file the body loads at its top that cannot load, is refused to every caller, since no
payload has yet said which one it is. Before, it asked the main session.

## MODIFIED Requirements

### Requirement: GUARD-03 — The guard never allows, and an error lets nothing through

The write guard SHALL print only an ask or a deny, never an allow. It SHALL turn an error into a
deny for a policed agent and an ask for anyone else, an engine that cannot load or throws among
them, and an error before its payload is read, a hook body that cannot load, into a deny for
everyone.

**Evidence:** written at apply time, when the code exists.

#### Scenario: every cell of the decision table

- **GIVEN** each actor and each kind of target of the decision table
- **WHEN** the guard decides
- **THEN** no verdict is an allow
- **Test:** `scripts/agent-harness/write-guard/decide.test.mjs` › "no cell of the table ever allows"

#### Scenario: an unreadable policy

- **GIVEN** a policy that cannot be read
- **WHEN** the main session and a read-only agent each write a file
- **THEN** the main session is asked and the read-only agent refused
- **Test:** `scripts/agent-harness/write-guard/decide.test.mjs` › "an unreadable policy asks the main session and refuses a read-only agent"

#### Scenario: an engine that cannot load

- **GIVEN** a checkout whose `decide.mjs` does not parse
- **WHEN** the main session and the `validator` each write a file
- **THEN** the main session is asked and the `validator` refused, each with a reason that names
  the one recovery
- **Test:** `scripts/agent-harness/write-guard/claude-hook.test.mjs` › "END TO END: an engine that fails to load asks the main session and refuses the validator"

#### Scenario: a hook body that cannot load

- **GIVEN** a checkout whose `hook.mjs`, or a file it loads at its top, throws when it loads
- **WHEN** the main session and the `validator` each write a file
- **THEN** both are refused, with a reason that names the error and the one recovery
- **Test:** `scripts/agent-harness/write-guard/claude-hook.test.mjs` › "END TO END: a hook whose scripts/agent-harness/write-guard/hook.mjs cannot load refuses every caller, naming the error and the recovery"
