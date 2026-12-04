# Verify report: 2026-12-03-mcp-sweep-and-measure

> **Verified:** 2026-12-03 at `45106e86`

## Scenarios

| Requirement | Scenario                                                 | Test                                                                                                                                                  | Result      |
| ----------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| MCP-15      | a stale or missing stamp sweeps once                     | `scripts/mcp/launch.test.mjs` › "the launcher sweeps orphans once when its stamp is missing or stale"                                                 | green       |
| MCP-15      | a fresh stamp sweeps nothing                             | `scripts/mcp/launch.test.mjs` › "a fresh sweep stamp starts the server with no sweep"                                                                 | green       |
| MCP-15      | a sweep that fails or hangs                              | `scripts/mcp/launch.test.mjs` › "a sweep that fails or outlasts its bound still starts the server, silent on stdout"                                  | green       |
| MCP-15      | two launchers start at once                              | `scripts/mcp/launch.test.mjs` › "two launchers starting together run one sweep"                                                                       | green       |
| MCP-15      | a lock its holder left                                   | `scripts/mcp/launch.test.mjs` › "a sweep lock whose holder ended or that outlived its bound is taken over"                                            | green       |
| MCP-15      | a server that does not start, in a tree with no install  | `scripts/mcp/launch.test.mjs` › "in a tree with no node_modules a held server exits 0 and a server of the session names pnpm install"                 | green       |
| MCP-15      | a real sweep                                             | Not covered                                                                                                                                           | not covered |
| MCP-16      | a launcher server                                        | `scripts/mcp/measure.test.mjs` › "a launcher server is grouped by the name after launch.mjs, from a quoted Windows path and a POSIX path"              | green       |
| MCP-16      | a server run from node_modules                           | `scripts/mcp/measure.test.mjs` › "a server run straight from node_modules is grouped by its catalog package"                                          | green       |
| MCP-16      | a package with its own server arguments                  | `scripts/mcp/measure.test.mjs` › "a package with serverArgs counts only when its arguments start with them (shadcn's mcp)"                             | green       |
| MCP-16      | a process that only mentions one                         | `scripts/mcp/measure.test.mjs` › "a process that only mentions the launcher or a package is no MCP server"                                            | green       |
| MCP-16      | the counts                                               | `scripts/mcp/measure.test.mjs` › "measure counts each group and its memory, and a total over every group"                                             | green       |
| MCP-16      | the sessions                                             | `scripts/mcp/measure.test.mjs` › "sessions count claude, codex and opencode by name, leaving out an Electron app and its helpers"                      | green       |
| MCP-16      | the report                                               | `scripts/mcp/measure.test.mjs` › "the report names the Windows lister and prints one line per group, the total and the sessions"                      | green       |
| MCP-16      | the report                                               | `scripts/mcp/measure.test.mjs` › "the report names the POSIX lister, and a machine with no MCP server prints a zero total"                             | green       |
| MCP-16      | a list that cannot be read                               | `scripts/mcp/measure.test.mjs` › "a list that cannot be read exits 1 with one stderr line and no report"                                              | green       |
| MCP-16      | a catalog that cannot be read                            | `scripts/mcp/measure.test.mjs` › "an unreadable catalog is named on stderr and launcher servers are still counted"                                    | green       |
| MCP-16      | the command and its suite                                | `scripts/mcp/measure.test.mjs` › "mcp:measure is a script of the root package.json, and mcp:launch:test runs this suite"                               | green       |
| MCP-16      | the real listing                                         | Not covered                                                                                                                                           | not covered |
| MCP-11      | the fixture entry records what it ran with               | `scripts/mcp/launch.test.mjs` › "the launcher imports the pinned entry in its own process with the server's argv"                                     | green       |
| MCP-11      | every real catalog entry                                 | `scripts/mcp/launch.test.mjs` › "every catalog server resolves to its entry file inside its package"                                                  | green       |
| MCP-11      | a real server starts                                     | Not covered                                                                                                                                           | not covered |
| REAP-14     | an orphaned launcher server                              | `scripts/agent-harness/reaper/plan.test.mjs` › "an orphaned launcher server is an mcp-server orphan"                                                  | green       |
| REAP-14     | a launcher server with its session                       | `scripts/agent-harness/reaper/plan.test.mjs` › "a launcher server whose session still runs is left alone"                                             | green       |
| REAP-14     | another script, or a test run of the launcher            | `scripts/agent-harness/reaper/plan.test.mjs` › "an orphaned node process that runs another script is not a launcher server"                           | green       |
| REAP-14     | another script, or a test run of the launcher            | `scripts/agent-harness/reaper/plan.test.mjs` › "an orphaned test run of the launcher is not a launcher server"                                        | green       |
| REAP-14     | a real orphaned launcher                                 | Not covered                                                                                                                                           | not covered |

The suites ran at `45106e86`: `pnpm mcp:launch:test` exit 0 (27 tests, 27 pass, the launcher's 16
and the measure's 11) and `pnpm reap:test` exit 0 (129 tests, 129 pass). Each new test was seen
red before its code: the orphan case of REAP-14 without the contract entry, the six MCP-15 cases
without the sweep, and the MCP-16 cases without `scripts/mcp/measure.mjs`. Mutants of the
launcher (the sweep call removed, the lock imported statically, the stamp ignored, the bound's
outcome ignored, the lock released before the stamp is written) and five of the measure each
turned a named case red.

## Gate

- `pnpm validate`: not run in this worktree, 2026-12-03. The machine caps heavy gates, and the
  session that started this change runs the full gate before the pull request.

## Not verified

- MCP-15, a real sweep: no test runs the real reaper in kill mode; every case replaces its
  command with a stand-in.
- MCP-16, the real listing: every case reads an injected process table.
- MCP-11, a real server starts: the template installs none of the catalog servers.
- REAP-14, a real orphaned launcher: no reaper ran in kill mode here; Certifipago's change
  2026-11-25-mcp-by-area records its live run on 2026-11-26.
