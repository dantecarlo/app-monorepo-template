# Tasks: 2026-12-03-mcp-shared-pins

T1 comes first: the block and the command read the shared list only once its rules hold. Each
task is one commit, test first.

- [x] T1 — The shared list and its rules: `parseSharedPins` in `scripts/mcp/shared.mjs`, called by `readSources` of `scripts/update-mcp-docs.mjs` (catalog problems) and listed by `listServers` of `scripts/mcp-docs.detect.mjs`; `scripts/verify-mcp-docs.mjs` holds the shared rows; the new `scripts/verify-mcp-docs.test.mjs` cases, seen red first · Requirements: MCP-17, MCP-18 · Commit: f6d6f980
- [x] T2 — The updater lists a shared pin: the `scripts/update-mcp-docs.test.mjs` case, seen red first, and what it needs · Requirements: MCP-18 · Commit: 645f2a8e
- [x] T3 — `pnpm mcp:shared`: `runShared` and the command in `scripts/mcp/shared.mjs`, its root script, and `scripts/mcp/shared.test.mjs`, which the `mcp:launch:test` step runs · Requirements: MCP-19 · Commit: af768d93
- [x] T4 — The pins and the docs: the `shared` list of `.agents/contracts/mcp-servers.json` with `context7` and `lottiefiles-creator`, the block of `docs/mcp.md` rewritten by `pnpm mcp:docs` and its § "Optional: one shared copy of the documentation servers", the `verify:mcp-docs` row of `docs/harness.md` § 3c, and `docs/maps/global-map.md` · Requirements: MCP-17 · Commit: a058d1c7
- [x] T5 — The verify report, then the archive: the deltas merged into `openspec/specs/harness/mcp/spec.md` (its Governs line gains `scripts/mcp/shared.mjs`), the evidence filled with `path:line`, the folder moved to `openspec/changes/archive/2026-12-03-mcp-shared-pins/` · Requirements: MCP-17, MCP-18, MCP-19 · Commit: e935119a, then the archive commit that moves this folder

<!--
A task names every requirement it satisfies. When it is done, tick it and write the short sha of
the commit that holds it: "- [x] T1 — … · Requirements: CORE-04 · Commit: 1a2b3c4".
A task that touches no requirement (a migration of data, a doc) says "Requirements: none".
-->
