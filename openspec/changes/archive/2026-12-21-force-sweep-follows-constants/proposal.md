# Proposal: the force sweep follows constants

> **Status:** archived — 2026-12-21

## Why

`verify:no-force` reads a process call's command only where the call writes it. A force kept in a
constant is invisible to it: four planted ones, a constant of the file, one of another file, a
whole argument list and a member of an object, give no finding on 2026-12-21. The code of this
repository is moving every value into constants (`2026-12-05-no-magic-strings`), so the rule that
names values would blind the one that refuses a force. It is blind today to
`packages/tooling/src/process-tree.mjs`, the file its own exception registers, because that call
takes its arguments from a `const`.

The owner's words, verbatim:

- 2026-12-21 20:49 (translated from Spanish): "I approve it", to whether this check may follow
  constants.
- 2026-12-21 21:59 (translated from Spanish): "Yes, I approve it", to whether the option named
  `force` in our copy of archify may take another name.

## What changes

- `verify:no-force` follows a name to the value it stands for before it reads a call: a constant of
  the file, one another file of the repository exports, a member of an object of either, and a list
  or an object spread into another. A finding stays at the call, so a registered exception keeps
  its file.
- It reads both sides of a condition written in a call.
- `scripts/app-source.mjs` finds a name in the scope that declares it, so a name two functions
  declare is followed in each, and it follows a package's own alias, its `exports` and a re-export.
  Checks 40, 41 and 42 of `verify:security` read through it too.
- The sweep then finds one call it had missed, in the vendored archify: an option named `force`
  that puts a hash in a file name and overrides no refusal. It is named `alwaysHash` there, a third
  patch the lock records, so no exception is registered.

## Out of scope

- A value only the run knows: a parameter, a `let`, what a function returns, an array a later line
  changes. The gate's `notCovered` says so.
- The no-force hook, which judges a command an agent types and has no file to follow.
- The registered exceptions and the LAW's text, which do not change.

## Rule files

- `scripts/verify-no-force.mjs`
- `scripts/verify-no-force.calls.mjs`
- `scripts/verify-no-force.detect.mjs`
- `scripts/verify-no-force.constant.mjs`
- `scripts/verify-no-force.test.mjs`
- `template.manifest.json`
- `.claude/skills/archify/bin/archify.mjs`
- `.claude/skills/archify/bin/visual-check.mjs`
- `.claude/skills/archify/renderers/shared/sidecar-path.mjs`

## Affected specs

- `openspec/specs/harness/lint-rules/spec.md`: modified LINT-11
