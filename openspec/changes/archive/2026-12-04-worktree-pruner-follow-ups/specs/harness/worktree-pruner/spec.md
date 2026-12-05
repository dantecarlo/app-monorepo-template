# Delta: harness/worktree-pruner

> **Change:** `2026-12-04-worktree-pruner-follow-ups`

## ADDED Requirements

### Requirement: PRUNE-16 — An orphan folder holding files nothing writes again is kept

The pruner SHALL keep an orphan folder, with the reason `it holds files nothing writes again` and
the first five such paths named, that holds a file nothing writes again. It reads the folder's
files in the one walk of PRUNE-13 (no link followed) and counts a file as written again when its
path, relative to the folder, is an install or build output by the rule PRUNE-04 applies to an
ignored path (`node_modules/`, the build outputs at a root, `.husky/_/`, and an `.atl/` that holds
only `skill-registry.md` and `.skill-registry.cache.json`), or when the file is identical, by git's
blob hash, to the file the tip the folder was judged at holds at that path. Any other file, a
link or an empty folder that is not an output included, keeps the folder. A folder the walk cannot
finish is kept as PRUNE-13 keeps it. The decision is read again right before the delete, with
the checks PRUNE-13 reads again then, and a folder that gained such a file in the meantime is kept
with nothing deleted.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a file nothing writes again

- **GIVEN** an orphan folder, old and with a merged branch, holding a file its branch's tip does
  not hold
- **WHEN** a run finishes orphan folders
- **THEN** the folder is kept with the reason and the file's path, and the file and the branch stay
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder holding a file nothing writes again is kept, named, and stays"

#### Scenario: outputs and files the tip holds

- **GIVEN** an orphan folder holding `node_modules/` and, besides, a file with the bytes its
  branch's tip holds at that path
- **WHEN** a run finishes orphan folders
- **THEN** the folder is deleted with its branch
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder holding only install and build outputs and files its branch tip holds goes"

#### Scenario: a file changed since the tip

- **GIVEN** an orphan folder holding a file at a path the tip holds, with other bytes
- **WHEN** a run finishes orphan folders
- **THEN** the folder is kept as holding files nothing writes again, and the file stays
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder holding a file whose bytes differ from its branch tip is kept"

#### Scenario: a file written after the decision

- **GIVEN** an orphan folder judged finishable that gains such a file before its delete
- **WHEN** the run reaches its delete
- **THEN** the folder is kept and nothing is deleted
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder that gains a file nothing writes again by the time of its delete is kept, and nothing is deleted"

### Requirement: PRUNE-17 — A folder a removal left behind is recorded, and a later run finishes it

