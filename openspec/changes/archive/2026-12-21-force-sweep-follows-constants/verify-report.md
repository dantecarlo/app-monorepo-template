# Verify report: the force sweep follows constants

> **Verified:** 2026-12-21 at `1b691ade`

## Scenarios

Every row is of LINT-11, in `scripts/verify-no-force.test.mjs`, run on this head: 86 of 86 pass.

| Scenario | Test | Result |
| -------- | ---- | ------ |
| a CI step, a package script and a shell script | "a workflow, a package script and a shell script are read" | green |
| a doc fence | "a doc fence is read like a command, and one it cannot read fails closed" | green |
| code | "a force or skip in code is refused" | green |
| every spelling | "a command is read however it is written: ${why}", "a skipped test is refused however it is spelled: ${spelling}", "a test switched off by its options is refused: ${why}" | green |
| a force kept in a constant | "a force kept in a constant is refused: ${why}", 20 cases; the sweep before this change failed all 20 | green |
| a constant that forces nothing | "a constant with no force, one no command takes and a parameter of the same name pass", "constants that name each other end the search, and the rest of the file is read" | green |
| a JSON file | "a JSON file that does not parse fails closed", "a JSON config with comments is read" | green |
| the registered exceptions | "the registered exceptions pass only where AGENTS.md registers them", "a registered exception passes at its call, wherever its constant is kept" | green |
| where a finding is | "a finding names its file and the line the force is on" | green |
| the SDD config | "the SDD config is read: every command an agent runs from it" | green |
| a file of a kind nobody classified | "a file of a kind nobody classified is named, with how to classify it" and its three neighbours | green |
| the kinds | "every tracked file of this repository is read or listed as not read", "no kind of the sweep takes every file", "a kind listed as not read passes, with or without a file of it in the tree" | green |
| nothing to read | "a git that fails is no clean sweep" and its neighbours | green |
| this repository | "the sweep finds nothing in this repository", "the sweep of a git hook reads this repository, not the one GIT_DIR names" | green |

## Beside the scenarios

- `verify:no-force` over the 2,642 tracked files: exit 0. Before the archify rename it named one
  call, `.claude/skills/archify/bin/visual-check.mjs:214`.
- `verify:security:test`, whose reader changed: 87 of 87. `archify-vendor:test`: 6 of 6.
  `docs:diagrams:check`: exit 0.

## Gate

- `pnpm validate`: not run here, since the machine was shared; CI runs it on the pull request.

## Not verified

- What `notCovered` of the gate lists: a value only the run knows, a process started through another
  name or by a function of ours that takes the command, and a member of an enum.
