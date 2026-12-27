# Delta: harness/write-guard

> **Change:** `2026-12-27-guard-runtime-adapters`

## ADDED Requirements

### Requirement: GUARD-14 — Codex CLI runs the guard, and an ask is a refusal there

In Codex CLI the write guard SHALL judge each shell call, and each file a patch names, by the same
decision as in Claude Code, for a subagent under its own name. Codex cannot ask before a call, so
what the guard asks about SHALL be refused, its reason saying so. Whatever keeps the guard from
judging a call (stdin it cannot read, a guard that throws, a checkout it cannot find, a module that
does not load) SHALL refuse the call, the main session's included. A patch fed to `apply_patch` or
`applypatch` in a shell SHALL be read as writes of the files it names, from the folder it runs in,
whichever runtime runs that shell; one whose text the command does not show whole SHALL count as
code the guard cannot follow, whatever else it names. The files of one patch SHALL share one
deadline, inside the 10 seconds after which Codex lets the call run; past it the rest are asked about. On Windows, where Codex starts PowerShell and
names no shell, a shell call SHALL be judged as Bash and as PowerShell, the stronger verdict
holding. The no-force hook SHALL refuse there what it refuses in Claude Code.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a rule file in a patch

- **GIVEN** the PreToolUse payload Codex CLI 0.174.0 sent for an `apply_patch` of `AGENTS.md`
- **WHEN** the command of `.codex/hooks.json` is fed it
- **THEN** the call is refused, and the reason names the file, the LAW and that Codex cannot ask
- **Test:** `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: the main session patching AGENTS.md is refused, because Codex cannot ask"

#### Scenario: the same patch in the shell

- **GIVEN** a patch of a rule file and a patch of any other file
- **WHEN** the shell feeds each to `apply_patch`, by a here-doc or as its argument, after a `cd` or not
- **THEN** the first is refused and the second runs
- **Test:** `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: a patch the main session feeds apply_patch in the shell is read as the tool reads it"
- **Test:** `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a patch program writes each file its patch names, from a here-doc or an argument, read in the folder it runs in"

#### Scenario: a patch the command does not show whole

- **GIVEN** a patch with one harmless header, and beside it a variable, a substitution, an escape `echo -e` reads, a `printf` format, a second here-doc or a file
- **WHEN** the main session and a read-only agent each feed it to `apply_patch`
- **THEN** the main session is asked and the agent refused; the same patch in a here-doc with a quoted delimiter is judged by its files alone
- **Test:** `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a patch that may name a file its source does not show is asked about, whatever else it names"
- **Test:** `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a patch in a word the shell expands is asked about, since the guard follows its assignments in source order"
- **Test:** `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "every here-doc and here-string of a patch program is read"
- **Test:** `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a patch the source shows whole is judged by its files alone, and a call with no patch writes none"

#### Scenario: a PowerShell command on Windows

- **GIVEN** `Set-Content .\AGENTS.md x`, which Bash would read as another path
- **WHEN** a shell call of it is read on Windows
- **THEN** the guard asks about `AGENTS.md`, which Codex gets as a refusal, and `git status` runs
- **Test:** `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "on Windows a PowerShell write of a rule file is refused, though Bash would read another path"
- **Test:** `scripts/agent-harness/write-guard/runtime-calls.test.mjs` › "on Windows a shell call of either runtime is read as Bash and as PowerShell, since neither names its shell"

#### Scenario: a patch made to take longer than the hook may

- **GIVEN** a patch with 200,000 spaces inside a line, and one of more files than fit before the deadline
- **WHEN** each is read
- **THEN** the first ends long before the 10 seconds after which Codex lets the call run, and the second is asked about, naming the deadline
- **Test:** `scripts/agent-harness/write-guard/patch-paths.test.mjs` › "a long run of spaces inside a line is read long before the hook times out"
- **Test:** `scripts/agent-harness/write-guard/engine.test.mjs` › "the calls share one deadline: past it the rest are asked about, never waved through"

#### Scenario: every header of a patch

