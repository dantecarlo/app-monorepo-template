# Delta: harness/write-guard

> **Change:** `2026-12-06-write-guard-bypass-deny`

## ADDED Requirements

### Requirement: GUARD-12 — In bypass mode, a file-tool write into `.claude/` is refused

When the payload's `permission_mode` is `bypassPermissions`, the write guard SHALL refuse, instead
of asking, an Edit, Write or NotebookEdit it would ask about whose target sits in a `.claude/`
folder at any depth of its path, a checkout's or the user-level `~/.claude/`; the files of a
checkout Claude Code keeps under .claude/worktrees/ are read without that part of the path. A call
into such a folder that the guard cannot judge SHALL be refused too. The reason SHALL keep the ask's reason and name the route that reaches
the owner: the same write through a Bash command, whose ask prompts in this mode, or a session
outside bypass mode. Every other ask SHALL stay an ask, in every mode.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a rule file in a .claude folder

- **GIVEN** no approval and `permission_mode` `bypassPermissions`
- **WHEN** the main session edits `.claude/skills/sdd/SKILL.md`
- **THEN** the guard refuses, and its reason names the Bash route and a session outside bypass mode
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session edits a rule file in a .claude folder, then the guard refuses and names the route that prompts"

#### Scenario: the user-level settings

- **GIVEN** `permission_mode` `bypassPermissions`
- **WHEN** the main session edits `~/.claude/settings.json`
- **THEN** the guard refuses
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session edits the user-level settings, then the guard refuses"

#### Scenario: a rule file outside .claude, or a Bash write

- **GIVEN** `permission_mode` `bypassPermissions`
- **WHEN** the main session writes `AGENTS.md`, or Bash writes `.claude/skills/sdd/SKILL.md`
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session writes a rule file outside .claude or through Bash, then the guard asks"

#### Scenario: a checkout inside .claude/worktrees

- **GIVEN** `permission_mode` `bypassPermissions` and a worktree under `.claude/worktrees/`
- **WHEN** the main session edits that worktree's `AGENTS.md`
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session edits a rule file of a worktree under .claude/worktrees, then the guard asks"

#### Scenario: a checkout or a folder inside another

- **GIVEN** `permission_mode` `bypassPermissions`, a `.git` inside a skill's folder, or a `.claude`
  folder below an app
- **WHEN** the main session edits a rule file there
- **THEN** the guard refuses
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when a checkout sits inside a .claude folder, or the folder below another, then the guard still refuses"

#### Scenario: a call the guard cannot judge

- **GIVEN** `permission_mode` `bypassPermissions`, and a path the guard cannot read or a malformed policy
- **WHEN** the main session edits a file of a `.claude` folder
- **THEN** the guard refuses, and it still asks about a file outside one
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the guard cannot judge a file tool call into .claude, then it refuses, and asks about any other"

#### Scenario: any other mode

- **GIVEN** `permission_mode` `default`, `plan`, `acceptEdits` or `auto`, or none
- **WHEN** the main session edits `.claude/skills/sdd/SKILL.md`
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given any mode but bypass, when the main session edits a rule file in a .claude folder, then the guard asks"

#### Scenario: a file no rule names

- **GIVEN** `permission_mode` `bypassPermissions`
- **WHEN** the main session writes `.claude/launch.json`
- **THEN** the guard says nothing
- **Test:** `scripts/agent-harness/write-guard/decide.mode.test.mjs` › "Given bypass mode, when the main session writes a file in .claude no rule names, then the guard says nothing"

#### Scenario: the hook end to end

- **GIVEN** the real hook and a payload in `bypassPermissions`
- **WHEN** it is fed an Edit of `.claude/skills/sdd/SKILL.md` in a scratch checkout
- **THEN** it prints `permissionDecision` `deny`
- **Test:** `scripts/agent-harness/write-guard/claude-hook.test.mjs` › "END TO END: in bypass mode an Edit into .claude is refused"

