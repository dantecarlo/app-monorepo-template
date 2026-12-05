# Tasks: 2026-12-04-worktree-pruner-follow-ups

- [x] T1 — a folder is not finished with the default branch: the default branch passed to the orphan decision, its reason named · Requirements: PRUNE-13 · Commit: 6f7862f7
- [x] T2 — one bounded walk of an orphan folder reads its newest write, its `.git` and its files; "recent" is the newest write inside · Requirements: PRUNE-13 · Commit: 4c6646ca
- [x] T3 — an orphan folder holding a file nothing writes again is kept, naming the first files · Requirements: PRUNE-16, PRUNE-13 · Commit: 5cd0bcf0
- [x] T4 — a folder left by a failed removal is recorded; a later run finishes a recorded folder under the orphan gate and checks · Requirements: PRUNE-06, PRUNE-13, PRUNE-17 · Commit: 1f3a076e
- [x] T5 — `docs/harness.md` and the pruner row of `docs/code-standards.md` § 21 describe the orphan walk, the default branch rule and the leftover record · Requirements: none · Commit: 6d40bcd1
- [x] T6 — `verify-report.md`, then the archive to `openspec/changes/archive/2026-12-04-worktree-pruner-follow-ups/` as the last commit · Requirements: none · Commit: the archive commit
