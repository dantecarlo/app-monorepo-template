# Delta: harness/lint-rules

> **Change:** `2026-12-21-force-sweep-follows-constants`

## MODIFIED Requirements

### Requirement: LINT-11 — No tracked file forces or skips a check

`pnpm verify:no-force` SHALL read every file `git ls-files` lists and exit 1 naming each `path:line`
that does what the LAW "A check is never forced or skipped" forbids. It reads:
- **Commands:** shell scripts, git hooks, the `run` steps of CI workflows, the `scripts` of
  every `package.json`, PowerShell scripts, the commands an agent runs from the SDD config
  `openspec/config.yaml` (every key named `command` or ending in `_command`), and the fenced blocks
  of the Markdown files tagged as a shell. Each is read with the no-force hook's own readers, `bashForce` and
  `powershellForce` of `scripts/agent-harness/no-force/command.mjs`, so the hook and the sweep
  share one definition.
- **Workflows:** `continue-on-error`.
- **Shell:** an `|| true` that swallows a failure.
- **Code:** in JavaScript and TypeScript, a `force: true` property of an object handed to a
  call, a forcing option or `HUSKY: '0'` in an argument list or environment handed to a process
  call, and a skipped or `todo` test. A test is skipped by its name (`xit`), by `skip`, `todo`,
  `fixme`, `skipIf` or `runIf` anywhere in the chain it is called through
  (`test.skip.each(rows)`), or by its options.
- **Directives:** the inline directives of LINT-02, in the files ESLint does not lint.

**A value is read wherever it is kept.** In code, the sweep SHALL follow a name to the constant it
stands for before it reads a call: one of the file, found in the nearest scope that declares it,
one another file of the repository exports, through an alias, a package's `exports` or a
re-export, or a member of an object of either, `Object.freeze` and `as const` included. It reads
what a spread adds to a list or an object, and both sides of a condition. The finding SHALL stay at
the call, so a registered exception passes at the file that runs it, wherever its constant is kept.
A part it cannot follow to its text, such as a parameter or what a function returns, is read as a
plain word, in a template or a concatenation too, and the gate's `notCovered` names those parts.

