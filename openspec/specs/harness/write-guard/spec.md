# harness/write-guard — living spec

> **Governs:** `scripts/agent-harness/write-guard`, `scripts/agent-harness/no-force/codex-hook.mjs`, `scripts/agent-harness/no-force/opencode-plugin.mjs`, `.agents/contracts/write-guard.json`, `.agents/hooks.json`, `.codex/hooks.json`, `.opencode/plugins`
> **ID prefix:** `GUARD`
> **Derived from:** `docs/harness.md`, `AGENTS.md`
> **Verified against the code:** 2026-12-27 at `b079dc37`

## Purpose

The write-guard unit of the harness holds the LAW "A rule is not edited to fit the work": in
Claude Code, Codex CLI and OpenCode it asks the human before a rule file of `.agents/contracts/write-guard.json` is
written, refuses a read-only agent's writes, and, while an SDD change the owner approved is open,
leaves unasked the rule files that change's `approval.json` lists, as long as the policy's switch
says approvals count. This spec states that decision contract and the approvals; the Bash and
PowerShell readers behind it stay described by `docs/harness.md` § 3f and their own suites. Which
agent is read-only or holds a surface comes from `.agents/agent-context.json`, and the change
folders an approval sits in follow the lifecycle of `openspec/README.md`.

## Requirements

### Requirement: GUARD-01 — A write of a rule file is asked

The write guard SHALL ask the human before the main session, a writer, a surface agent or an
unlisted agent writes a rule file of `.agents/contracts/write-guard.json`, with a reason that
names the file, the glob it matches, what that glob guards and the LAW it protects, unless an
approval covers the file (GUARD-04); in `bypassPermissions` a file-tool write into a `.claude/`
folder is refused instead (GUARD-12).

**Evidence:** `scripts/agent-harness/write-guard/target.mjs:174-186`, `scripts/agent-harness/write-guard/reasons.mjs:56-58`, `scripts/agent-harness/write-guard/hook-io.mjs:39-46`, `scripts/agent-harness/write-guard/decide.mjs:200-202`

#### Scenario: the main session writes a rule file

- **GIVEN** no approval in the checkout
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the guard asks, naming the file, its glob, what it guards, the policy and the LAW
- **Test:** `scripts/agent-harness/write-guard/decide.test.mjs` › "an ask names the rule, the file, the LAW and how to proceed"

### Requirement: GUARD-02 — A read-only agent is refused, approval or not

The write guard SHALL refuse every write inside the repository by an agent whose entry in
`.agents/agent-context.json` says `writes: false`, a rule file or not, whatever an approval lists.

**Evidence:** `scripts/agent-harness/write-guard/target.mjs:164-173`, `scripts/agent-harness/write-guard/decide.mjs:176-181`

#### Scenario: a read-only agent writes a rule file

- **GIVEN** the read-only `validator`
- **WHEN** it writes `AGENTS.md`
- **THEN** the guard refuses, citing the LAW and saying to report the change
- **Test:** `scripts/agent-harness/write-guard/decide.test.mjs` › "a read-only deny of a rule file cites the LAW and says to report the change"

#### Scenario: a read-only agent writes an approved rule file

- **GIVEN** an open approval that lists `eslint.config.mjs`
- **WHEN** the read-only `validator` writes it
- **THEN** the guard refuses
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval that lists a rule file, when a read-only agent writes it, then the guard refuses"

### Requirement: GUARD-03 — The guard never allows, and an error lets nothing through

The write guard SHALL print only an ask or a deny, never an allow. It SHALL turn an error into a
deny for a policed agent and an ask for anyone else, an engine that cannot load or throws among
them, and an error before its payload is read, a hook body that cannot load, into a deny for
everyone.

**Evidence:** `scripts/agent-harness/write-guard/decide.constant.mjs:46`, `scripts/agent-harness/write-guard/decide.mjs:229-241`, `scripts/agent-harness/write-guard/hook-io.mjs:39-46`, `scripts/agent-harness/write-guard/hook.mjs:45-63`, `scripts/agent-harness/write-guard/claude-hook.mjs:25-45`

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
- **Test:** `scripts/agent-harness/write-guard/claude-hook.test.mjs` › "END TO END: a hook whose ${module} cannot load refuses every caller, naming the error and the recovery"

### Requirement: GUARD-04 — An open approval lets a listed rule file be written unasked

While the policy says `build` (GUARD-13), the write guard SHALL leave unasked a write, by the main session, a writer or an unlisted agent,
of a rule file that an approval of an open change of its checkout lists (GUARD-06, GUARD-07), and
SHALL judge that file as any other path of the repository.

