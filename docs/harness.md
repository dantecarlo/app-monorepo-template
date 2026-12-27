# The harness — every gate, and how to add one

> **Governs:** `scripts/validate.mjs`, `scripts/validate.constant.mjs`, `scripts/gate`, `.agents/contracts`, `.agents/hooks.json`, `.agents/agent-context.json`, `.agents/harness.config.json`, `scripts/agent-harness`, `.github/workflows`, `.husky`, `.claude/settings.json`
> **Verified against the code:** 2026-12-27 at `02b708f9`

The harness is the set of automated checks that decide whether a change is done.
It is not advice. Each piece either fails a command or it does not exist.

> **The principle behind all of it:** an instruction is not a gate. Two rules
> written in the same voice hold very differently when one is backed by a hook
> and the other by prose. `docs/code-standards.md` §21 is the ledger that keeps
> that difference visible.

---

## The four layers

A change passes through them in this order. Each layer is cheaper than the one
after it, so the cheap ones run first.

| Layer      | When it runs    | What it costs | What it catches                    |
| ---------- | --------------- | ------------- | ---------------------------------- |
| **Editor** | As you type     | free          | Types, lint rules, formatting      |
| **Hooks**  | On commit, merge | seconds      | Staged-file lint, commit message; merged worktrees removed |
| **Gate**   | `pnpm validate` | minutes       | Everything below                   |
| **CI**     | On push and PR  | minutes       | The gate again, on a clean machine |

---

## Layer 1 — the editor

TypeScript and ESLint run in the editor from the same config the gate uses. There
is no separate "editor config" to drift from.

---

## Layer 2 — git hooks

Managed by Husky, in `.husky/`.

| Hook         | Command                 | What it enforces                  |
| ------------ | ----------------------- | --------------------------------- |
| `pre-commit` | `pnpm exec lint-staged` | ESLint + Prettier on staged files |
| `commit-msg` | `pnpm exec commitlint`  | Conventional commits              |
| `post-merge` | `node scripts/prune-worktrees.mjs --quiet` | Removes merged worktrees, then fast-forwards the main checkout and installs when that changes `pnpm-lock.yaml`; a prune that fails fails the hook, so it is seen, though a post-merge hook never undoes the merge; a repository with no origin has nothing to prune |

`git commit --no-verify` skips both commit hooks; CI's `commitlint` job lints the
commit messages of a pull request again, its default ignores aside (Layer 4).

`post-merge` runs after a local `git merge` or `git pull`, in whichever
worktree ran it, and is the only hook that changes other checkouts.
`pnpm worktrees:prune` runs the same pruner by hand, and `--dry-run` prints
what it would remove and move, touching nothing. It starts with `git fetch
--prune origin`, stopped after 30 s or the seconds
`PRUNE_WORKTREES_FETCH_SECONDS` names, rounded up to whole milliseconds
(any value that is not a positive number fails the run before it touches
anything); a fetch stopped there is ended with every process it started on
Windows (`taskkill /T /F`, section 3g) and alone on POSIX, skips the prune and the fast-forward, prints one line that says so, under
`--quiet` too, and exits 0, so a stalled remote holds a merge or a pull for
that long at most. After the fetch it removes a linked worktree only when
its branch's upstream is gone, its HEAD is in the default branch (the one
`origin/HEAD` names),
`git status` shows nothing modified or untracked and no ignored file outside
what an install, a build or the next session writes again (`node_modules/`,
the build outputs at a root, .husky/_/, and an `.atl/` that holds only
the two files the skill-registry skill writes again, `skill-registry.md`
and `.skill-registry.cache.json`), and `git ls-files -v` marks no file
skip-worktree or assume-unchanged, edits `git status` cannot see; an env
file and anything else under `.atl/`, told apart by name, keep it. Those
reads run again just before each removal, so a change made while it
removes the others, an ignored file nothing rebuilds included, keeps that
worktree. It never removes the main checkout, the worktree it runs in, a
locked worktree, one under
.claude/worktrees/ or one holding another worktree, and it deletes the
branch only while its tip is the commit it judged. A `git worktree remove` that
fails after git deleted the worktree's `.git` file and its registration, as at a
file another process holds on Windows, counts as removed once git no longer
lists it: the folder git left is removed through `removePath` in four tries,
250, 500 and 750 ms apart, and one that stays is named, with the last error, on
the removal line. A real run prints `removing <path> (<branch>)` before each
removal, `--quiet` included, so a run ended inside one leaves it as its last
line, and a failure after one says a removal had started where it would say
nothing was removed. Outside `--quiet` it then lists every worktree it kept, the main
checkout and the one it runs in aside, by the age of its last commit, oldest
first (whole days, path, branch, reason), from one `git log --no-walk` over their
HEADs. A real run holds `prune-worktrees.lock` in the repository's common git
directory, through the reaper's `takeLock` (section 3g), from before the fetch to
its end; a run that finds it held prints one line, removes nothing and exits 0,
and a dry run takes none. It reads the worktree root,
`<repo-parent>/<repo>-worktrees/`, for orphan folders, the ones a removal ended
partway leaves: a directory directly under it with no `.git` and no registration.
It judges each by the one local branch whose last path segment is the folder's
name, or by the branch and tip of its record when a removal left it (below):
checked out nowhere, not the default branch, in the default branch, nothing
inside the folder written in the last 10 minutes, no registered worktree inside
it, and no file in it nothing writes again. One walk of the folder, bounded to
500,000 entries and following no link, reads its newest write, any `.git` and
its files; a file is written again when it is an install or build output, by
the rule a worktree's ignored files follow, part of an `.atl/` that holds only
the skill registry, or the blob the tip holds at that path, its bytes as they
are or with CRLF read as LF. Every other folder is printed as kept, with its
reason, a folder holding files nothing writes again naming the first five. Orphan folders wait for a first manual run with
`--finish-orphans`: until then a folder it could finish is kept with that
reason, and a dry run with the option names it as one it would remove. A real
run with the option deletes each finishable folder last, after the fast-forward
and the install, through `removePath` as a leftover is, announced as
`removing orphan folder <path> (<branch>)`, then its branch at the tip it was
judged at; right before a delete it reads the registered worktrees again and
walks the folder again, and keeps a folder that holds a worktree, became one,
holds a file nothing writes again by then or whose list git cannot read. A
worktree whose removal leaves its folder on disk after every try is recorded in
`prune-leftovers.json` in the common git directory (the folder's real path,
the branch and tip it was judged at, the time), so a later run that finishes
orphan folders finishes it whatever its name, under the same checks, and drops
the record; its branch was deleted with the worktree, so none is deleted again.
A record whose folder is gone is dropped, one of a folder outside the worktree
root is left as it is, and a file that cannot be read finishes nothing from it,
says so in one line and is left as it is.
Nothing outside the worktree root is read or deleted as an orphan; the root,
each folder and each registered worktree are compared by real path (a root reached
through a junction or a symbolic link keeps a worktree inside it), a folder that
holds a `.git` at any depth is kept, links are not followed while looking, and a
folder whose real path cannot be read is kept. A real
`--finish-orphans` run that leaves none of the folders it set out to finish on disk
writes `prune-finish-orphans.enabled` in the common git directory and says so;
while that file exists every run finishes orphan folders, and before it a real
run without the option lists a finishable folder as kept, waiting for that first
manual run (`pnpm worktrees:prune:finish-orphans`, after a `--dry-run
--finish-orphans` has listed what it deletes). Last, it
fast-forwards
the main checkout with `git merge --ff-only` when that checkout is on the
default branch. Any tracked local change there, staged or not, a
line-ending-only one included, blocks it, and so does whatever git refuses
(a local commit, an untracked file the merge would overwrite); the checkout
then stays and a line says how far behind it is and why. A dry run predicts
that refusal without moving anything: a HEAD that is not an ancestor of the
default branch, and whatever a dry run of the checkout
(`git read-tree -m -u --dry-run`) refuses, as an untracked file it would
overwrite, make it say "would leave" where it would otherwise say "would
fast-forward". That dry checkout runs against a copy of the index in a
scratch directory, refreshed first as `git merge --ff-only` refreshes it,
so a file whose timestamp alone changed is no refusal, and the main
checkout's own index and its `index.lock` are left alone. A run that fails before it removes anything exits 1 and
says nothing was removed; one that fails after a removal, at the
fast-forward say, still prints its report, the removals and the summary,
then git's message and how many worktrees it removed before it failed,
and exits 1. The fast-forward fires that checkout's own `post-merge`;
the pruner runs it with
`PRUNE_WORKTREES_RUNNING` set, and a run that finds it set exits at once,
so the rest of that hook still runs. A dry run ends with what the pruner
does not cover: it still runs `git fetch --prune`, a worktree another
process holds as its current directory on Windows is emptied and
unregistered, the merge waits for the prune, on Windows a fetch stopped at
its bound ends without git's own cleanup (its remote helper is ended with it
since the process reaper's change, though the printed line still says it runs
on: F74), and an ignored file written in
the moment between the last check and git's own removal goes with the
worktree.

A fast-forward that changes `pnpm-lock.yaml` is followed by a plain
`pnpm install` in the main checkout (through `cmd.exe` on Windows, where pnpm
is a `.cmd`). The owner chose it over a frozen install on 2026-11-25
(translated from Spanish): "run only pnpm i, not the lockfile one, because it
will always be a constant increment of everything, and if we leave it locked
it could be a security error in the future; I prefer to prevent that over
something getting misconfigured by the dependencies, which in the end we can
fix". It runs through `runBounded` and
is stopped, with its whole tree on Windows, after 120 s or the seconds
`PRUNE_WORKTREES_INSTALL_SECONDS` names, read as the fetch's bound is read
but only when an install is due: a value that is not a positive number then
skips the install with the failure line below, and a fast-forward that
leaves the lockfile as it was never reads it.
The pinned MCP entries the launcher imports (`docs/mcp.md`), and every other
dependency, then follow the lockfile the checkout holds. An install that
fails or is stopped prints one line, under `--quiet` too, with its exit code
or its bound and the `pnpm install` to run in that checkout; the run still
exits 0 and the merge goes on. A plain install may resolve again and rewrite
`pnpm-lock.yaml`: after it, `git diff --quiet -- pnpm-lock.yaml` tells, and
a rewrite adds one line, under `--quiet` too, with the two choices: commit
it on a branch, or run `git restore --source=HEAD -- pnpm-lock.yaml`, which
discards the install's lockfile change. It never offers `git checkout --`,
which in a checkout other worktrees share has wiped other sessions' work. A successful install
prints one line, which `--quiet` drops. A dry run says it would install and
installs nothing, and its last line then adds what the install leaves out:
it runs in the foreground, it follows only a fast-forward the pruner made,
never a merge or a pull that changed the lockfile itself, and a failed or
stopped install leaves `node_modules` as pnpm left it. A fast-forward that
leaves the lockfile as it was installs nothing and prints what it printed
before.

`core.hooksPath` stays the relative .husky/_ husky writes at repository
level, so each worktree runs the hooks of its own checkout. Never set it per
worktree or as an absolute path: git 2.55 copied an absolute per-worktree
value into every new worktree, which then ran another checkout's hooks.

Hooks are deliberately thin. Semantic checks belong in the gate, where they can
see the whole repo — a hook that reads only staged files cannot tell you that a
file you did not touch now has no owner.

---

## Layer 3 — the gate

```bash
pnpm validate
```

**Nothing is done until this exits 0.** Check the exit code, not the tail of a
pipe: `pnpm validate | tail` reports the exit status of `tail`, which is always 0. Use `pnpm validate > log 2>&1; echo $?`.

### What `pnpm validate` runs

`pnpm validate` starts with `pnpm agent-harness:projection-check`,
`pnpm agent-harness:test`, `pnpm write-guard:test` and
`pnpm verify:agent-context`, runs
`turbo run lint typecheck test build format:check`, then
`pnpm verify:tests`, the spec gates (`verify:specs`, and `report:spec-drift`, which
fails on a spec behind its code), the doc gates (`verify:doc-paths`, and
`report:doc-drift`, which fails on a doc behind its code), `pnpm verify:english`, `pnpm verify:instruction-entry`,
`pnpm verify:unicode-safety`, `pnpm verify:workflow-pins`,
`pnpm verify:workflow-hardening`,
`pnpm verify:skill-frontmatter`, `pnpm verify:skill-neutrality`,
`pnpm verify:router-coverage`, `pnpm codex-budget:test` and `pnpm verify:maps`.
All must pass.
It runs the steps of the gate registry `.agents/contracts/gates.json` in order
(`pnpm validate --list` prints them): a gate joins `validate` as a registry
step, never as a command chain, and a capability's prune removes the steps it
owns.

The projection check and the manifest gates run first (they are instant, so
structural drift fails before anything expensive). An agent is written once, in
`.agents/agents/<name>.agent.md`; `pnpm agent-harness:generate` writes what each
runtime reads (`.claude/agents/`, `.codex/`, `.opencode/agents/`, `opencode.json`,
`.github/agents/`, and `.claude/settings.json` from the hook source
`.agents/hooks.json`), and `pnpm agent-harness:projection-check` fails when one of
those files is missing, extra, edited by hand or not committed. Never edit them:
edit the source and regenerate. Every agent names the skill that grades it, as
`gradedBy` in `.agents/agent-context.json`, and what it may write, as `writes`,
and `pnpm verify:agent-context` fails an agent that names none, or names a skill
`.claude/skills/` does not hold.
`pnpm verify:tests` checks that every unit has a
test, in the `__tests__/` of its own folder and named after it, and
`pnpm verify:maps` checks architecture-map integrity: every path the global
map cites exists, and the map names every domain and screen; its literal
audits are the literal family's rules now (harness/literals). `pnpm verify:instruction-entry` checks that `AGENTS.md` and `README.md`
exist and that no path git lists, tracked or not yet added, is a `CLAUDE.md` or
`CLAUDE.local.md`. `pnpm verify:router-coverage` checks that every Router row
of AGENTS.md names a skill that ships, that every skill has a row, and that every
script a "Validated by" cell cites is defined.
`pnpm codex-budget:test` fails when `AGENTS.md`, counted with
CRLF endings, outgrows the `project_doc_max_bytes` that `.codex/config.toml`
sets: Codex loads only that many bytes of it and drops the rest. Every failure
is a blocker.

| Manifest gate                   | What it proves                                            |
| ------------------------------- | --------------------------------------------------------- |
| `pnpm verify:manifest`          | `template.manifest.json` is well formed                   |
| `pnpm verify:manifest:coverage` | Every tracked file has exactly one owner, no stale claims |
| `pnpm verify:manifest:test`     | The pure engine behind both still behaves                 |

A new file with no owner fails the gate — that is deliberate. See
`docs/manifest.md`.

Two additional runtime smokes also run outside `pnpm validate` (CI-only jobs,
never in the offline gate):

```bash
pnpm smoke:mobile   # expo export + Hermes bundle assertion (iOS + Android)
pnpm smoke:web      # next build + next start probe (HTTP 200 + marker check)
```

<!-- region e2e-playwright -->

See `docs/e2e.md` and `docs/responsive.md` for details.

<!-- endregion e2e-playwright -->

E2E tests (`pnpm test:e2e`) are a separate stage — they require a running
server and run after `pnpm validate` in CI, not inside it.

### The gate registry

`pnpm validate` runs `scripts/validate.mjs`, which runs the steps of the gate
registry, `.agents/contracts/gates.json`, in order: `pnpm <id>` for each step,
or the step's own `command`. The first step that fails stops the run, and the
runner exits with that step's exit code, as the `&&` chain it replaced did. A
registry the runner refuses, or a registry, root `package.json` or
`template.manifest.json` it cannot read, runs no step and exits 1.

```bash
pnpm validate --list             # every step with its fields; runs none
pnpm validate --profile strict   # also the strict-only steps (none today)
```

| Field        | Holds                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------- |
| `id`         | The root `package.json` script the step runs, unless it carries a `command`                    |
| `capability` | The owner whose prune removes the step: `core`, never pruned, or a capability of the manifest  |
| `stage`      | `preflight`, `workspace` or `repository` (3a, 3b, 3c); a stage never runs before the one above |
| `profile`    | The lowest quality profile that runs it: `standard` (the default) or `strict`                  |
| `cost`       | `instant`, `seconds` or `minutes`, declared; the run prints the measured time beside it        |
| `blind`      | `exported-cases`, on the one step that blinds a `defineGate` gate                              |

