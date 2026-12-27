# Verify report: guard-runtime-adapters

> **Verified:** 2026-12-27 at `b079dc37`

## Scenarios

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| GUARD-14 | a rule file in a patch | `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: the main session patching AGENTS.md is refused, because Codex cannot ask" | green |
| GUARD-14 | the same patch in the shell | `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: a patch the main session feeds apply_patch in the shell is read as the tool reads it" | green |
| GUARD-14 | the same patch in the shell | `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a patch program writes each file its patch names, from a here-doc or an argument, read in the folder it runs in" | green |
| GUARD-14 | a patch the command does not show whole | `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a patch that may name a file its source does not show is asked about, whatever else it names" | green |
| GUARD-14 | a patch the command does not show whole | `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a patch in a word the shell expands is asked about, since the guard follows its assignments in source order" | green |
| GUARD-14 | a patch the command does not show whole | `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "every here-doc and here-string of a patch program is read" | green |
| GUARD-14 | a patch the command does not show whole | `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a patch the source shows whole is judged by its files alone, and a call with no patch writes none" | green |
| GUARD-14 | a PowerShell command on Windows | `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "on Windows a PowerShell write of a rule file is refused, though Bash would read another path" | green |
| GUARD-14 | a PowerShell command on Windows | `scripts/agent-harness/write-guard/runtime-calls.test.mjs` › "on Windows a shell call of either runtime is read as Bash and as PowerShell, since neither names its shell" | green |
| GUARD-14 | a patch made to take longer than the hook may | `scripts/agent-harness/write-guard/patch-paths.test.mjs` › "a long run of spaces inside a line is read long before the hook times out" | green |
| GUARD-14 | a patch made to take longer than the hook may | `scripts/agent-harness/write-guard/engine.test.mjs` › "the calls share one deadline: past it the rest are asked about, never waved through" | green |
| GUARD-14 | every header of a patch | `scripts/agent-harness/write-guard/patch-paths.test.mjs` › "every header names a file: add, delete, update and the target of a move" | green |
| GUARD-14 | every header of a patch | `scripts/agent-harness/write-guard/patch-paths.test.mjs` › "a header after a character Rust trims and JavaScript keeps still counts" | green |
| GUARD-14 | every header of a patch | `scripts/agent-harness/write-guard/patch-paths.test.mjs` › "a path holds whatever its line holds, a line separator or a lone CR included" | green |
| GUARD-14 | every header of a patch | `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: a patch that names no file is refused, since the guard cannot read it" | green |
| GUARD-14 | a read-only subagent | `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: a validator subagent writing into the repository from Bash is refused" | green |
| GUARD-14 | what no rule names | `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: the main session patching a file no rule names, and running git status, gets nothing" | green |
| GUARD-14 | a guard that cannot judge | `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: stdin that is not a JSON object is refused" | green |
| GUARD-14 | a guard that cannot judge | `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "a guard that throws refuses the call, the main session included" | green |
| GUARD-14 | a guard that cannot judge | `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: a checkout whose hook script is missing blocks the call with exit 2 and a reason on stderr" | green |
| GUARD-14 | a force in Codex | `scripts/agent-harness/no-force/codex-hook.test.mjs` › "END TO END: the recorded git push --force is refused, naming the LAW" | green |
| GUARD-15 | a rule file | Not covered — the test's title holds the event's name, written per event: `scripts/agent-harness/write-guard/opencode-plugin.test.mjs`, "the main session's ${name} asks the human, and runs once they allow it" | green |
| GUARD-15 | a rule file | `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "the main session's write of a rule file is rejected when the human says no" | green |
| GUARD-15 | a rule of the config | `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "the permission hook raises only its own action to an ask" | green |
| GUARD-15 | a rule of the config | `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a configured deny of the guard's action stays a deny" | green |
| GUARD-15 | a read-only subagent | `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a validator subagent writing into the repository is refused" | green |
| GUARD-15 | a session the guard cannot read | `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a write from a session OpenCode cannot find is refused" | green |
| GUARD-15 | a session the guard cannot read | `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a session with no folder is never read against another: a subagent is refused, the main session asked" | green |
| GUARD-15 | a session the guard cannot read | `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a child session whose event names no agent is refused" | green |
| GUARD-15 | a guard that throws | `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a guard that throws asks the main session and refuses a subagent" | green |
| GUARD-15 | a force in OpenCode | `scripts/agent-harness/no-force/opencode-plugin.test.mjs` › "the recorded git push --force is refused, naming the LAW" | green |
| GUARD-16 | the committed wiring | `scripts/agent-harness/hooks-projection.runtimes.test.mjs` › "the committed .codex/hooks.json and OpenCode plugins are what their source renders" | green |
| GUARD-16 | a hand edit | `scripts/agent-harness/hooks-projection.runtimes.test.mjs` › "a hand edit, a stray plugin and a deleted Codex hooks file are each drift" | green |
| GUARD-16 | the files that wire or switch off a guard | `scripts/agent-harness/write-guard/policy.test.mjs` › "the real policy marks every file of the guard as one no approval covers" | green |
| GUARD-17 | a text that would hide the next | `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a text a shell is fed and never runs hides nothing of the one it runs" | green |
| GUARD-17 | a text that would hide the next | `scripts/agent-harness/no-force/command.test.mjs` › "a text a shell is fed and never runs hides no force of the one it runs" | green |
| GUARD-17 | a text that would hide the next | `scripts/agent-harness/write-guard/stdin-text.test.mjs` › "every here-doc and here-string is read as a text of its own, since Bash applies the last one" | green |
| GUARD-17 | a quoted command in a pipe | `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a command echo or printf feeds a shell is read without its quotes, and as typed when they rewrite it" | green |
| GUARD-17 | a quoted command in a pipe | `scripts/agent-harness/write-guard/stdin-text.test.mjs` › "what a group prints is the text of each command in it" | green |

## The live check (2026-12-05)

Codex CLI 0.174.0 and OpenCode 2.4.5 were each driven by a mock model in a copy of the checkout, and
the events they sent were recorded for the suites. What ran and what was refused is in
`docs/harness.md` § 3k.

## Gate

- `pnpm write-guard:test` (2034 of 2034), `pnpm no-force:test` (507 of 507), the harness, scratch and
  manifest suites, `pnpm knip`, `pnpm lint:tooling` and `pnpm verify:no-force`: exit 0, 2026-12-27.
- Against main's guard, no verdict of Claude Code changes on 6,270 planted calls, on 5,878 Bash
  commands of this project's sessions from the main session and on 6,135 from `validator`. Of 19,800
  planted ways to feed a shell or an interpreter, 3,501 are stricter and 64 commands get less: each
  writes no rule file, or gets what the same command gets typed directly.
- `pnpm validate`: not run on this machine; the `validate` job of the pull request runs it.

## Not verified

- **Either runtime after the port.** The live check is of 2026-12-05: the review's fixes and the port
  are proven on the events recorded then, not in a live session.
- **A shell `apply_patch` in a live Codex.** Its source at the pinned tag sends every shell command
  as a Bash call, with the folder it runs in as `cwd`; no live session sent this one.
- **A version after 0.174.0 or 2.4.5.**
- **Either runtime on Windows.** The Codex hooks ran there as its source starts them (`cmd /C`) and
  refused the recorded calls; neither runtime itself did.
- **Patterns that read a run again from each of its characters.** The patch reader's is gone; eleven
  more in the write guard predate this change, and the cost suite does not count them.
