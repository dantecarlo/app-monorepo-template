# Tasks: write-guard-bypass-deny

Each task is built test first. The guard's suites run with
`node --test scripts/agent-harness/write-guard/*.test.mjs`; the full `pnpm validate` runs in CI.

- [ ] T1 — the live check, first, in an interactive Claude Desktop session: whether a hook ask reaches a prompt in `bypassPermissions` and in `acceptEdits`, for Bash and for Edit apart; whether a hook deny blocks in `bypassPermissions`; whether `auto` prompts; and the `permission_mode` each mode sends. A mode that puts the prompt before the owner moves back to ask · Requirements: GUARD-12 · Commit: —
- [ ] T2 — `decide.mjs` and `reasons.mjs`: the payload's `permission_mode` turns every ask into a deny outside `default` and `plan`, with the way forward in the reason; `decide.mode.test.mjs` and the end-to-end case of `claude-hook.approvals.test.mjs` · Requirements: GUARD-01, GUARD-12 · Commit: —
- [ ] T3 — the shell judge: a `git mv` or `mv` of a change folder to its own name in the archive, and a `mkdir`, say nothing; every other change-folder write still asks · Requirements: GUARD-05 · Commit: —
- [ ] T4 — `approve.mjs` and `pnpm write-guard:approve <change>`: reads the proposal's `## Rule files`, checks the list as a record would, prints it, asks y/N on a terminal and writes `approval.json`; `approve.test.mjs` · Requirements: GUARD-13 · Commit: —
- [ ] T5 — the guard refuses the approve command to every agent under every spelling it reads · Requirements: GUARD-14 · Commit: —
- [ ] T6 — the agent path: the `sdd` skill's step 8 (the owner runs the command; the skill never writes the record), `openspec/README.md` § 3.2, `docs/harness.md` § 3f, the guard's § 21 row and a wrong/right recipe in `docs/code-standards.md` · Requirements: none · Commit: —
- [ ] T7 — verify report, with the live check's evidence, and archive · Requirements: none · Commit: —

<!--
A task names every requirement it satisfies. When it is done, tick it and write the short sha of
the commit that holds it.
-->