**Every gate script is registered.** Each root script named `verify:*` or
`*:test` is a step, or an entry of the registry's `outside` list, which names
the script, the capability whose prune removes the entry, and the reason
`pnpm validate` does not run it: `verify:i18n-keys` (the catalog keys do not yet
hang from their owners; its suite `verify:i18n-keys:test` runs), `verify:ticket-branch`
(the template's own branches carry no ticket id) and `verify:expo` (it reaches the
network). The
runner refuses an unregistered one, and a stale or doubled entry, before any
step runs, so a gate added to `package.json` cannot silently stay out of the
gate.

**A capability's prune removes its gates by data.** An absent capability takes
every step it owns, as it takes the dependency-registry entries it owns
([manifest.md](manifest.md) § Registry entries have owners too); nothing edits
a command chain. The registry is a contract, so the write guard asks before
anyone edits it (3f): removing a step removes a gate.

`pnpm validate:test` (`scripts/validate.test.mjs`, a preflight step) proves the
registry and its runner: the registry gate refuses each defect it names; the
runner, run as a process over scratch trees with a fake `pnpm`, runs the steps
in order, stops at the first failure with its exit code, and refuses what it
cannot read; the `sdd` prune drops its six steps and keeps the rest in order;
every capability's prune, with the scripts it unsets, leaves a registry the
pruned `package.json` runs and no step running a file it removes; and every
gate the run reaches is blinded by exactly one step, whose companion's exported
`cases` fail against `blindGate`, run as a git hook would run them.

> **Pending merge.** The harness-config branch (unit 4.1b) adds
> `verify:harness-config` to the old chain. It gets its registry entry when the
> two branches meet; until it does, the runner refuses the merged tree, naming
> the script.

**Every step, in the order it runs.** Generated from `.agents/contracts/gates.json` by
`pnpm docs:generate`; after a capability's prune, run it again, as `docs/manifest.md` says.

<!-- generated:gates/core -->

| Step | Stage | Profile | Cost |
| --- | --- | --- | --- |
| `agent-harness:projection-check` | preflight | standard | instant |
| `agent-harness:test` | preflight | standard | seconds |
| `write-guard:test` | preflight | standard | seconds |
| `no-force:test` | preflight | standard | seconds |
| `reap:test` | preflight | standard | seconds |
| `gate:budget:test` | preflight | standard | seconds |
| `verify:agent-context:test` | preflight | standard | seconds |
| `verify:agent-context` | preflight | standard | instant |
| `verify:harness-config:test` | preflight | standard | seconds |
| `verify:harness-config` | preflight | standard | instant |
| `verify:manifest` | preflight | standard | instant |
| `verify:manifest:coverage` | preflight | standard | instant |
| `verify:manifest:test` | preflight | standard | seconds |
| `validate:test` | preflight | standard | seconds |
| `verify:lint-rules:test` | preflight | standard | seconds |
| `verify:allowlist-freshness:test` | preflight | standard | seconds |
| `verify:allowlist-freshness` | preflight | standard | seconds |
| `verify:dependency-seams:test` | preflight | standard | seconds |
| `verify:dependency-seams` | preflight | standard | seconds |
| `turbo` | workspace | standard | minutes |
| `lint:tooling` | workspace | standard | seconds |
| `verify:tests:test` | repository | standard | seconds |
| `verify:tests` | repository | standard | instant |
| `tests:into-blocks:test` | repository | standard | seconds |
| `git-free-env:test` | repository | standard | seconds |
| `hook-git-dir:test` | repository | standard | seconds |
| `gate:test` | repository | standard | seconds |
| `worktrees:prune:test` | repository | standard | seconds |
| `ci-windows:test` | repository | standard | seconds |
| `report:literals:test` | repository | standard | seconds |
| `verify:i18n-keys:test` | repository | standard | seconds |
| `i18n:move-key:test` | repository | standard | seconds |
| `verify:instruction-entry:test` | repository | standard | seconds |
| `verify:instruction-entry` | repository | standard | instant |
| `verify:no-force:test` | repository | standard | seconds |
| `verify:no-force` | repository | standard | seconds |
| `verify:unicode-safety:test` | repository | standard | seconds |
| `verify:unicode-safety` | repository | standard | seconds |
| `verify:ci-blocking:test` | repository | standard | seconds |
| `verify:ci-blocking` | repository | standard | instant |
| `verify:workflow-pins:test` | repository | standard | seconds |
| `verify:workflow-pins` | repository | standard | instant |
| `verify:workflow-hardening:test` | repository | standard | seconds |
| `verify:workflow-hardening` | repository | standard | instant |
| `verify:skill-frontmatter:test` | repository | standard | seconds |
| `verify:skill-frontmatter` | repository | standard | instant |
| `verify:skill-neutrality:test` | repository | standard | seconds |
| `verify:skill-neutrality` | repository | standard | instant |
| `verify:router-coverage:test` | repository | standard | seconds |
| `verify:router-coverage` | repository | standard | instant |
| `codex-budget:test` | repository | standard | seconds |
| `analytics-standard:test` | repository | standard | seconds |
| `verify:maps` | repository | standard | seconds |
| `verify:maps:test` | repository | standard | seconds |
| `check:identity:test` | repository | standard | seconds |
| `check:identity` | repository | standard | instant |
| `init-project:test` | repository | standard | seconds |
| `prune-boundary:test` | repository | standard | seconds |
| `prune:plan:test` | repository | standard | seconds |
| `verify:pairing:test` | repository | standard | seconds |
| `verify:pairing` | repository | standard | instant |
| `verify:architecture:test` | repository | standard | seconds |
| `verify:architecture` | repository | standard | instant |
| `verify:structure:test` | repository | standard | seconds |
| `verify:structure` | repository | standard | instant |
| `verify:doc-paths:test` | repository | standard | seconds |
| `verify:doc-paths` | repository | standard | seconds |
| `docs:generate:test` | repository | standard | seconds |
| `docs:generate:check` | repository | standard | seconds |
| `verify:security:test` | repository | standard | seconds |
| `verify:security` | repository | standard | instant |
| `mcp:docs:test` | repository | standard | seconds |
| `mcp:launch:test` | repository | standard | seconds |
| `verify:mcp-docs:test` | repository | standard | seconds |
| `verify:mcp-docs` | repository | standard | instant |
| `verify:updaters:test` | repository | standard | seconds |
| `verify:updaters` | repository | standard | instant |
| `updaters:run:test` | repository | standard | seconds |
| `verify:ticket-branch:test` | repository | standard | seconds |
| `verify:skills:test` | repository | standard | seconds |
| `knip` | repository | standard | seconds |

<!-- /generated:gates/core -->

<!-- region design-tokens -->

<!-- generated:gates/design-tokens -->

| Step | Stage | Profile | Cost |
| --- | --- | --- | --- |
| `verify:theme-sync:test` | repository | standard | seconds |
| `verify:theme-sync` | repository | standard | instant |

<!-- /generated:gates/design-tokens -->

<!-- endregion design-tokens -->

<!-- region i18n -->

<!-- generated:gates/i18n -->

| Step | Stage | Profile | Cost |
| --- | --- | --- | --- |
| `i18n:test` | repository | standard | seconds |

<!-- /generated:gates/i18n -->

<!-- endregion i18n -->

<!-- region diagrams -->

<!-- generated:gates/diagrams -->

| Step | Stage | Profile | Cost |
| --- | --- | --- | --- |
| `archify-vendor:test` | repository | standard | seconds |
| `docs:diagrams:check` | repository | standard | seconds |

<!-- /generated:gates/diagrams -->

<!-- endregion diagrams -->

<!-- region sdd -->

<!-- generated:gates/sdd -->

| Step | Stage | Profile | Cost |
| --- | --- | --- | --- |
| `verify:specs:test` | repository | standard | seconds |
| `verify:specs` | repository | standard | instant |
| `report:doc-drift:test` | repository | standard | seconds |
| `report:doc-drift` | repository | standard | seconds |
| `report:spec-drift:test` | repository | standard | seconds |
| `report:spec-drift` | repository | standard | seconds |

<!-- /generated:gates/sdd -->

<!-- endregion sdd -->

<!-- region english-artifacts -->

<!-- generated:gates/english-artifacts -->

| Step | Stage | Profile | Cost |
| --- | --- | --- | --- |
| `verify:english:test` | repository | standard | seconds |
| `verify:english` | repository | standard | seconds |

<!-- /generated:gates/english-artifacts -->

<!-- endregion english-artifacts -->

### 3a. Preflight — the instant gates run first

| Gate                            | Proves                                                    |
| ------------------------------- | --------------------------------------------------------- |
| `pnpm agent-harness:projection-check` | Every projected agent file equals what its neutral source renders, and is committed (see 3e) |
| `pnpm agent-harness:test`       | The projector's reader, adapters, hook projection, writer, checker and sync still behave |
| `pnpm write-guard:test`         | The write guard decides every cell of its table, its errors and its switch-off, for the file tools, Bash and PowerShell; it skips the ask only on a rule file an open approval of every checkout that holds it lists, never on a file the policy marks `"approvable": false`, and `pnpm write-guard:approval` reads one record as the hook does; it reads every Windows spelling of a path (or refuses what it cannot read) and every checkout that holds it, and judges a 10,000-folder path and a pathological 30-item list in under a second. Every Bash case of Certifipago's guard is ported, every checkout rule glob matches a file, every module the hook loads is a rule file, and the real hook answers a payload on stdin end to end, in a scratch checkout no open SDD change of this one reaches, through a junction too (see 3f) |
| `pnpm no-force:test`            | The no-force hook refuses each force form, long, `taskkill /F` and every git letter of its table, through wrappers, groups, pipelines and substitutions in Bash and PowerShell; refuses each skip (`--no-verify`, `git commit -n`, `rm -f` and `-rf`, `HUSKY=0`); lets the nearest legitimate commands run (`rm -r`, `cp -f`, `docker rm -f`, `git push -n`, `git tag -F`, a commit message, a here-doc's body, `echo`); names the LAW in its reason; and the real hook answers a payload end to end and fails closed (see 3j) |
| `pnpm reap:test`               | The process reaper's core decides each rule over synthetic process tables (an orphan, a live parent, a reused pid, POSIX reparenting, the hour a clock falls back, unknown names, a family matched by executable and script and never by text in the arguments, persistent and watch work, node's watch flags, the wrappers, live Git for Windows shells and tmux, its own ancestry, the spared processes, the grace period); the adapter lists and ends on each platform through an injected spawn; the command's modes, lock, second listing, bound and exit codes; the lock's takeover under its guard, a dead guard, an unreadable lock or guard, a pid reused since the lock was written and a release that leaves a later run's lock, with injected races and two real processes; the session hook's kill mode, its MCP check's line and its exit 0 on any failure; the MCP check over scratch trees; and `runBounded` ends a real child's tree on Windows (see 3g) |
| `pnpm gate:budget:test`         | The gate budget check (3h) allows one more heavy gate only while fewer run on the machine than `gateBudget.maxGates` and the available memory reaches `gateBudget.freeMemoryGB`, over synthetic process tables and scratch configs: a push and the validation it spawns count as one, a validation with no parent link to a push and a gate of another checkout each count, a parent pid a younger process holds links nothing, a process list that cannot be read and a missing, unparsable or budget-less config are refused, each budget field out of range or missing is refused by its name, a command pattern that matches an empty line is refused, and the template's own budget (one gate, 4 GB, a push, a validation run and an install) holds |
| `pnpm verify:agent-context:test` | The agent-context gate fails each defect it names, on synthetic entries and over a scratch tree |
| `pnpm verify:agent-context`     | Every agent of `.agents/agents/` has an entry in `.agents/agent-context.json` whose `gradedBy` names the skills that grade it, each a folder of `.claude/skills/` holding a `SKILL.md`, whose `writes` is true or false, whose `surface`, if any, lists repository-relative folders beside `writes: true`, and which holds no other key; no entry names an agent that is gone (see 3e) |
| `pnpm verify:harness-config:test` | The harness config gate fails each defect it names, a key given twice, an `additionalProperties` other than `false`, a missing `identity` and an undeclared key, a value of another type and a blank value in each block of the project's facts among them, against the repository's schema, and over a scratch tree; a config holding every block passes, and so does one with no gate budget; a gate budget whose `maxGates` is not a whole number, whose free memory is not a number, with no commands or with a key the schema does not declare is refused; the schema's merge policies are the ones the ticket skills name, `manual` the default |
| `pnpm verify:harness-config`    | `.agents/harness.config.json` holds only the sections and settings `.agents/contracts/harness-config.schema.json` declares, each a value it allows, every list item one its `items` allows, no text shorter than its `minLength`, and every required one there, `identity` among them, the database-test mode under a `supabase` backend only, and neither file gives a key twice in one object; the schema uses only the keywords the gate reads, `additionalProperties` only as `true` or `false`, and sets it to `false` on every object outside a conditional branch (see 3h) |
| `pnpm verify:manifest`          | `template.manifest.json` is well formed                   |
| `pnpm verify:manifest:coverage` | Every tracked file has exactly one owner, no stale claims |
| `pnpm verify:manifest:test`     | The pure engine behind both still behaves                 |
| `pnpm validate:test`            | The gate registry and its runner hold, its prunes leave a runnable registry, and every gate it runs is blinded (above) |
| `pnpm verify:lint-rules:test`   | The local ESLint rules still report what they must        |
| `pnpm verify:allowlist-freshness:test` | The styling allowlist gate fails a stale entry and an unlisted violation |
| `pnpm verify:allowlist-freshness` | Every entry of `eslint-style-positioning-allowlist.json` still breaks its rule, and every violation in the views and `*.style.ts` files of every app is listed; prints the live count |
| `pnpm verify:dependency-seams:test` | The dependency-seam gate fails each drift it names, planted in a scratch tree, and asks ESLint which files it ignores |
| `pnpm verify:dependency-seams` | Every `package.json` dependency is in `.agents/contracts/dependencies.json` and every entry is declared; a `package.json` it cannot read fails, naming it; every seam glob matches a file; the configs ESLint ignores import inside their seams; every entry of `eslint-dependency-seam-allowlist.json` is still a violation under a migration the registry declares open, every open migration is named by an entry, and every violation is listed; prints the live counts, and none against a registry it refuses |

Structural drift fails here, before anything expensive builds. See
[manifest.md](manifest.md). The projection check is step 1 of the registry: an agent
file edited by hand fails before anything else runs.

### 3b. Workspace — turbo: lint, typecheck, test, build

`turbo run lint typecheck test build format:check` across every workspace.
`format:check` has no workspace task yet, so it runs nothing: formatting is
enforced by the `prettier/prettier` ESLint rule on workspace TS/TSX, and by
the pre-commit hook on staged files.

### 3c. Repository — the verify scripts

<!-- region sdd -->

| Gate                  | Proves                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `verify:tests`        | Every unit has a test, in the `__tests__/` of its own folder and named after it; the components and hooks of an app that declares `expo` are exempt |
| `verify:maps`         | The global map resolves and covers every domain and screen of every app; `--root <dir>` runs it over another tree |
| `verify:pairing`      | A service has its adapter and vice versa, in a PascalCase domain of `src/services/` with its barrel; no folder under `src/screens/` is named `services` |
| `verify:structure`    | Every block has its entry, its barrel and its casing, and at most one helper, named after it or after its hook; all read from the layer contract |
| `verify:architecture` | The layer contract is sound, every folder and file under each app's `src/` is one its layer allows, and the layer blocks of the architecture docs equal the contract |

<!-- endregion sdd -->

<!-- region web-next -->

| Gate                  | Proves                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `verify:security`     | The static security posture holds (`docs/code-standards.md` §18.1); #46 judges every route handler under `apps/web/src/app` and prints how many it judged of the server routes it found. #40, #41 and #42 read the code of the middleware, the next config and every Sentry client, so a word in a comment counts for nothing. `verify:security:test` plants each refusal of #40, #41, #42 and #46 |

<!-- endregion web-next -->

<!-- region sdd -->

