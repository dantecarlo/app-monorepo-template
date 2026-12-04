# Proposal: the reaper's lock knows its holder by pid and start time, and an unreadable lock expires

> **Status:** archived — 2026-12-03

## Why

The killing reaper runs at every session start under one lock (REAP-11). Two defects leave every
later run ending nothing:

- **An unreadable lock reads as held forever.** A lock file whose read fails with `EPERM`, as
  Windows answers for a file whose ACL denies the read and for one another run is deleting, reads
  as held at every run, and the hour after which a held lock is taken over never comes, because
  the run never reaches the age check. A read that fails with `EACCES`, as POSIX answers for the
  same file, throws instead, so every `--kill` run fails.
- **A reused pid holds the lock up to an hour.** A lock is taken over only when no process runs
  with the pid it names. When the reaper that wrote it died and the OS gave its pid to another
  process, as Windows does quickly, that process keeps the lock until it is an hour old.

Both were found reviewing the reaper port (template PR #85); Certifipago's lock has the same two
paths.

The owner's words, verbatim:

- 2026-12-03 (translated from Spanish), relayed by the main template session: "I approve it all,
  and also start the services work and the rest the Arquitecto has been advancing, so we leave a
  solid base".

## What changes

- `scripts/agent-harness/reaper/lock.mjs` reads a lock or a guard whose read fails with `EPERM`
  or `EACCES` as one whose holder cannot be read: it reads as running, as a lock that names no pid
  does, so it is taken over once it is older than an hour, under the guard, by removing it. A
  removal that fails is raised, so the run fails naming the lock instead of ending nothing in
  silence. A lock whose age cannot be read either still reads as held, as before.
- `scripts/agent-harness/reaper/reap.mjs` judges a held lock older than the reaper's bound by its
  holder's identity, pid and start time, the identity REAP-12 already reads before a kill: it lists
  the processes once, and when no process runs with the lock's pid, or the one that does started
  after the lock was written, the holder ended and the run takes the lock over. A lock younger
  than the bound is never listed for, so the runs that start together pay no listing.

## Out of scope

- **A lock file whose ACL denies reading its attributes too**: its age cannot be read, so it
  still reads as held. Removing it is the owner's.
- **A wall clock set back between a holder's start and its lock write**: the holder then reads as
  started after its lock, and a run past the bound takes a live holder's lock; its release still
  removes only its own token.

## Affected specs

- harness/process-reaper — modifies REAP-11.

