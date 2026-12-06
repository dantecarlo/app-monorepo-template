# harness/write-guard — living spec

> **Governs:** `scripts/agent-harness/write-guard`, `.agents/contracts/write-guard.json`
> **ID prefix:** `GUARD`
> **Derived from:** `docs/harness.md`, `AGENTS.md`
> **Verified against the code:** 2026-12-06 at `4ada1588`

## Purpose

The write-guard unit of the harness holds the LAW "A rule is not edited to fit the work": in
Claude Code it asks the human before a rule file of `.agents/contracts/write-guard.json` is
written, refuses a read-only agent's writes, and, while an SDD change the owner approved is open,
leaves unasked the rule files that change's `approval.json` lists. This spec states that decision
contract and the approvals; the Bash and PowerShell readers behind it stay described by
`docs/harness.md` § 3f and their own suites. Which agent is read-only or holds a surface comes
from `.agents/agent-context.json`, and the change folders an approval sits in follow the
lifecycle of `openspec/README.md`.

## Requirements

### Requirement: GUARD-01 — A write of a rule file is asked

The write guard SHALL ask the human before the main session, a writer, a surface agent or an
unlisted agent writes a rule file of `.agents/contracts/write-guard.json`, with a reason that
names the file, the glob it matches, what that glob guards and the LAW it protects, unless an
approval covers the file (GUARD-04).

**Evidence:** `scripts/agent-harness/write-guard/target.mjs:172-175`, `scripts/agent-harness/write-guard/reasons.mjs:70-72`, `scripts/agent-harness/write-guard/claude-hook.mjs:74-81`

#### Scenario: the main session writes a rule file

- **GIVEN** no approval in the checkout
- **WHEN** the main session writes `AGENTS.md`
- **THEN** the guard asks, naming the file, its glob, what it guards, the policy and the LAW
- **Test:** `scripts/agent-harness/write-guard/decide.test.mjs` › "an ask names the rule, the file, the LAW and how to proceed"

### Requirement: GUARD-02 — A read-only agent is refused, approval or not

The write guard SHALL refuse every write inside the repository by an agent whose entry in
`.agents/agent-context.json` says `writes: false`, a rule file or not, whatever an approval lists.

**Evidence:** `scripts/agent-harness/write-guard/target.mjs:162-171`, `scripts/agent-harness/write-guard/decide.mjs:166-171`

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

The write guard SHALL print only an ask or a deny, never an allow, and SHALL turn an error into a
deny for a policed agent and an ask for anyone else.

**Evidence:** `scripts/agent-harness/write-guard/decide.mjs:62`, `scripts/agent-harness/write-guard/decide.mjs:218-227`, `scripts/agent-harness/write-guard/claude-hook.mjs:74-81`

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

### Requirement: GUARD-04 — An open approval lets a listed rule file be written unasked

The write guard SHALL leave unasked a write, by the main session, a writer or an unlisted agent,
of a rule file that an approval of an open change of its checkout lists (GUARD-06, GUARD-07), and
SHALL judge that file as any other path of the repository.

**Evidence:** `scripts/agent-harness/write-guard/target.mjs:99-109`, `scripts/agent-harness/write-guard/target.mjs:172-184`, `scripts/agent-harness/write-guard/approvals.mjs:273-310`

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

### Requirement: GUARD-05 — What no approval covers

The write guard SHALL ask before a write of a file no approval can cover, whatever an approval
lists: a rule file any of whose matching policy entries says `"approvable": false` (the guard's
policy, its agent context, its hook source and settings, its engine and the modules it loads, the
no-force hook), every approval record, a `.git` below a checkout root, a user-level settings file,
and a folder that holds rule files.

**Evidence:** `.agents/contracts/write-guard.json:4-8`, `scripts/agent-harness/write-guard/policy.mjs:89-107`, `scripts/agent-harness/write-guard/approvals.mjs:84-100`, `scripts/agent-harness/write-guard/approvals.mjs:285-302`, `scripts/agent-harness/write-guard/approvals.mjs:317-325`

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

**Evidence:** `scripts/agent-harness/write-guard/approvals.mjs:214-231`, `scripts/agent-harness/write-guard/approvals.mjs:237-255`, `scripts/agent-harness/write-guard/approvals.mjs:296-309`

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

### Requirement: GUARD-07 — A record grants only when it is well formed

An approval record SHALL grant nothing unless it is a JSON object with exactly the keys `change`,
`approvedBy`, `date`, `words` and `ruleFiles`, and an optional `$comment`; its `change` names its
own folder; `date` is a `YYYY-MM-DD` day; `approvedBy` and `words` are non-empty; and `ruleFiles`
is a non-empty list of checkout-relative paths or globs, each with no wildcard in its first
segment, no `..`, `~` or backslash, and reaching no file GUARD-05 names.

**Evidence:** `scripts/agent-harness/write-guard/approvals.mjs:104-151`, `scripts/agent-harness/write-guard/approvals.mjs:157-202`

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

### Requirement: GUARD-08 — Approvals in one checkout stay separate

Each approval of a checkout SHALL grant only the files it lists, and a record that grants nothing
SHALL leave every other approval of the checkout granting.

**Evidence:** `scripts/agent-harness/write-guard/approvals.mjs:243-254`, `scripts/agent-harness/write-guard/approvals.mjs:273-276`, `scripts/agent-harness/write-guard/approvals.mjs:303-307`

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
would cover it, written only on the owner's yes.

**Evidence:** `scripts/agent-harness/write-guard/approvals.mjs:333-383`, `scripts/agent-harness/write-guard/reasons.mjs:70-72`, `scripts/agent-harness/write-guard/reasons.mjs:188-189`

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

### Requirement: GUARD-10 — A command the guard cannot read is asked only for an uncovered rule path

For a Bash or PowerShell command the guard cannot read, the write guard SHALL ask only when the
command names a rule path no approval covers.

**Evidence:** `scripts/agent-harness/write-guard/mentions.mjs:51-57`, `scripts/agent-harness/write-guard/reasons.mjs:188-189`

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
grants, and SHALL print why it grants nothing and exit 1 otherwise.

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
