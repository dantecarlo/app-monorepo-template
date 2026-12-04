# Tasks: 2026-12-03-mcp-sweep-and-measure

T1 comes first: the launcher's sweep is worth running only once the reaper can end an orphaned
launcher server. Each task is one commit, test first.

- [x] T1 — The reaper contract's launcher entry: one `mcp-server` match entry of `.agents/contracts/process-reaper.json` for node running `scripts/mcp/launch.mjs`, and its `what`; the four `scripts/agent-harness/reaper/plan.test.mjs` cases, the orphan case seen red without the entry · Requirements: REAP-14 · Commit: e265507e
- [x] T2 — The launcher's sweep: `sweepOrphans` in `scripts/mcp/launch.mjs` (stamp, lock through `takeLock`, the reaper's command through `runBounded`, both imported only when a sweep runs), called after the entry check and before the import; `scripts/mcp/launch.test.mjs` runs every launcher over a scratch tree holding the reaper modules, `@app/tooling`'s two files, a stand-in for the reaper's command and its own temp directory, plus the six new cases · Requirements: MCP-15, MCP-11 · Commit: 37d96a43
- [x] T3 — `pnpm mcp:measure`: `scripts/mcp/measure.mjs`, its root script, and `scripts/mcp/measure.test.mjs`, which the `mcp:launch:test` step already runs · Requirements: MCP-16 · Commit: b5561daa, 45106e86
- [x] T4 — The docs: `docs/mcp.md` § The orphan sweep and § Measuring the servers, `docs/harness.md` § 3g and its § 3c `verify:mcp-docs` row, the two rows of `docs/code-standards.md` § 21, `docs/maps/global-map.md`, and the parity ledger row of `docs/INIT_AND_HARNESS_PLAN.md` naming what was not ported · Requirements: none · Commit: 19e600cd
- [x] T5 — The verify report, then the archive: the deltas merged into `openspec/specs/harness/mcp/spec.md` (its Governs line gains `scripts/mcp/measure.mjs`) and `openspec/specs/harness/process-reaper/spec.md`, the evidence filled with `path:line`, the folder moved to `openspec/changes/archive/2026-12-03-mcp-sweep-and-measure/` · Requirements: MCP-11, MCP-15, MCP-16, REAP-14 · Commit: 89ccf47b, then the archive commit that moves this folder

<!--
A task names every requirement it satisfies. When it is done, tick it and write the short sha of
the commit that holds it: "- [x] T1 — … · Requirements: CORE-04 · Commit: 1a2b3c4".
A task that touches no requirement (a migration of data, a doc) says "Requirements: none".
-->