| Gate                  | Proves                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `verify:theme-sync`   | Every generated token output (the web `theme.css`, the NativeWind preset, the mobile `THEME_VARS`, the `THEME_NAMES` the shared `tv` registers) equals its regeneration from `tokens.constant.ts`; `verify:theme-sync:test` plants a hand edit in each and an un-regenerated source change |
| `verify:mcp-docs`     | The generated block of `docs/mcp.md` is what `pnpm mcp:docs` wrote and lists every server, package and capability of `.agents/contracts/mcp-servers.json` plus `.mcp.json`, with each server's exact pin and its launcher command `node scripts/mcp/launch.mjs <name>`; offline, and it refuses `npx`, a missing or inexact version, a missing area or one other than `web` or `mobile`, an entry that is not a `.js`, `.mjs` or `.cjs` file, server args that are not a list of words, catalog args other than the launcher with the entry's own name, and a `.mcp.json` server named like a catalog server, or running the launcher, that does not run it with one catalog name first or gives it an argument after the name that is not a string. It holds the catalog's `shared` pins the same way, each a block row of the capability `shared` with the command a proxy runs it with, and refuses a shared pin with any field beyond `name`, `package`, `version` and `entry` (no URL, host or port: the origin is the user-level `ATL_MCP_SHARED_ORIGIN`), one that takes a catalog server's name or package or another pin's name, and a `.mcp.json` server named like one. `verify:mcp-docs:test` plants each drift; `mcp:docs:test` drives the updater with an injected registry; `mcp:launch:test` runs the launcher as a process: the area gate, an unknown word of `ATL_MCP_AREA` named on stderr, the pinned entry imported in the launcher's own process with its argv, the catalog's server args then the ones after the name, and exit 1 for an unknown name or an entry that is not installed; the orphan sweep before the import, against a stand-in for the reaper's command (once per stale stamp, one launcher at a time, a lock taken over, silent on stdout, none for a server it does not start); and, in the same step, `pnpm mcp:measure`'s grouping and report over injected process tables, and `pnpm mcp:shared`'s user-level entries for Claude Code, Codex and OpenCode, its refusals and that it writes nothing |
| `verify:updaters`    | Every entry of `.agents/contracts/updaters.json` declares exactly its eight keys, a kebab-case id no other entry has, `pnpm <script>` commands of root scripts, a `runsIn` of `ci` and `local`, and `proposal: true` when its `writes` holds a rule file by the write guard's own `ruleFor`, or a wildcard (3i). `verify:updaters:test` plants each refusal under the real policy and under synthetic ones; `updaters:run:test` drives the runner against fake `git`, `gh` and shell |
| `verify:ticket-branch:test` | `scripts/verify-ticket-branch.test.mjs` drives the branch check (below, 3d) with a valid ticket branch and pull request body and each refusal, under the default ticket identity and under example layers (a TASK-slug one among them), with each malformed block and flag, and as a process over a scratch working directory |
| `verify:skills:test` | `scripts/verify-skills.test.mjs` holds the seven ticket skills of `.claude/skills/` to their sections (the shape of `new-skill`, every state, role and board operation of `ticket-flow`, Dropped among the states of its table and of the process template's, the role skills' opening and the contract tables they must not copy, the three templates, the ticket template's target version marked `**Version (required):**`, and both merge policies, `manual` and `low-risk`, named in `ticket-flow` rule 4, `refine-ticket`'s merge queue, `process-intake`'s mapping step and the process template, each beside `.agents/harness.config.json`, where the project records its own, and the process template's Policy line names `delivery.mergePolicy` in it; the policy read fail closed: `ticket-flow` rule 4 and `refine-ticket`'s merge queue say that a value other than `low-risk`, a missing file, or a file that does not parse means `manual`, and that the policy is read from the default branch's copy, never from the pull request's own branch; the production branch: the process template's Branching model, whose Production branch line gives `production`, the default; the merge queue: `refine-ticket` has its § Merge queue, `qa-ticket`'s hand-off step names `<id> ready to merge, PR #<n>`, and `qa-ticket` holds no `Ready to merge → Done`; the ticket identity: `ticket-flow` names `branchTypes` and the `json ticket-identity` block, `process-intake`'s mapping step names the block, and the process template ships one that the branch check reads with no finding and whose fields are its defaults; QA's checkout: `qa-ticket`'s Step 2 adds its worktree with `--detach` and its Step 5 pushes with `git push origin HEAD:<branch>`; and the hotfix: `qa-ticket`'s hand-off step, `refine-ticket`'s release step and `ticket-flow`'s messages name `<id> ready to merge, hotfix`, and `release-ticket`'s Hotfix section says that QA leaves it at Ready to merge; and the board as the source: `ticket-flow`'s Board operations and the process template's Board adapter name the board the source of every open ticket, and the closed ticket catalog: `refine-ticket`'s § Record the closed tickets names `§ Closed Ticket Catalog` and one pull request per close or release, `po-ticket` names no `edits:`, since the PO does no repository work, and `refine-ticket`'s merge queue says that the architect brings the catalog pull request current itself and that each row it adds matches its board page in id, title, target version and closing pull request; and the drop: `ticket-flow` has its § Dropped, naming `Superseded by:`, and its messages name `<id> dropped`, which `po-ticket`'s Step 6 — Drop a ticket, `refine-ticket`'s § Drop a ticket, `dev-ticket`'s § Changes requested and `qa-ticket`'s Step 7 also name, and `refine-ticket`'s § Record the closed tickets names `### Dropped tickets`; and the later bring-current: `ticket-flow`'s messages name `<id> bring current` and `<id> current <sha>`, `refine-ticket`'s merge queue names `<id> bring current` and says that a code conflict goes back to the dev session, `dev-ticket` has a § Bring it current that names `<id> current <sha>`, `qa-ticket` names no `<id> bring current` and holds no `Ready to merge → Changes requested`; and the sessions: `ticket-flow`'s rules name `Every message costs a full re-read.`, `Approval, in place or relayed by its lead.` and that a worker never asks the owner on its own screen, its § Roles names `docs/model-selection.md`, says `Three roles are leads` and `No lead archives another lead`, lets QA run in parallel except in an area `whose QA is one queue` and has a Marketing row, its messages name `request: <the change>`, a release line from the `architect to the PO and every other lead` and the five lines of a turn (`<id> gate turn?`, `<id> <resource> turn?`, `go <n>`, `gate free`, `<resource> free`), `refine-ticket` has its § Turns and sessions, `release-ticket`'s owner's word step names the architect's relay (`ticket-flow` rule 6), and that step and its step for each target say the session `asks the owner nothing on its own screen`, `process-intake`'s mapping step names `gateBudget` and the process template has its § Turns and sessions), with synthetic cases and over the repository; it also runs the cases of `.claude/skills/general-plan/validate-general-plan.test.mjs` |
| `docs:diagrams:check` | Every committed diagram matches its spec and the tokens                                   |
| `verify:specs`        | Every living spec and change has its shape, and every test a scenario names exists        |
| `report:spec-drift`   | Lists the living specs whose governed code moved past their verified commit, and fails on any, until each is synced; a project made from the template measures them from its birth commit, the one that commits `pnpm run init`, so it passes right after init with fresh history or the template's, and a shallow clone fails (`openspec/README.md` § 4.1) |
| `verify:doc-paths`    | Every backticked repository path of `docs/` (audits and ADRs apart), `AGENTS.md`, `README.md`, every `SKILL.md` (from the root or its own folder), and every living spec exists, and every `path:line` or `path:a-b` is inside its file; not whether the line holds what the sentence says |
| `report:doc-drift`    | Lists the docs whose governed code moved past their verified commit, and fails on any, until each is synced; `--touched-by <ref>` narrows it to the docs a ticket's diff reaches, which `dev-ticket` and `qa-ticket` run before Ready for QA and Ready to merge; measured from a project's birth as the specs are |
| `verify:english`      | No tracked text outside the i18n catalogs holds a Spanish line, unless allowlisted        |
| `verify:instruction-entry` | `AGENTS.md` and `README.md` exist, and no `CLAUDE.md` or `CLAUDE.local.md` in any folder makes Claude Code read it instead of `AGENTS.md` |

<!-- endregion sdd -->

<!-- region i18n -->

| Gate                  | Proves                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `verify:unicode-safety` | No tracked text file holds a zero-width character (U+200B to U+200D, U+2060, U+FEFF), a direction embedding, override or isolate (U+202A to U+202E, U+2066 to U+2069), a tag character (U+E0000 to U+E007F) or an invisible filler (U+115F, U+1160, U+3164, U+FFA0); the emoji joiner U+200D is allowed under `packages/i18n/src/locales/`, a file holding a NUL byte is skipped as binary, and a finding names the file, the line, the column and the code point. `verify:unicode-safety:test` plants each code point and runs the gate over a scratch repository |
| `verify:workflow-pins` | Every `uses:` of every workflow under `.github/workflows/` (`.yml` or `.yaml`), a step and a reusable workflow alike, is pinned to a full 40-character commit SHA, the tag it was resolved from kept as a comment; a local action (`./`) and a Docker image (`docker://`) are exempt; a line inside any block scalar (`\|` or `>`, a `run:` script and a folded `name:` alike) is not judged, a comment never opens one, and a quoted `"uses":` key is judged. `verify:workflow-pins:test` plants a tag, a branch, a short SHA and a missing ref |
| `verify:ci-blocking` | No workflow under `.github/workflows/` and no fenced yaml or yml block of a doc under `docs/` carries a `continue-on-error` key, a job's or a step's, whose value is anything but `false`: the check it marks runs and is skipped (the LAW "A check is never forced or skipped"); a line inside a block scalar is text |
| `verify:skill-frontmatter` | Every `.claude/skills/*/SKILL.md` has a frontmatter that parses, a `name` that is its folder, and a description of at most 1,024 characters once parsed (the line break a `>` block keeps counted) that holds `USE WHEN:` and `DO NOT USE:`; a skill `.claude/skills-lock.json` lists (archify) is vendored and gets the parse, name and length checks only. `verify:skill-frontmatter:test` plants each refusal, both quoting styles and both block styles |

<!-- endregion i18n -->

