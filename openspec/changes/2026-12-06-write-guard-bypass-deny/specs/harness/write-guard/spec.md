# Delta: harness/write-guard

> **Change:** `2026-12-06-write-guard-bypass-deny`

## ADDED Requirements

### Requirement: GUARD-12 — Where an ask is approved unseen, the guard refuses

The write guard SHALL turn every ask into a deny, for every actor, when the payload's
`permission_mode` is `acceptEdits`, `dontAsk` or `bypassPermissions`, or is missing, or holds a
value the guard does not know. In `default`, `plan` and `auto` it asks as before. The deny's reason
SHALL keep the ask's reason and add the way forward: stop, tell the orchestrator, and either the
owner runs `pnpm write-guard:approve <change>` for a file an approval can cover, or the write is
made from a session outside bypass mode for a file no approval covers. A call the guard says
nothing about stays free in every mode.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a rule file in bypass mode

- **GIVEN** no approval in the checkout and `permission_mode` `bypassPermissions`
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the guard refuses, and its reason names the file and `pnpm write-guard:approve`
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session writes a rule file no approval covers, then the guard refuses and names the approve command"

#### Scenario: a file of the guard in bypass mode

- **GIVEN** `permission_mode` `bypassPermissions`
- **WHEN** the main session writes `.agents/hooks.json`
- **THEN** the guard refuses, and its reason says the write needs a session outside bypass mode
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session writes a file no approval can cover, then the guard refuses and names a session outside bypass mode"

#### Scenario: an approved rule file in bypass mode

- **GIVEN** an open approval that lists `eslint.config.mjs` and `permission_mode` `bypassPermissions`
- **WHEN** the main session writes it
- **THEN** the guard says nothing
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode and an open approval, when the main session writes a listed rule file, then the guard says nothing"

#### Scenario: any other write in bypass mode

- **GIVEN** `permission_mode` `bypassPermissions`
- **WHEN** the main session writes a source file, runs the tests or pushes
- **THEN** the guard says nothing
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session writes no rule path, then the guard says nothing"

#### Scenario: the modes that ask

- **GIVEN** `permission_mode` `default`, `plan` or `auto`
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the guard asks, as before
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given a mode that shows the prompt, when the main session writes a rule file, then the guard asks"

#### Scenario: the other modes that deny

- **GIVEN** `permission_mode` `acceptEdits` or `dontAsk`
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the guard refuses
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given acceptEdits or dontAsk, when the main session writes a rule file, then the guard refuses"

#### Scenario: a mode the guard cannot read

- **GIVEN** a payload with no `permission_mode`, or one the guard does not know
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the guard refuses
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given no permission mode or an unknown one, when the main session writes a rule file, then the guard refuses"

#### Scenario: the hook end to end

- **GIVEN** the real hook and a payload in bypass mode
- **WHEN** it is fed a write of `AGENTS.md` on stdin
- **THEN** it prints `permissionDecision` `deny`
- **Test:** `scripts/agent-harness/write-guard/claude-hook.approvals.test.mjs` › "the hook refuses a rule-file write in bypass mode end to end"

### Requirement: GUARD-13 — The owner approves a change once, at his terminal

`pnpm write-guard:approve <change>` SHALL read the `## Rule files` list of
`openspec/changes/<change>/proposal.md`, refuse a change that is not open, a list that is empty or
one the record would reject (GUARD-07), and a stdin that is no terminal; print the list and ask
y/N; and only on `y` write `approval.json` with `change`, `approvedBy` (the git user name),
`date` (today), `words` (the command and the answer) and `ruleFiles` (the list), then print
what the record grants, as `pnpm write-guard:approval` does.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the owner says yes

- **GIVEN** an open change whose proposal lists `eslint.config.mjs`
- **WHEN** the command runs at a terminal and the answer is `y`
- **THEN** it writes a record that grants `eslint.config.mjs` and prints it
- **Test:** `scripts/agent-harness/write-guard/approve.test.mjs` › "Given an open change, when the owner answers y, then the command writes the record and prints what it grants"