### Requirement: GUARD-13 — A build or stable switch decides whether approvals count

The write guard SHALL read the `approvals` key of `.agents/contracts/write-guard.json`: at
`build` it honours approval records (GUARD-04); at `stable`, when the key is missing, or at any
other value, it reads no record, so every rule-file write asks. The committed policy SHALL name
one of the two, `build` in the template until its owner flips it, and `scripts/init-project.mjs`
SHALL set it to `stable` in a project it makes, in place. The guard's suites SHALL pass at either.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a stable policy

- **GIVEN** a policy at `stable` and an open approval that lists `eslint.config.mjs`
- **WHEN** the main session writes `eslint.config.mjs`
- **THEN** the guard asks, and its reason says approvals are off
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a stable policy and an open approval, when the main session writes a listed rule file, then the guard asks and says approvals are off"

#### Scenario: a stable policy end to end

- **GIVEN** a scratch checkout with a copy of the guard whose policy says `stable`, and an open
  approval that lists `eslint.config.mjs`
- **WHEN** the real hook is fed a Write of that file
- **THEN** it prints an ask whose reason says approvals are off
- **Test:** `scripts/agent-harness/write-guard/claude-hook.approvals.test.mjs` › "END TO END: under a stable policy the hook asks about a listed rule file and says approvals are off"

#### Scenario: a missing or unknown switch

- **GIVEN** a policy with no `approvals` key, or with `approvals` `yes`
- **WHEN** the approvals are read
- **THEN** none is read, as at `stable`
- **Test:** `scripts/agent-harness/write-guard/policy.test.mjs` › "a policy with no approvals key, or an unknown value, reads as stable"

#### Scenario: the committed policy

- **GIVEN** `.agents/contracts/write-guard.json`
- **WHEN** it is read
- **THEN** its `approvals` is `build` or `stable`
- **Test:** `scripts/agent-harness/write-guard/policy.test.mjs` › "the committed policy sets its approvals to one of the two modes"

#### Scenario: a project made by init

- **GIVEN** a scratch copy of the template
- **WHEN** `scripts/init-project.mjs` runs on it
- **THEN** its policy says `stable`, and nothing else in the policy changed
- **Test:** `scripts/init-project.test.mjs` › "init sets the write guard of the new project to stable"

## MODIFIED Requirements

### Requirement: GUARD-01 — A write of a rule file is asked

The write guard SHALL ask the human before the main session, a writer, a surface agent or an
unlisted agent writes a rule file of `.agents/contracts/write-guard.json`, with a reason that
names the file, the glob it matches, what that glob guards and the LAW it protects, unless an
approval covers the file (GUARD-04); in `bypassPermissions` a file-tool write into a `.claude/`
folder is refused instead (GUARD-12).

**Evidence:** `scripts/agent-harness/write-guard/target.mjs:172-175`, `scripts/agent-harness/write-guard/reasons.mjs:70-72`, `scripts/agent-harness/write-guard/claude-hook.mjs:74-81`

#### Scenario: the main session writes a rule file

- **GIVEN** no approval in the checkout
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the guard asks, naming the file, its glob, what it guards, the policy and the LAW
- **Test:** `scripts/agent-harness/write-guard/decide.test.mjs` › "an ask names the rule, the file, the LAW and how to proceed"

### Requirement: GUARD-04 — An open approval lets a listed rule file be written unasked

While the policy says `build` (GUARD-13), the write guard SHALL leave unasked a write, by the main session, a writer or an unlisted agent,
of a rule file that an approval of an open change of its checkout lists (GUARD-06, GUARD-07), and
SHALL judge that file as any other path of the repository.

**Evidence:** `scripts/agent-harness/write-guard/target.mjs:99-109`, `scripts/agent-harness/write-guard/target.mjs:172-184`, `scripts/agent-harness/write-guard/approvals.mjs:279-316`

#### Scenario: an exact path