- **GIVEN** a patch that adds, deletes, updates and moves files, its headers with space around them
- **WHEN** it is read
- **THEN** each file it writes is named, and a patch that names none is refused
- **Test:** `scripts/agent-harness/write-guard/patch-paths.test.mjs` › "every header names a file: add, delete, update and the target of a move"
- **Test:** `scripts/agent-harness/write-guard/patch-paths.test.mjs` › "a header after a character Rust trims and JavaScript keeps still counts"
- **Test:** `scripts/agent-harness/write-guard/patch-paths.test.mjs` › "a path holds whatever its line holds, a line separator or a lone CR included"
- **Test:** `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: a patch that names no file is refused, since the guard cannot read it"

#### Scenario: a read-only subagent

- **GIVEN** the payload of a `validator` subagent writing under `docs/` from the shell
- **WHEN** the command of `.codex/hooks.json` is fed it
- **THEN** the call is refused
- **Test:** `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: a validator subagent writing into the repository from Bash is refused"

#### Scenario: what no rule names

- **GIVEN** a patch of a file no rule names, and `git status`
- **WHEN** the command is fed each
- **THEN** it prints nothing, so Codex's own permissions apply
- **Test:** `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: the main session patching a file no rule names, and running git status, gets nothing"

#### Scenario: a guard that cannot judge

- **GIVEN** stdin that is no JSON object, a guard that throws, and a checkout without the adapter
- **WHEN** the hook runs
- **THEN** each refuses the call: a deny, or exit 2 with a reason on stderr
- **Test:** `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: stdin that is not a JSON object is refused"
- **Test:** `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "a guard that throws refuses the call, the main session included"
- **Test:** `scripts/agent-harness/write-guard/codex-hook.test.mjs` › "END TO END: a checkout whose hook script is missing blocks the call with exit 2 and a reason on stderr"

#### Scenario: a force in Codex

- **GIVEN** the payload of `git push --force origin main`
- **WHEN** the no-force command of `.codex/hooks.json` is fed it
- **THEN** the call is refused, naming the LAW
- **Test:** `scripts/agent-harness/no-force/codex-hook.test.mjs` › "END TO END: the recorded git push --force is refused, naming the LAW"

### Requirement: GUARD-15 — OpenCode runs the guard, and an ask is its permission prompt

In OpenCode the write guard SHALL judge each `shell`, `write`, `edit` and `patch` call by the same
decision, from the folder of the session that makes it, a child session under its agent's name. A
deny SHALL reject the call with the reason. An ask SHALL raise OpenCode's permission prompt with the
reason, saving no answer; no rule of an OpenCode config SHALL approve it in advance, and one that
denies it SHALL stay a deny. What the guard cannot judge SHALL refuse a child session, or one it
cannot read, and ask the main session. On Windows a shell call SHALL be judged in both languages, as
GUARD-14 says. The no-force hook SHALL refuse there what it refuses in Claude Code.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a rule file

- **GIVEN** the event OpenCode 2.4.5 sent for a `write` and for a `patch` of `AGENTS.md`
- **WHEN** the plugin reads each
- **THEN** it raises one prompt that names the file and the LAW, and the call runs once it is allowed
- **Test:** Not covered — the test's title holds the event's name, written per event: `scripts/agent-harness/write-guard/opencode-plugin.test.mjs`, "the main session's ${name} asks the human, and runs once they allow it"
- **Test:** `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "the main session's write of a rule file is rejected when the human says no"

#### Scenario: a rule of the config

- **GIVEN** an evaluation of the guard's own action that a config allows, and one it denies
- **WHEN** the plugin's `evaluate` hook reads each
- **THEN** the first becomes an ask with the guard's reason, and the second stays a deny
- **Test:** `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "the permission hook raises only its own action to an ask"
- **Test:** `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a configured deny of the guard's action stays a deny"

#### Scenario: a read-only subagent

- **GIVEN** a `write` under `docs/` from a child session of `validator`
- **WHEN** the plugin reads it
- **THEN** the call is rejected with no prompt
- **Test:** `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a validator subagent writing into the repository is refused"

#### Scenario: a session the guard cannot read

- **GIVEN** a session OpenCode cannot find, one with no folder, and a child whose event names no agent
- **WHEN** a call of each is read
- **THEN** a child session, and one that cannot be found, is refused, and the main session is asked
- **Test:** `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a write from a session OpenCode cannot find is refused"
- **Test:** `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a session with no folder is never read against another: a subagent is refused, the main session asked"
- **Test:** `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a child session whose event names no agent is refused"