| Gate                  | Proves                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `verify:workflow-hardening` | Every workflow under `.github/workflows/` (`.yml` or `.yaml`) pins every `uses:` to a full commit SHA, through the gate of `verify:workflow-pins`; declares a top-level `permissions:` that grants no write scope, and a `permissions:` on every job, a reusable-workflow caller included, each a block of scopes at `read`, `write` or `none`, or `{}`, never `read-all` or `write-all`; in a `pull_request_target` workflow, checks out no pull request head, by the `ref` or `repository` of `actions/checkout` (the head's SHA, ref, fork, merge SHA or a `refs/pull/` ref) or by a `run:` script that runs `gh pr checkout` or fetches a pull ref; and writes no `${{ github.event.* }}` or `${{ github.head_ref }}` inside a `run:` script, every event field counted as its sender's text, so a value reaches a script only through `env:`. The workflow is read by its block structure (`scripts/workflow-yaml.detect.mjs`): a `run: \|` script is text, a flow collection is read even over lines, and a line that is no key, list item, block scalar or flow collection is refused. Not seen: whether a scope is one the job needs, an untrusted value reaching a script through an output, `inputs.*`, an `eval` or `actions/github-script`, a `workflow_run` or `issue_comment` workflow that checks out a pull request, YAML anchors, and composite actions. `verify:workflow-hardening:test` plants each refusal, each spelling of the triggers and of a head checkout, and runs the gate over a scratch tree and the repository |

<!-- region template-maintainer -->

| Gate                  | Proves                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------- |
| `verify:skill-neutrality` | No file under `.claude/skills/` (a `SKILL.md`, a template, a reference or a script, a vendored skill included) names a downstream project: a name `.agents/contracts/downstream-projects.json` declares for one, matched as a whole word in any letter case, so a product name also catches the package scope, slug and bundle id built from it, and a name inside a longer word does not. A downstream project's core-purity gate refuses a first-party skill that names a product, so a template skill that names one is refused on sync. The list names donor products, so it is `template-maintainer` material and never ships: a derived project finds it absent and the gate forbids nothing, saying so in its denominator, while the template, run in the checkout whose `.agents/harness.config.json` identity is the template's own (`scripts/template-identity.mjs`), fails anywhere else; a list that does not parse, declares no project, or gives a project no name fails too. A new downstream project is one entry of that list. `verify:skill-neutrality:test` plants each refusal with synthetic names and runs the gate over a scratch tree |
| `git-free-env:test`, `hook-git-dir:test` | `gitFreeEnv()` drops every `GIT_*` variable, in any case, from the environment a script hands to git or to a child; `withHookGitDir` runs a flow with `GIT_DIR` and `GIT_INDEX_FILE` naming a decoy repository, as a git hook exports them, reports whether anything under the decoy changed, and puts both variables back and removes the decoy however the flow ends. Every suite that spawns git runs one end-to-end case under it and asserts the decoy is left alone; `init-project:test` takes its whole copy under it |
| `worktrees:prune:test` | `scripts/prune-worktrees.test.mjs` drives the pruner (Layer 2) over a scratch origin, its clone and one linked worktree per case, `--dry-run` first: the merged clean worktree goes and its branch with it; every reason to keep one is seen kept and printed, an ignored file nothing rebuilds, an env file, a file under `.atl/`, a note beside the two skill-registry files in `.atl/`, a lock, an edit hidden by `--skip-worktree` or `--assume-unchanged` and a file that differs only in its line endings among them; a branch whose tip moved after it was judged stays; an `.atl/` that holds only those two files goes with its worktree; an ignored file nothing rebuilds, written after the decision, keeps the worktree at the check just before its removal, and a worktree still clean there goes with its branch; a dry run removes and moves nothing, states the real run's decisions and ends with what is not covered; the main checkout is fast-forwarded to `origin/HEAD`'s branch, whatever its name, and is left, with the reason, over any tracked local change, staged, line-ending-only or in a file the fast-forward does not touch, and over git's refusal, named by its first line that is not a hint and the files it lists; a dry run says it would leave a main checkout that diverged, and one with an untracked file the fast-forward would overwrite, with git's refusal, and touches neither, while a file whose timestamp alone changed and an `index.lock` already in the main checkout leave its "would fast-forward" as it was; the worktree the command runs in survives the `post-merge` that fast-forward fires; an unset `origin/HEAD` exits 1 naming `git remote set-head origin --auto`; a step that fails after a removal exits 1 and still reports the removal, never "nothing was removed"; a fetch from a remote that never answers is stopped at `PRUNE_WORKTREES_FETCH_SECONDS`, and the run says so, removes and moves nothing and exits 0, where the same repositories with a remote that answers are pruned and moved; on Windows a fetch stopped at its bound ends the ssh command git started; the bound is 30 s, a value that is not a positive number throws, naming it, and one that is no whole number of milliseconds is rounded up; through a recording `pnpm` first on the path, a fast-forward that changes `pnpm-lock.yaml` runs `pnpm install` once in the main checkout, an install that rewrites the lockfile adds its one line, under `--quiet` too, an install that exits 1 and one stopped at `PRUNE_WORKTREES_INSTALL_SECONDS` each print the command to run and exit 0, a dry run installs nothing and says it would, `--quiet` drops the line of an install that succeeded, a fast-forward that leaves the lockfile installs nothing and prints exactly the lines it printed before, and the install's bound is 120 s; and the real `.husky/post-merge`, run by `git hook run`, prunes and exits 0 even when the pruner fails; a worktree git unregistered before its removal failed counts as removed and its leftover is tried four times, 250, 500 and 750 ms apart; each removal is announced first; the kept worktrees are listed by age; a second real prune finds the lock and removes nothing; and an orphan folder is judged (every reason that keeps one named, the default branch, a write deep inside and a file nothing writes again among them), finished only by `--finish-orphans` and then by every run once the marker exists, after the fast-forward, never outside the worktree root; a folder a removal left is recorded, and a later finishing run finishes it by its record, drops a record whose folder is gone and finishes nothing from a damaged record file |
| `ci-windows:test` | `scripts/ci-windows.test.mjs` finds every tracked test file that compares `process.platform` with `win32`, and fails when no step of CI's `windows-process-trees` job runs it, by a `node --test` that names it or a `pnpm` script whose `node --test` does: no case skips, so one that differs by system asserts what each system does, and its Windows half is proved only where Windows runs it |
| `verify:no-force` | No tracked file forces or skips a check (the LAW of `AGENTS.md`): the commands of shell scripts, git hooks, PowerShell scripts, CI `run` steps, JSON configs and the shell fences of the docs, read with the no-force hook's own readers; a `continue-on-error`; an `\|\| true`; and, in JavaScript and TypeScript, a `force: true` handed to a call, a forcing option or `HUSKY: '0'` handed to a process call, a skipped or `todo` test, `skipIf` and `runIf` included, and an inline directive ESLint does not lint. A name is followed to its constant, in the file or in another, with what a spread adds and both sides of a condition; a part it cannot follow, such as a parameter, is a plain word. The finding stays at the call. A command it cannot read, a JSON file that does not parse, and a file of a kind it neither reads nor lists as not read, with the reason, are findings. A registered exception passes only in the files its glob names. A sweep with nothing to read fails: a git that fails or lists no file, and a `--path` no reader takes. `pnpm verify:no-force --path <file>` reads one file, and `verify:no-force:test` plants each refusal |
| `verify:router-coverage` | Every "Load skill" cell of the Router tables of `AGENTS.md` (its `## Router` section) names, in backticks, a skill with a `.claude/skills/<name>/SKILL.md`, and every skill, read as `verify:skill-frontmatter` reads them, has a row; every "Validated by" cell is `review` or cites, in backticks, only scripts the root `package.json` defines, the text outside the backticks (`lint` (jsx-a11y)) explaining them; a Router table missing either column, a Router with no table and an `AGENTS.md` with no Router fail too. An `/init` prune that drops a skill leaves its row dead and fails this gate until Stage 6 removes the row. `verify:router-coverage:test` plants each refusal and runs the gate over a scratch tree |
| `codex-budget:test`   | The generated `.codex/config.toml` sets `project_doc_max_bytes` above every table header, and `AGENTS.md`, counted with CRLF endings, fits it: Codex drops what is past the budget |
| `check:identity`      | The template's default identity is gone; the template passes as itself, read from its `.agents/harness.config.json` identity and its `origin` remote (`scripts/template-identity.mjs`), with no variable, so a copy not renamed yet fails |
| `knip`                | No dead exports, no unlisted or unused dependencies                                       |

<!-- endregion template-maintainer -->

### 3d. What the gate deliberately excludes

E2E and runtime smokes are **not** in `pnpm validate` — they need a built app and
a browser, which would make the offline gate slow and flaky.

```bash
pnpm test:e2e      # Playwright, needs a prior build
pnpm smoke:web     # next build + a real HTTP probe
pnpm smoke:mobile  # expo export + a Hermes bundle assertion
```

`pnpm mcp:docs` is not in `pnpm validate` either: it asks the npm registry for the
latest release of each MCP server and rewrites the generated block of
[mcp.md](mcp.md). The gate only checks that block offline (`verify:mcp-docs`).
`pnpm updaters:run`, which runs it and every other updater, opens pull requests, so it is
not in `pnpm validate` either; its suite is (3i).

`pnpm gate:budget` is not in `pnpm validate` either: it reads the live machine, every process
and the free memory, so its verdict changes from one run to the next; its suite is (3a). The
architect runs it before it grants a gate turn (`ticket-flow` rule 9), under the budget of 3h.

`pnpm verify:ticket-branch` is not in `pnpm validate` either, and nothing in the
template runs it: the template's own branches carry no ticket id. It is the pure
check a project that adopts the ticket flow (`.claude/skills/ticket-flow/SKILL.md`)
may add to its CI, a decision its docs/process/ticket-flow.md records:

```bash
pnpm verify:ticket-branch --branch "$HEAD_REF" --body "$PR_BODY"
```

It judges under the project's ticket identity: the one fenced block with the
info string `json ticket-identity` in docs/process/ticket-flow.md under its
working directory, or in the file `--layer <path>` names. The block holds
`idPattern` (a regular-expression source for one id, matched whole),
`branchTypes` (the prefixes a branch may start with) and `slug` (`required` or
`optional`); `--id-pattern`, `--types` and `--slug` each replace one field.
With no layer or no block it keeps the defaults: a type of `feature`, `fix`,
`tech` or `chore`, an id that is a number or an upper-case key, and a required
slug. A malformed block or flag is a finding that names the file or the flag and
the field, never a silent default.

```bash
pnpm verify:ticket-branch --branch <b> --body <text> \
  [--layer <path>] [--id-pattern <source>] [--types <a,b>] [--slug <required|optional>]
```

It passes a branch `<type>/<id>-<slug>`, or `<type>/<id>` when the slug is
optional, whose type, id and lower-case kebab slug the identity allows and whose
pull request body names the same id, `#123` for a number and the id itself
otherwise (`PROJ-42`, `TASK-min-app-version-app`), and exits 1 with every defect
named on its own. Its pass line names the identity it judged under. It never
reads the board: whether the ticket exists and which state it is in needs the
network.

### 3e. The agent projections

An agent is written once, in `.agents/agents/<name>.agent.md`: a frontmatter of
exactly `description`, `model`, `name` and `tools`, the file named after `name`,
then the prompt. `pnpm agent-harness:generate` is the one writer of what each
runtime reads, and `scripts/agent-harness/` holds the projector:

| Output                              | Runtime     |
| ----------------------------------- | ----------- |
| `.claude/agents/<name>.md`          | Claude Code, identical to the source |
| `.codex/agents/<name>.toml`, `.codex/config.toml` | Codex; the config also holds the `AGENTS.md` budget |
| `.opencode/agents/<name>.md`, `opencode.json` | OpenCode |
| `.codex/hooks.json`                 | Codex: the PreToolUse hooks of `.agents/hooks.json` that name a Codex adapter (3k) |
| `.opencode/plugins/<name>.js`       | OpenCode: one plugin per hook of `.agents/hooks.json` that names an OpenCode plugin (3k) |
| `.github/agents/<name>.agent.md`    | Copilot     |
| `.claude/settings.json`             | Claude Code: the hooks of `.agents/hooks.json` (3f, 3g), and the `Concise` output style ([model-selection.md](model-selection.md)) |
| `.agents/projection-manifest.json`  | none: the sha256 of every output |

To change an agent, edit its source, run `pnpm agent-harness:generate` (or
`pnpm agent-harness:sync`, which then runs the checker over the result), review
the diff and commit every file it wrote. Never edit an output: the projection
check fails on a missing, extra, changed or uncommitted one, and on a stale
manifest, and says to run the generator. A field a runtime has no slot for is
declared in `EXPRESSIVENESS` with its reason (Codex cannot restrict tools), and
the model reaches a runtime other than Claude Code only through `MODEL_MAP`,
which gives Codex and OpenCode a model id and an effort per Claude alias
([model-selection.md](model-selection.md) § Other runtimes); Copilot has no
entry, so its agents run on the model of the session that starts them.

Every agent also names the skill that grades it, in `.agents/agent-context.json`:
`gradedBy` lists the skills whose procedure and report its output is held to,
the skill it runs (`sdd-steward` runs `sdd`) or, when it runs no single one,
the skill that defines and judges what it returns (`validator` answers to
`validate-all`, which sets its groups and its report and rolls their verdicts
into one). The entry also says what the agent may write, which the write
guard (3f) reads: `writes: false` makes it read-only (`validator`),
`writes: true` makes it a writer (`sdd-steward`), and an optional `surface`
beside `writes: true` holds a writer to those repository-relative folders. An
agent added without its entry fails `pnpm verify:agent-context`, as does an
entry with no `gradedBy` or no `writes`, a `gradedBy` naming a folder of
`.claude/skills/` that holds no `SKILL.md`, a `surface` that is empty, leaves
the repository or sits beside `writes: false`, any other key (a misspelled
`surface` would leave an agent unguarded), and an entry whose agent is gone.
Whether the named skill is the right grader, and whether `writes` and
`surface` are the right ones, is review's to judge, and no runner yet runs a
skill's evals with the agent as the executor.

### 3f. The agent write guard

A Claude Code hook that asks the human before anyone, the main session
included, edits a rule file, and refuses a read-only agent's writes. It reads
the file tools (Edit, Write, NotebookEdit), Bash and PowerShell. It backs the
LAW "A rule is not edited to fit the work" (`AGENTS.md`), which review alone
held before (F66). It is written once, for every runtime, and wired per
runtime:

| Piece                                  | What it is                                                                   |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| `.agents/contracts/write-guard.json`   | The policy: the rule-file globs, each with what it guards and, with `"approvable": false`, that no approval covers it |
| `.agents/agent-context.json`           | `writes` and `surface` of each agent (3e)                                    |
| `scripts/agent-harness/write-guard/`   | The engine: `paths.mjs`, `policy.mjs`, `target.mjs` (one path, by actor), `decide.mjs`, `reasons.mjs` and `approvals.mjs` (the approval records of open SDD changes); the Bash reader, ported from Certifipago (`scan`, `continuations`, `tokenizer`, `tokenizer.case`, `expansion`), with `braces` and `globs`; the writers (`writers`, `writers.editors`, `writers.folders`, `writers.git`, `writers.tools`, `inline-code`, `stdin-text`, `readers`); the Bash judge (`shell`, `shell.commands`, `shell.git`, `shell.programs`, `shell.findings`, `mentions`); `powershell.mjs`; `engine.mjs`, which judges every call one tool call stands for; the Codex and OpenCode adapters (3k); the Claude Code adapter, whose entry, `claude-hook.mjs`, imports nothing at its top, loads its body, `hook.mjs`, inside one `try` and refuses the call itself when that does not load; `hook-io.mjs`, which reads the payload and prints the verdict for both agent hooks' bodies; and `approval-check.mjs`, the one-file check behind `pnpm write-guard:approval`. Each has its test, and its constants in a `<name>.constant.mjs` beside it |
| `.agents/hooks.json`                   | The neutral hook source: name, event, matcher (`Bash\|PowerShell\|Edit\|Write\|NotebookEdit`), script, timeout, and the Codex and OpenCode adapters (3k) |
| `.claude/settings.json`, `.codex/hooks.json`, `.opencode/plugins/write-guard.js` | Generated from it by `pnpm agent-harness:generate` (3e); never edited by hand |

The rule files are the lint configs and local rules, `commitlint.config.js`,
`.prettierrc*`, `.prettierignore`, `knip.json`, every `*allowlist*.json`,
`scripts/verify-*`, `.agents/contracts/**`, `.claude/skills/**`, `AGENTS.md` and
`template.manifest.json`, plus every file that could switch the guard off
quietly: `.claude/settings*.json`, `.agents/agent-context.json`,
`.agents/hooks.json`, the agent sources and projections (`.agents/agents/**`,
`.claude/agents/**`: renaming the validator would drop its policing), the
guard's code and the modules it loads (`scripts/manifest.mjs`, whose glob
reader it uses, and `scripts/manifest-owners.mjs`, each with its constants:
`scripts/manifest.constant.mjs` and `scripts/manifest-owners.constant.mjs`),
`.husky/**`,
`.github/workflows/**`, and the user-level `~/.claude/settings.json` and
`~/.claude/settings.local.json`, where `disableAllHooks` switches every hook
off; `.agents/harness.config.json`, whose `delivery.mergePolicy: low-risk` lets
an agent merge without asking (3h); and `scripts/template-identity.mjs` with
its constants, `scripts/template-identity.constant.mjs`, which read whether a
checkout is the template and so decide which checks run.
`package.json` is not one. A glob reads as
the manifest's do, with letter
case ignored, against the path relative to EVERY checkout that holds the file,
so a rule file of a sibling worktree, or of a clone under the temp dir, is one
too, and a `.git` planted inside a checkout cannot hide one. A glob that starts
`~/` is read against the path relative to the home folder (`os.homedir()`). A
`.git` file or folder below a checkout root is a rule path as well, set in the
engine rather than the policy, since a planted one would move the root.

It decides as follows, for each path a call writes. "—" prints nothing,
which leaves the call to the session's own permissions; the guard never
allows. A deny wins over an ask, and the main session is never refused.

| Target or input                               | Read-only agent | Surface agent | Writer, main session or unlisted agent |
| --------------------------------------------- | --------------- | ------------- | -------------------------------------- |
| Scratch (the OS temp dir, `$TEMP`, `$TMP`, `$TMPDIR`, `/tmp`) or a sink (`/dev/null`) | — | — | — |
| Rule file, or, for Bash and PowerShell, a folder below the root that holds rule files (`rm -rf .claude`) | deny | ask | ask |
| Rule file an open approval of every checkout that holds it lists (below) | deny | — inside its surface, deny outside | — |
| Surface path that is not a rule file          | n/a             | —             | —                                      |
| Other repository path                         | deny            | deny          | —                                      |
| Outside the repository, not scratch           | deny            | deny          | —                                      |
| A path spelling it cannot read (below)        | deny            | deny          | ask                                    |
| Bash it cannot read (below)                   | deny            | deny          | ask if it names a rule path            |
| PowerShell                                    | deny            | deny          | ask on a write cmdlet that names a rule path |
| Guard error                                   | deny            | deny          | ask                                    |
| `.agents/agent-context.json` unreadable       | deny            | deny          | deny for every subagent, writers and unlisted agents included; the main session is judged as above |

Claude Code sets `agent_type` inside a subagent, and the main session carries
none. A read-only agent is `writes: false`, a surface agent has a `surface`,
and an agent the context does not list is a writer. A broken agent context
refuses every subagent, writers included, since the guard cannot tell which
ones are read-only; that is the safer side. Each tool's own key names its
target: `file_path` for Edit and Write, `notebook_path` for NotebookEdit.