When PRUNE-06 counts a worktree as removed and its folder stays after the fourth try, the pruner
SHALL append one record to `prune-leftovers.json` in the repository's common git directory: the
folder's real path, the branch and the tip the worktree was judged at, and the time. A run that
finishes orphan folders (PRUNE-14's gate, unchanged) SHALL read the file and judge each recorded
folder that still exists under the worktree root as it judges an orphan folder (PRUNE-13 and
PRUNE-16), a record of a folder elsewhere being left as it is, with the record's
branch and tip in place of a branch found by the folder's name, the branch being already
deleted: the folder is deleted and announced as PRUNE-13 states and the record is dropped; no
branch is deleted again. A recorded folder that is kept stays recorded, with its reason printed
as for an orphan folder. A record whose folder no longer exists is dropped. A file that cannot be
read or parsed, or a record with a field missing, SHALL finish nothing from it, print one line
saying so with the file's path, and be left as it is; it never fails the run and never stops the
other orphan folders. Writing the file never fails the removal it follows: a write that fails
prints one line naming the folder and the error.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a leftover is recorded

- **GIVEN** a merged worktree whose removal leaves its folder on disk after every try
- **WHEN** the pruner runs
- **THEN** the folder is named as staying and `prune-leftovers.json` holds its path, its branch,
  its tip and a time
- **Test:** `scripts/prune-worktrees.test.mjs` › "a folder git left after a removal is recorded, with its branch and tip"

#### Scenario: a later run finishes it

- **GIVEN** a recorded leftover whose folder name is not its branch's, now released, and orphan
  folders finished by the marker or `--finish-orphans`
- **WHEN** the pruner runs again
- **THEN** it announces the folder, deletes it, drops the record and deletes no branch
- **Test:** `scripts/prune-worktrees.test.mjs` › "a later --finish-orphans run finishes a recorded leftover whose folder name is not its branch's"

#### Scenario: before orphan folders are finished

- **GIVEN** a recorded leftover and no marker
- **WHEN** the pruner runs without `--finish-orphans`
- **THEN** the folder is kept, naming the manual run, and the record stays
- **Test:** `scripts/prune-worktrees.test.mjs` › "a recorded leftover waits for orphan folders to be finished like any other"

#### Scenario: a recorded folder that holds work

- **GIVEN** a recorded leftover that now holds a file nothing writes again
- **WHEN** a run finishes orphan folders
- **THEN** the folder is kept with PRUNE-16's reason, the record stays and the file stays
- **Test:** `scripts/prune-worktrees.test.mjs` › "a recorded leftover that holds a file nothing writes again is kept and stays"

#### Scenario: a record whose folder is gone

- **GIVEN** a record whose folder no longer exists
- **WHEN** a run finishes orphan folders
- **THEN** the record is dropped and nothing else changes
- **Test:** `scripts/prune-worktrees.test.mjs` › "a record whose folder is gone is dropped"

#### Scenario: a damaged record file

- **GIVEN** a `prune-leftovers.json` that is not valid JSON, beside an ordinary finishable orphan
  folder
- **WHEN** a run finishes orphan folders
- **THEN** one line names the file, the ordinary folder is finished, the damaged file is as it was
  and the run exits 0
- **Test:** `scripts/prune-worktrees.test.mjs` › "an unreadable leftover record finishes nothing from it, says so, and leaves the other orphan folders to finish"

## MODIFIED Requirements

### Requirement: PRUNE-06 — A worktree git has unregistered counts as removed, and its leftover folder is retried

When `git worktree remove` fails for a worktree, the pruner SHALL read the registered worktrees
again (`git worktree list --porcelain`). A worktree git still lists, or a list git cannot read,
is kept as `git could not remove it` with git's message, as before. A worktree git no longer
lists, because git deleted its `.git` file and its registration before it failed, as at a file
another process holds on Windows, counts as removed, and the folder git left is removed through
`removePath` (`@app/tooling/remove-path`) in four tries, waiting 250 ms, then 500 ms, then 750 ms
between two tries, never through `rmSync`'s `force: true` and never with
`git worktree remove --force`; a junction or a symbolic link in it is removed as the link and its
target is never entered. A folder that stays after the fourth try is the residue: the removal line
names it, with the error of the last try, as `; its directory stays: <path>: <error>`, and the
run's exit code is unchanged. The branch is deleted after the folder, only while its tip is still
the commit it was judged at, whether or not the folder stayed. A folder that stays is recorded as
PRUNE-17 states, so that a later run can finish it.

**Evidence:** `scripts/prune-worktrees.mjs:394-427`, `scripts/prune-worktrees.mjs:457-481`, `scripts/prune-worktrees.mjs:483-521`

#### Scenario: a worktree git unregisters before its removal fails

- **GIVEN** a merged worktree whose `git worktree remove` deletes its `.git` file and its
  registration and then exits 1
- **WHEN** the pruner runs
- **THEN** the worktree is counted as removed, its folder and its branch are gone, and no residue
  is named
- **Test:** `scripts/prune-worktrees.test.mjs` › "a worktree git unregisters before its removal fails is removed, its folder finished"

#### Scenario: a leftover tried again

- **GIVEN** a leftover folder whose removal fails twice and then succeeds, with an injected
  `fs` and `wait`
- **WHEN** the pruner removes the leftover
- **THEN** it tried three times, waited 250 ms and then 500 ms, and reports no residue
- **Test:** `scripts/prune-worktrees.test.mjs` › "a leftover delete that fails partway is tried again until the directory goes"

#### Scenario: a leftover that stays

- **GIVEN** a leftover folder whose removal fails every time
- **WHEN** the pruner removes the leftover
- **THEN** it tried four times, waited 250, 500 and 750 ms, and returns the folder's path with the
  last error as the residue, and the removal line prints `its directory stays:` with it
- **Test:** `scripts/prune-worktrees.test.mjs` › "a leftover that stays after every try is named by its path"

#### Scenario: a leftover that stays is recorded

- **GIVEN** a merged worktree whose folder stays after every try
- **WHEN** the pruner runs
- **THEN** the removal line names the folder, the branch is deleted and the folder is recorded
  (PRUNE-17)
- **Test:** `scripts/prune-worktrees.test.mjs` › "a folder git left after a removal is recorded, with its branch and tip"

#### Scenario: a directory released between tries

- **GIVEN** a worktree folder a process holds when git fails and releases before the third try
- **WHEN** the pruner runs
- **THEN** the folder goes whole, the branch is deleted and the removal line names no residue
- **Test:** `scripts/prune-worktrees.test.mjs` › "a held directory released between tries goes whole, with its branch"

#### Scenario: a worktree git still lists

- **GIVEN** a worktree whose `git worktree remove` fails and which git still lists
- **WHEN** the pruner runs
- **THEN** it is kept with git's message and its folder and branch stay
- **Test:** `scripts/prune-worktrees.test.mjs` › "a removal git refuses is kept with the message git gave"

#### Scenario: a worktree list git cannot read

- **GIVEN** a worktree whose `git worktree remove` fails and a worktree list git cannot read
- **WHEN** the pruner runs
- **THEN** it is kept, and nothing is deleted
- **Test:** `scripts/prune-worktrees.test.mjs` › "a failed remove whose worktree list git cannot read is kept, and nothing is deleted"

#### Scenario: a junction in the leftover

- **GIVEN** a leftover folder holding a junction to a folder outside it and one whose target is gone
- **WHEN** the pruner removes it
- **THEN** the folder goes, and the target of the first junction is untouched
- **Test:** `scripts/prune-worktrees.test.mjs` › "a left directory goes, and a junction in it is not followed"

### Requirement: PRUNE-13 — A folder a removal left under the worktree root is finished

The pruner SHALL read the worktree root, `<main checkout parent>/<main checkout name>-worktrees/`,
for orphan folders: a directory directly under it, a link excepted, that holds no `.git` and that
no registered worktree is at. It SHALL finish one, deleting the folder and then its branch, only
when its newest write is more than 10 minutes old, exactly one local branch has its name as the
last segment of its path (or the folder is a recorded leftover, PRUNE-17, whose branch and tip are
the record's), no registered worktree sits inside it, the folder holds no `.git`, a file or a folder,
at any depth, nothing PRUNE-16 keeps it for, that branch is checked out in no registered worktree,
is not the default branch and its tip is reachable from the default branch; every other orphan
folder is kept and printed with its reason (no branch, several branches, a worktree inside, it
holds a git repository or worktree, it holds files nothing writes again, checked out, the default
branch, not merged, written in the last 10 minutes). The newest write is read by one walk of the
folder, with the `.git` and the files of PRUNE-16, bounded to 500,000 entries: it is the newest
modification time of the folder and of every entry inside it, no link followed, never the folder's
own time alone, so a write at any depth makes the folder recent; a folder that walk cannot read
through, or that holds more than 500,000 entries, is kept. The worktree root, each folder and each
registered worktree are compared by their real path, links resolved, since git records a worktree
by its real path and a worktree root may be reached through a junction or a symbolic link; a
folder whose real path cannot be read is kept. Right before a delete it SHALL read the registered
worktrees again and keep the folder, deleting nothing, when git cannot list them, a worktree sits
inside the folder, the folder is registered itself or it holds a `.git` at any depth by then. The folder is
deleted as PRUNE-06 deletes a leftover and announced as PRUNE-07 announces a removal, as `removing
orphan folder <path> (<branch>)`; its branch goes only once the folder is gone, at the tip it was
judged at, and a folder that stays keeps its branch and is named. Nothing outside the worktree
root is read for orphans or deleted as one. Orphan folders are finished last, after the main
checkout's fast-forward and its install, and a dry run names each it would finish and deletes
nothing.

**Evidence:** `scripts/prune-worktrees.mjs:547-652`, `scripts/prune-worktrees.mjs:913-979`, `scripts/prune-worktrees.mjs:1030-1062`, `scripts/prune-worktrees.detect.mjs:583-648`

#### Scenario: a merged orphan folder

- **GIVEN** a folder under the worktree root with no `.git` and no registration, older than 10
  minutes, whose one matching branch is merged
- **WHEN** a run finishes orphan folders
- **THEN** it prints `removing orphan folder` first, deletes the folder and then the branch
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder whose branch is merged goes with its branch, announced first"

#### Scenario: a dry run

- **GIVEN** the same folder
- **WHEN** the pruner runs with `--dry-run --finish-orphans`
- **THEN** it names the folder it would finish and deletes nothing
- **Test:** `scripts/prune-worktrees.test.mjs` › "a dry run names the orphan folder it would finish and deletes nothing"

#### Scenario: a folder that is kept

- **GIVEN** orphan folders with no matching branch, with two, whose branch is checked out, not
  merged, or written a minute ago
- **WHEN** a run finishes orphan folders
- **THEN** each is kept, named with its reason, and nothing is deleted
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder is kept and named for each reason that keeps it"

#### Scenario: a write deep inside

- **GIVEN** an orphan folder whose own modification time is old and which holds a file, several
  folders down, written a minute ago
- **WHEN** a run finishes orphan folders
- **THEN** the folder is kept as written in the last 10 minutes, and nothing is deleted
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder with a file written deep inside a minute ago is kept as written in the last 10 minutes"

#### Scenario: a folder the walk cannot finish

- **GIVEN** an orphan folder holding more entries than the walk's bound
- **WHEN** a run finishes orphan folders
- **THEN** it is kept as one git could not read, and nothing is deleted
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder holding more entries than the walk bound is kept, as one it cannot read is"

#### Scenario: a folder named like the default branch

- **GIVEN** a folder under the worktree root named like the default branch, with the main checkout
  on another branch
- **WHEN** a run finishes orphan folders
- **THEN** the folder is kept as the default branch's, and the default branch and the folder stay
- **Test:** `scripts/prune-worktrees.test.mjs` › "a folder named like the default branch is kept, and the default branch is never deleted"

#### Scenario: a folder that holds a registered worktree

- **GIVEN** an orphan folder with a registered worktree inside it, in the dry run
- **WHEN** the pruner judges it
- **THEN** it is kept as holding another registered worktree
- **Test:** `scripts/prune-worktrees.test.mjs` › "a dry run judges an orphan folder that holds a registered worktree as kept"

#### Scenario: read again before the delete

- **GIVEN** an orphan folder judged finishable, and then a worktree registered inside it, the
  folder registered itself, a `.git` written in it, or a worktree list git cannot read
- **WHEN** the run reaches its delete
- **THEN** the folder is kept and nothing is deleted
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder that holds a worktree registered by the time of its delete is kept, and nothing is deleted"
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder registered as a worktree by the time of its delete is kept, and nothing is deleted"
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder that holds a .git by the time of its delete is kept, and nothing is deleted"
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder whose worktree list git cannot read again is kept, and nothing is deleted"

#### Scenario: a worktree root reached through a link

- **GIVEN** an orphan folder whose worktree root is a junction (a symbolic link on POSIX) to a real
  folder, with a registered worktree inside the orphan folder that git records by its real path
- **WHEN** a run finishes orphan folders
- **THEN** the folder is kept as holding another registered worktree, the worktree's files stay and
  so does the branch
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder reached through a linked worktree root keeps the registered worktree inside it"

#### Scenario: a nested repository

- **GIVEN** an orphan folder that holds a git repository with a commit nothing pushed
- **WHEN** a run finishes orphan folders
- **THEN** the folder is kept as holding a git repository or worktree, and the repository's files,
  its commit and the folder's branch stay
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder holding a nested repository is kept"

#### Scenario: only the worktree root

- **GIVEN** a folder beside the worktree root whose name matches a merged branch, a registered
  worktree under the root with no `.git`, a folder under it that holds a `.git`, and a junction
  under it
- **WHEN** a run finishes orphan folders
- **THEN** none is deleted, and the junction's target stays
- **Test:** `scripts/prune-worktrees.test.mjs` › "a folder outside the worktree root is never touched, even with a merged branch"
- **Test:** `scripts/prune-worktrees.test.mjs` › "a registered worktree under the worktree root is no orphan, even with no .git"
- **Test:** `scripts/prune-worktrees.test.mjs` › "a folder under the worktree root that holds a .git is no orphan, and stays"
- **Test:** `scripts/prune-worktrees.test.mjs` › "a junction under the worktree root is no orphan folder, and its target stays"

#### Scenario: a folder that stays

- **GIVEN** an orphan folder whose delete fails every try
- **WHEN** the run finishes it
- **THEN** its branch stays and the line names the folder as staying
- **Test:** `scripts/prune-worktrees.test.mjs` › "an orphan folder that stays keeps its branch and is named"

#### Scenario: the order

- **GIVEN** a main checkout behind its origin and a finishable orphan folder
- **WHEN** a run finishes orphan folders
- **THEN** the main checkout is fast-forwarded before the folder is deleted
- **Test:** `scripts/prune-worktrees.test.mjs` › "the main checkout is fast-forwarded before any orphan folder is deleted"
