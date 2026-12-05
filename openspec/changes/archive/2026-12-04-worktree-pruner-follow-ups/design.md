# Design: worktree-pruner-follow-ups

## Decision

A removal that leaves its folder behind appends one record to `prune-leftovers.json` in the
repository's common git directory: the folder's path, the branch and the tip it was judged at, and
the time. A later run that finishes orphan folders reads the records beside the worktree root and
judges a recorded folder as it judges any orphan folder, taking the branch and tip from the record
when the folder's name matches no branch. The branch is still deleted at the first removal, as
PRUNE-06 states; a record's tip is only a commit whose reachability from the default branch was
shown then.

## Options considered

| Option                                              | For                                                | Against                                                                                                     |
| --------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Keep the branch while its folder stays              | no new state; PRUNE-13 already finishes the pair   | finds the folder only when its name is its branch's last segment; a branch outlives its merged worktree     |
| A record of the leftover in the common git directory | finds any folder; the merge was judged once, at the tip | one more file; a damaged file must fail safe                                                              |
| Finish a folder with no branch after an age         | no state                                           | nothing shows the folder merged or empty of work; against the rule that a folder not shown an orphan stays |

## Why this one

The pruner already keeps its marker in the common git directory, so the record is the same kind of
state, outside every worktree and removed with the clone. Only the record shows that a folder was a
merged, clean worktree: the name heuristic does not, and an age proves nothing. A damaged or
unreadable record finishes nothing and says so, which keeps the safe direction.