**An approved SDD change** lifts the ask on the rule files it lists, and on
no other (the owner, 2026-12-05). Its record is
`openspec/changes/<change>/approval.json`, copied from
`openspec/templates/approval.json` on the owner's yes (`openspec/README.md`
§ 3.2): exactly `approvedBy`, `change` (its folder's name), `date`
(YYYY-MM-DD), `ruleFiles` and `words`, and an optional `$comment`. It grants
only while its change is open, `> **Status:** open` in the proposal beside
it, and never from a change moved to the archive folder of openspec/changes. Each entry of `ruleFiles` is
a checkout-relative path or a glob whose first segment has no wildcard, with
no `..`, `.`, empty segment, backslash, leading `/`, `~` or drive. A record
that is no JSON, lacks a key, has another, or holds an entry that could share
a path with a locked file under any expansion of either glob (`.claude/settings.*`
does, with `.claude/settings*.json`) grants nothing at all, and the ask says why. A locked file is one
any policy entry it matches marks `"approvable": false` (the guard's policy,
engine, hook source, settings and the modules it loads), an approval record
(`openspec/changes/**/approval.json`, held in the engine, since `pnpm run init`
prunes the change folders a policy glob would have to match), a `.git`, a
user-level file, a folder a Bash or PowerShell command writes whole, and an
SDD change folder itself (`openspec/changes/<change>`, the archive folder
apart) when a Bash or PowerShell command copies, moves, pours or extracts
into it, or removes it: a record inside is never seen by name, so a change
built elsewhere and copied in, or an archived change moved back, asks. Two
such writes stay silent: the archive step, a `git mv` or `mv` with no option
of a dated change folder to its own name in the archive or into the archive
folder, run by the main session or a writer in a folder the guard knows,
which ends a grant and plants none; and a `mkdir`, which makes no file, unless it makes a `.git`,
which marks a checkout root even when empty (a read-only agent is still
refused). Records count only while the policy's `approvals` says `build`, the
template's phase while its harness is being shaped; at `stable`, a missing
key or any other value, no record is read, every rule-file write asks, and
the ask and `pnpm write-guard:approval` say approvals are off. A project made
by `/init` is `stable` (`scripts/init-project.mjs`); the owner flips the
template, by a write of the policy that always asks. A
path is covered only when every checkout under which it is a rule file has an
open approval that lists it; each record grants alone, so two overlapping
records never widen each other. A covered path is judged as any other path,
by the rows above, so a read-only agent is still refused. When a rule file
still asks, the reason names the record that would cover it, or why none
can; `pnpm write-guard:approval <path>` prints what one record grants, or why
it grants nothing, and exits 1 then. The records are read from the disk once
per call.

**Bypass mode and `.claude/`.** In Claude Code's `bypassPermissions` mode a
hook's ask still reaches the owner as a prompt, for Bash and for an Edit or
Write, with one exception: an Edit or Write into a `.claude/` folder is
approved by the mode with no prompt (the live check of 2026-12-07, in the
verify report of the change write-guard-bypass-deny). So, reading the
payload's `permission_mode`, the guard refuses in that mode an Edit, Write or
NotebookEdit it would ask about whose target sits in a `.claude/` folder, at
any depth of its path, the user-level `~/.claude/` included, and one it cannot
judge that names such a folder. A checkout under .claude/worktrees/ is read
without that part of its path, so its other files are not in it. The reason names the routes that do reach the owner: the same write
through a Bash command, or a session outside bypass mode. Every other ask
stays an ask, in every mode.

A path is read as Windows reads it before it is judged: backslashes,
Git Bash's `/d/…`, the drive letter's case, `..` and `.`, the dots and spaces
that end a segment (`AGENTS.md.`), the `\\?\`, `\\.\` and `\\?\UNC\`
prefixes, and a share of this machine (`\\localhost\C$\…`, also by
`127.0.0.1` or the machine's name), read as its drive. Then the deepest
folder of the path that exists is canonicalised by the disk
(`fs.realpathSync.native`), which expands 8.3 short names (`AGENTS~1`,
`TEMPLA~1.JSO`), follows links and junctions, and fixes the letter case; the
rest is appended. The spellings it cannot read are refused for a policed agent
and asked of anyone else: an NTFS stream (`AGENTS.md::$DATA`,
`contracts::$INDEX_ALLOCATION\…`), a drive-relative path (`C:AGENTS.md`), a
device path that names no drive (`\\?\Volume{…}\`), a share of this machine
that is no drive share, an admin drive share (`\\<host>\C$\…`) of any other
host, since this machine also answers to its LAN address
(`\\192.168.x.y\C$\…`) and to an IPv6 literal (`\\0--1.ipv6-literal.net\C$\…`),
and a short name that names nothing on disk. Any other share on another host is
outside. No share is ever probed, so a slow network cannot run the hook past
its timeout. The walk costs a few probes whatever the depth: a
path 10,000 folders deep is judged in milliseconds.

A Bash command is read by a shell parser ported from Certifipago's guard, not
by a pattern. Line continuations go first, where Bash drops them; then come
quotes, substitutions (`$(…)`, backticks, `$(( ))`), here-docs, groups,
pipelines, loops, `case`, a function body in each of its forms (`f() { … }`,
`function f { … }`, `function f() { … }`) and `coproc`, an arithmetic command (`(( … ))`,
`for ((;;))`), whose `>` compares and whose substitutions run, a `[[ … ]]` condition with its
`&&`, `||`, parentheses, `<`, `>` and the regex after `=~`, and an extended glob (`!(keep)`),
one word. A word is expanded as Bash expands it: braces
first (`AGENTS.md{,.bak}` is two words, and the empty word `{AGENTS.md,}`
leaves is dropped), `$'…'` decoded, a NUL ending the
word, and a backslash-escaped character read as quoted. A variable resolves
only from an assignment earlier in the same command, since Bash calls share
no shell state. `$TEMP`, `$TMP` and `$TMPDIR` are the OS temp dir, and
`$HOME` and `~` the home folder. `cd` moves the folder relative paths resolve
against, and a loop variable is judged item by item. Every path the command
writes is judged as a file tool's target, through the same reading of its
spelling:

- redirects (`>`, `>>`, `2>`, `&>`, `>|`);
- `tee`, `cp`, `mv`, `rm`, `mkdir`, `touch`, `ln`, `chmod`, `sed -i`,
  `perl -i`, `sd`, `dd of=`, `sort -o`, `tar`, `unzip`, `curl`, `wget` and
  the rest of `writers.mjs`, short options read in clusters (`wget -qO`,
  `curl -fsSLo`);
- the writers of `writers.editors.mjs`: `dos2unix`, `awk -i inplace`, `vi`,
  `vim`, `nvim`, `ex`, `ed`, `openssl -out` and its other outputs
  (`-keyout`, `-outdir`, …, spelled with one dash or two, the value
  attached with `=` or not), `iconv -o`, `sponge`, `yq -i`, `scp`, `zip`,
  `gpg -o` and `patch`'s named file;
- a file written into a folder, by the name it gets there
  (`writers.folders.mjs`): what `cp`, `mv`, `install`, `ln`, `rsync` and
  `scp` put into a folder (the checkout root included, and `ln -s` with one
  operand), the members `tar -x` and `unzip` extract, the name `curl -O` and
  `wget` give a download, and what `find -name` or `-path` matches with
  `-delete` or `-exec`. A glob source is each match by its name, or, when
  the guard cannot expand it, a pattern of the folder and the glob's last
  segment. `-T` writes the destination itself, and a source ending in `.`
  or `..` (or, for `rsync`, a separator) pours its contents in, so the
  folder itself is judged;
- `git archive -o`, the `--output` of `git diff`, `diff-files`,
  `diff-index`, `diff-tree`, `log`, `show`, `whatchanged` and `range-diff`,
  and `git format-patch`;
- the pathspecs of `git checkout`, `restore`, `rm`, `mv` and `clean`, the
  file `git merge-file` merges into and `git config --file` writes, and the
  folder `git init`, `git clone` and `git worktree add`, `move` or `remove`
  make or delete;
- the inner command of `find -exec`, `fd -x` and `xargs`;
- the literal paths `node -e` and `python -c` code writes, and the commands
  that code starts.

A target with an unquoted wildcard is what it matches on the disk, each match
judged. When the guard cannot expand it, because it holds `**`, more than two
wildcard folders, or more than 64 matches, it is judged as a pattern
(`globs.mjs`): a read-only agent is refused it unless its folder is scratch,
and anyone else is asked when it could name a rule file, a folder that holds
one, or a `.git`, by the intersection of the two globs. A find pattern is
judged the same way, against its own root.

A read-only agent is also refused the programs whose writes the guard does
not read: a git subcommand that changes the tree, index, history or branches;
a package manager; a pnpm or JS-tool form outside the read-only ones
(`pnpm verify:*`, `<name>:test`, `test`, `lint`, `vitest run`,
`prettier --check`, …); an inner shell (`bash -c`, `eval`, `cmd /c`,
`powershell -Command`); inline code built at run time, or perl or ruby code
that writes or starts a process (for perl also `File::Copy`'s `copy` and
`move`, and `$^I`); a target that depends on a variable the command never
sets; and a program the guard does not know (`readers.mjs` lists the ones
it knows only read) when an argument names a path outside the OS temp dir,
or a value attached to a short option (`-oAGENTS.md`) is a rule path. A surface agent is held to its surface for the commands
that write its own files (`cp`, `mv`, `rm`, `tee`, `sed -i`, …), redirects,
`find`, and `git add` and `git commit`, and refused a git subcommand that
rewrites the tree and names a rule path; its other programs are its
workflow, as in the donor.

For anyone but a read-only agent, an inner shell's text (`bash -c`, `sh -c`,
`eval`, a here-doc fed to a shell) is judged as a Bash command of its own,
and `npx` running a JS tool's read-only form is a read. A git subcommand
that rewrites the working tree (`checkout`, `checkout-index`, `restore`,
`stash`, `reset --hard`, `apply`, `merge`, …) asks when it names a rule
path; one that keeps to the index, the history or the branches (`add`,
`commit`, `tag`, `push`) asks nothing.

A command the guard cannot read is one it cannot parse: an unterminated
quote, a here-doc with no end, a line continuation that splits `$(`, a
substitution inside a `[[` regex or an extended glob, nesting past 32
levels. It also covers, for the main session, a writer or an
unlisted agent, one of the programs above. Such a command is refused to a
policed agent. Anyone else is asked only when the command names a rule path:
an unknown program by its own words, a value attached to a short option
counted when it is a rule path, anything else by its whole text. Each
such finding in the command is read, so an unknown program does not hide a
later one (`frob docs/x.md; npx prettier --write AGENTS.md` asks). Every
word, split on the separators of Bash and PowerShell, on `=` and on a `:`
past a drive, is read as a path against the folder the command runs in
(`mentions.mjs`). Past 256 distinct words the guard does not read on, and
asks. A 30-item list of the shape that made a backtracking pattern take
seconds is judged in well under a second.

Each call reads a target from the disk once and has 5 s to finish: past
that it is a guard error, refused to a policed agent and asked of anyone
else, since a hook that runs past its 10 s timeout lets the call through. On
the verifier's probes the hook judges 4,000 writes in about 2 s.

Every reader costs in proportion to the command's length, whatever shape it
repeats: `cost.test.mjs` counts what one command and one twice as long cost,
over the shapes of `cost.constant.mjs`, and fails a reader that costs more than
2.05 times as much. The count adds the calls of the hooks' own functions, the
text every expression and string method reads, and the elements every array
method, spread or `Array.from` takes (`cost.fixtures.mjs` says what it cannot
see, which the suite refuses in the source). A quadratic reader of each kind is
planted and fails. It counts and never times, so it says the same on every
machine.

The PowerShell tool is not parsed. A read-only or surface agent is refused it
and told to use Bash. Anyone else is asked when the command holds a write and
names a rule path. A write is `Set-Content`, `Out-File`, `Add-Content`,
`New-Item`, `Copy-Item`, `Move-Item`, `Remove-Item`, `Rename-Item`,
`Clear-Content` or `Tee-Object`, by name, module-qualified or by alias
(`sc`, `ni`, `cp`, `rm`, `del`, `ren`, `md`, …), or a `>` or `>>` outside
quotes; `2>&1` merges streams and a redirect to `$null` discards one, and
neither writes a file. A command whose only writes are copies is read for
rule paths in what they copy to alone, so a copy of a rule file elsewhere
asks nothing. A copy's or a move's source and destination are bound as
PowerShell binds them: `-Path`, `-LiteralPath` and `-Destination` by full
name, alias or any prefix (`-Dest`, `-LP`), with the value after a `:` or
next, and otherwise by position. A prefix that could be `-Destination`
(`-De`) is read as it. A copy or a move into a folder (`.`, `..`, a final separator
or a folder on the disk) is also read for the name the file gets there, so
`Copy-Item /tmp/AGENTS.md .` asks.

Every reason names the rule, the file and how to proceed; a rule file cites the
LAW. Stdin that is empty, is not JSON or is no JSON object is refused, with a
reason that names the recovery below: it names no agent, so the guard cannot
tell a read-only agent from the main session. A hook that crashes, or whose
engine fails to load, still refuses a subagent and asks the main session.

No variable switches it off. The one recovery is Claude Code's own: put
`"disableAllHooks": true` in .claude/settings.local.json. That file is
git-ignored, and it is where a project's own permissions go: `.claude/settings.json`
is generated.

- **It runs from the main checkout.** Claude Code runs the hook from
  `${CLAUDE_PROJECT_DIR}`, so a fix to the guard takes effect only once the main
  checkout moves to it.
- **A headless session cannot answer an ask.** Under `claude -p` a rule-file edit
  is refused, `--dangerously-skip-permissions` included (F66).
- **A read-only agent writes under the OS temp dir.** Its logs and probes go in a
  folder from `mktemp -d`.
- **Live check** (decision 34), 2026-11-20, in a clone under the temp dir with the
  generated settings: `claude -p` asked to Write `AGENTS.md` was refused with the
  guard's reason, and asked to Write docs/write-guard-probe.md it succeeded.
  Again for Bash, the same day, with `--allowedTools Bash`: `echo x > AGENTS.md`
  was refused with the guard's reason and left `AGENTS.md` as it was, and
  `echo x > docs/write-guard-probe.md` wrote the file.

**Not covered:**

- **A script's inside.** `node probe.mjs`, `bash x.sh` and a `pnpm` script can
  still write a rule file, and a generator such as
  `pnpm agent-harness:generate` rewrites `.claude/settings.json` unasked.
- **A rule path a command builds.** A command the guard cannot read asks only
  when its text names a rule path, so a path built from a variable set outside
  it, from `$(cat list)` or by gluing words, passes unasked.
- **The root and commands that name no path.** A folder holds rule files only
  below the root, so `rm -rf .` and `git checkout -- .` ask nothing, and
  neither do `cp -r /tmp/dir/. .` and `rsync -a /tmp/dir/ .`, whose names
  the guard cannot see. So do `git reset --hard`, `git stash`,
  `git checkout <branch>`, `git merge`, `git apply fix.patch` and
  `patch -p1 < fix.patch` when they name no rule path, though they may
  rewrite rule files.
- **A pattern that could name a rule file.** A glob the guard cannot expand
  asks when it could match one, whether or not such a file exists; in a
  PowerShell command it is read with Bash's rule that a leading `*` skips a
  dotfile.
- **What an unknown program writes on its own.** A read-only agent is refused
  one only when an argument names a path outside the OS temp dir, and anyone
  else is asked only when its words name a rule path, so one that writes
  where none of its arguments points passes. A value attached to a short
  option counts only when it is itself a rule path, so `-o.claude/*` and
  `-DX=AGENTS.md` are not read as one.
- **Perl and ruby writes the guard does not list.** Their code is read for
  a list of calls, so a module's own way to write (`File::Copy`'s `cp` and
  `mv` aliases, `Path::Tiny`'s `spew`) passes unasked.
- **Git beyond the subcommands above.** The `--output` of another
  subcommand (`git stash show`), a git alias, `--separate-git-dir` and a
  `git -c` setting that runs a program are not read.
- **A known reader's own way to write.** The programs `readers.mjs` lists are
  read as readers, so `awk '{print > "AGENTS.md"}'` is not read as a write.
- **PowerShell beyond its write cmdlets.** `Set-ItemProperty`, the `Export-`
  cmdlets, .NET calls (`[IO.File]::WriteAllText`) and a rule path built at run
  time are not read. A copy or a move into a folder is read by the name of
  its one source, so several sources (`-Path a,b`) and the members of a
  folder copied with `-Recurse` are not read one by one.
- **A `:` in a Bash target.** It is read as an NTFS stream, though Git Bash
  maps it to another character, so a read-only agent's `$S/a:test.log` is
  refused.
- **An alias of this machine's own name** in a share that is no admin share
  stays outside (F71).
- **Other runtimes.** Codex CLI and OpenCode run the guard through their
  adapters, with what 3k lists; in Codex an ask is a refusal. Copilot runs
  none.
- **A surface in another checkout.** A surface agent may write its surface
  folders in any other checkout on the disk, since a surface is read against
  the nearest checkout that holds the target; no agent declares a surface yet.
- **Moved or managed settings.** User-level settings moved by
  `CLAUDE_CONFIG_DIR`, and the managed settings an administrator installs, are
  not read.
- **A mistake inside a file an approval lists.** The guard asks nothing about
  it while the change is open; the pull request review reads it, the cost the
  owner accepted.
- **A record a git command delivers.** `git merge`, `pull`, `rebase`,
  `cherry-pick`, `revert`, `am`, `apply`, `stash pop` and `stash apply`,
  `reset --hard` and a `checkout` or `switch` of another branch write the
  working tree from a commit, a patch or the stash, and the guard judges them
  by the paths their command line names; an `approval.json` they bring into
  an open change grants unasked. Merging main legitimately brings other
  changes' records, so telling an approved record from a planted one needs the
  record's authenticity, which the guard does not check. At `stable` no
  record is read, so neither this nor a record a script writes grants.
- **A mode no live check has read.** `acceptEdits` and `auto` keep asking;
  no transcript showed a guard ask in either, so whether one approves an ask
  unseen is not known.
- **Why a rule changed.** Review reads that.

### 3g. The process reaper

On Windows a killed parent does not take its children with it. A Claude Code
session that crashes or is restarted, a background shell the harness stops, or
a stopped `pnpm validate` leaves its MCP servers, turbo, the vitest workers,
esbuild and `git-remote-https` running with a dead parent, and over a day they
fill the machine's memory. The reaper ends them; the owner asked for it as
priority 1 on 2026-11-20.

| Piece                                            | What it is |
| ------------------------------------------------ | ---------- |
| `.agents/contracts/process-reaper.json`          | The families it may end, the processes it spares, the 60 s grace and the 8 s bound; a rule file |
| `scripts/agent-harness/reaper/plan.mjs`          | The pure core: from the process list, as data, each process's entry and the trees to end and keep, each with its reason |
| `scripts/agent-harness/reaper/platform.mjs`      | The adapter: it lists with `Get-CimInstance Win32_Process` on Windows and `ps -eo pid=,ppid=,lstart=,rss=,args=` under `LC_ALL=C` and `TZ=UTC` on POSIX: each absolute `lstart` is a UTC time, the same in every listing and never repeated when a clock falls back, and gives a process its age, its order against its parent and its identity. It ends a tree with `taskkill /PID <pid> /T /F`, or SIGTERM, then after 2 s a second listing and SIGKILL only to each pid still listed with the start time the plan read, none when that listing fails, returns no process or the bound has run out |
| `scripts/agent-harness/reaper/bounded-child.mjs` | `runBounded`: a child with a time bound, ended at the bound with its whole tree on Windows and alone on POSIX; the worktree pruner's fetch runs through it |
| `scripts/agent-harness/reaper/lock.mjs`          | The lock that keeps one killing reaper at a time |
| `scripts/agent-harness/reaper/reap.mjs`          | The command, `pnpm reap` and `pnpm reap:kill` |
| `scripts/agent-harness/reaper/session-start.mjs` | The Claude Code `SessionStart` hook |
| `scripts/agent-harness/reaper/mcp-check.mjs`     | The hook's MCP check: the `.mcp.json` servers that run the launcher and whose pinned entry is not installed |

**What it ends.** An orphan: a process whose parent pid names no live process,
or names one that started after it (the pid was reused); on POSIX also one
under pid 1 or the user's subreaper (`systemd --user`, a WSL `/init`). A family
matches a process's entry alone, never text anywhere in its command line: its
own executable and, for node or python, the script it runs, its first argument
that is not a flag, with the arguments after it. It ends an orphan only when
that entry matches a family, and then with its whole descendant tree: an MCP
server npx started from its cache, the known MCP server entrypoints (context7,
codegraph serve --mcp, shadcn mcp, next-devtools, metro, expo-mcp,
react-native-docs, lottiefiles, scrapling, and node running the MCP launcher
`scripts/mcp/launch.mjs`), a one-shot vitest run and its
workers, a one-shot turbo run, the esbuild service, a one-shot tsc, jest workers
and `git-remote-https`. A wrapper, a console (`cmd.exe`, `conhost.exe`,
powershell, pwsh), a POSIX shell (`sh`, `bash`, `env`, `timeout`) or the npx
launcher, is read only by what it wraps and goes only with the one reapable
process it wraps, its childless consoles aside. Each `npx -y <pkg>` server is
four processes, `cmd.exe`, `conhost.exe`, the npx launcher and the server, and
the launcher holds about as much memory as the server.

**What it never ends.** Persistent and watch work, without the owner's word: the
families are one-shot runs, so `turbo run dev` or `start`, the turbo daemon,
`vitest` without `run`, `tsc --watch`, tsserver and the dev servers (`next dev`,
`expo start`, metro) match none. Nor does a node process in watch mode, one whose
flags before its script name `--watch`, `--watch=<value>`, `--watch-path <path>`
or `--watch-path=<path>`, a wrapper included, and a tree that holds one is kept;
`--watch-preserve-output` alone starts no watch mode. Inline code is no script,
with its value separate or attached (`--eval=<code>`, `-e<code>`), so an argument
after it matches no family. Its own ancestry. A tree that holds a process
the contract spares: the shared MCP proxy, however it is launched (the
`mcp-proxy` executable, `python -m mcp_proxy`, a node `mcp-proxy` script), which
runs detached by design; every Git for Windows (MSYS) process, whose runtime
reports a parent already gone while it still works, so a live `sh.exe` or
`bash.exe` would read as an orphan; and tmux or screen, servers detached by
design. A tree that holds a process younger than 60 s, or one whose start time
the listing cannot read. And anything outside the families. Every tree it keeps
is printed with its reason.

**The commands.** `pnpm reap` is a dry run: one line per tree it would end (its
root pid, family, the wrapper it came through, age, process count and MB), one
`kept` line per tree it keeps and why, then the total MB. `pnpm reap:kill` ends
them; `--json` prints the plan as one JSON line and `--quiet` only the total
line. A killing run first creates `atl-process-reaper.lock` in the OS temp
directory, exclusively, holding its pid and a token unique to that run; another
reaper that finds it held prints so and exits 0 at once, and a lock gone by the
time it is read is created again, never taken over. A lock is taken over only
once its holder has ended, that is when no process runs with the pid on its
first line, or after an hour: a holder that still runs keeps its lock however
long its run stalls. The takeover runs only under `atl-process-reaper.lock.guard`,
created exclusively, and removes the lock under it only while it still holds
the bytes the run read, so two runs that find it takeable never both take it;
a guard whose holder ended, left by a reaper that died holding it, is removed,
only while it holds what that run read, and the next run takes the lock. A run removes the lock at its end only while it
still holds its token, never one a later run took over.
A lock older than the 8 s bound that a live pid still holds is judged by its
holder's identity, as a candidate is before its kill: one listing, and when the
process with that pid started after the lock was written, the pid was reused,
its holder ended and the run takes the lock over. A lock or a guard whose read
fails with `EPERM` or `EACCES` names no holder, so it is held for an hour, as a
lock that names no pid is, then taken over by removing it; a removal that fails
makes the run fail, naming the lock.
Right before its kills it lists the processes again and leaves every tree whose
root pid is gone or now names a process that started at another time, since a
tree kill follows a reused pid; of every other tree it ends only the pids still
listed with the start time the plan read, so a pid-by-pid kill never names a
reused one. It exits 0 when it finished, with or without
ends, and 1 on a failure: a listing that fails, a tree it could not end, an
unknown option. It ends within 8 s: a run that reaches the bound ends no tree it
had not already decided on, says so and exits 1. `signalProcessTree` stops a
taskkill after 5 s (TOOLING-12).

**The hook.** `.agents/hooks.json` runs `session-start.mjs` at every
`SessionStart`, with no matcher (start, resume, clear and compaction) and a
15 s hook timeout. It first runs the MCP check: for every `.mcp.json` server
whose args start with `scripts/mcp/launch.mjs`, name a catalog server and
whose area the session's `ATL_MCP_AREA` starts, it checks that the entry file
`node_modules/<package>/<entry>` exists, and when any is missing it prints
one line naming those servers and `pnpm install`
(`docs/mcp.md`). With no `.mcp.json`, as in the template's own checkout, it
prints nothing. Then it runs the reaper with `--kill --quiet`. The check and
the reaper share one budget, the reaper's 8 s bound plus a 1 s margin: a
check that outlasts it prints one line and the reaper does not run. Claude
Code adds the lines to the session's context. It never blocks or fails the
session: the check and the reaper are each imported inside a `try`, and
whatever goes wrong, a check that throws or hangs or a reaper that hangs
included, prints one line to stderr and exits 0. Like the write guard it runs
from the main checkout (`${CLAUDE_PROJECT_DIR}`). To switch it off, put
`"disableAllHooks": true` in .claude/settings.local.json.

**The launcher's sweep.** The MCP launcher, `scripts/mcp/launch.mjs`, runs the
reaper too, so a long session and a client that runs no hook still sweep:
before it imports a server's entry, it runs the reaper's command with
`--kill --quiet` through `runBounded` with a 5 s bound, at most once every 10
minutes per machine (a stamp file in the OS temp directory) and one launcher
at a time (a lock beside it, taken through `takeLock` and taken over once its
holder ended or after the bound plus 5 s), drops its output, and starts the
server whatever the sweep did, one stderr line saying so when it failed
(`docs/mcp.md` § The orphan sweep, MCP-15). The `mcp-server` family's entry for
node running the launcher lets that sweep, and the session hook, end an
orphaned launcher server (REAP-14).

**Not covered:** an orphan whose parent pid was reused by a process that does
not read as newer than it, such as one whose start time the listing cannot
read, stays; a runaway that still has its parent is out of scope, however much
memory it holds; and so is an orphan outside the families: an orphaned `pnpm`
keeps the turbo or vitest below it, whose parent is still alive, and a Git for
Windows shell is spared, so a tree a dead Git Bash leaves behind stays, except
for a family process that becomes an orphan itself. A one-shot run that matches
a family but should survive is added to the spare list, on the owner's word. On
POSIX a process forked between the SIGTERM and the SIGKILL is not reached, and a
pid taken by a process that started in the same second as its earlier holder
reads as the same process, since `lstart` counts whole seconds. And
the pruner's stopped fetch still signals git alone, as before. Codex, OpenCode
and Copilot run no reaper adapter, though the first two run the write guard's
and the no-force hook's (3k); they sweep only when they start a server through
the MCP launcher.

### 3h. The harness config

`.agents/harness.config.json` holds the project's harness settings and its
facts, one file, and `.agents/contracts/harness-config.schema.json` is their
contract: every section, setting, allowed value and default. The template ships
the defaults. Both are rule files of the write guard (3f):
`delivery.mergePolicy: low-risk` lets an agent merge without asking, so only
the owner changes it.

<!-- region supabase -->

| Setting                  | Values                                | Read by |
| ------------------------ | ------------------------------------- | ------- |
| `workflow.mode`          | `sdd` (default), `odd` (decision 40)  | nothing yet; `/init` section 8 asks it. The `sdd` prune sets `odd` |
| `delivery.mergePolicy`   | `manual` (default), `low-risk` (decision 38) | the architect's merge queue: `ticket-flow` rule 4 and `refine-ticket` § Merge queue; `process-intake` writes it |
| `gateBudget.maxGates`, `gateBudget.freeMemoryGB`, `gateBudget.commands` | optional block; a whole number of 1 or more, a number above 0, and a non-empty list of regular-expression sources, none matching an empty line. The template's: 1, 4, and the patterns of a push, a validation run and an install | `pnpm gate:budget`, which the architect runs before a gate turn (`ticket-flow` rule 9, `refine-ticket` § Turns and sessions); `process-intake` writes it |
| `backend.kind`           | `supabase` (default), `own`, `none`   | nothing yet; the `supabase` prune sets `none`. `own` is a backend of the project's, which the harness does not manage |
| `backend.databaseTests`  | `linked` (default), `local`, `off`; under `supabase` only | nothing yet: F57 keeps its own setting in `packages/supabase/package.json`, which moves here once both have merged |

<!-- endregion supabase -->

The project's facts follow (decision 13), in the blocks a derived project's
product-name gate, `verify:core-purity` where one runs, reads: a derived
repository names itself by rewriting `identity` alone. Every config holds
`identity`; the other blocks are optional, and a block present holds every
field it marks required. Each block takes its own `$comment`.

| Fact                     | Value                                 | Read by |
| ------------------------ | ------------------------------------- | ------- |
| `identity.product`, `identity.repository`, `identity.packageScope` | required, non-blank text; the template's are `app-monorepo-template`, `dantecarlo/app-monorepo-template` and `@app` | nothing in the template yet; a product-name gate forbids each in the portable core. `pnpm run init <slug>` writes `<slug>`, the bare `<slug>` and `@<slug>`, the scope it gives every package, and leaves every other line byte for byte; it knows no owner, so the project sets `repository` to `owner/name` later |
| `vocabulary.forbiddenInCore` | required in its block: a list of non-blank text | nothing in the template; a product-name gate forbids each beside `identity` |
| `stack.monorepo`, `stack.mobile`, `stack.web`, `stack.backend`, `stack.architecture` | optional text | nothing. The template records `monorepo` and `architecture` only: the `web-next` and `mobile-expo` prunes remove an app, and `backend.kind` holds the backend |
| `core.directory`         | required in its block: non-blank text | nothing in the template, which has no portable core of its own; a product-name gate walks it. Never `packages/core/src`, the domain, which names its product |
| `skills.trees`, `skills.lock`, `skills.valueSources`, `skills.valueTerms` | required in their block: `lock` non-blank text, the rest lists of non-blank text | nothing in the template; a product-name gate reads them over the first-party skills |

`pnpm verify:harness-config` holds the file to the schema, and validates by
it rather than restating its rules, so a new setting or value is a change to
the schema alone. A missing or unparsable file, a key the schema does not
declare, a value it does not allow, a list item it does not allow, a blank
value where it asks for text, a missing setting and a database-test mode
under a backend other than `supabase` each fail it; a finding about a list
item names its place, as `vocabulary.forbiddenInCore.1`. It reads only the
JSON Schema keywords it knows (`type`, with `array`, `integer`, `number`, `object` and `string`,
`properties`, `items`, `required`, `additionalProperties`, `enum`, `const`,
`minLength`, `if`, `then`, `else`, and the annotations), and refuses any other
in the schema, as it refuses a default outside its own values: a rule it
skipped would pass every config. It reads
`additionalProperties` only as `true` or `false`, never as a schema, and every
object of the schema outside an `if`, `then` or `else` sets it to `false`, so
every key the file holds is one the schema declares. A key given twice in one
object, in either file, fails it too: `JSON.parse` keeps the last value, while
a reader may act on the first.

The project layer of the ticket flow, docs/process/ticket-flow.md, records no
merge policy of its own: its `Policy` line names `delivery.mergePolicy`, and
`verify:skills:test` holds the template to it. A project that wrote its policy
in that line before moves the value here when it takes this change; until it
does, the architect reads `manual`, the stricter policy.

The two sections that read the policy, `ticket-flow` rule 4 and
`refine-ticket` § Merge queue, fail closed: a missing setting, any value
other than `low-risk`, a missing file, or a file that does not parse means
`manual`. Both read the file from the default branch's copy, never from the
pull request's own branch, which could otherwise change its own policy, and
`verify:skills:test` holds both to say so. In a project with no
`.agents/harness.config.json`, `process-intake` writes the whole template file
with the chosen policy and the project's own `identity`, never the
template's, then runs `pnpm verify:harness-config`: the key alone would make a
file that fails the gate.

The gate budget is read by `pnpm gate:budget` (`scripts/gate-budget.mjs`), not
by the schema gate, which types its fields and reads no range: the check
refuses a budget out of range, a missing field and a pattern that matches an
empty line, naming each. It lists every process of the machine through the
process reaper's listing (3g), so a gate of another checkout or session
counts, and counts a match held by a matching ancestor (the reaper's `holds`)
as one gate with it, so a push and the validation it spawns are one; a match
whose parent link is lost counts on its own, erring toward over-counting. It
exits 0 while fewer gates run than `maxGates` and the available memory reaches
`freeMemoryGB`, and 1 otherwise, also when the budget or the process list
cannot be read. It does not see a turn granted whose gate has not started, so
the architect counts those itself; a heavy command no pattern matches; a gate
on another machine; or whether a session asked for a turn at all.

<!-- region supabase -->

**Not covered:** whether a setting is the right one for the project; whether
the tree agrees with the file (a `supabase` backend with no
`packages/supabase`, a `core.directory` or a skill tree that does not exist);
whether `identity` names this project rather than the template it came from;
and anything that reads `workflow.mode`, `backend` or the facts, which nothing
in the template does yet.

<!-- endregion supabase -->

### 3i. The periodic updaters

An updater keeps something current that drifts on its own: a doc that follows MCP releases
today, and the action pins, the dependencies, the vendored skills and the rules later. Every
updater has one shape, written once in `.agents/contracts/updaters.json`, and one runner turns
the one that is out of date into a pull request a person merges. The owner asked for it on
2026-11-20 (translated from Spanish): "But we also need a policy updater, and also a skill
updater that runs periodically".

| Piece                              | What it is                                                                 |
| ---------------------------------- | -------------------------------------------------------------------------- |
| `.agents/contracts/updaters.json`  | The registry: one entry per updater. A contract, so the write guard asks before an edit (3f) |
| `scripts/verify-updaters.mjs`      | `pnpm verify:updaters`, the gate that holds the registry, inside `pnpm validate` |
| `scripts/updaters/run.mjs`         | `pnpm updaters:run`, the runner, never inside `pnpm validate`               |
| `scripts/updaters/branch.mjs`, `label.mjs`, `messages.mjs`, `steps.mjs` | Where an update starts (the remote's `updates/<id>` with the default branch merged in, or the default branch), the `rule-proposal` label made current, the commit, pull request and dry-run texts, and the steps they share; no call forces or skips a check |

**The entry.** Each declares every key, and no other:

| Key        | Holds                                                                                   |
| ---------- | --------------------------------------------------------------------------------------- |
| `id`       | Kebab-case and unique; its pull request comes from the branch `updates/<id>`            |
| `command`  | `pnpm <script>` of a root script, with no argument                                       |
| `runsIn`   | Where it runs: `ci`, `local` or both                                                     |
| `network`  | The hosts it reaches                                                                     |
| `secrets`  | The variables it reads                                                                   |
| `writes`   | The repository paths it may write, with forward slashes                                  |
| `proposal` | `true` when its pull request proposes a rule change                                      |
| `verify`   | The `pnpm <script>` commands its change must pass                                        |

**The command's contract.** `<command> --check` asks what the run would ask and writes nothing:
it exits **0** when current, **2** when out of date and **1** on a failure, which writes nothing
and opens nothing. `--json` prints the run as one JSON document. The command without a flag
updates, and exits 0 or 1. Its planner is pure, its network calls go through an injected
`fetch`, it writes nothing when nothing moved, and it names what a person should re-read as
`review: <path>`. `pnpm mcp:docs` is the first ([mcp.md](mcp.md)).

**The rule-proposal rule.** An updater that rewrites a rule file would edit a rule to fit the
work, which the LAW "A rule is not edited to fit the work" (`AGENTS.md`) forbids unless the
owner decides it. So:

- `pnpm verify:updaters` refuses an entry whose `writes` holds a path the write guard classifies
  as a rule file while `proposal` is not true. It asks the write guard's own `ruleFor`
  (`scripts/agent-harness/write-guard/policy.mjs`) over the guard's own policy
  (`.agents/contracts/write-guard.json`), never a list of its own, so a glob added to the policy
  reaches the updaters at once. A path with a wildcard cannot be classified, so it counts as a
  rule path.
- Whatever `proposal` says, the runner classifies the diff it got with the same `ruleFor`. A
  pull request whose updater declares `proposal: true`, or whose diff touches a rule path, opens
  as a draft labelled `rule-proposal`, and its body quotes the LAW. The owner approves the rule
  change in words, or closes it.

**The runner.**

```bash
pnpm updaters:run [--only <id>] [--where ci|local] [--dry-run]
```

It refuses a registry the gate refuses before it runs anything. For each updater whose `runsIn`
holds `--where` (`local` by default), or the one `--only` names:

1. It runs `<command> --check`. Exit 0: current, nothing more. Exit 1 or any other: failed, no
   pull request, and the run goes on to the next updater, then exits 1.
2. Exit 2: on a working tree with no change, it starts detached from `updates/<id>` as the
   remote holds it, with the default branch (the one `gh repo view` names) merged in by a normal
   merge, or from the default branch when the remote holds no `updates/<id>`
   (`scripts/updaters/branch.mjs`). It runs `<command>`, then each `verify` command. An update
   that changes nothing commits nothing. A merge that conflicts opens nothing: the merge is
   aborted, the tree returns to its ref, one line names the branch and the conflicting paths,
   and the run goes on to the next updater, then exits 1.
3. It commits with a Conventional Commit that carries no attribution, pushes it on top of
   `updates/<id>` alone with no force option, so the branch is appended to and never rewritten
   and a commit pushed there by hand stays, and opens one pull request from it with
   `gh pr create`, or edits the open one (`gh pr list --head updates/<id>`, then `gh pr edit`).
   The `rule-proposal` label is read with `gh label list`, then created when it is missing or
   edited when its colour or description differs (`scripts/updaters/label.mjs`). Then it returns
   to the ref it started on.
4. A failed update, verify command, git or gh step stops the run there and exits 1, and says
   the tree is left detached where the update ran, for a person to read.

`--dry-run` runs the checks and prints what each out-of-date updater would do, and runs no git
and no gh. The runner never merges, approves or enables auto-merge, never pushes to the default
branch, and hands git, gh and every updater the environment it was given. It runs no third-party action. `git`, `gh` and the shell are passed in, so
`updaters:run:test` drives every path against fakes and asserts each call in order.

**What the later slices add.** This is slice 1 of nine (F73). Decided by the owner:

1. **The schedule** (slice 2, which closes F33): .github/workflows/updaters.yml, on
   `schedule` and `workflow_dispatch`, runs every updater weekly, on Monday at 06:00 UTC, plus a
   daily audit for high and critical advisories only. Its pull requests are opened with a
   **GitHub App** installed on the template, the memory mirror and Certifipago: short-lived
   tokens with per-permission scopes. The owner installs it; slice 2 needs it before it merges.
2. **No model key in CI.** CI holds no LLM key: it only detects and proposes. A pull request of
   the agent-rules updater carries the raw excerpts, and a model drafts the rule edits in a
   local session.
3. **The action pins** (slice 3): the SHAs `verify:workflow-pins` holds, moved to their newer
   releases.
4. **The dependencies and advisories** (slice 4). The owner prefers updating the dependencies
   over locking them, and the post-merge install is a plain `pnpm install`. pnpm's
   `minimumReleaseAge` is honoured everywhere: never `minimumReleaseAgeExclude`, never
   `pnpm audit --fix`.
5. **The skills, part a** (slice 5): `skills-drift` brought over from Certifipago, and the
   adaptations of a vendored `SKILL.md` recorded as a patch.
6. **The skills, part b** (slice 6): the re-vendor engine. archify moves to 3.2.0, which is MIT,
   in a change of its own vendored now with its four unread example catalogs trimmed and
   `locales/es.json`, which archify reads, its one allowlisted file; the engine expects
   the licence the lock records for an entry.
7. **The agent-rules watcher** (slice 7), **the shared rules** (slice 8) and **a local doctor**
   (slice 9), each with its parity-ledger row.

**Not covered:** whether an updater writes only what its `writes` declares, which the runner
reads from the diff it got and review reads in the pull request; whether a command keeps the
contract, which its own suite proves; whether `network` and `secrets` name every host and
variable it reaches; and the schedule and its token, which slice 2 adds.

### 3j. The no-force hook

A Claude Code hook that refuses a Bash or PowerShell command that forces or skips a check. It
backs the LAW "A check is never forced or skipped" (`AGENTS.md`), which the owner asked for on
2026-11-25 and widened the same day from forcing to skipping. Codex CLI and OpenCode run it too,
through their adapters (3k).

| Piece                                           | What it is |
| ----------------------------------------------- | ---------- |
| `scripts/agent-harness/no-force/forms.mjs`      | The pure core: the force or skip one simple command passes, from its words |
| `scripts/agent-harness/no-force/inner.mjs`      | The command a wrapper runs inside one (`eval`, `sh -c`, `pwsh -Command`, `find -exec`, `xargs`), with the write guard's own readers of a shell's `-c`, find, fd and xargs |
| `scripts/agent-harness/no-force/bash.mjs`       | Reads a Bash command with the write guard's own continuations and tokenizer (3f): the whole command, or the longest prefix of its whole lines that parses |
| `scripts/agent-harness/no-force/powershell.mjs` | A small reader of PowerShell's statements and words, and how deeply they nest, since the write guard parses none; a command that costs more than 2,000,000 characters to read, nested strings read again among them, is unreadable, so it is refused |
| `scripts/agent-harness/no-force/cost.test.mjs`  | The same cost count as the write guard's (3f), over the same shapes, with the force at their end still refused, and the budget above held on a command nested 20,000 deep |
| `scripts/agent-harness/no-force/command.mjs`    | The judge: every simple command either reader finds, `\|\| true`, and each wrapper's command in its own language, to 16 levels deep |
| `scripts/agent-harness/no-force/decide.mjs`     | The verdict on a PreToolUse payload: a deny whose reason names the LAW, or nothing |
| `scripts/agent-harness/no-force/hook.mjs`       | The body of the Claude Code adapter: a payload on stdin, a `permissionDecision` on stdout, read and printed by the write guard's `hook-io.mjs`; an engine that fails is refused here |
| `scripts/agent-harness/no-force/claude-hook.mjs` | Its entry, which imports nothing at its top: it loads the body inside one `try`, and refuses the call itself when the body does not load |
| `scripts/agent-harness/no-force/codex-hook.mjs`, `scripts/agent-harness/no-force/opencode-plugin.mjs` | The Codex CLI and OpenCode adapters (3k) |
| `.agents/hooks.json`                            | Its entry, `no-force`, matcher `Bash\|PowerShell`, timeout 5 s, Codex matcher `Bash`; `.claude/settings.json`, `.codex/hooks.json` and `.opencode/plugins/no-force.js` are generated from it (3e) |

**What it refuses.** A long form on any tool, case-insensitive, with one dash or two:
`--force`, `--force-with-lease`, every `--force-*` and `-Force`, with or without a value, and
`--no-verify`; an explicit off, `=false` or `:$false`, passes. A prefix git and getopt read as
the option itself, from `--fo` and `--no-v` up (`--forc`, `--no-verif`), and in PowerShell from
`-Fo` up, which is how PowerShell binds an abbreviated parameter; `--format` and `--follow` are
no prefix of either, so they pass. `taskkill /F`, `-F` and Git Bash's `//F`. `rm` with an `f`
among its short options (`-f`, `-rf`). A failure swallowed by `|| true`, `|| :`, `|| exit 0` or
`|| return 0`; `|| echo failed`, `|| exit 1` and a bare `|| exit` handle it, and pass. `HUSKY=0`,
which skips every git hook, only where it
sets the environment: an assignment before a command or a wrapper's (`env`, `sudo`), an `export`
or `declare` argument, and in PowerShell `$env:HUSKY = 0`, `${env:HUSKY} = 0`,
`Set-Item env:HUSKY 0` and `[Environment]::SetEnvironmentVariable('HUSKY','0')`;
`git diff --stat HUSKY=0` sets nothing and passes. A git setting that moves the hooks away:
`core.hooksPath` through `git -c` or `--config-env` on any subcommand, and every write form of
`git config` (a value, `--add`, `--replace-all`, `--unset`, `set`, `unset`, and removing or
renaming the `core` section); `git config --get core.hooksPath` reads, and passes. husky's own
`prepare` script, `husky`, which points `core.hooksPath` at .husky/_, is no agent command: pnpm
runs it as a lifecycle script of `pnpm install`, and husky spawns its `git config` itself, which
no PreToolUse hook sees. git's short options that force or skip, by the letters each subcommand
gives that meaning, alone or in a cluster (`-xfd`), after git's own options (`-C`, `-c`,
`--git-dir`):

| Subcommand                                        | Letters |
| ------------------------------------------------- | ------- |
| add, clean, fetch, mv, push, rm, tag, worktree    | `f`     |
| branch                                            | `f`, `D`, `M`, `C` |
| checkout                                          | `f`, `B` |
| commit                                            | `n` (`--no-verify`) |
| switch                                            | `f`, `C`, and `--discard-changes` |

`git push -n` is `--dry-run`, which skips nothing, so it passes.

A letter that takes a value ends its cluster and takes the next word (`git tag -mfix`,
`git tag -F notes.txt`), and `--` ends the options of any program but a runner that forwards
(`npm`, `npx`, `pnpm`, `yarn`, `bun`), whose first `--` hands options to the script or the
command it runs (`pnpm run deploy -- --force`), so only a second one ends them. A wrapper
(`sudo`, `env`, `timeout`) is read through. Every simple command of a list, a pipeline, a group, a function body
(`f() { … }`, `function f { … }`, `function f() { … }`), `coproc`, a compound command and a
substitution is judged, in PowerShell a script block and a subexpression too. The shared
tokenizer (3f) reads an arithmetic command (`(( … ))`, `for ((i=0;i<3;i++))`), whose
substitutions still run, a `[[ … ]]` condition with its operators and the regex after `=~`
(`^(main|master)$`), an extended glob (`!(keep)`, `*.@(js|ts)`) whether or not
`shopt -s extglob` is on, a quoted `)` inside it included (`@("a)"|b)`), and an array's elements
as words (`files=( $(git ls-files) )`), so its substitutions are judged and the `)` that closes
it is the real one; a variable that holds an array names no path the write guard trusts. So is
the command a wrapper runs, in its own language, as the outer one
is: `eval`, an inner shell's `-c` (`sh`, `dash`, `zsh`, `bash -lc`), a here-doc or a pipe of
`cat`, `echo` or `printf` fed to a shell, `find -exec`, `fd -x` and `xargs` (the write guard's own
readers of them), the text `trap` runs on a signal (`trap 'rm -rf x' EXIT`), PowerShell's
`-Command` (`-c`, any prefix) and `-EncodedCommand` (decoded), `powershell` with its command as
its words, and `Invoke-Expression`. Bash runs every whole line before one it cannot parse
(`bash -c $'touch m\necho "x'` creates `m`). When the tokenizer stops on an error bash raises on a
lone line too, an unterminated quote or backtick or an unbalanced `)`, the command is read as the
longest prefix of its whole lines that parses, and that one line alone is let through, since bash
refuses it whole. Every other reader error is one bash may not raise, and the command is denied
(below): bash runs a here-doc that never ends to the end of its input.

**What it does not read as a command**: a multi-word quoted span (a commit message), a
here-doc's or a here-string's body unless a shell reads it, a comment, the words of `rg`,
`grep`, `git grep`, `echo`, `printf`, `Write-Output`, `Write-Host` and `Select-String`, and the
operands of `[[`, `[` and `test`.

**It fails closed**, as the write guard does (3f): a broken hook would let every force and skip
through unseen. Stdin that is empty, is not JSON or is no JSON object, a Bash or PowerShell call
whose `command` is no string, a Bash command the tokenizer stops on with an error bash may not
raise (a here-doc that never ends, `ls apps/(group)/x.tsx`, a substitution inside a regex or an
extended glob), a command nested deeper than 16 levels of commands inside commands (or past the
tokenizer's own cap of 32), one whose line prefixes would take more than about a second to try,
an engine that cannot load and one that throws each get one line that denies,
naming the problem and the one recovery, `"disableAllHooks": true` in
.claude/settings.local.json. A tool it does not judge gets nothing: the matcher already keeps
the hook to Bash and PowerShell.

<!-- region diagrams -->

**The registered exceptions** are code, never a typed command: `taskkill /T /F` and
`taskkill /F /PID …` in `scripts/agent-harness/reaper/**` (3g) and
`packages/tooling/src/process-tree.mjs`, and the vendored archify's
`preview.stop({ force: true })` in `.claude/skills/archify/bin/preview.mjs`, which stops its
preview server on a second Ctrl+C. A tool call never types them, so the hook exempts nothing.

<!-- endregion diagrams -->

**What is not a force option.** A tool setting whose name merely starts with `force` and that
overrides no refusal, such as Chromium's `--force-device-scale-factor` in the vendored archify,
is not one; the hook still refuses it when typed, since it stays conservative and the LAW decides
the code. `rm -f`, `rm -rf` and `rmSync`'s `force: true` are inside the LAW, since the owner
widened it to skipping: a path that may be missing goes through `removePath`
(`packages/tooling/src/remove-path.mjs`), where only a path already gone counts as success.

**Not covered:** a force or skip in code, config, CI or docs, which `verify:no-force` reads; what a script
a shell runs from a file does (`bash x.sh`, `pwsh -File x.ps1`), though the options passed to it
are read; a short `-f` outside git, `rm` and taskkill; a git letter outside the table
(`rebase -f`, `submodule -f`, `worktree add -B`); a `+refspec` push; `cmd /c`, `watch`, `ssh`,
and git's short letters behind `pnpm exec` or `npx`; an alias and a variable's value (`$CMD`, or
a hooks path set through the `GIT_CONFIG_*` variables); a here-string fed to a shell, whose
quotes are read with its text; a PowerShell splat, a `||` chain in PowerShell, a failure
PowerShell swallows with a success exit (`if ($LASTEXITCODE) { exit 0 }`), and a .NET call
split across lines; Copilot, which runs no adapter; and in Codex CLI and OpenCode, what 3k
lists.

### 3k. The Codex CLI and OpenCode adapters

`AGENTS.md` is read by Codex CLI and OpenCode too, so both run the write guard (3f) and the
no-force hook (3j) through one adapter per runtime and guard. An adapter translates its
runtime's tool-call event into the Claude Code-shaped call the deciders read
(`{ agent_type, cwd, tool_name, tool_input }`) and the verdict back into what its runtime
reads; it takes no decision of its own. The versions targeted are **Codex CLI 0.174.0** (npm
`@openai/codex`) and **OpenCode 2.4.5** (npm `@opencode/cli`, plugin API of
`@opencode/plugin` 2.4.5). OpenCode's mechanism was read in its documentation
(opencode.ai/docs: plugins, build/plugins/server, permissions, tools); Codex's documentation
host was not reachable from the session that built the adapters, so its mechanism was read
from the pinned binary's own config schema and strings; what it sends for a shell call was read
again in its source (github.com/openai/codex, tag `rust-v0.174.0`) on 2026-12-27. Both were checked live on
2026-12-05, each runtime driven by a mock model in a copy of this checkout outside the temp dir.

| Piece | What it is |
| ----- | ---------- |
| `scripts/agent-harness/write-guard/runtime-calls.mjs` | The translation: a Codex payload, or an OpenCode event with its session, read as the calls the deciders judge; and the strongest of several verdicts (deny, then ask) |
| `scripts/agent-harness/write-guard/patch-paths.mjs` | The files a `*** Begin Patch` patch writes, Codex's `apply_patch` and OpenCode's `patch`: each `Add File`, `Delete File`, `Update File` and `Move to` |
| `scripts/agent-harness/write-guard/engine.mjs` | The write guard's verdict on several calls, read from the checkout's policy and agent context before one deadline they share; Claude Code's adapter calls it with one |
| `scripts/agent-harness/write-guard/codex-answer.mjs` | What a Codex hook prints: a deny line or nothing |
| `scripts/agent-harness/{write-guard,no-force}/codex-hook.mjs` | The Codex adapters |
| `scripts/agent-harness/{write-guard,no-force}/opencode-plugin.mjs` | The OpenCode plugins |
| `scripts/agent-harness/write-guard/runtime.constant.mjs` | The events each runtime recorded live, which the adapters' suites replay: a refusal and an allowed call of each guard in each runtime |
| `.agents/hooks.json` | A PreToolUse hook's `codex` (`matcher` in Codex's tool names, `script`) and `opencode` (`plugin`) |
| `.codex/hooks.json`, `.opencode/plugins/<name>.js` | Generated from it (3e); never edited by hand |

**Codex CLI.** Codex reads project hooks from `.codex/hooks.json`, in the shape of Claude
Code's: the write guard on `Bash|apply_patch`, the no-force hook on `Bash`. Its PreToolUse
payload is Claude Code's too: a shell call (`exec_command`) arrives as `Bash` with its
`command` and, as `cwd`, the folder it runs in, `apply_patch` with the whole patch in `tool_input.command`, read as one Write of each
file it names, and a subagent's call carries its `agent_type`. A patch fed to `apply_patch` or
`applypatch` in the shell, by a here-doc or as its argument, is read by the Bash reader (3f) as
writes of the same files, from the folder a `cd` before it moved to. When the command does not show
that patch whole, because the shell or the program that prints it changes the text or a file is read
beside it, the patch may name a file nobody sees, so it is refused: a here-doc with a quoted
delimiter (`<<'EOF'`) always reads. Codex runs the hook through a
shell from the session folder, which may sit below the checkout's root, and names that root in
no variable, so the command asks `git rev-parse --show-toplevel` for it, imports the adapter
from there and calls its `main`; when any of that fails it exits 2, which Codex reads as a
refusal. Codex blocks a call on exactly two answers, a deny in `hookSpecificOutput` with a
reason, or exit 2 with the reason on stderr, and lets it RUN on `ask`, `allow`, a crash, output
that is not JSON and a timeout. So the adapter prints a deny or nothing: **an ask is a refusal
there**, its reason followed by one that says Codex cannot ask, and a guard that throws refuses
the main session too.

Checked live: `git push --force origin main` refused by the no-force hook; a `validator`
subagent's `echo x >` a file under `docs/` refused; an `apply_patch` of `AGENTS.md` refused, the file
left as it was; a patch adding a file under `docs/` applied; `git status` ran. A patch sent from
a subfolder names its files from there, as the adapter reads them.

**OpenCode.** OpenCode loads every `.js` and `.ts` file of `.opencode/plugins/`, so each guard
gets a one-line file there that re-exports its plugin module; the module's default export is the
plain `{ id, setup }` object (`agent-harness.write-guard`, `agent-harness.no-force`), so no
OpenCode package is installed. Each registers `ctx.tool.hook('execute.before')`, which sees
every tool call, a subagent's included. It reads `shell` as Bash, run in its `workdir` resolved
against the session folder, `write` and `edit` as Write and Edit of their `path`, `patch` as a
Write of each file it names, and no other tool. The session OpenCode names gives that folder,
and whether it is a child session, whose agent is then the `agent_type` the write guard polices.
A deny throws, which rejects the call and hands the model the reason. **An ask is a permission
prompt**: `ctx.permission.assert` with the action `write-guard`, the files or the command as
its resources and nothing saved, and the plugin's `evaluate` hook raises every evaluation of that
action to an ask carrying the guard's reason, so no `allow` rule of a config approves it in
advance; a configured `deny` stays one. A guard that throws refuses a subagent and asks the
main session; a session OpenCode cannot read counts as a subagent's. Each plugin imports the
guard inside that failure path, so a broken guard module never keeps the plugin from loading.

Checked live: `git push --force origin main` refused; a `validator` subagent's write of a
file under `docs/` refused; a write and a `patch` of `AGENTS.md` raised the guard's prompt, which
`opencode run` rejects since it cannot ask (a write of `docs/` raised none and ran); `git status`
in `docs/` ran.

**Not covered.** In Codex CLI:

- **A hook Codex has not trusted.** Codex runs a project hook only in a trusted project, and
  only once the hook itself is reviewed in its `/hooks` view, which stores a hash of it in the
  user's `config.toml`; until then both hooks are skipped without a word (checked live).
  `--dangerously-bypass-hook-trust` runs them unreviewed.
- **Keystrokes into a running shell.** `write_stdin` fires no PreToolUse hook, so a command
  typed into a shell `exec_command` left open (`bash` with a terminal) runs unread: checked
  live, it appended to `AGENTS.md`, where the same command through `exec_command` was refused.
- **What Codex lets through on its own**: a hook past its timeout (10 s, 5 s) and a shell
  that cannot start the hook. The adapter itself prints only a deny or nothing.
- **A rule change in the main session.** Codex cannot ask, so the owner makes it, or it runs
  in Claude Code or OpenCode.
- **A worktree's copy.** The checkout git names is the session's own, so a session in a linked
  worktree runs that worktree's guard.
- **Codex itself on Windows.** Its source starts a hook there with `cmd /C`; the command of
  `.codex/hooks.json`, run that way on 2026-12-27, refused the recorded patch of `AGENTS.md` and the
  recorded force push and printed nothing for `git status`. No live Codex ran there.
- **A later version.** Nothing runs either runtime again when it is updated: the suites replay the
  events recorded from the versions named above.

In OpenCode:

- **A plugin switched off.** `"-agent-harness.write-guard"` in the `plugins` of any config
  OpenCode reads, the user's own `~/.config/opencode/opencode.json` included, removes it
  (checked live); a later plugin's `evaluate` hook can set the action back to `allow`; and a
  plugin that fails to load lets every call through.
- **An approved prompt**, a human's or `opencode run --auto`'s, which approves every prompt.
- **OpenCode 1** (npm `opencode-ai` 1.x), which calls a plugin's `server()`, not its `setup()`,
  so it runs neither guard.
- **Code Mode's `execute`**, whose catalog holds OpenCode's session and worktree tools and MCP
  tools, none of which the adapters read.
- **OpenCode itself on Windows**, where neither plugin was run.

In both, **the shell a command runs in**: neither runtime names it. On Windows both prefer PowerShell
(their sources at the versions above), so there a shell call is read as Bash and as PowerShell and
the stronger verdict holds: a command of one may be refused for what the other reads in it, and a
read-only or surface agent is refused every shell call, as its PowerShell calls are in Claude Code.
Elsewhere it is read as Bash, a PowerShell a config or a call names included. A patch read from a
file (`apply_patch < p`) is not read, as a script file is not.

Also in both: the deciders' reasons name Claude Code's one recovery, `disableAllHooks`, which neither
reads; a tool outside the matchers above, an MCP tool among them, as in Claude Code; and the
process reaper (3g), wired for Claude Code only. The files that wire the guards there
(`.codex/hooks.json`, `.codex/config.toml`, `.opencode/plugins/**`, `opencode.json`) are rule files
no approval covers, as `.claude/settings*.json` is. Copilot runs neither guard: no blocking pre-tool hook is
known for it (F66).

---

## Layer 4 — CI

`.github/workflows/ci.yml` runs `pnpm install` then the same gate, with no
variable set, on a checkout of the whole history (`fetch-depth: 0`), since
`report:spec-drift` measures each spec from a commit a shallow clone does not
hold. CI runs no check that a developer cannot run locally. Every job
blocks: none carries `continue-on-error` (the LAW "A check is never forced or
skipped"). `windows-process-trees` runs the process-tree, worktree-pruner and
whole reaper suites on `windows-latest`: their cases that end a real process
tree expect something else there than on POSIX, and `ci-windows:test` fails a
test file with such a case that no step of the job runs.

On a pull request, the `commitlint` job lints the commits of the pull request,
from its base SHA to its head SHA, with `commitlint.config.js`, on a checkout
of the whole history. A commit made with `git commit --no-verify` skips the
`commit-msg` hook, so this is where it is caught, with one gap: commitlint's
default ignores pass, unlinted, a message with any line that starts
`Merge pull request`, `Merge branch …`, `Merge … into …` or `Merge tag …` (so a
body line can excuse a bad subject), one whose first line starts with `Merged`,
`Automatic merge`, `Auto-merged`, `Revert`, `Reapply`, `fixup!`, `squash!` or
`amend!`, or one that is only a version number, in the hook and in CI alike. The same check runs locally as
`pnpm exec commitlint --from origin/main --to HEAD`.

Every action a workflow runs is pinned to a full commit SHA, the tag it was
resolved from kept as a comment, and `verify:workflow-pins` fails one that is
not.

The token a workflow runs with gets no scope by default: `ci.yml` sets
`permissions: {}` at the top and `contents: read`, the only scope
`actions/checkout` needs, on each of its nine jobs; the cache of
`actions/setup-node` and `actions/upload-artifact` use the Actions runtime token,
not `GITHUB_TOKEN`. A value of the event reaches a `run:` script only through `env:`,
read as a shell variable, as `commitlint` reads its base and head SHAs.
`verify:workflow-hardening` fails a workflow or a job that declares no
permissions, a write scope granted to every job, a `pull_request_target`
workflow that checks out the pull request's head, and an event value written
inside a script (3c).

---

## The local ESLint rules

Rules the repo owns, in `eslint-local-rules/`. Each exists because a written rule
was being broken with nothing to notice.

| Rule                                 | Scope                          | Backs                                        |
| ------------------------------------ | ------------------------------ | -------------------------------------------- |
| `local/core-import-boundary`         | `packages/core/src/**`         | The domain layer imports nothing external    |
| `local/pure-domain-adapter`          | `src/services/**/*.adapter.ts` | Rule 6 — an adapter is a sync DTO mapper     |
| `local/service-calls-runner`         | `apps/*/src/**/*.service.ts`   | Rule 6 — a service is one runner call; it throws, catches and builds no error |
| `local/adapter-only-in-wrapper`      | hooks and views                | §14 — a service adapter is only a wrapper's `adapter` option |
| `local/no-empty-id-fallback`         | `apps/*/src/**`                | §14 — an id not known yet stays undefined, never `''` |
| `local/seam-type-vendor-free`        | `apps/*/src/lib/**/*.type.ts`  | §23 — a seam's public types import no vendor |
| `local/no-let`, `no-var`             | everywhere, the root tooling included | §1.1 — a value is bound once          |
| `local/no-loop`                      | everywhere, the root tooling included | §1.1 — an array method; awaits in order through a `reduce`, or `runSequentially` in tests and tooling |
| `local/constant-placement`           | everywhere, the root tooling included | §3.1 — a module constant lives in a `*.constant.*` file |
| `local/constant-case`                | everywhere, the root tooling included | §4 — `UPPER_CASE` for a fixed value, camelCase for behaviour |
| `local/type-placement`               | every TypeScript file          | §3.1 — a type lives in a `*.type.ts`         |
| `local/test-each-title`              | everywhere, the root tooling included | §9 — a `test.each` title names its row |
| `local/no-inline-directive`          | everywhere, the root tooling included | §20 — no comment silences a check     |
| `local/no-jsx-spread`                | every file the React rules reach | §11 — an element names every prop it takes |
| `local/no-justifying-comment`        | everywhere                     | §1.2 — comments say what the code does       |
| `local/logic-in-view`                | views                          | §14a — logic lives in hooks                  |
| `local/single-use-state`             | views                          | §14a                                         |
| `local/no-magic-value`               | the source of every app and package | §7 — a value lives where its kind belongs |
| `local/no-ui-literal`                | the source of every app        | §7, §15 — copy comes from the catalogs       |
| `local/single-object-params`         | everywhere, the root tooling included | Rule 5 — one object, its fields by name |
| `local/no-non-ascii-identifier`      | everywhere                     | §15 — English everywhere                     |
| `local/style-positions-only`         | every app, outside the component blocks | §22 — a screen or section only positions |
| `local/style-token-values`           | the source of every app and package, the tokens aside | §7, §22 — every value is a token |
| `local/ui-kit-boundary`              | every app, outside `components/ui` | §22 — only `ui/` imports a UI kit        |
| `local/dependency-seam`              | `apps/*/**` and `packages/*/**`, by pattern | §23 — every package registered, imported only inside its seam |
| `local/no-dynamic-inner-html`        | `apps/*/**` and `packages/*/**`, by pattern | §21 — a `dangerouslySetInnerHTML` built only from literals and constants |

<!-- region design-tokens -->

Every rule is wired by pattern, never per app (`docs/code-standards.md` § 24): a shared rule set
reaches `apps/*/**` and `packages/*/**`, the React set reaches every app and every package whose
`package.json` declares `react`, and the Next.js and Expo blocks every app that declares `next` or
`expo`, read by `scripts/eslint-config.detect.mjs` when the config loads. A package that declares
no `react`, `packages/tokens` among them, runs with the Node globals and no React rule. So an app
added under `apps/`, or a package under `packages/`, is judged with no config change. The fixtures
under `eslint-local-rules/__fixtures__/` prove it: the lint-rule tests lint them through the config
`eslint.config.mjs` builds for that folder (`createConfig`), as `apps/<fixture>/` or
`packages/<fixture>/`, and a plain React app is refused for a violation of every shared rule
family. The gates that walk the apps read the same list: `verify:allowlist-freshness` and
`verify:maps` walk every folder under `apps/` that holds a `package.json`, and `verify:tests`
exempts the components and hooks of the apps that declare `expo`.

<!-- endregion design-tokens -->

---

## How to add a gate

The order matters. A gate added in the wrong order lands red and gets disabled,
which is worse than not having it.

1. **Measure first.** Run the check by hand across the repo and count the
   violations. A gate is only ever added to a codebase that already passes it.
2. **Fix the code, or drop the gate.** There is no third option, and in
   particular there is no exemption file — see the ratchet in §20. If the code
   cannot be fixed, the gate does not describe this project.
3. **Write the detector as a pure module.** `*.detect.mjs` for a lint rule,
   `scripts/<name>.mjs` for a verify script. Pure means no filesystem and no
   git inside it, so its tests drive it with fixtures.
4. **Write its test.** Synthetic fixtures, one case per rule, including the
   cases that must NOT fire. A test that spawns git, or a child that runs
   git, starts it in `gitFreeEnv()` (`scripts/git-free-env.mjs`), and the
   suite runs one end-to-end case inside `withHookGitDir`
   (`scripts/hook-git-dir.mjs`) asserting `decoyWritten` is false: a hook
   runs the suite with `GIT_DIR` set, and a git that inherits it writes to
   the hook's repository whatever its `cwd`.
5. **Scope it.** A rule that fires on files it was never meant to judge is a
   wiring bug, not a finding. Prove the glob before trusting the count.
6. **Prove it fires.** Plant a violation on purpose and watch it fail. A gate
   that is silently unwired reports zero exactly like a gate that passes.
7. **Register it in `.agents/contracts/gates.json`**, never in a command
   chain: a step at its place in its stage, with the capability whose prune
   removes it, its profile and its cost, and `blind: "exported-cases"` on the
   one step that runs a `defineGate` gate, whose companion exports `cases`
   and registers its tests only as the entry point (`registerCases`).
   `pnpm validate --list` shows where it runs.
8. **Document it** — this file, its §21 row in `docs/code-standards.md`, and
   `docs/maps/global-map.md`.

> Step 6 is not paranoia. It has already caught two unwired rules in this repo:
> one defined but never imported, and one scoped so wide it reported 607
> failures against files it should never have read.

---

## The escape hatches, and their discipline

Flexibility without weakening the gate, in order of preference (§20):

1. **Tune the rule** so it never fires on the legitimate pattern. Best.
2. **Scoped path override** in `eslint.config.mjs`, when the false positive is
   systematic in one area — as with the vendored skill under
   `.claude/skills/archify/**`, which is pinned upstream and not ours to
   reformat.

No inline disable, `@ts-expect-error` or test skip: each skips a check, which
the LAW "A check is never forced or skipped" forbids (3j).

**Never an allowlist file**, but for the three below. A list of blessed paths
freezes a backlog into a file nobody reads. A ceiling — one number per scope that can only go down, with
a measurement date — is the sanctioned way to carry a backlog.

<!-- region english-artifacts -->

One exception, approved with the `english-only` change:
`scripts/verify-english.allow.json` may name a single line that must keep
text the gate reads as Spanish, each with its reason: Spanish itself (a quoted
product label), or a non-English accented word the gate cannot tell from
Spanish, such as a person's name a test needs or a loanword like
"caf&eacute;". It blesses lines, not paths, and `verify:english` fails on an entry
that excuses no line, so it cannot hold a backlog; it ships empty. The gate
reads the allowlist like any other file, so an entry writes a Spanish-only
character as a JSON Unicode escape and matches a line of plain Spanish words
with a `pattern` on a fragment of it.

<!-- endregion english-artifacts -->

The second, approved with the styling pillar (2026-11-14):
`eslint-style-positioning-allowlist.json` lets `local/style-positions-only` or
`local/style-token-values` skip one file, as `{ path, rule, reason }`, where a
value truly cannot move. It ships empty. `verify:allowlist-freshness` re-derives
the violations of the views and `*.style.ts` files of every app with the rules'
own detection and fails an entry whose file no longer breaks its rule there, so
an entry for any other file fails and the list only shrinks; a new entry is a
hand edit, with its reason, in the diff. The list is a Turborepo global
dependency, so an edit to it invalidates every cached lint result.

The third, decided with F.8 (decisions 51 and 58): `eslint-dependency-seam-allowlist.json`
freezes the imports a migration has yet to move, one `{ path, package, migration, reason }` per
file and package, `migration` the id of a migration the registry declares open (the
`openMigrations` of `.agents/contracts/dependencies.json`, each `{ id, note }`). An entry counts,
for the rule and the gate, only while its migration is open; F.8 drove the list to empty and the
template declares no open migration, so it refuses any entry, while a derived project lists the
imports its open migrations have yet to move (F59). `verify:dependency-seams` re-derives every
violation with the rule's own detection, uncached, and fails an entry whose import is gone, an
import it does not list, a pair listed twice, an entry without an open migration and an open
migration no entry names, so it only shrinks. The list and the registry are Turborepo global
dependencies, and the gate reads the sources itself, never a cached lint result.
