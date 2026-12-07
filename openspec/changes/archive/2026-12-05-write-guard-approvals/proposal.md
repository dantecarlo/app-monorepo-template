# Proposal: the write guard honours an approved SDD change

> **Status:** archived — 2026-12-06

## Why

The write guard (`docs/harness.md` § 3f) asks the human before every write of a rule file, the
main session's included. That is right for an edit nobody asked for, and wrong for the work of an
SDD change the owner has already approved: on 2026-12-05 four sessions were building approved
rule changes (the layer contract, skill completeness and two lint-hardening proposals), and each
rule-file write stopped its session until the owner approved that one file by hand. The guard has
no record of an approval, so it cannot tell the two apart. Nor does the guard have a living spec:
its contract is held by `docs/harness.md` § 3f and its tests only.

The owner's words, verbatim:

- 2026-12-05 (translated from Spanish): "Yes", in answer to this proposal of the template main
  session: "when you approve an SDD change, that change declares which rule files it will touch,
  and the guard stops asking you about those files. It keeps asking about any other." The owner
  accepted its tradeoff: a mistake inside a declared file is no longer stopped at write time, and
  is seen in the pull request instead.
- 2026-12-05 (translated from Spanish), the standing rule on every rule: each ships with how
  agents apply it, so the ask's reason names the approval that would cover the file, the `sdd`
  skill says when and how to write the record, and a one-file check of a record is documented.
- 2026-12-05 08:08 (translated from Spanish): "Give this priority 0".

**The approval.** The owner's "Yes" of 2026-12-05 08:06, relayed by the template main session,
approved this design as briefed, the parts below; the main session relayed that it stands as the
approval of this proposal. The refinements this proposal makes inside that design, each with its
reason in `design.md`, only narrow what an approval grants: a record names its own change and
grants only while that change's proposal is open, a covered file is still held to an agent's
surface, and the files no approval covers include everything the guard reads or loads.

## What changes

1. **The approval record.** An open change folder may hold `approval.json`: who approved
   (`approvedBy`), the day (`date`), the owner's words (`words`), the change it belongs to
   (`change`, its own folder's name) and `ruleFiles`, exact checkout-relative paths or narrow
   globs. The record is itself a rule file, so writing or widening it asks the owner once, and
   that prompt is the one approval. Its glob, `openspec/changes/**/approval.json`, is held by the
   engine as `.git` is, rather than listed in `.agents/contracts/write-guard.json`: no edit of
   the policy can drop it, and a project made from the template, whose `pnpm run init` prunes
   `openspec/changes/**`, keeps a policy whose every glob matches a file.
2. **What the guard skips.** A write of a rule file is not asked when an approval of an open,
   non-archived change of the checkout that holds the file lists it and the record is well
   formed. The file is then judged as any other repository path, so a surface agent writing it
   outside its surface is still refused. A file no approval lists still asks; an archived change
   grants nothing. A command the guard cannot read is asked only when it names a rule path no
   approval covers.
3. **What can never be pre-authorized.** These always ask: the guard's policy, its agent
   context, its engine and the modules it loads, `.agents/hooks.json`, `.claude/settings*.json`,
   the user-level settings, the no-force hook, a `.git` below a checkout root, a folder that
   holds rule files, and every approval record. A policy entry says so with
   `"approvable": false`; the approval records and `.git` are rules the engine holds, so no edit
   of the policy makes an approval cover approvals. A record whose `ruleFiles` could reach one of
   them, under any expansion of either glob, grants nothing. A Bash or PowerShell command that
   writes an SDD change folder itself (creates, copies, moves, pours or extracts into it, or
   removes it whole) asks too, since the record inside it is never seen by name: so a change
   built elsewhere and copied in, or an archived change moved back, asks. The archive step's move
   of a change into the archive folder asks once as well, since its source is a change folder; a
   move out cannot be told from a move in by its target alone. Added on 2026-12-06 after the
   review of the pull request found both ways in, under the owner's "Q1 - close it" of
   2026-12-05.
4. **Malformed or overlapping records.** A malformed record grants nothing, and the ask's reason
   says why. Several open approvals in one checkout stay separate: each grants only what it
   lists, and a broken one leaves the others granting.
5. **The other half of the guard.** A read-only agent (`writes: false`) stays refused, approval
   or not.
6. **How agents apply it.** The ask's reason names the record that would cover the file. The
   proposal template gains a `## Rule files` section; the `sdd` skill writes `approval.json` from
   it only after the owner's yes, and says what to do when the build needs a file it does not
   list. `pnpm write-guard:approval <path>` checks one record and prints what it grants or why it
   grants nothing. `docs/harness.md` § 3f, the § 21 row of the guard in `docs/code-standards.md`
   and `openspec/README.md` describe it.
7. **A living spec for the guard.** The guard gets `openspec/specs/harness/write-guard/spec.md`
   (prefix `GUARD`): its decision contract, already built and tested, and the approvals.

## Rule files

The rule files this change writes. Its own engine and policy are files no approval covers, so
every write below still asks the owner; the list documents the scope, as the record would.

- `.agents/contracts/write-guard.json`
- `scripts/agent-harness/write-guard/**`
- `.claude/skills/sdd/**`
- `template.manifest.json`

## Out of scope

- **Sessions running before the merge.** The hook runs the engine of the main checkout
  (`${CLAUDE_PROJECT_DIR}`), so approvals take effect once this merges and the main checkout
  holds it.
- **Whether a declared file was edited well.** That is the tradeoff the owner accepted: the pull
  request review reads it.
- **A git command that writes the working tree from a commit, a patch or the stash** without
  naming the record's path: `merge`, `pull`, `rebase`, `cherry-pick`, `revert`, `am`, `apply`,
  `stash pop` and `stash apply`, `reset --hard`, and a `checkout` or `switch` of another branch.
  The guard judges these by the paths their command line names, so an `approval.json` that such a
  commit, patch or stash entry holds reaches an open change unasked, and grants once its proposal
  is open. Asking on every such command would ask on every merge of main, which legitimately
  brings other changes' records; telling a record the owner approved from one a session made is a
  question of the record's authenticity, which this change does not answer.
- **A gate over approval records.** A malformed record fails safe (it grants nothing), so
  `verify:specs` does not read `approval.json`; the one-file check is the tool.
- **Runtimes other than Claude Code**, which run no adapter of the guard yet.

## Affected specs

- `openspec/specs/harness/write-guard` (new, prefix `GUARD`): added GUARD-01 to GUARD-11

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
-->
