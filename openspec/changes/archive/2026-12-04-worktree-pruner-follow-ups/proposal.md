# Proposal: the worktree pruner finishes only orphan folders it can show are safe to delete

> **Status:** archived — 2026-12-04

## Why

Template PR #85 left four follow-ups on the worktree pruner's orphan folders. Read against the code
of `main` at `2273e67a` (the living spec was last verified at `35c5eff9`, and the pruner's code has
not changed since), three stand as stated and one stands in a narrower form:

1. **An orphan folder's contents are not inspected, only a nested `.git`: stands.** `holdsGit`
   (`scripts/prune-worktrees.mjs:568-587`) walks the folder for a `.git` and reads nothing else;
   `decideOrphan` (`scripts/prune-worktrees.detect.mjs:606-645`) then deletes the whole folder, so
   a merged orphan folder that holds a file a person wrote and nothing tracks is deleted with it.
2. **"Recent" is the folder's own modification time: stands.** `ageMs` is
   `Date.now() - statSync(path).mtimeMs` (`scripts/prune-worktrees.mjs:964`); a folder's mtime moves
   only when an entry directly in it is added or removed, so a file written ten levels down leaves
   the folder looking old.
3. **The orphan rule does not exclude the default branch's folder: stands for the default branch,
   already holds for the main checkout.** `decideOrphan` is never given the default branch
   (`scripts/prune-worktrees.mjs:963-970`) and matches a folder to a branch by the last segment of
   the branch's name; a folder named `main` under the worktree root, with the main checkout on
   another branch, is judged finishable (`main` is in `merged`, `scripts/prune-worktrees.mjs:267-279`,
   and checked out nowhere) and finishing it deletes the local `main` branch
   (`scripts/prune-worktrees.mjs:643`). The main checkout's own folder is never a candidate: it is
   registered, so `readOrphanPaths` leaves it out (`scripts/prune-worktrees.mjs:930`) and
   `recheckOrphan` keeps a folder that holds it (`scripts/prune-worktrees.mjs:611`); that half is
   PRUNE-13 today and needs no requirement.
4. **Leftovers are never finished by a later run: partly fixed, partly stands.** `--finish-orphans`
   and the marker `prune-finish-orphans.enabled` (`scripts/prune-worktrees.mjs:148`,
   `scripts/prune-worktrees.mjs:1048-1056`) do let a later run finish an orphan folder, and PRUNE-13
   and PRUNE-14 state it. But the folder `git worktree remove` leaves when it fails partway is
   found again only through a branch whose last path segment is the folder's name, and
   `removeWorktree` deletes the worktree's branch whether or not the folder stayed
   (`scripts/prune-worktrees.mjs:512-516`): the next run sees a folder with no matching branch and
   keeps it for ever (`ORPHAN_NO_BRANCH`, `scripts/prune-worktrees.detect.mjs:620-622`). A worktree
   whose folder name differs from its branch, as `doc-drift` on `fix/worktree-pruner-follow-ups`,
   is never finished.

The safe direction in every case is to keep a folder that cannot be shown to be an orphan. The
third is the riskiest, since it could touch the main checkout's branch.

The owner's words, verbatim:

- 2026-12-04 (translated from Spanish): "I approve all the improvements and what was recommended."
- 2026-12-04, 17:27 local time (translated from Spanish): "I approve it." The owner said it on being
  asked to approve the change with the leftover record and the update of the pruner's § 21 row,
  and the coordinating session relayed it.

What was recommended to the owner: the four open follow-ups of the worktree pruner from template
PR #85, fixed as one change in the template, which Certifipago mirrors after.

## What changes

- harness/worktree-pruner: an orphan folder is judged by one bounded walk of its contents, which
  reads its newest modification (links not followed, the folder included) in place of the folder's
  own mtime, so a write at any depth makes it recent (PRUNE-13).
- harness/worktree-pruner: the default branch is never the branch an orphan folder is finished
  with, so a folder named like it is kept and the branch stays (PRUNE-13).
- harness/worktree-pruner: an orphan folder that holds a file nothing writes again, one that is not
  an install or build output and is not identical to the file the branch's judged tip holds at
  that path, is kept, and the run names the first such files (PRUNE-16).
- harness/worktree-pruner: a folder git left after a failed removal is recorded, with its branch
  and tip, in the common git directory; a later run finishes a recorded folder under the same
  gate and the same checks as an orphan folder, whatever its name, when the folder sits under the
  worktree root (PRUNE-06, PRUNE-13, PRUNE-17).
- `docs/code-standards.md` § 21: the worktree-pruner row states what the code now does, as the
  owner asked in the approval above.

## Out of scope

- Mirroring the change into Certifipago: it follows this one as its own change, or gets a row in
  the parity ledger.
- Finishing an orphan folder with no matching branch and no record: nothing shows it merged, so it
  stays kept (`ORPHAN_NO_BRANCH`).
- A recorded folder outside the worktree root: PRUNE-13 reads and deletes nothing outside the root,
  so such a record stays as it is.
- Any change to PRUNE-04's rules for a registered worktree.

## Affected specs

- `openspec/specs/harness/worktree-pruner/spec.md`: modifies PRUNE-06 and PRUNE-13; adds PRUNE-16
  and PRUNE-17.

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
A discarded change moves to openspec/changes/archive/ with no delta merged.
-->