**Every tracked file is classified.** Each SHALL be of a kind a reader takes, or of a kind that
`NOT_READ` of `scripts/verify-no-force.constant.mjs` lists with the reason it holds no command the
sweep owes a look: an image, a font, a licence, an empty `.gitkeep`, a list of ignored paths, a
generated projection whose source the sweep reads. A file of neither kind SHALL be a finding that
names its path and says how to classify it: for a language that can hold a command, a reader with
its test added to the sweep's readers; for a kind that can hold none, an entry with its reason. A
later language needs that one entry and nothing else. Each kind is the narrowest pattern that is
true: a file with no extension is listed by its name, and no kind matches every file. YAML and
TOML other than the files a reader takes can hold a command (a compose file, another CI's
pipeline, a task runner's config), so neither is listed by its extension: each such file is
listed by its path, and a new one fails until it is classified. SQL is listed by its extension,
since it starts no program unless a statement asks it to. The gate's `notCovered` names what a
listed kind may still hold, a `HUSKY=0` in an `.env.example` among them. A kind with no file in
the tree fails nothing, so a project that prunes a capability still passes.

It SHALL fail closed: a command it cannot read is a finding naming its fence or line, a JSON file
that does not parse is one naming the line it breaks at (comments and trailing commas parse, as
TypeScript reads a config), and a run with nothing to read exits 1 and says why: a git that fails
or lists no file, and a `--path` that names no file or a file of a kind listed as not read, with
that kind's reason. A `--path` on a file of no kind gives the gate's own finding. It lists its own
repository whatever `GIT_DIR` a git hook hands it. With `--path <file>` it reads that one file, the
one-file check of LINT-12. A path inside the repository is classified as the path it has there,
whatever its slashes or drive-letter case, so the absolute path an agent's tools hand it gets the
same answer as the tree's own run. It lives under `scripts/` and imports the hook's readers: the hook's folder is a
locked rule path, and the sweep adds nothing there.

The registered exceptions of `AGENTS.md` pass, each only in the file whose call it is:
- `taskkill /T /F` and `taskkill /F /PID` under `scripts/agent-harness/reaper/` and in
  `packages/tooling/src/process-tree.mjs`.

<!-- region diagrams -->

- the archify preview's `force: true` in `.claude/skills/archify/bin/preview.mjs`.

<!-- endregion diagrams -->

The sweep reads them from its constant file, `scripts/verify-no-force.constant.mjs`, which a test
holds equal to the LAW's text. That file and the detector carry the gate's name, so the write
guard asks before either is edited.

**Evidence:** `scripts/verify-no-force.mjs:50-156`, `scripts/verify-no-force.detect.mjs:44-69`, `scripts/verify-no-force.detect.mjs:96-150`, `scripts/verify-no-force.detect.mjs:189-207`, `scripts/verify-no-force.detect.mjs:218-316`, `scripts/verify-no-force.detect.mjs:319-364`, `scripts/verify-no-force.calls.mjs:46-268`, `scripts/app-source.mjs:67-102`, `scripts/app-source.mjs:145-330`, `scripts/verify-no-force.constant.mjs:106-217`, `package.json:94-95`, `.agents/contracts/gates.json:289`, `.agents/contracts/gates.json:296`

#### Scenario: a CI step, a package script and a shell script

- **GIVEN** a workflow step with `continue-on-error: true`, a `package.json` script running
  `git push --force`, and a shell script ending a command with `|| true`
- **WHEN** the sweep runs
- **THEN** it names all three and exits 1
- **Test:** `scripts/verify-no-force.test.mjs` › "a workflow, a package script and a shell script are read"

#### Scenario: a doc fence

- **GIVEN** a Markdown file with a `bash` fence that runs `git commit --no-verify`, and a fence
  whose command holds a `<file>` redirection placeholder
- **WHEN** the sweep runs
- **THEN** it names the first as a skip and the second as unreadable, and exits 1
- **Test:** `scripts/verify-no-force.test.mjs` › "a doc fence is read like a command, and one it cannot read fails closed"

#### Scenario: code

- **GIVEN** `rmSync(path, { recursive: true, force: true })`, a `spawn` of git with `['push', '--force']`,
  and a `test.skip`
- **WHEN** the sweep runs
- **THEN** it names all three
- **Test:** `scripts/verify-no-force.test.mjs` › "a force or skip in code is refused"

#### Scenario: every spelling

- **GIVEN** a force in a template, in a concatenation and in an argument built from either; a test
  skipped through `test.skip.each`, `test.skipIf`, `describe.runIf` or a tagged table; and a test
  whose options skip it
- **WHEN** the sweep runs on each
- **THEN** it names each one
- **Test:** `scripts/verify-no-force.test.mjs` › "a command is read however it is written: ${why}"
- **Test:** `scripts/verify-no-force.test.mjs` › "a skipped test is refused however it is spelled: ${spelling}"
- **Test:** `scripts/verify-no-force.test.mjs` › "a test switched off by its options is refused: ${why}"

#### Scenario: a force kept in a constant

- **GIVEN** a process call, a call that takes options and a test, each with its force or skip kept
  in a constant: of the file, of another file, imported whole, through the package alias, under
  another name from a package; a whole list, a list spread into it, a member of an object, frozen
  or not; the program with its option, a shell string, a part of a template; one side of a
  condition; a name two functions declare; and an options object, one spread into it, or an
  environment
- **WHEN** the sweep runs on each
- **THEN** it names each one, at the call
- **Test:** `scripts/verify-no-force.test.mjs` › "a force kept in a constant is refused: ${why}"

#### Scenario: a constant that forces nothing

- **GIVEN** a constant with no force in a process call, a force no command takes, and a parameter
  that has the name of a constant with one; and constants that name each other, beside a force
- **WHEN** the sweep runs on each
- **THEN** the first file passes, and the second ends its search and names the one force
- **Test:** `scripts/verify-no-force.test.mjs` › "a constant with no force, one no command takes and a parameter of the same name pass"
- **Test:** `scripts/verify-no-force.test.mjs` › "constants that name each other end the search, and the rest of the file is read"

#### Scenario: a JSON file

- **GIVEN** a `package.json` that does not parse, and a config whose comments and trailing commas
  surround a `git push --force`
- **WHEN** the sweep runs on each
- **THEN** it names the first as unparsed and the force in the second
- **Test:** `scripts/verify-no-force.test.mjs` › "a JSON file that does not parse fails closed"
- **Test:** `scripts/verify-no-force.test.mjs` › "a JSON config with comments is read"

#### Scenario: the registered exceptions

- **GIVEN** `taskkill /T /F` in `scripts/agent-harness/reaper/platform.mjs`, and the same command
  in another script
- **WHEN** the sweep runs
- **THEN** it names only the second, and its exception list equals the registered exceptions of
  `AGENTS.md`
- **Test:** `scripts/verify-no-force.test.mjs` › "the registered exceptions pass only where AGENTS.md registers them"
- **Test:** `scripts/verify-no-force.test.mjs` › "a registered exception passes at its call, wherever its constant is kept"

#### Scenario: where a finding is

- **GIVEN** a shell script, a git hook, a PowerShell script, a doc fence, a workflow, a JavaScript
  file and a `package.json`, each with a force or a skip past its first line
- **WHEN** the sweep reads each
- **THEN** the finding names the file and the line the force or the skip is on
- **Test:** `scripts/verify-no-force.test.mjs` › "a finding names its file and the line the force is on"

#### Scenario: the SDD config

- **GIVEN** an SDD config whose `test_command` skips a hook, whose linter's `command` forces a push
  and whose notes and tools name a force in prose, then one whose command does not parse
- **WHEN** the sweep reads each
- **THEN** it names the two commands at their lines and nothing in the prose, and refuses the one
  it cannot read
- **Test:** `scripts/verify-no-force.test.mjs` › "the SDD config is read: every command an agent runs from it"

#### Scenario: a file of a kind nobody classified

- **GIVEN** a Python script and a file with no extension, of no kind a reader takes or the list
  names
- **WHEN** the sweep runs, over the tree and with `--path`
- **THEN** it names each and says how to classify it, with the same message both ways, and exits 1
- **Test:** `scripts/verify-no-force.test.mjs` › "a file of a kind nobody classified fails: a Python script"
- **Test:** `scripts/verify-no-force.test.mjs` › "a file of a kind nobody classified fails: a file with no extension"
- **Test:** `scripts/verify-no-force.test.mjs` › "a file of a kind nobody classified is named, with how to classify it"
- **Test:** `scripts/verify-no-force.test.mjs` › "--path on a file of a kind nobody classified gives the gate's own message"
- **Test:** `scripts/verify-no-force.test.mjs` › "an absolute path inside the repository is classified as the path it has there"

#### Scenario: the kinds

- **GIVEN** every tracked file of this repository, paths that no kind should take, and a tree that
  holds only some of the kinds listed as not read
- **WHEN** each is classified
- **THEN** every tracked file has a kind, no kind takes the other paths, every listed kind has its
  reason, and the tree with kinds missing passes
- **Test:** `scripts/verify-no-force.test.mjs` › "every tracked file of this repository is read or listed as not read"
- **Test:** `scripts/verify-no-force.test.mjs` › "no kind of the sweep takes every file"
- **Test:** `scripts/verify-no-force.test.mjs` › "a kind listed as not read passes, with or without a file of it in the tree"

#### Scenario: nothing to read

- **GIVEN** a git that fails, a git that lists no file, `--path` with a file of a kind listed as not
  read, and `--path` with no file
- **WHEN** the sweep runs on each
- **THEN** it exits 1, says why, and prints no pass
- **Test:** `scripts/verify-no-force.test.mjs` › "a git that fails is no clean sweep"
- **Test:** `scripts/verify-no-force.test.mjs` › "a git that lists no file is no clean sweep"
- **Test:** `scripts/verify-no-force.test.mjs` › "--path with a file no reader takes, or with none, is no clean sweep"

#### Scenario: this repository

- **GIVEN** this repository's tracked files
- **WHEN** the sweep runs
- **THEN** it reports nothing and exits 0
- **Test:** `scripts/verify-no-force.test.mjs` › "the sweep finds nothing in this repository"
- **Test:** `scripts/verify-no-force.test.mjs` › "the sweep of a git hook reads this repository, not the one GIT_DIR names"

