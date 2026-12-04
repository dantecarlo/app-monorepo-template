# Delta: harness/process-reaper

> **Change:** `2026-12-03-reaper-lock-holder-identity`

## MODIFIED Requirements

### Requirement: REAP-11 — One killing reaper at a time

A reaper run with `--kill` SHALL first create its lock file under the OS temp directory
exclusively, holding its pid on the first line and a token unique to that acquisition on the
second, and exit 0 at once, ending nothing and saying so, when another reaper holds it; a lock
gone by the time the run reads it SHALL be created again, never taken over. A lock SHALL be taken
over only when its holder has ended, that is when no process runs with the pid its first line
names (`process.kill(pid, 0)` answers ESRCH), or when it is older than one hour: a holder that
still runs keeps its lock however long its run stalls, and a pid the run may not signal, or a lock
that names none, reads as running. A takeover SHALL run under an exclusive guard file beside the
lock, read the same way: the run that creates the guard checks the lock can still be taken over
and removes it only while it still holds the bytes the run read, so that two runs never both take
it. A guard whose holder has ended, or that is older than one hour, left by a reaper that died
holding it, SHALL be removed by the run that finds it only while it still holds what that run
read, and that run takes nothing. The run SHALL release its lock however it ends, removing it only
while it still holds its own token, and a dry run takes none. Every removal goes through
`removePath` (`@app/tooling/remove-path`), which counts a path already gone (ENOENT) as removed and
rethrows every other failure, never through `rmSync`'s `force: true`. A lock file that cannot be
created because another run is deleting it (`EPERM`, on Windows) reads as held, so the run exits 0 as
it does for any held lock. A lock or a guard whose read fails with `EPERM` or `EACCES`, as a file
another run is deleting or whose permissions deny the read answers, SHALL read as one whose holder
runs, as a lock that names no pid does: it is held while it is younger than an hour, and taken over
after, under the guard, by removing it; a removal that fails is raised. One whose age cannot be read
either reads as held. When the lock is held, a `--kill` run SHALL judge a lock older than the
reaper's bound (`boundSeconds`) by its holder's identity: it lists the processes once, and when no
process runs with the pid the lock names, or the one that does started after the lock was written,
its holder ended, and the run takes the lock over, treating only that lock's bytes as ended; a lock
younger than the bound is held without a listing. Whether a holder runs is injected
(`holderRunning`), as `fs`, `now` and `token` are.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the lock is held

- **GIVEN** a lock file another reaper wrote a moment ago
- **WHEN** the reaper runs with `--kill --quiet`
- **THEN** it spawns nothing, prints that another reaper holds the lock and exits 0
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a second reaper finds the lock and exits 0 at once, ending nothing"

#### Scenario: a lock whose holder ended

- **GIVEN** a lock file whose first line names a pid no process runs with
- **WHEN** the reaper runs with `--kill --quiet`
- **THEN** it takes the lock, ends the trees and removes the lock
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a lock whose holder has ended is a reaper that died, and is taken over"

#### Scenario: a holder that stalls

- **GIVEN** a lock written 31 s ago whose holder still runs
- **WHEN** a run takes the lock
- **THEN** it takes nothing, and the lock stays
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a lock whose holder still runs is not taken over before an hour, however long its run stalls"

#### Scenario: a lock held for over an hour

- **GIVEN** a lock written 61 minutes ago whose pid a process runs with
- **WHEN** a run takes the lock
- **THEN** it takes the lock over
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a lock held for over an hour is taken over even when a process holds its pid"

#### Scenario: reading whether a holder runs

- **GIVEN** a lock naming this process's pid, one naming a pid that ended, one naming a pid the
  run may not signal and one naming none
- **WHEN** the lock reads whether each holder runs
- **THEN** the first, third and last read as running and the second as ended
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a holder is read as running from the pid its lock names, and a lock without one as running"

#### Scenario: two runs find the same lock

- **GIVEN** a lock whose holder ended, and a second run that takes it over after the first run read
  its holder as ended
- **WHEN** the first run goes on
- **THEN** it takes nothing, and the lock still holds the second run's token
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "two runs that find the same lock's holder ended never both take it"

