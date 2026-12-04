# Verify report: reaper-lock-holder-identity

> **Verified:** 2026-12-03 at `a71c863b`

## Scenarios

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| REAP-11 | the lock is held | `scripts/agent-harness/reaper/reap.test.mjs` › "a second reaper finds the lock and exits 0 at once, ending nothing" | green |
| REAP-11 | a lock whose holder ended | `scripts/agent-harness/reaper/reap.test.mjs` › "a lock whose holder has ended is a reaper that died, and is taken over" | green |
| REAP-11 | a holder that stalls | `scripts/agent-harness/reaper/lock.test.mjs` › "a lock whose holder still runs is not taken over before an hour, however long its run stalls" | green |
| REAP-11 | a lock held for over an hour | `scripts/agent-harness/reaper/lock.test.mjs` › "a lock held for over an hour is taken over even when a process holds its pid" | green |
| REAP-11 | reading whether a holder runs | `scripts/agent-harness/reaper/lock.test.mjs` › "a holder is read as running from the pid its lock names, and a lock without one as running" | green |
| REAP-11 | two runs find the same lock | `scripts/agent-harness/reaper/lock.test.mjs` › "two runs that find the same lock's holder ended never both take it" | green |
| REAP-11 | a lock released during a takeover | `scripts/agent-harness/reaper/lock.test.mjs` › "a lock released and re-created during a takeover is never held twice" | green |
| REAP-11 | the release after a takeover | `scripts/agent-harness/reaper/lock.test.mjs` › "a release leaves a lock a later run took over" | green |
| REAP-11 | a guard left by a reaper that died | `scripts/agent-harness/reaper/lock.test.mjs` › "a guard left by a reaper that died is removed, and the next run takes the lock" | green |
| REAP-11 | a guard whose holder runs | `scripts/agent-harness/reaper/lock.test.mjs` › "a run that finds a takeover under way by a holder that runs takes nothing and leaves the lock" | green |
| REAP-11 | a guard replaced | `scripts/agent-harness/reaper/lock.test.mjs` › "a guard whose holder ended is removed only while it holds what the run read" | green |
| REAP-11 | two real processes | `scripts/agent-harness/reaper/lock.test.mjs` › "a reaper process that releases late leaves the lock another process took over" | green |
| REAP-11 | a removal that fails for another reason than a missing file | Not covered — `removePath` itself is tested in packages/tooling, but no reaper test makes | not covered |
| REAP-11 | a lock file another run is deleting | `scripts/agent-harness/reaper/lock.test.mjs` › "a lock file another run is deleting reads as held, not as a failure" | green |
| REAP-11 | a dry run | `scripts/agent-harness/reaper/reap.test.mjs` › "a dry run takes no lock" | green |
| REAP-11 | an unreadable lock | `scripts/agent-harness/reaper/lock.test.mjs` › "an unreadable lock reads as held for an hour, and is taken over after" | green |
| REAP-11 | an unreadable guard | `scripts/agent-harness/reaper/lock.test.mjs` › "an unreadable guard older than an hour is removed, and the next run takes the lock" | green |
| REAP-11 | a pid reused by a process that started after the lock | `scripts/agent-harness/reaper/reap.test.mjs` › "a lock whose pid now names a process that started after it is taken over" | green |
| REAP-11 | a holder that still runs past the bound | `scripts/agent-harness/reaper/reap.test.mjs` › "a lock whose holder still runs past the bound stays held" | green |

## Gate

- `pnpm reap:test`: 129 passed. The four new tests were red before their fix; three mutants of the
  identity check (the start-time comparison, the bound gate, the one lock read as ended) each fail
  one test.
- `ATL_TEMPLATE_SELF=1 pnpm validate`: exit 0, 2026-12-03, at `a0c4ba7e` — 74 steps in 701 s.

## Not verified

- A lock removal that fails for another reason than a missing file: no reaper test makes it fail
  (unchanged).
- A lock whose ACL denies reading its attributes too: its age cannot be read, so it stays held.
- A wall clock set back between a holder's start and its lock write.
