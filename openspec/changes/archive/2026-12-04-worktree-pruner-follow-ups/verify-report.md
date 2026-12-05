# Verify report: worktree-pruner-follow-ups

> **Verified:** 2026-12-04 at `6d40bcd1`

## Scenarios

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| PRUNE-06 | a worktree git unregisters before its removal fails | `scripts/prune-worktrees.test.mjs` › "a worktree git unregisters before its removal fails is removed, its folder finished" | green |
| PRUNE-06 | a leftover tried again | `scripts/prune-worktrees.test.mjs` › "a leftover delete that fails partway is tried again until the directory goes" | green |
| PRUNE-06 | a leftover that stays | `scripts/prune-worktrees.test.mjs` › "a leftover that stays after every try is named by its path" | green |
| PRUNE-06 | a leftover that stays is recorded | `scripts/prune-worktrees.test.mjs` › "a folder git left after a removal is recorded, with its branch and tip" | green |
| PRUNE-06 | a directory released between tries | `scripts/prune-worktrees.test.mjs` › "a held directory released between tries goes whole, with its branch" | green |
| PRUNE-06 | a worktree git still lists | `scripts/prune-worktrees.test.mjs` › "a removal git refuses is kept with the message git gave" | green |
| PRUNE-06 | a worktree list git cannot read | `scripts/prune-worktrees.test.mjs` › "a failed remove whose worktree list git cannot read is kept, and nothing is deleted" | green |
| PRUNE-06 | a junction in the leftover | `scripts/prune-worktrees.test.mjs` › "a left directory goes, and a junction in it is not followed" | green |
| PRUNE-13 | a merged orphan folder | `scripts/prune-worktrees.test.mjs` › "an orphan folder whose branch is merged goes with its branch, announced first" | green |
| PRUNE-13 | a dry run | `scripts/prune-worktrees.test.mjs` › "a dry run names the orphan folder it would finish and deletes nothing" | green |
| PRUNE-13 | a folder that is kept | `scripts/prune-worktrees.test.mjs` › "an orphan folder is kept and named for each reason that keeps it" | green |
| PRUNE-13 | a write deep inside | `scripts/prune-worktrees.test.mjs` › "an orphan folder with a file written deep inside a minute ago is kept as written in the last 10 minutes" | green |
| PRUNE-13 | a folder the walk cannot finish | `scripts/prune-worktrees.test.mjs` › "an orphan folder holding more entries than the walk bound is kept, as one it cannot read is" | green |
| PRUNE-13 | a folder named like the default branch | `scripts/prune-worktrees.test.mjs` › "a folder named like the default branch is kept, and the default branch is never deleted" | green |
| PRUNE-13 | a folder that holds a registered worktree | `scripts/prune-worktrees.test.mjs` › "a dry run judges an orphan folder that holds a registered worktree as kept" | green |
| PRUNE-13 | read again before the delete | `scripts/prune-worktrees.test.mjs` › "an orphan folder that holds a worktree registered by the time of its delete is kept, and nothing is deleted" | green |
| PRUNE-13 | read again before the delete | `scripts/prune-worktrees.test.mjs` › "an orphan folder registered as a worktree by the time of its delete is kept, and nothing is deleted" | green |
| PRUNE-13 | read again before the delete | `scripts/prune-worktrees.test.mjs` › "an orphan folder that holds a .git by the time of its delete is kept, and nothing is deleted" | green |
| PRUNE-13 | read again before the delete | `scripts/prune-worktrees.test.mjs` › "an orphan folder whose worktree list git cannot read again is kept, and nothing is deleted" | green |
| PRUNE-13 | a worktree root reached through a link | `scripts/prune-worktrees.test.mjs` › "an orphan folder reached through a linked worktree root keeps the registered worktree inside it" | green |
| PRUNE-13 | a nested repository | `scripts/prune-worktrees.test.mjs` › "an orphan folder holding a nested repository is kept" | green |
| PRUNE-13 | only the worktree root | `scripts/prune-worktrees.test.mjs` › "a folder outside the worktree root is never touched, even with a merged branch" | green |
| PRUNE-13 | only the worktree root | `scripts/prune-worktrees.test.mjs` › "a registered worktree under the worktree root is no orphan, even with no .git" | green |
| PRUNE-13 | only the worktree root | `scripts/prune-worktrees.test.mjs` › "a folder under the worktree root that holds a .git is no orphan, and stays" | green |
| PRUNE-13 | only the worktree root | `scripts/prune-worktrees.test.mjs` › "a junction under the worktree root is no orphan folder, and its target stays" | green |
| PRUNE-13 | a folder that stays | `scripts/prune-worktrees.test.mjs` › "an orphan folder that stays keeps its branch and is named" | green |
| PRUNE-13 | the order | `scripts/prune-worktrees.test.mjs` › "the main checkout is fast-forwarded before any orphan folder is deleted" | green |
| PRUNE-16 | a file nothing writes again | `scripts/prune-worktrees.test.mjs` › "an orphan folder holding a file nothing writes again is kept, named, and stays" | green |
| PRUNE-16 | outputs and files the tip holds | `scripts/prune-worktrees.test.mjs` › "an orphan folder holding only install and build outputs and files its branch tip holds goes" | green |
| PRUNE-16 | a file changed since the tip | `scripts/prune-worktrees.test.mjs` › "an orphan folder holding a file whose bytes differ from its branch tip is kept" | green |
| PRUNE-16 | a file the tip holds, with CRLF line endings | `scripts/prune-worktrees.test.mjs` › "an orphan folder holding a file its branch tip holds, checked out with CRLF line endings, goes" | green |
| PRUNE-16 | many files nothing writes again | `scripts/prune-worktrees.test.mjs` › "an orphan folder names the first five files nothing writes again and counts the rest" | green |
| PRUNE-16 | a note beside the skill registry | `scripts/prune-worktrees.test.mjs` › "an orphan folder whose .atl/ holds a note beside the skill registry is kept" | green |
| PRUNE-16 | a file written after the decision | `scripts/prune-worktrees.test.mjs` › "an orphan folder that gains a file nothing writes again by the time of its delete is kept, and nothing is deleted" | green |
| PRUNE-17 | a leftover is recorded | `scripts/prune-worktrees.test.mjs` › "a folder git left after a removal is recorded, with its branch and tip" | green |
| PRUNE-17 | a later run finishes it | `scripts/prune-worktrees.test.mjs` › "a later --finish-orphans run finishes a recorded leftover whose folder name is not its branch's" | green |
| PRUNE-17 | before orphan folders are finished | `scripts/prune-worktrees.test.mjs` › "a recorded leftover waits for orphan folders to be finished like any other" | green |
| PRUNE-17 | a recorded folder that holds work | `scripts/prune-worktrees.test.mjs` › "a recorded leftover that holds a file nothing writes again is kept and stays" | green |
| PRUNE-17 | a record whose folder is gone | `scripts/prune-worktrees.test.mjs` › "a record whose folder is gone is dropped" | green |
| PRUNE-17 | a damaged record file | `scripts/prune-worktrees.test.mjs` › "an unreadable leftover record finishes nothing from it, says so, and leaves the other orphan folders to finish" | green |
| PRUNE-17 | a record with a field missing | `scripts/prune-worktrees.test.mjs` › "a leftover record file is read only when it lists records with all four fields" | green |

## Gate

- `node --test scripts/prune-worktrees.test.mjs`: exit 0, 143 pass, 2026-12-04, at `1f3a076e`.
- `ATL_TEMPLATE_SELF=1 pnpm validate`: exit 0, 81 of 81 steps, profile standard, 528.1 s, 2026-12-04, at `aae34bb8` (main merged in).

## Not verified

- The leftover record on a real Windows file lock: the record test holds the folder with a
  process whose working directory it is (Windows) or a read-only mode (POSIX), not with another
  program holding a file open.
- A tip whose blob a clean or smudge filter other than line endings rewrites (Git LFS, `ident`):
  such a file reads as one nothing writes again, and keeps the folder; no test covers it.