#### Scenario: the owner says no

- **GIVEN** an open change whose proposal lists rule files
- **WHEN** the answer is anything but `y`
- **THEN** it writes nothing and exits 1
- **Test:** `scripts/agent-harness/write-guard/approve.test.mjs` › "Given an open change, when the owner answers anything but y, then the command writes nothing"

#### Scenario: a change it cannot approve

- **GIVEN** an archived change, a proposal with no rule files, or one that lists `.agents/hooks.json`
- **WHEN** the command runs
- **THEN** it writes nothing, says why and exits 1
- **Test:** `scripts/agent-harness/write-guard/approve.test.mjs` › "Given a change that is not open, lists nothing or lists a locked file, when the command runs, then it writes nothing and says why"

#### Scenario: no terminal

- **GIVEN** an open change
- **WHEN** the command runs with stdin from a pipe
- **THEN** it writes nothing and exits 1
- **Test:** `scripts/agent-harness/write-guard/approve.test.mjs` › "Given stdin that is no terminal, when the command runs, then it writes nothing"

### Requirement: GUARD-14 — The approve command is refused to every agent

The write guard SHALL refuse, to every actor and in every mode, a Bash or PowerShell command that
runs the approve command under any spelling it reads: `pnpm write-guard:approve`, `pnpm run`,
`npm run`, and `node` on its script.

**Evidence:** written at apply time, when the code exists.

#### Scenario: an agent runs the approve command

- **GIVEN** any permission mode
- **WHEN** the main session or a subagent runs `pnpm write-guard:approve <change>`, `npm run write-guard:approve`, or `node` on its script, alone or after `echo y |`
- **THEN** the guard refuses, and its reason says the owner runs it in his own terminal
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given any mode, when an agent runs the approve command, then the guard refuses and says the owner runs it"

## MODIFIED Requirements

### Requirement: GUARD-01 — A write of a rule file is asked

The write guard SHALL ask the human before the main session, a writer, a surface agent or an
unlisted agent writes a rule file of `.agents/contracts/write-guard.json`, with a reason that
names the file, the glob it matches, what that glob guards and the LAW it protects, unless an
approval covers the file (GUARD-04); in a permission mode that approves an ask by itself, it refuses
instead (GUARD-12).

**Evidence:** `scripts/agent-harness/write-guard/target.mjs:172-175`, `scripts/agent-harness/write-guard/reasons.mjs:70-72`, `scripts/agent-harness/write-guard/claude-hook.mjs:74-81`

#### Scenario: the main session writes a rule file

- **GIVEN** no approval in the checkout
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the guard asks, naming the file, its glob, what it guards, the policy and the LAW
- **Test:** `scripts/agent-harness/write-guard/decide.test.mjs` › "an ask names the rule, the file, the LAW and how to proceed"

### Requirement: GUARD-05 — What no approval covers

The write guard SHALL ask before a write of a file no approval can cover, whatever an approval
lists: a rule file any of whose matching policy entries says `"approvable": false` (the guard's
policy, its agent context, its hook source and settings, its engine and the modules it loads, the
no-force hook), every approval record, a `.git` below a checkout root, a user-level settings file,
a folder that holds rule files, and, written by a Bash or PowerShell command, an SDD change folder
itself (`openspec/changes/<change>`, the archive folder apart): copied, moved, poured or extracted
into, or removed whole, since a record inside it is never seen by name. Two shell writes are not
asked: a `git mv` or `mv` of `openspec/changes/<change>` to exactly the archive's `<change>`,
judged by both its ends, which ends a grant and plants none; and a `mkdir`, which makes no file.

