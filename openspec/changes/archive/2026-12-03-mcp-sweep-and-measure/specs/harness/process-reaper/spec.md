# Delta: harness/process-reaper

> **Change:** `2026-12-03-mcp-sweep-and-measure`

## ADDED Requirements

### Requirement: REAP-14 — A launcher server is an MCP server the reaper may end

The `mcp-server` family of `.agents/contracts/process-reaper.json` SHALL also match node running
the script `scripts/mcp/launch.mjs`, the command line the OS shows for a server the MCP launcher
started, whatever `process.argv` the launcher then sets, so that the reaper ends an orphaned
launcher server with its tree under the family's rules; it SHALL match neither a node process that
runs another script nor a test run of the launcher, and a launcher server whose session still
runs is no orphan. The entry is a change to a rule file the owner asked for, on 2026-11-26 in
Certifipago and on 2026-12-03 for the template, quoted in the change that added it
(openspec/changes/archive/2026-12-03-mcp-sweep-and-measure).

**Evidence:** written at apply time, when the code exists.

#### Scenario: an orphaned launcher server

- **GIVEN** a process table with an orphaned `node scripts/mcp/launch.mjs metro` older than the
  grace period
- **WHEN** the reaper plans
- **THEN** it plans that process as a candidate of the `mcp-server` family
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "an orphaned launcher server is an mcp-server orphan"

#### Scenario: a launcher server with its session

- **GIVEN** the same process whose parent is the running session
- **WHEN** the reaper plans
- **THEN** it plans nothing for it
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "a launcher server whose session still runs is left alone"

#### Scenario: another script, or a test run of the launcher

- **GIVEN** orphaned `node scripts/mcp/other.mjs metro` and `node --test scripts/mcp/launch.test.mjs`
- **WHEN** the reaper plans
- **THEN** neither is a candidate
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "an orphaned node process that runs another script is not a launcher server"
- **Test:** `scripts/agent-harness/reaper/plan.test.mjs` › "an orphaned test run of the launcher is not a launcher server"

#### Scenario: a real orphaned launcher

- **GIVEN** a launcher server whose session died, on a real machine
- **WHEN** the reaper runs with `--kill`
- **THEN** it ends that server's tree, and leaves a launcher whose session runs
- **Test:** Not covered — this port runs no reaper in kill mode; Certifipago's verify report of its change 2026-11-25-mcp-by-area records that live run on 2026-11-26, and a red run without the entry
