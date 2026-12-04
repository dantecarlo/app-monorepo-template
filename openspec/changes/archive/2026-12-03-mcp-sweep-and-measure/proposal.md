# Proposal: the MCP launcher sweeps orphans, the reaper knows a launcher server, and `pnpm mcp:measure` counts them

> **Status:** archived — 2026-12-03

## Why

The reaper ends a dead session's orphans only at a Claude Code `SessionStart` (REAP-09): a long
session never sweeps again, and a client that runs no hook (Codex, OpenCode, Copilot,
`docs/harness.md` § 3g "Not covered") never sweeps at all. Every MCP client a project wires to the
catalog starts `node scripts/mcp/launch.mjs <name>`, so the launcher is the one place every client
passes through. And the reaper cannot end an orphaned launcher server: the OS shows its command
line as `node scripts/mcp/launch.mjs <name>`, whatever `process.argv` the launcher then sets, and
no `mcp-server` match entry of `.agents/contracts/process-reaper.json` names that script. Nothing
in the template measures how many MCP-server processes a machine runs, so neither the area gate
of MCP-10 nor a sweep can be shown to save anything.

Certifipago merged the fix in #959 (merge `9fdf247a1`, 2026-11-26): an orphan sweep inside its
launcher, a launcher match entry in its reaper contract, and `pnpm mcp:measure`, beside a shared
documentation-server proxy, plus #1010, which pins that proxy's packages. This change ports what
the template's architecture holds, adapted to its names and seams, and leaves the rest out below
with the reason, for the owner to decide.

The owner's words:

- 2026-11-26 (translated from Spanish), in Certifipago's Arquitecto chat, asked whether to add
  the launcher's line to the reaper contract: "I approve it, and let's validate it"
- 2026-12-03 (translated from Spanish), relayed by the main template session: "I approve it all,
  and also start the services work and the rest the Arquitecto has been advancing, so we leave a
  solid base"
- 2026-12-03 (translated from Spanish), relayed by the main template session: "let's adapt it if
  it is correct against the architecture; if not, we have to see how to do it"

The reaper contract is a rule file. These approvals are the owner's request to change it, by
exactly one match entry and the `what` that names it, so the LAW "A rule is not edited to fit the
work" lets it through.

## What changes

- **The launcher sweeps orphans** (harness/mcp). Once `scripts/mcp/launch.mjs` has found the
  server, its area starts it and its entry is installed, and before it imports that entry, it
  runs the reaper's command with `--kill --quiet` through `runBounded` with a 5 s bound, its
  output captured and dropped. It sweeps at most once every 10 minutes per machine (a stamp file
  under the OS temp directory, written when a sweep ends) and one launcher at a time (a lock file
  beside it, taken through the reaper's `takeLock`, taken over when its holder ended or it is
  older than the bound plus 5 s). A sweep that fails, outlasts its bound or throws writes one
  stderr line, and the server starts as it would without it; nothing reaches stdout, the server's
  MCP channel. The lock and the bounded runner import `@app/tooling`, so the launcher imports them
  only when a sweep runs: a tree with no install still loads it, and a missing entry still names
  `pnpm install`. MCP-11 says the one child the launcher starts is that sweep.
- **The reaper knows a launcher server** (harness/process-reaper). The `mcp-server` family gains
  one match entry, node running `scripts/mcp/launch.mjs`, and its `what` names it. A launcher
  server is ended only as an orphan of that family; one whose session runs, another node script
  and a test run of the launcher are not.
- **`pnpm mcp:measure`** (harness/mcp). `scripts/mcp/measure.mjs` lists the machine's processes
  through the reaper's lister and prints, per group, how many node processes run a catalog server
  through the launcher (`launch:<name>`) or straight from `node_modules/<package>/`
  (`direct:<package>`, shadcn only with its `mcp` argument), with their memory, a total, and the
  number of `claude`, `codex` and `opencode` sessions that are no desktop app's Electron process.
  It changes nothing, and exits 1 only when the list cannot be read. Its tests run inside the
  existing `mcp:launch:test` step, whose `node --test scripts/mcp/*.test.mjs` already reads every
  suite of the folder.
- **The docs.** `docs/mcp.md` gains "The orphan sweep" and "Measuring the servers";
  `docs/harness.md` § 3g and its § 3c `verify:mcp-docs` row name the sweep and the launcher entry;
  `docs/code-standards.md` § 21 names the sweep in the two rows that describe the reaper and the
  launcher; `docs/maps/global-map.md` lists the measure script; and the parity ledger of
  `docs/INIT_AND_HARNESS_PLAN.md` records #959 and #1010 with what was not ported.

## Out of scope

- **The shared documentation servers** of #959: a `shared` catalog list naming
  `http://127.0.0.1:3710` URLs, written into `.codex/config.toml` and `opencode.json`, and the gate
  that refuses a URL off that origin. The template keeps a machine's port out of the repository,
  so it stays portable (`docs/mcp.md`, "Why the shared URL lives at user level"), and it projects
  no MCP server into Codex or OpenCode ("Not wired yet: Codex and OpenCode"). Building it would
  reverse both; the owner decides the shape first.
- **The pins of #1010**: `@upstash/context7-mcp` 4.7.3 and `@lottiefiles/creator-mcp` 0.2.3 live in
  Certifipago's per-machine proxy folder (its .agents/user-scope/windows/), and its LottieFiles
  server is registered by hand at local scope. The template ships no per-machine folder and leaves
  running the proxy to the person ("Optional: one shared copy of the documentation servers"), so
  those pins would have no catalog entry, no updater and no gate. `react-native-docs-mcp` 0.2.1 is
  already the template catalog's pin.
- **The launchers by area**: already in the template (MCP-10 to MCP-12).
- **A live sweep**: no test runs the real reaper in kill mode or starts a real MCP server; the
  tests replace the reaper's command with a stand-in. Certifipago's verify report of
  `2026-11-25-mcp-by-area` records one live orphaned launcher ended by its reaper and one live
  launcher kept.
- **A separate `mcp:measure:test` script**: `mcp:launch:test` already runs it, and a second
  script would run the suite twice.

## Affected specs

- `openspec/specs/harness/mcp/spec.md`: added MCP-15 and MCP-16; modified MCP-11.
- `openspec/specs/harness/process-reaper/spec.md`: added REAP-14.