**Evidence:** `scripts/agent-harness/write-guard/target.mjs:89-99`, `scripts/agent-harness/write-guard/target.mjs:174-195`, `scripts/agent-harness/write-guard/approvals.mjs:289-329`, `scripts/agent-harness/write-guard/policy.mjs:84-87`, `scripts/agent-harness/write-guard/approvals.mjs:317-319`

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

**Evidence:** `.agents/contracts/write-guard.json:5-9`, `scripts/agent-harness/write-guard/policy.constant.mjs:29-61`, `scripts/agent-harness/write-guard/policy.mjs:100-138`, `scripts/agent-harness/write-guard/policy.mjs:192-202`, `scripts/agent-harness/write-guard/globs.mjs:221-249`, `scripts/agent-harness/write-guard/approvals.mjs:92-108`, `scripts/agent-harness/write-guard/approvals.mjs:301-321`, `scripts/agent-harness/write-guard/approvals.mjs:336-344`, `scripts/agent-harness/write-guard/writers.constant.mjs:25-36`, `scripts/agent-harness/write-guard/writers.folders.mjs:40-58`, `scripts/agent-harness/write-guard/writers.folders.mjs:112-136`, `scripts/agent-harness/write-guard/shell.git.mjs:121-124`, `scripts/agent-harness/write-guard/writers.mjs:274-280`, `scripts/agent-harness/write-guard/writers.mjs:285-288`, `scripts/agent-harness/write-guard/target.mjs:174-178`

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

### Requirement: GUARD-06 — Only an open change of the file's own checkout grants

An approval SHALL grant only from `openspec/changes/<change>/approval.json` of a checkout that
holds the target, where `<change>` is not `archive` and its `proposal.md` says
`> **Status:** open`, and a target that is a rule file under several checkouts that hold it SHALL
be covered only when an approval of each of them lists it.

**Evidence:** `scripts/agent-harness/write-guard/approvals.mjs:230-247`, `scripts/agent-harness/write-guard/approvals.mjs:253-271`, `scripts/agent-harness/write-guard/approvals.mjs:312-328`

#### Scenario: an archived change

- **GIVEN** an approval under `openspec/changes/archive/<change>/` that lists `eslint.config.mjs`
- **WHEN** the main session writes `eslint.config.mjs`
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an approval in an archived change, when the main session writes a file it lists, then the guard asks"

#### Scenario: a proposal that is not open

- **GIVEN** an approval whose change's `proposal.md` says `> **Status:** archived — 2026-12-05`
- **WHEN** the approvals of the checkout are read
- **THEN** that record grants nothing
- **Test:** `scripts/agent-harness/write-guard/approvals.test.mjs` › "an approval whose proposal is not open grants nothing"

#### Scenario: another checkout

- **GIVEN** an open approval in a sibling checkout that lists `eslint.config.mjs`
- **WHEN** the main session writes `eslint.config.mjs` of this checkout
- **THEN** the guard asks
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an approval in another checkout, when the main session writes the same rule file here, then the guard asks"

#### Scenario: a worktree nested under the checkout

- **GIVEN** an open approval of a worktree nested under the checkout that lists `eslint.config.mjs`
- **WHEN** the main session writes that worktree's `eslint.config.mjs`, and again with the approval in the outer checkout only
- **THEN** the guard says nothing the first time and asks the second
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an approval in a worktree nested under the checkout, when the main session writes that worktree's rule file, then the guard says nothing"

### Requirement: GUARD-07 — A record grants only when it is well formed

An approval record SHALL grant nothing unless it is a JSON object with exactly the keys `change`,
`approvedBy`, `date`, `words` and `ruleFiles`, and an optional `$comment`; its `change` names its
own folder; `date` is a `YYYY-MM-DD` day; `approvedBy` and `words` are non-empty; and `ruleFiles`
is a non-empty list of checkout-relative paths or globs, each with no wildcard in its first
segment, no `..`, `~` or backslash, and sharing no path, under any expansion of either glob, with
a file GUARD-05 names.

**Evidence:** `scripts/agent-harness/write-guard/approvals.mjs:110-162`, `scripts/agent-harness/write-guard/approvals.mjs:168-218`

#### Scenario: not JSON

- **GIVEN** an `approval.json` that does not parse
- **WHEN** the approvals of the checkout are read
- **THEN** it grants nothing, and the problem names the file and why
- **Test:** `scripts/agent-harness/write-guard/approvals.test.mjs` › "a record that is not JSON grants nothing and says why"

