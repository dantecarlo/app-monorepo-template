# Spec-Driven Development — how a change is specified, built and recorded

**BINDING.** This document is the operating model for every change to this repository: when a
change needs a spec, which artifacts it leaves, who keeps the living specs true and what checks
them. The `sdd` skill ([.claude/skills/sdd/SKILL.md](../.claude/skills/sdd/SKILL.md)) holds the
procedure that applies it.

A large change leaves a record a reviewer can read in git: the request in the owner's words, the
requirements it adds, changes or removes, the tasks that built it and the checks that proved it.
The living specs document the system in parts a team can review one at a time.

| Folder                            | Holds                                                                             |
| ---- | --------- |
| `openspec/specs/`                 | The **living specs**: what the system does today, one file per architectural unit |
| `openspec/changes/<date>-<name>/` | One **change** in flight: its proposal, spec deltas, tasks and verify report      |
| `openspec/changes/archive/`       | Every change that finished or was discarded, with its reason                      |
| `openspec/templates/`             | The template of each artifact; copy, never invent a shape                         |
| `openspec/config.yaml`            | The testing capabilities and the artifact paths                                   |

## 1. Size decides the path

**A change is large when it adds, modifies or removes a requirement of a living spec**, or creates
a unit that has no spec yet: a new screen, table, function, port, channel or rule. A large change
runs the whole lifecycle of § 3.

**A change is small when it changes no requirement**: a bug fix that restores what a spec already
states, a copy fix, a refactor that keeps behaviour, tooling, a dependency bump. A small change
has no spec and no change folder; its commit and its pull request are the record.

The test is what the change does to the contract, not how many files it touches. A three-line
change to a retention period is large, because a requirement states the period; a forty-file
rename that keeps behaviour is small. When a fix shows that a living spec states behaviour the
code never had, correcting that requirement is a small change of its own, in its own commit.

## 2. The living specs

### 2.1 One spec per architectural unit

The specs follow the architecture, not features: the code is screen-centric with transversal
services ([docs/architecture/shared.md](../docs/architecture/shared.md)), so a feature has no
folder of its own to mirror. **The path of a spec mirrors the code it governs**, and a
requirement lives in the spec of the unit that enforces it. A change's spec deltas therefore land
where its diff lands. A flow that crosses units, such as sign-in to a guarded route, is several
requirements in several specs, each linking to its neighbour by ID.

| Spec | ID prefix |
| ---- | --------- |
| [packages/core](specs/packages/core/spec.md) | `CORE` |
| [packages/cloudflare](specs/packages/cloudflare/spec.md) | `CLOUDFLARE` |
| [packages/i18n](specs/packages/i18n/spec.md) | `I18N` |
| [packages/supabase](specs/packages/supabase/spec.md) | `SUPABASE` |
| [packages/tokens](specs/packages/tokens/spec.md) | `TOKENS` |
| [packages/tooling](specs/packages/tooling/spec.md) | `TOOLING` |
| [packages/ui-contracts](specs/packages/ui-contracts/spec.md) | `UIC` |
| [apps/web](specs/apps/web/spec.md) | `WEB` |
| [apps/mobile](specs/apps/mobile/spec.md) | `MOBILE` |
| [harness/mcp](specs/harness/mcp/spec.md) | `MCP` |
| [harness/dependency-seams](specs/harness/dependency-seams/spec.md) | `SEAM` |
| [harness/ticket-flow](specs/harness/ticket-flow/spec.md) | `TICKET` |
| [harness/process-reaper](specs/harness/process-reaper/spec.md) | `REAP` |
| [harness/updaters](specs/harness/updaters/spec.md) | `UPDATERS` |
| [harness/worktree-pruner](specs/harness/worktree-pruner/spec.md) | `PRUNE` |
| [harness/analytics](specs/harness/analytics/spec.md) | `ANLY` |
| [harness/screen-templates](specs/harness/screen-templates/spec.md) | `TMPL` |
| [harness/doc-drift](specs/harness/doc-drift/spec.md) | `DOCDRIFT` |
| [harness/manifest](specs/harness/manifest/spec.md) | `MANIFEST` |
| [harness/write-guard](specs/harness/write-guard/spec.md) | `GUARD` |
| [harness/architecture](specs/harness/architecture/spec.md) | `ARCH` |
| [harness/lint-rules](specs/harness/lint-rules/spec.md) | `LINT` |

Each spec's header is the one place that states what it governs, in its `Governs` lines (§ 2.2);
this table names the spec and its prefix only, so the two cannot drift apart.