- **GIVEN** an open approval whose `ruleFiles` lists `eslint.config.mjs`
- **WHEN** the main session writes `eslint.config.mjs`
- **THEN** the guard prints nothing
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval that lists a rule file, when the main session writes it, then the guard says nothing"

#### Scenario: a narrow glob

- **GIVEN** an open approval whose `ruleFiles` lists `eslint-local-rules/**`
- **WHEN** a writer edits eslint-local-rules/no-x.mjs, a file the glob matches
- **THEN** the guard prints nothing
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval glob, when a writer edits a rule file it matches, then the guard says nothing"

#### Scenario: a Bash write of a listed file

- **GIVEN** an open approval that lists `eslint.config.mjs`
- **WHEN** Bash runs `sed -i` on it
- **THEN** the guard prints nothing
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash edits a listed rule file in place, then the guard says nothing"

#### Scenario: a rule file the approval does not list

- **GIVEN** an open approval that lists `eslint.config.mjs` only
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when the main session writes a rule file it does not list, then the guard asks"

#### Scenario: a surface agent outside its surface

- **GIVEN** an open approval that lists `eslint.config.mjs`
- **WHEN** the surface agent `e2e-author` writes it, outside its surface
- **THEN** the guard refuses, as it refuses any path outside the surface
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when a surface agent writes a listed rule file outside its surface, then the guard refuses"

#### Scenario: a stable policy

- **GIVEN** a policy at `stable` and an open approval that lists `eslint.config.mjs`
- **WHEN** the main session writes it
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a stable policy and an open approval, when the main session writes a listed rule file, then the guard asks and says approvals are off"

### Requirement: GUARD-05 — What no approval covers

The write guard SHALL ask before a write of a file no approval can cover, whatever an approval
lists: a rule file any of whose matching policy entries says `"approvable": false` (the guard's
policy, its agent context, its hook source and settings, its engine and the modules it loads, the
no-force hook), every approval record, a `.git` below a checkout root, a user-level settings file,
a folder that holds rule files, and, written by a Bash or PowerShell command, an SDD change folder
itself (`openspec/changes/<change>`, the archive folder apart): copied, moved, poured or extracted
into, or removed whole, since a record inside it is never seen by name. Two shell writes are not
asked: a `git mv` or `mv` of a dated change folder, `openspec/changes/<change>`, to exactly the
archive's `<change>` or into the archive folder that is there, which ends a grant and plants none,
when the main session or a writer runs it with no option and in a folder the guard knows; and a `mkdir`, which makes no file,
unless it makes a `.git`, since even an empty one makes its folder a checkout root.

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
- **WHEN** Bash moves it into the archive under another name, inside another archived change, or
  among the open changes under another name
- **THEN** the guard asks, since only the move to its own name ends a grant and plants none; a copy
  into the archive plants nothing that grants, so it says nothing, as before
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open change, when Bash moves it into the archive under another name, then the guard asks"

#### Scenario: the archive move of a held agent

- **GIVEN** an open change, and the read-only `validator` or the surface agent `e2e-author`
- **WHEN** Bash moves the change into the archive with `mv` or `git mv`, alone or before another command
- **THEN** the guard refuses, as it refuses their other writes
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a read-only or a surface agent, when it moves an open change into the archive, then the guard refuses"

#### Scenario: an archive move from a folder the guard cannot tell

- **GIVEN** an open change
- **WHEN** Bash moves it after a `cd` into a variable, or `git` is given a tree or a folder of its own
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open change, when Bash moves it into the archive from a folder or a tree the guard cannot tell, then the guard asks"

#### Scenario: a move that is not the archive step

- **GIVEN** an open change
- **WHEN** Bash gives the move an option (`-T`, `--exchange`), or moves a `.git`, a record or a folder
  with no date beside the changes
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open change, when Bash gives its archive move an option, or moves what is no dated change, then the guard asks"

#### Scenario: an empty folder made

