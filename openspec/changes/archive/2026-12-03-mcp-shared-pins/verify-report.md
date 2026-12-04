# Verify report: 2026-12-03-mcp-shared-pins

> **Verified:** 2026-12-03 at `a058d1c7`

## Scenarios

| Requirement | Scenario                                    | Test                                                                                                                                                    | Result      |
| ----------- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| MCP-17      | a shared list the block lists               | `scripts/verify-mcp-docs.test.mjs` › "a shared pin the block lists passes"                                                                              | green       |
| MCP-17      | a shared list that is not a list            | `scripts/verify-mcp-docs.test.mjs` › "a shared list that is not an array is refused"                                                                    | green       |
| MCP-17      | an entry that is not a pin                  | `scripts/verify-mcp-docs.test.mjs` › "a shared entry that is not an object, or that lacks a field, is refused"                                          | green       |
| MCP-17      | an address committed with a pin             | `scripts/verify-mcp-docs.test.mjs` › "a shared pin with a field beyond name, package, version and entry is refused"                                     | green       |
| MCP-17      | a malformed pin                             | `scripts/verify-mcp-docs.test.mjs` › "a shared pin whose name, package, version or entry is malformed is refused"                                       | green       |
| MCP-17      | a pin taken twice                           | `scripts/verify-mcp-docs.test.mjs` › "a shared pin named like a catalog server, pinning a catalog server's package or listed twice is refused"          | green       |
| MCP-17      | a project server under a shared name        | `scripts/verify-mcp-docs.test.mjs` › "a .mcp.json server named like a shared pin is refused"                                                            | green       |
| MCP-17      | the committed catalog                       | Not covered                                                                                                                                             | not covered |
| MCP-18      | the updater lists a shared pin              | `scripts/update-mcp-docs.test.mjs` › "a shared pin is listed with its pin, the command a proxy runs and its latest release, and its bump is reported"   | green       |
| MCP-18      | a shared pin the block does not list        | `scripts/verify-mcp-docs.test.mjs` › "a shared pin missing from the block fails"                                                                        | green       |
| MCP-18      | a shared row that differs from the catalog  | `scripts/verify-mcp-docs.test.mjs` › "a shared pin whose row differs from the catalog fails"                                                            | green       |
| MCP-19      | the three clients                           | `scripts/mcp/shared.test.mjs` › "the entries of Claude Code, Codex and OpenCode name each shared pin at <origin>/servers/<name>/mcp"                     | green       |
| MCP-19      | a trailing slash                            | `scripts/mcp/shared.test.mjs` › "an origin with a trailing slash prints the same URLs as one without"                                                   | green       |
| MCP-19      | no origin                                   | `scripts/mcp/shared.test.mjs` › "an unset or empty ATL_MCP_SHARED_ORIGIN exits 1 naming the variable, and prints no entry"                              | green       |
| MCP-19      | an origin that is not one                   | `scripts/mcp/shared.test.mjs` › "an origin that is not an http or https origin exits 1 naming the variable, and prints no entry"                        | green       |
| MCP-19      | a catalog it cannot use                     | `scripts/mcp/shared.test.mjs` › "a catalog that cannot be read, or a shared list the gate refuses, exits 1 and prints no entry"                          | green       |
| MCP-19      | no shared pin                               | `scripts/mcp/shared.test.mjs` › "a catalog with no shared pin says so and exits 0"                                                                      | green       |
| MCP-19      | the command as a process                    | `scripts/mcp/shared.test.mjs` › "the command as a process prints the entries and writes nothing"                                                        | green       |
| MCP-19      | the command and its suite                   | `scripts/mcp/shared.test.mjs` › "mcp:shared is a script of the root package.json, and mcp:launch:test runs this suite"                                  | green       |
| MCP-19      | a client reaches the proxy                  | Not covered                                                                                                                                             | not covered |

The suites ran at `a058d1c7`: `pnpm verify:mcp-docs:test` exit 0 (53 pass, every red case also
red against the blinded gate), `pnpm mcp:docs:test` exit 0 (20 pass), `pnpm mcp:launch:test` exit
0 (35 pass) and `pnpm reap:test` exit 0 (129 pass). Each new test was seen red before its code:
the nine `verify-mcp-docs` cases before `scripts/mcp/shared.mjs` existed, the updater case before
the updater passed the shared pins to `listServers`, and the `shared.test.mjs` suite before
`runShared` existed. `pnpm verify:mcp-docs` passes over the committed tree, whose block
`pnpm mcp:docs` rewrote from the registry on 2026-12-03 (7 rows).

## Gate

- `ATL_TEMPLATE_SELF=1 pnpm validate` at `3a87d42f`, 2026-12-04: exit 0, PASS, the 75 steps of
  `.agents/contracts/gates.json`, profile standard, in 567.7 s.

## Not verified

- MCP-17, the committed catalog: no suite reads its shared list; `pnpm verify:mcp-docs` passed
  over it, here and in the gate above.
- MCP-19, a client reaching the proxy: no test starts a proxy or a client. The URL path
  `/servers/<name>/mcp` is the one Certifipago's `9fdf247a1` committed and ran against mcp-proxy;
  the three clients' file formats follow Certifipago's committed `.codex/config.toml` and
  `opencode.json` and the user-level `type: "http"` entry `docs/mcp.md` already described.