#### Scenario: a record copied from another change

- **GIVEN** a record whose `change` names a folder other than its own
- **WHEN** the approvals are read
- **THEN** it grants nothing
- **Test:** `scripts/agent-harness/write-guard/approvals.test.mjs` › "a record whose change names another folder grants nothing"

#### Scenario: an unknown key

- **GIVEN** a record that holds `rulefiles` instead of `ruleFiles`
- **WHEN** the approvals are read
- **THEN** it grants nothing
- **Test:** `scripts/agent-harness/write-guard/approvals.test.mjs` › "a record with an unknown key grants nothing"

#### Scenario: a glob that starts with a wildcard

- **GIVEN** a record whose `ruleFiles` holds `**/*.mjs`
- **WHEN** the approvals are read
- **THEN** it grants nothing
- **Test:** `scripts/agent-harness/write-guard/approvals.test.mjs` › "a ruleFiles entry with a wildcard in its first segment makes the record grant nothing"

#### Scenario: a glob that reaches a file of the guard

- **GIVEN** a record whose `ruleFiles` holds `.agents/**`
- **WHEN** the approvals are read
- **THEN** it grants nothing, since the glob reaches `.agents/hooks.json`
- **Test:** `scripts/agent-harness/write-guard/approvals.test.mjs` › "a ruleFiles glob that reaches a file no approval covers makes the record grant nothing"

#### Scenario: a glob that could reach a file of the guard

- **GIVEN** a record whose `ruleFiles` holds `.claude/settings.*`
- **WHEN** the approvals are read
- **THEN** it grants nothing, since the glob shares `.claude/settings.json` with `.claude/settings*.json`
- **Test:** `scripts/agent-harness/write-guard/approvals.test.mjs` › "a ruleFiles glob that could match a file no approval covers under any expansion makes the record grant nothing"

### Requirement: GUARD-08 — Approvals in one checkout stay separate

Each approval of a checkout SHALL grant only the files it lists, and a record that grants nothing
SHALL leave every other approval of the checkout granting.

**Evidence:** `scripts/agent-harness/write-guard/approvals.mjs:259-270`, `scripts/agent-harness/write-guard/approvals.mjs:289-292`, `scripts/agent-harness/write-guard/approvals.mjs:322-326`

#### Scenario: two approvals

- **GIVEN** one open approval that lists `eslint.config.mjs` and another that lists `knip.json`
- **WHEN** coverage is read for each, and for `AGENTS.md`
- **THEN** each file is covered by the approval that lists it, and `AGENTS.md` by none
- **Test:** `scripts/agent-harness/write-guard/approvals.test.mjs` › "two open approvals each grant only the files they list"

#### Scenario: a broken approval beside a valid one

- **GIVEN** a malformed approval and a valid one that lists `eslint.config.mjs`
- **WHEN** coverage is read for `eslint.config.mjs`
- **THEN** the valid one covers it
- **Test:** `scripts/agent-harness/write-guard/approvals.test.mjs` › "a malformed approval leaves a valid one beside it granting"

### Requirement: GUARD-09 — The ask names the approval that would cover the file

When the write guard asks before a rule file is written, its reason SHALL say how an approval
bears on it: that no approval can cover the file; or the records of the checkout that grant
nothing, with why, the open approvals that do not list it, and the record of an open change that
would cover it, written only on the owner's yes. While the policy says `stable`, the reason SHALL say
instead that approvals are off and that the owner answers the ask.

**Evidence:** `scripts/agent-harness/write-guard/approvals.mjs:346-397`, `scripts/agent-harness/write-guard/reasons.mjs:56-58`, `scripts/agent-harness/write-guard/reasons.mjs:174-175`, `scripts/agent-harness/write-guard/approvals.mjs:387`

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

### Requirement: GUARD-10 — A command the guard cannot read is asked only for an uncovered rule path

For a Bash or PowerShell command the guard cannot read, the write guard SHALL ask only when the
command names a rule path no approval covers.

**Evidence:** `scripts/agent-harness/write-guard/mentions.mjs:51-57`, `scripts/agent-harness/write-guard/reasons.mjs:174-175`

#### Scenario: only listed files named

- **GIVEN** an open approval that lists `eslint.config.mjs`
- **WHEN** Bash runs a program the guard does not know, naming `eslint.config.mjs`
- **THEN** the guard prints nothing
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash runs an unknown program that names only listed rule files, then the guard says nothing"

