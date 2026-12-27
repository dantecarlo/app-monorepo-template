# Tasks: write-guard-bypass-deny

Each task is built test first. The guard's suites run with
`node --test scripts/agent-harness/write-guard/*.test.mjs`, one suite at a time while the machine
is shared; the full `pnpm validate` runs in CI.

- [x] T1 — the live check: how each guard ask of three `bypassPermissions` sessions was let through, from Claude Code's own transcripts. A Bash ask, and an Edit or Write outside `.claude/`, reached a prompt; an Edit or Write into `.claude/` was approved by the mode; a hook deny blocked. The evidence goes into the verify report · Requirements: GUARD-12 · Commit: 616ec6ae
- [x] T2 — `decide.mjs` and `reasons.mjs`: in `bypassPermissions`, an Edit, Write or NotebookEdit the guard would ask about, into a `.claude/` folder of its checkout or of the user's home, becomes a deny naming the Bash route and a session outside bypass mode; `decide.mode.test.mjs` and the end-to-end case of `claude-hook.test.mjs` · Requirements: GUARD-01, GUARD-12 · Commit: 3aacd85b
- [x] T3 — the switch: `policy.mjs` reads `approvals` (`build`, else `stable`); `approvals.mjs` reads no record at `stable`; the ask's reason and `approval-check.mjs` say approvals are off; `.agents/contracts/write-guard.json` says `build` · Requirements: GUARD-04, GUARD-09, GUARD-11, GUARD-13 · Commit: 5dd3c820
- [x] T4 — `scripts/init-project.mjs` sets the new project's `approvals` to `stable`, in place, with its test · Requirements: GUARD-13 · Commit: 9a28e905
- [x] T5 — the shell judge: a `git mv` or `mv` of a change folder to its own name in the archive, and a `mkdir`, say nothing; every other change-folder write still asks · Requirements: GUARD-05 · Commit: d6e94430
- [x] T6 — the agent path: the `sdd` skill (the record counts only at `build`), `openspec/README.md` § 3.2, `docs/harness.md` § 3f, and the guard's § 21 row with a wrong/right recipe in `docs/code-standards.md` · Requirements: none · Commit: d6e94430
- [x] T7 — verify report, with T1's evidence, and archive · Requirements: none · Commit: this one

<!--
A task names every requirement it satisfies. When it is done, tick it and write the short sha of
the commit that holds it.
-->