**Evidence:** `.agents/contracts/write-guard.json:4-8`, `scripts/agent-harness/write-guard/policy.mjs:90-128`, `scripts/agent-harness/write-guard/policy.mjs:216-226`, `scripts/agent-harness/write-guard/globs.mjs:187-215`, `scripts/agent-harness/write-guard/approvals.mjs:87-103`, `scripts/agent-harness/write-guard/approvals.mjs:291-308`, `scripts/agent-harness/write-guard/approvals.mjs:323-331`

#### Scenario: a file of the guard

- **GIVEN** an approval that lists `.agents/hooks.json`
- **WHEN** the main session writes `.agents/hooks.json`
- **THEN** the guard asks, and its reason says no approval can cover the file
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an approval that lists a file of the guard, when the main session writes it, then the guard asks and says no approval can cover it"

#### Scenario: an approval record

- **GIVEN** an open approval in the checkout
- **WHEN** the main session writes an `approval.json` of an open change
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when the main session writes an approval record, then the guard asks"

#### Scenario: a folder of rule files removed whole

- **GIVEN** an open approval that lists `eslint-local-rules/**`
- **WHEN** Bash runs `rm -r eslint-local-rules`
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval glob over a folder, when Bash removes the folder whole, then the guard asks"

#### Scenario: an approval record written by Bash

- **GIVEN** an open approval in the checkout
- **WHEN** Bash writes `openspec/changes/<change>/approval.json` with a redirect, `cp`, `mv` or `tee`
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash writes an approval record, then the guard asks"

#### Scenario: an approval record written by a writer agent

- **GIVEN** an open approval in the checkout
- **WHEN** the writer agent `sdd-steward` writes an approval record with Write, Edit or Bash
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when a writer agent writes an approval record, then the guard asks"

#### Scenario: a change folder built outside the checkout

- **GIVEN** a folder with an `approval.json` and an open `proposal.md` under the OS temp dir
- **WHEN** Bash copies, moves, links, pours, syncs or extracts it into a change folder
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a change folder built outside the checkout, when Bash copies, moves or pours it among the open changes, then the guard asks"

#### Scenario: an archived change moved back

- **GIVEN** an archived change whose record lists rule files
- **WHEN** Bash moves it back with `mv` or `git mv`, or copies it back, among the open changes
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an archived change, when Bash moves or copies it back among the open changes, then the guard asks"

#### Scenario: an open change moved into the archive

- **GIVEN** an open change
- **WHEN** Bash moves it to the same name in the archive with `git mv` or `mv`, or into the archive folder
- **THEN** the guard says nothing
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open change, when Bash moves it to its own name in the archive, then the guard says nothing"

#### Scenario: an open change moved into the archive under another name

- **GIVEN** an open change
- **WHEN** Bash moves it into the archive under another name, or copies it there
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open change, when Bash moves it into the archive under another name, then the guard asks"

#### Scenario: an empty folder made

- **GIVEN** any policy
- **WHEN** Bash runs `mkdir` on a change folder or on a folder that holds rule files
- **THEN** the guard says nothing, since no file is written
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given any policy, when Bash makes an empty change folder or rule folder, then the guard says nothing"

#### Scenario: a pattern that could name an approval record

- **GIVEN** a pattern the guard cannot expand
- **WHEN** Bash removes `openspec/changes/**/approval.json`
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a pattern the guard cannot expand, when it could name an approval record, then the guard asks"

#### Scenario: which folders hold a record

- **GIVEN** any policy
- **WHEN** a change folder, the archive folder and a folder inside a change are read as folders
- **THEN** only the change folder holds an approval record
- **Test:** `scripts/agent-harness/write-guard/policy.test.mjs` › "an SDD change folder holds an approval record whatever the policy lists, the archive folder and the folders inside a change none"

#### Scenario: the real policy

- **GIVEN** `.agents/contracts/write-guard.json`
- **WHEN** each file of the guard is read against it
- **THEN** every one is a rule file no approval covers
- **Test:** `scripts/agent-harness/write-guard/policy.test.mjs` › "the real policy marks every file of the guard as one no approval covers"