#### Scenario: a lock released during a takeover

- **GIVEN** a held lock its owner releases right after a run found it, and another run that
  creates a fresh lock while that run goes on
- **WHEN** the first run finishes
- **THEN** at most one of the two holds the lock
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a lock released and re-created during a takeover is never held twice"

#### Scenario: the release after a takeover

- **GIVEN** a run whose lock a later run took over after an hour
- **WHEN** the first run releases its lock
- **THEN** the later run's lock stays, and the later run's own release removes it
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a release leaves a lock a later run took over"

#### Scenario: a guard left by a reaper that died

- **GIVEN** a lock and a guard whose holders ended
- **WHEN** a run finds them, and then another run comes
- **THEN** the first removes the guard and takes nothing, and the next one takes the lock
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a guard left by a reaper that died is removed, and the next run takes the lock"

#### Scenario: a guard whose holder runs

- **GIVEN** a lock whose holder ended and a guard whose holder runs
- **WHEN** a run takes the lock
- **THEN** it takes nothing, and the lock and the guard stay
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a run that finds a takeover under way by a holder that runs takes nothing and leaves the lock"

#### Scenario: a guard replaced

- **GIVEN** a guard whose holder ended that another run replaces with its own after this run read
  it
- **WHEN** this run goes on
- **THEN** the other run's guard stays, and this run takes nothing
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a guard whose holder ended is removed only while it holds what the run read"

#### Scenario: two real processes

- **GIVEN** a process that holds the lock until it is told to release, a lock made older than an
  hour, and a second process that takes it over
- **WHEN** the first process releases
- **THEN** the lock still holds the second process's token
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a reaper process that releases late leaves the lock another process took over"

#### Scenario: a removal that fails for another reason than a missing file

- **GIVEN** a lock the run holds and a removal that fails with a code other than ENOENT
- **WHEN** the run releases it
- **THEN** the failure is raised, not swallowed
- **Test:** Not covered — `removePath` itself is tested in packages/tooling, but no reaper test makes
  the lock's removal fail

#### Scenario: a lock file another run is deleting

- **GIVEN** a lock file whose open fails with `EPERM` because another run is deleting it, and one
  whose open fails with `EACCES`
- **WHEN** a run takes the lock
- **THEN** the first reads as held and takes nothing, and the second is raised, not swallowed
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "a lock file another run is deleting reads as held, not as a failure"

#### Scenario: a dry run

- **GIVEN** a lock file another reaper holds
- **WHEN** the reaper runs as a dry run
- **THEN** it reports its plan as usual
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a dry run takes no lock"

#### Scenario: an unreadable lock

- **GIVEN** a lock file whose read fails with `EPERM`, and one whose read fails with `EACCES`,
  each written a moment ago, and the same two written over an hour ago
- **WHEN** a run takes the lock
- **THEN** it takes nothing from the two recent ones and raises nothing, and it takes the two old
  ones over
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "an unreadable lock reads as held for an hour, and is taken over after"

#### Scenario: an unreadable guard

- **GIVEN** a lock whose holder ended and a guard whose read fails, written over an hour ago
- **WHEN** a run finds them, and then another run comes
- **THEN** the first removes the guard and takes nothing, and the next one takes the lock
- **Test:** `scripts/agent-harness/reaper/lock.test.mjs` › "an unreadable guard older than an hour is removed, and the next run takes the lock"

#### Scenario: a pid reused by a process that started after the lock

- **GIVEN** a lock older than the reaper's bound whose pid a process runs with, which the listing
  shows started after the lock was written
- **WHEN** the reaper runs with `--kill --quiet`
- **THEN** it takes the lock over, ends the trees and removes the lock
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a lock whose pid now names a process that started after it is taken over"

#### Scenario: a holder that still runs past the bound

- **GIVEN** a lock older than the reaper's bound whose pid names the process that started before
  the lock was written
- **WHEN** the reaper runs with `--kill --quiet`
- **THEN** it lists the processes once, ends nothing and exits 0, and the lock stays
- **Test:** `scripts/agent-harness/reaper/reap.test.mjs` › "a lock whose holder still runs past the bound stays held"