#### Scenario: a guard that throws

- **GIVEN** a guard that throws
- **WHEN** the main session and a child session each make a call
- **THEN** the first is asked and the second refused
- **Test:** `scripts/agent-harness/write-guard/opencode-plugin.test.mjs` › "a guard that throws asks the main session and refuses a subagent"

#### Scenario: a force in OpenCode

- **GIVEN** the event of `git push --force origin main`
- **WHEN** the no-force plugin reads it
- **THEN** the call is rejected, naming the LAW
- **Test:** `scripts/agent-harness/no-force/opencode-plugin.test.mjs` › "the recorded git push --force is refused, naming the LAW"

### Requirement: GUARD-16 — The wiring of every runtime is generated, and no approval covers it

`.agents/hooks.json` SHALL be the one source of the guards' wiring: `pnpm agent-harness:generate`
SHALL render it into `.claude/settings.json`, `.codex/hooks.json` and one file per guard under
`.opencode/plugins/`, and the projection check SHALL fail a hand edit, a stray file and a missing
one. Those files, and `.codex/config.toml` and `opencode.json`, which can switch a guard off, SHALL
be rule files no approval covers.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the committed wiring

- **GIVEN** the committed `.agents/hooks.json`
- **WHEN** it is rendered
- **THEN** the committed Codex hooks and OpenCode plugins are what it gives
- **Test:** `scripts/agent-harness/hooks-projection.runtimes.test.mjs` › "the committed .codex/hooks.json and OpenCode plugins are what their source renders"

#### Scenario: a hand edit

- **GIVEN** a generated plugin edited by hand, a stray one and a deleted Codex hooks file
- **WHEN** the projection check runs
- **THEN** it names each
- **Test:** `scripts/agent-harness/hooks-projection.runtimes.test.mjs` › "a hand edit, a stray plugin and a deleted Codex hooks file are each drift"

#### Scenario: the files that wire or switch off a guard

- **GIVEN** the committed policy
- **WHEN** the wiring of each runtime, its config and every module an adapter loads are read against it
- **THEN** each is a rule file no approval covers
- **Test:** `scripts/agent-harness/write-guard/policy.test.mjs` › "the real policy marks every file of the guard as one no approval covers"

### Requirement: GUARD-17 — What a shell is fed on stdin is read, each text alone

Every here-doc and here-string of a shell or an interpreter, and what `cat`, `echo` or `printf`
feeds it through a pipe, a group of them included, SHALL be read without its quotes and judged as a
text of its own, by the write guard and by the no-force hook, in every runtime. What `echo` or
`printf` may rewrite SHALL be judged as typed too. A text the program never reads SHALL hide
nothing of the one it does.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a text that would hide the next

- **GIVEN** `bash` fed a here-string that opens a quote or a here-doc, then a here-doc that writes `AGENTS.md` or forces a push, which is the one Bash runs
- **WHEN** each hook reads the command
- **THEN** the write guard asks and the no-force hook refuses
- **Test:** `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a text a shell is fed and never runs hides nothing of the one it runs"
- **Test:** `scripts/agent-harness/no-force/command.test.mjs` › "a text a shell is fed and never runs hides no force of the one it runs"
- **Test:** `scripts/agent-harness/write-guard/stdin-text.test.mjs` › "every here-doc and here-string is read as a text of its own, since Bash applies the last one"

#### Scenario: a quoted command in a pipe

- **GIVEN** `echo "echo x > AGENTS.md" | sh`
- **WHEN** the main session runs it, or `printf 'echo x > %s' AGENTS.md | sh`
- **THEN** each is asked, and `echo 'git status' | sh` runs
- **Test:** `scripts/agent-harness/write-guard/decide.shell.test.mjs` › "a command echo or printf feeds a shell is read without its quotes, and as typed when they rewrite it"
- **Test:** `scripts/agent-harness/write-guard/stdin-text.test.mjs` › "what a group prints is the text of each command in it"