#### Scenario: a listed and an unlisted file named

- **GIVEN** an open approval that lists `eslint.config.mjs`
- **WHEN** Bash runs a program the guard does not know, naming `eslint.config.mjs` and `AGENTS.md`
- **THEN** the guard asks, naming `AGENTS.md`
- **Test:** `scripts/agent-harness/write-guard/decide.approvals.test.mjs` › "Given an open approval, when Bash runs an unknown program that names a listed and an unlisted rule file, then the guard asks about the unlisted one"

### Requirement: GUARD-11 — The one-file check of a record

`pnpm write-guard:approval <path>` SHALL print the rule files a record grants and exit 0 when it
grants, and SHALL print why it grants nothing and exit 1 otherwise; while the policy says
`stable`, a record grants nothing, and the check says approvals are off.

**Evidence:** `scripts/agent-harness/write-guard/approval-check.mjs:37-78`, `scripts/agent-harness/write-guard/approval-check.mjs:80-100`, `scripts/agent-harness/write-guard/approval-check.mjs:63-69`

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

### Requirement: GUARD-12 — In bypass mode, a file-tool write into `.claude/` is refused

When the payload's `permission_mode` is `bypassPermissions`, the write guard SHALL refuse, instead
of asking, an Edit, Write or NotebookEdit it would ask about whose target sits in a `.claude/`
folder at any depth of its path, a checkout's or the user-level `~/.claude/`; the files of a
checkout Claude Code keeps under .claude/worktrees/ are read without that part of the path. A call
into such a folder that the guard cannot judge SHALL be refused too. The reason SHALL keep the ask's reason and name the route that reaches
the owner: the same write through a Bash command, whose ask prompts in this mode, or a session
outside bypass mode. Every other ask SHALL stay an ask, in every mode.

**Evidence:** `scripts/agent-harness/write-guard/decide.mjs:77-90`, `scripts/agent-harness/write-guard/decide.mjs:200-202`, `scripts/agent-harness/write-guard/decide.mjs:230-241`, `scripts/agent-harness/write-guard/decide.constant.mjs:58-61`, `scripts/agent-harness/write-guard/target.constant.mjs:20-25`, `scripts/agent-harness/write-guard/target.mjs:108-114`, `scripts/agent-harness/write-guard/reasons.mjs:183-188`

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

- **GIVEN** `permission_mode` `bypassPermissions` and a worktree under .claude/worktrees/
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
- **WHEN** the main session writes .claude/launch.json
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

**Evidence:** `.agents/contracts/write-guard.json:3`, `scripts/agent-harness/write-guard/policy.constant.mjs:9-12`, `scripts/agent-harness/write-guard/policy.mjs:84-87`, `scripts/agent-harness/write-guard/approvals.mjs:317-319`, `scripts/init-project.mjs:252-268`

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

**Evidence:** `scripts/agent-harness/write-guard/runtime-calls.mjs:43-68`, `scripts/agent-harness/write-guard/patch-paths.mjs:16-34`, `scripts/agent-harness/write-guard/stdin-text.mjs:35-141`, `scripts/agent-harness/write-guard/shell.programs.mjs:208-260`, `scripts/agent-harness/write-guard/codex-answer.mjs:41-70`, `scripts/agent-harness/write-guard/engine.mjs:19-29`, `scripts/agent-harness/write-guard/decide.mjs:71-75`, `scripts/agent-harness/write-guard/paths.mjs:430-452`, `scripts/agent-harness/hooks-projection.mjs:188-219`, `scripts/agent-harness/no-force/codex-hook.mjs:25-28`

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

**Evidence:** `scripts/agent-harness/write-guard/runtime-calls.mjs:54-125`, `scripts/agent-harness/write-guard/opencode-plugin.mjs:66-102`, `scripts/agent-harness/write-guard/opencode-plugin.mjs:112-155`, `scripts/agent-harness/no-force/opencode-plugin.mjs:46-54`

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

**Evidence:** `.agents/contracts/write-guard.json:54-78`, `scripts/agent-harness/hooks-projection.mjs:200-244`, `scripts/agent-harness/projection-manifest.constant.mjs:11-28`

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

**Evidence:** `scripts/agent-harness/write-guard/stdin-text.mjs:35-141`, `scripts/agent-harness/write-guard/shell.programs.mjs:168-198`, `scripts/agent-harness/write-guard/shell.programs.mjs:274-294`, `scripts/agent-harness/no-force/command.mjs:137-153`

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