A new spec adds its row here when it is written. A unit has one spec, with no exception: the
part an optional capability adds to it, such as the Sentry part of apps/web, sits inside that
spec, in a region the capability owns (§ 2.2).

Not specified yet: the rest of the agent harness and the validation gates, whose rules
[docs/code-standards.md](../docs/code-standards.md) § 21 maps one by one to the check that backs
each. The MCP catalog, its updater and its gate (harness/mcp) are the first harness unit with a
spec, the ticket flow's skills and checks (harness/ticket-flow) the second, the dependency
registry with its rule and gate (harness/dependency-seams) the third, the process reaper with
its contract, its command and its session hook (harness/process-reaper) the fourth, the
updater registry with its gate and its runner (harness/updaters) the fifth, the worktree
pruner with its removals, its orphan folders, its lock and its hook (harness/worktree-pruner)
the sixth, and the analytics standard with its skill and its lint rules (harness/analytics) the
seventh.

### 2.2 What a spec holds

The template is [templates/spec.md](templates/spec.md). Its header names what the spec governs
in one or more `> **Governs:**` lines, which every check reads as one list of the backticked
paths they name; at least one line names a path. Each requirement:

- has a stable ID with the spec's prefix (`CORE-03`), never reused once removed;
- states one observable behaviour with **SHALL**;
- cites its **evidence**: a backticked `path:line`, a migration, a policy or an ADR;
- has one or more **scenarios** in GIVEN / WHEN / THEN, each naming the **test** that proves it,
  or saying `Not covered` and why. A scenario is the acceptance criterion; the test is its proof.

**The part an optional capability adds to a unit**, such as the Sentry part of apps/web, stays
in the unit's spec, inside a region the capability owns, written with the grammar of
[docs/manifest.md](../docs/manifest.md) § Regions: the lines from a marker
`<!-- region <condition> -->` to the matching `<!-- endregion <condition> -->`, each marker
alone on its line, where the condition is one capability or several joined by `+`, sorted
(`region i18n+web-next`); the lines stay only while every capability it names is chosen. A region of the header holds the part's own `Governs` line, a region of the
Purpose its paragraph, and a region of the requirements its requirements, which take the next
free IDs of the unit's spec. The capability's prune drops those lines and the unit's prune
removes the whole spec, so either takes the part with the files it cites, and no capability
needs a spec of its own. A line of the header that cites a capability's document, such as a
`Derived from` line, sits in that capability's region as a line of its own, never with the core's
citations, so the prune leaves the `Governs`, `ID prefix` and `Verified against the code` lines.

A living spec is written from the code, never from intent. Behaviour the code shows and no
document records is written as observed. A contradiction between a document and the code is an
**open question** at the end of the spec, with both citations, for the owner to decide; the spec
does not resolve it.

## 3. The lifecycle of a large change

The phases run in one context, the main session, never as one subagent per phase.