- **GIVEN** any policy
- **WHEN** Bash runs `mkdir` on a change folder or on a folder that holds rule files
- **THEN** the guard says nothing, since no file is written, and a read-only agent is still refused
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given any policy, when Bash makes an empty change folder or rule folder, then the guard says nothing"

#### Scenario: an empty .git made

- **GIVEN** any policy
- **WHEN** Bash runs `mkdir` on a `.git`, at a checkout root, in a folder that holds rule files or
  with folders below it
- **THEN** the guard asks, since the folder that holds it reads as a checkout root
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given any policy, when Bash makes a .git folder, then the guard asks, since even an empty one makes a checkout root"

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

### Requirement: GUARD-09 — The ask names the approval that would cover the file

When the write guard asks before a rule file is written, its reason SHALL say how an approval
bears on it: that no approval can cover the file; or the records of the checkout that grant
nothing, with why, the open approvals that do not list it, and the record of an open change that
would cover it, written only on the owner's yes. While the policy says `stable`, the reason SHALL say
instead that approvals are off and that the owner answers the ask.

**Evidence:** `scripts/agent-harness/write-guard/approvals.mjs:339-389`, `scripts/agent-harness/write-guard/reasons.mjs:70-72`, `scripts/agent-harness/write-guard/reasons.mjs:188-189`

#### Scenario: no approval in the checkout

- **GIVEN** no approval in the checkout
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the reason names `openspec/changes/<change>/approval.json` as the record that would cover it, on the owner's yes
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "an ask with no approval names the record that would cover the file"

#### Scenario: an open approval that does not list the file

- **GIVEN** an open approval of `2026-12-05-lint` that lists `eslint.config.mjs`
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the reason names that approval and says it does not list the file
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "an ask beside an open approval names it and says it does not list the file"

#### Scenario: a malformed approval

- **GIVEN** an approval that does not parse
- **WHEN** the main session writes a rule file
- **THEN** the reason names the record and why it grants nothing
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "an ask beside a malformed approval says why it grants nothing"

#### Scenario: a pattern the guard cannot expand

- **GIVEN** an open approval that lists `eslint-local-rules/**`
- **WHEN** Bash removes `eslint-local-rules/**/x.mjs`
- **THEN** the guard asks, and the reason says it cannot tell which rule files the call writes
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash writes a pattern the guard cannot expand, then the guard asks and says it cannot tell which rule files the call writes"

#### Scenario: a stable policy

- **GIVEN** a policy at `stable`
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the reason says approvals are off and names no record
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given a stable policy, when the guard asks, then its reason says approvals are off and names no record"

### Requirement: GUARD-11 — The one-file check of a record

`pnpm write-guard:approval <path>` SHALL print the rule files a record grants and exit 0 when it
grants, and SHALL print why it grants nothing and exit 1 otherwise; while the policy says
`stable`, a record grants nothing, and the check says approvals are off.

**Evidence:** `scripts/agent-harness/write-guard/approval-check.mjs:36-70`, `scripts/agent-harness/write-guard/approval-check.mjs:72-92`

#### Scenario: a record that grants

- **GIVEN** a well-formed record of an open change
- **WHEN** the check runs on it
- **THEN** it prints each `ruleFiles` entry and exits 0
- **Test:** `scripts/agent-harness/write-guard/approval-check.test.mjs` › "a record that grants prints what it grants and exits 0"

#### Scenario: a record that grants nothing

- **GIVEN** a record of an archived change, and a malformed one
- **WHEN** the check runs on each
- **THEN** it prints why the record grants nothing and exits 1
- **Test:** `scripts/agent-harness/write-guard/approval-check.test.mjs` › "a record that grants nothing prints why and exits 1"

#### Scenario: a stable policy

- **GIVEN** a well-formed record of an open change and a policy at `stable`
- **WHEN** the check runs on it
- **THEN** it says approvals are off and exits 1
- **Test:** `scripts/agent-harness/write-guard/approval-check.test.mjs` › "a record under a stable policy grants nothing and says approvals are off"
