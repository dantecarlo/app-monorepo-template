# Design: write-guard-approvals

## Decision

The owner's approval of an SDD change is a file of that change, `approval.json`, read by the
write guard from the checkout that holds the file being written. It is itself a rule file no
approval covers, so the one prompt that writes it is the approval. What can never be
pre-authorized is marked in the policy (`"approvable": false`, read from every entry a path
matches, so entry order cannot unmark it). The approval records and `.git` are rules the engine
holds, not policy entries: no edit of the policy can drop them, and since `pnpm run init` prunes
`openspec/changes/**` (the `template-maintainer` claim of `template.manifest.json`), a policy glob
for the records would match no file in a new project and fail the policy suite's check that
every glob matches one. Every check fails safe: a record the guard cannot read, or reads as
malformed, grants nothing and the guard asks as it does today.

## Options considered

| Option | For | Against |
| ------ | --- | ------- |
| `approval.json` in the open change folder (chosen) | Lives and dies with the change: archiving it ends the grant; reviewed in the same pull request; one prompt writes it | The guard reads a few more files when a rule file is hit |
| A list of approved paths in `.agents/contracts/write-guard.json` | One file to read | Each approval is a policy edit that outlives its change and must be undone by hand; it also opens the guard's own policy to routine edits |
| An environment variable naming the change | No file | Forbidden: no variable switches the guard off (`docs/harness.md` § 3f) |
| A record that counts only once committed | A record cannot be planted uncommitted | The hook spawns nothing, and reading the git index by hand is costly and brittle; the record is a rule file anyway, so writing it already asks |
| The non-approvable list held in the engine only | No edit of the policy can change it | A second list of guard files beside the policy; the policy flag keeps one list, and the engine holds only what the flag cannot protect (approval records, `.git`) |

**Which checkout.** A file is a rule file under each checkout that holds it (`scripts/agent-harness/write-guard/paths.mjs`), and a
worktree under `.claude/worktrees/` sits inside the main checkout. The approval must come from
each checkout under which the file is a rule. For the literal and folder globs every in-flight
change touches (`eslint.config.mjs`, `eslint-local-rules/**`, `.claude/skills/**`,
`.agents/contracts/**`), only the worktree's own checkout matches. A `**/` glob
(`**/*allowlist*.json`) matches from the enclosing checkout too, so an allowlist in a nested
worktree still asks: the safer side, and allowlists are what the LAW refuses most.

**Narrow globs.** The decision-time check is the guarantee: a file a non-approvable entry matches
is never covered, whatever the glob. The record check refuses early what it can see: a wildcard
in the first segment, and a `ruleFiles` entry that, read as a path, matches a non-approvable glob,
or that matches a sample path of one (`.agents/**` reaches `.agents/hooks.json`).

**Folders.** A write that rewrites a folder holding rule files (`rm -r eslint-local-rules`) is
never covered: the guard cannot tell from a glob whether every file it would rewrite is listed.

## Why this one

It is the proposal the owner approved on 2026-12-05, and it keeps the guard's two invariants:
nothing an agent writes switches the guard off without a prompt, and every failure falls back to
asking. The grant is scoped to one change, one checkout and the files listed, and it ends when
the change is archived.