| #   | Phase       | Artifact                                       | Done when                                                                                                                         |
| --- | ----------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Explore** | none                                           | the living specs of every unit the request touches are read, and the code behind them                                             |
| 2   | **Propose** | `proposal.md`                                  | why (the owner's words, verbatim, dated and in English), what changes, what is out of scope, the rule files it writes, the specs it affects |
| 3   | **Specify** | `specs/<spec path>/spec.md`                    | each added, modified or removed requirement is written as a delta, with its scenarios                                             |
| 4   | **Design**  | `design.md`, only for an architecture decision | the decision, its options and the reason; a decision that outlives the change is an ADR in `docs/decisions/` instead              |
| 5   | **Plan**    | `tasks.md`                                     | every task names the requirements it satisfies                                                                                    |
| —   | **Review**  | the first commit of the pull request           | the owner read the proposal and the deltas and said yes; nothing is built before                                                  |
| —   | **Record**  | `approval.json`, only when it lists rule files | the owner's yes is written down with the rule files the proposal lists, and `pnpm write-guard:approval` says what it grants (§ 3.2) |
| 6   | **Apply**   | code and tests                                 | each task is built test first: the scenario's test is seen red, then green; its commit is recorded in `tasks.md`                  |
| 7   | **Verify**  | `verify-report.md`                             | every scenario of the deltas maps to a test that ran green, and `pnpm validate` exits 0                                           |
| 8   | **Archive** | the last commit of the pull request            | the deltas are merged into `openspec/specs/` and the folder moves to `changes/archive/`                                           |

The living specs on `main` always describe the code on `main`: a change archives in its own pull
request, before the merge, so no merged change is left open.

**Nothing stays half done.** A change that will not be finished is discarded: its proposal
records `Status: discarded` with the reason, and the folder moves to the archive with no delta
merged.

**A finished change is archived, never deleted.** The archived proposal, tasks and verify report
are the record of a change that change-management controls ask for, SOC 2 CC8.1 and ISO/IEC
27001:2022 control 8.32, so the folder moves to `openspec/changes/archive/<date>-<name>/` and
stays.

### 3.1 How a delta is written

A delta file sits at the same path the living spec has, under the change's `specs/`, and holds
up to three sections ([templates/spec-delta.md](templates/spec-delta.md)):

- `## ADDED Requirements` — new requirements, with new IDs;
- `## MODIFIED Requirements` — the whole requirement as it will read, under its existing ID;
- `## REMOVED Requirements` — the ID and the reason.

Archiving applies them: added ones are appended, modified ones replace their namesake, removed
ones are deleted and their ID is never reused.

### 3.2 The approval of the rule files a change writes

A rule file is a path a glob of `.agents/contracts/write-guard.json` matches, and the write guard
asks the owner before every write of one (`docs/harness.md` § 3f). A change that writes rule
files lists them under the proposal's `## Rule files`, as exact paths or globs whose first
segment has no wildcard. On the owner's yes, and never before, the session copies
[templates/approval.json](templates/approval.json) into the change folder with that list and the
yes as the proposal quotes it; writing the record asks once, and that prompt is the approval.
`pnpm write-guard:approval openspec/changes/<change>/approval.json` checks it and prints what it
grants. Records count only while the `approvals` of `.agents/contracts/write-guard.json` says
`build`, the template's phase while its harness is being shaped. At `stable`, which a project
made by `/init` gets, no record counts and every rule-file write asks; flipping the switch is a
write of the guard's own policy, so it always asks the owner.

While the change is open, the guard skips the ask for a file the record lists and judges the
write as any other path: a read-only agent is still refused, and a surface agent outside its
surface too. Every other rule file still asks, and its reason names the
record that would cover it. A file of the guard itself, `.agents/hooks.json`,
`.claude/settings*.json`, every approval record and `.git` never take an approval, and an entry
that could reach one under any expansion makes the whole record grant nothing. A Bash or
PowerShell command that writes a change folder itself (copies, moves or pours one in, or removes
it) asks too, since the record inside is never seen by name. Two such writes stay silent: the
archive step's `git mv` of a change to its own name in the archive, which ends a grant and plants
none, and an empty `mkdir` of anything but a `.git`. The cost the owner accepted: a mistake
inside a listed file is caught in the pull request review, not at write time. Archiving the
change moves the record with it and ends the grant.

## 4. Who keeps it current

| Who                                    | Owns                                                                                                                                                    |
| ---- | --------- |
| **The owner**                          | Asks for the change, approves its proposal and deltas in the first commit, and the write of its approval record when it lists rule files (§ 3.2), decides every open question, merges the pull request |
| **The session that builds the change** | Sizes it, writes the change folder, builds it test first, verifies, archives; a small change that contradicts a spec stops and is resized               |
| **The `sdd` skill's `sync` mode**      | On request: re-checks one living spec, every requirement against its evidence, and reports the drift. The nine `sdd` evals state what each mode must do |
| **`verify:specs`**                     | The shape of every spec and change, and that every cited test exists and holds its quoted title (§ 5)                                                   |
| **`report:spec-drift`**                | Lists, in every `pnpm validate`, each living spec whose governed code changed after the commit on its `Verified against the code` line (§ 4.1), and fails it until each is synced |
| **`verify:doc-paths`**                 | That every backticked path a living spec cites exists and every `path:line` is inside its file, as it does for the docs, `AGENTS.md`, `README.md` and the skills (§ 5)                                  |
| **`report:doc-drift`**                 | Lists, in every `pnpm validate`, each doc under `docs/` whose governed code changed after its `Verified against the code` commit, as `report:spec-drift` does for the specs; `dev-ticket` and `qa-ticket` run it with `--touched-by` on a ticket's diff |
| **The pull request review**            | Reads the spec commit first; judges that the deltas say what the code does, and that every path a spec cites exists                                     |

### 4.1 Keeping the specs from drifting

A spec drifts when its code changes and its words do not. Two checks cover it, one deterministic
and one by an agent:

- **Which specs may have drifted** is deterministic. Each spec names the paths it governs and the
  commit it was last verified at. `pnpm report:spec-drift` lists every spec with a file under those
  paths that differs from that commit, committed or not, and runs inside every `pnpm validate`.
  It blocks: a change that touches governed code syncs the specs it moved before it merges, since
  a report nobody had to act on skipped the check it is (the LAW "A check is never forced or
  skipped", `AGENTS.md`). In the template a spec verified at a commit the clone does not hold
  fails, so CI checks out the whole history.
- **A project made from the template is measured from its birth.** Its
  `.agents/harness.config.json` names its own identity, and its history starts at the commit
  that first holds it: the one that commits what `pnpm run init` did. A project made with fresh
  history holds none of the template's commits, and one that kept them changed every governed
  file init renamed, so each spec is measured from that birth commit, or from its own verified
  commit when that one descends from the birth (a spec the project synced). Both kinds pass right
  after `pnpm run init`: until the birth is committed nothing is measured, since no commit holds
  the renamed tree. From the birth commit on, a real drift fails, and a shallow clone, which
  cannot show the birth, fails too.
- **Whether a spec is still true** takes an agent. `sync <spec>`, the `sdd` skill's mode, re-reads
  every requirement against its evidence, rewrites what the code no longer does, and moves the
  spec's `Verified against the code` line to the current commit, which takes it off the report.

**The cadence.** A large change re-verifies the specs it touches when it archives, so it never
leaves one stale. Every other stale spec, left by small changes, is re-verified before each
release: run `pnpm report:spec-drift` and `sync` every spec it lists, so no release ships on a
spec its code has moved past. The session that makes a small change may sync the spec it touched
in the same pull request, and does when the change touches a requirement's evidence.

**Still uncovered.** A stale spec may still be true, and a fresh one may have been wrong from the
start; no gate reads whether a sentence says what the code does. That stays with `sync` and with
the pull request review.

## 5. What enforces each rule

| Rule                                                                                                                                                                | Backed by                                                   | Not covered                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------- |
| A spec and a change have the template's shape: governed paths, unique prefixed IDs, SHALL, scenarios with GIVEN / WHEN / THEN, a test or `Not covered` per scenario | `verify:specs`                                              | whether the words are true                                          |
| A scenario's test exists, and its title is in that file                                                                                                             | `verify:specs`                                              | whether the test asserts what the scenario says                     |
| An open change has its proposal and tasks; a modified or removed ID exists in the living spec; a change with every task done has its verify report                  | `verify:specs`                                              | whether the owner approved it                                       |
| Every backticked path a spec cites exists, and every `path:line` names a line the file has                                                                          | `verify:doc-paths`, inside `pnpm validate`                  | whether the cited line holds what the requirement says: the pull request review and `sync` |
| The templates and the gate agree: each template, filled in, is accepted, and with a structural element removed is refused                                           | `verify:specs:test` (the template cases)                    | the verify report and design templates, whose content no gate reads |
| A spec whose governed code changed after its verified commit is listed; in a project made from the template, after its birth commit                                 | `report:spec-drift`, inside `pnpm validate`, blocking       | whether that spec is wrong, or a fresh one right: `sync`; a governed edit made before the birth is committed |
| A change that alters a requirement goes through this lifecycle, and a merged change is archived                                                                     | review, and `sync`                                          | no gate can see whether a diff changed a contract                   |
| While a change is open, only the rule files its approval record lists skip the write guard's ask, and a record that reaches a file of the guard grants nothing      | the write guard in Claude Code (`docs/harness.md` § 3f), and `write-guard:approval` for one record | a mistake inside a listed file, which the pull request review reads; a runtime with no PreToolUse hook; a record a git merge, pull, rebase, cherry-pick, apply or stash pop brings without naming it; whether the record was written after the owner's yes, which only its own ask shows |

## 6. Asking for something new

1. Ask in your own words. The session quotes them in the proposal, in English; a request
   written in another language is translated faithfully and marked with the language it came
   from, as in `2026-01-01 (translated from Spanish)`.
2. The session sizes the request against § 1 and says which path it takes.
3. For a large change you receive a pull request whose first commit is the proposal and the spec
   deltas. Read those; say yes, or say what to change.
4. The session builds it, task by task, test first, and adds the verify report.
5. The last commit archives the change and updates the living specs. You merge.

The `sdd` skill runs one mode at a time: `propose`, `apply`, `sync <spec>` or
`discard <change>`.
