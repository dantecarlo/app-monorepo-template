# Tasks: write-guard-approvals

Each task is built test first. The guard's suites run with
`node --test scripts/agent-harness/write-guard/*.test.mjs`; the full `pnpm validate` runs in CI.

- [x] T1 — `approvals.mjs`: read the approvals of one checkout (open changes only, proposal open, `change` its own folder), validate a record, and say whether a checkout-relative rule path is covered and, when not, why; the host reads files and folders lazily, once per call; `policy.mjs` validates the `approvable` flag and holds the approval records' rule beside `.git`, and a path is locked when any entry it matches says `"approvable": false` · Requirements: GUARD-05, GUARD-06, GUARD-07, GUARD-08 · Commit: e1a458f6
- [x] T2 — the policy file: `"approvable": false` on the guard's own entries and a `.agents/contracts/write-guard.json` entry ahead of `.agents/contracts/**`; the real-policy case · Requirements: GUARD-05 · Commit: 20bdab00
- [x] T3 — `target.mjs` and `decide.mjs`: a covered rule file is judged as any other repository path, under every checkout that holds it; read-only and surface agents unchanged; `mentions.mjs` asks only for an uncovered rule path; `decide.approvals.test.mjs` · Requirements: GUARD-01, GUARD-02, GUARD-03, GUARD-04, GUARD-05, GUARD-06, GUARD-10 · Commit: 68ef0236
- [x] T4 — `reasons.mjs`: the ask names the approval that would cover the file, the open approvals that do not list it, the records that grant nothing and why, or that no approval can cover it · Requirements: GUARD-09 · Commit: 7d61d027
- [x] T5 — `approval-check.mjs` and `pnpm write-guard:approval <path>`, with its test; the live host reads folders and text from the disk (`paths.mjs`), proven end to end by `claude-hook.approvals.test.mjs` · Requirements: GUARD-11 · Commit: c9200199
- [x] T6 — how agents apply it: `openspec/templates/approval.json`, the `## Rule files` section of `openspec/templates/proposal.md`, the `sdd` skill (propose lists the rule files; the record is written only on the owner's yes; what to do when the build needs an unlisted file), `openspec/README.md`, `docs/harness.md` § 3f and the guard's § 21 row of `docs/code-standards.md`, and the global-map rows of the new files, whose manifest globs already own them · Requirements: none · Commit: 4ada1588
- [x] T7 — verify report and archive: the delta written as `openspec/specs/harness/write-guard/spec.md` with its evidence, its row in `openspec/README.md` § 2.1 and its manifest line · Requirements: none · Commit: c26e5a58
- [x] T8 — the review of the pull request: a Bash or PowerShell write of an SDD change folder itself asks (`CHANGE_FOLDER_RULE` in `policy.mjs`, held for shell targets, the archive folder apart), so a change built elsewhere and copied in, or an archived change moved back, cannot plant a record unasked; a `ruleFiles` entry grants nothing when it could share a path with a locked file under any expansion (`globsIntersect` in `approvals.mjs`); a pattern the guard cannot expand that could name an approval record asks (`ruleMet` in `globs.mjs` reads the engine's rules); tests for a Bash and a writer-agent write of a record, a worktree nested under the checkout, the negation of an unlisted file and the note for an unexpandable pattern · Requirements: GUARD-05, GUARD-06, GUARD-07, GUARD-09 · Commit: 804b106a
- [x] T9 — the amendment: the proposal's What changes and Out of scope, the delta and the living spec, this file, the verify report, `docs/harness.md` § 3f and the docs that cite the guard · Requirements: none · Commit: the amendment commit

<!--
A task names every requirement it satisfies. When it is done, tick it and write the short sha of
the commit that holds it.
-->
