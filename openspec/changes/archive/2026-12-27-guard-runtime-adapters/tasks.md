# Tasks: guard-runtime-adapters

- [x] T1 — the adapters of both guards for Codex CLI and OpenCode, their wiring and the live check of 2026-12-05 · Requirements: GUARD-14, GUARD-15, GUARD-16 · Commit: 3ff9e287
- [x] T2 — main merged in: the modules under the hardening rules, and the three findings of the review, test first · Requirements: GUARD-14, GUARD-15, GUARD-16 · Commit: 20e442ab
- [x] T3 — OpenCode's context taken as one object, with one stand-in for both suites · Requirements: GUARD-15 · Commit: ab30c71e
- [x] T4 — the findings of an independent probe, test first: a patch and a command's stdin read as the shell does, a Windows call read in both languages, a reader no long line slows · Requirements: GUARD-14, GUARD-15, GUARD-17 · Commit: 9185a1be, 7cdf55ce, b079dc37
- [x] T5 — the docs, the verify report and the archive · Requirements: none · Commit: this one
