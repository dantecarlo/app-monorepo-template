# Design: deterministic prune

## Decision

A region's marker carries its condition: one capability, or several joined by `+`
(`region i18n+web-next`), sorted and distinct, repeated by `endregion`. A region stays while every
capability it names is chosen. Regions keep not nesting. One pure function of the manifest engine
reads a text for a selection; the prune of one capability, the prune checks and the plan command
all call it, and the Stage 6.2 executor will. The screen-templates generator takes the apps it
reads, so the prune check runs every generator over the repository for the selection, with no
copy of the tree.

## Options considered

| Option | For | Against |
| ------ | --- | ------- |
| A condition on the marker, `a+b` (chosen) | One marker says everything a line depends on; the parser stays flat (no stack); a condition is checkable on its own line | A long condition is a long marker; only "and" is expressible |
| Nested regions | Reads like scopes; a big block of one app holds small blocks of its capabilities | The parser and its findings need a stack; a line's condition is spread over markers far apart, which is where a region drawn too wide hides |
| Keep one owner and unbacktick the overlap (today) | Nothing to build | 45 citations no check reads; the overlap is invisible to the plan and to the executor |
| A condition with "or" too (`a|b`) | Could mark a passage shared by two apps | No passage measured needs it: a passage both apps keep is core, and a passage one app keeps is that app's; adding it later is a grammar extension, not a change of meaning |

| Generators over a pruned selection | For | Against |
| ---------------------------------- | --- | ------- |
| The generator takes the apps it reads (chosen) | Runs on the repository as it is; no `node_modules` or tsconfig to rebuild | A parameter the CLI never passes; the default must stay "every app present" |
| A scratch copy of the kept tree per selection | The generator needs no change | The TypeScript compiler resolves each app's tsconfig and its packages from `node_modules`: a copy needs them, per selection, on every run of the gate |

## Why this one

The owner asked for marks a program applies with no judgment. A condition on the marker makes the
dependency of a line explicit where the line is, so the rule of MANIFEST-04 is a filter over
markers and nothing else, and the plan of a selection is the same filter printed. The measured
need is "and" only: each of the 45 overlapping citations holds while both of its capabilities are
chosen (an app and a capability inside it, or the two apps), never while either one alone is. The second check this change adds, every documentation check over
every selection, is what makes a mark drawn too wide visible, which the grammar alone cannot.
