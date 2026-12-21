# Design: lint-hardening

Three detectors need a decision that the requirements alone do not settle: the constant classifier
that LINT-06 and LINT-07 share, the sweep of LINT-11, and the reach of `lint:tooling` (LINT-01).
Each decision lives only as long as this change; none is an ADR.

## Decision

### 1. One constant classifier, two rules

One module, eslint-local-rules/constant-classifier.detect.mjs (new), answers one question for a
module-scope `const` initializer: **constant**, **runtime** or **function**. Both
`local/constant-placement` (where it lives) and `local/constant-case` (how it is named) call it,
so the two rules can never disagree on what a constant is.

The classifier reads through `as const`, `satisfies` and a type assertion, and then:

| Initializer | Verdict | Source |
| ----------- | ------- | ------ |
| A string, number, bigint, boolean, `null`, regex, or template with constant parts only | constant | decision 1 |
| An array or object literal, whatever its elements hold, calls included | constant, unless it holds a function | option C |
| An object or array that holds a function or method anywhere | function (behaviour: a service, an ESLint rule object) | option C, read so a rule object is no constant |
| An identifier or member chain that ends at a constant | constant (an alias) | decision 1 |
| A unary, binary, logical or conditional expression of constants only | constant | decision 1 |
| `fileURLToPath`, `new URL`, `path.join`, `path.resolve` or `path.dirname` over constants and `import.meta.url` | constant (a path) | decision 7 |
| `new Set(...)` or `new Map(...)` whose every argument is a constant | constant | Q1, 2026-12-05 09:01 |
| Any other call or `new`, or a member of a call result | runtime | option C |
| An arrow or function expression | function | — |

The path builders and the framework names of LINT-06 live in the classifier's own constant file.
They are the shapes the owner named, not an allowlist of files: no path in the repository is
listed.

### 2. The sweep reads files with the hook's own readers

The sweep lives at scripts/verify-no-force.mjs (new), with its detector and constant file beside
it under `scripts/`. The hook's folder, `scripts/agent-harness/no-force/`, is a locked rule path
that no approval covers, so the sweep only imports from it. It turns every tracked file into
commands and nodes and hands each to the reader that already decides an agent's call:
- `bashForce` and `powershellForce` of `scripts/agent-harness/no-force/command.mjs` for
  commands;
- the inline-directive detector of LINT-02 for comments;
- an AST walk for code.

It needs no second spelling of what is forbidden.

| Source | How a command is found |
| ------ | ---------------------- |
| `*.sh`, `.husky/*` | every logical line, continuation lines joined |
| `*.ps1` | every logical line, through `powershellForce` |
| `.github/workflows/*.yml` | every `run:` block, through the shell of its `shell:` key or the runner's default; `continue-on-error` read as a key |
| `package.json` | every value of `scripts` |
| `openspec/config.yaml` | every value of a key named `command` or ending in `_command`, which an agent runs |

| `*.md` | every fence tagged `sh`, `bash`, `shell`, `console`, `powershell`, `pwsh` or `ps1`; the prompt and output lines of a `console` fence dropped |
| any other tracked file | none: an entry of `NOT_READ` lists its kind with the reason it holds no command, or the file is a finding that says how to classify it |
| `*.{js,mjs,cjs,ts,tsx}` | the AST: `force: true` in an object handed to a call; an array or string literal handed to `spawn`, `spawnSync`, `exec`, `execSync`, `execFile`, `execFileSync` or `execa`; an `env` holding `HUSKY: '0'`; a `.skip`, `.todo` or `.fixme` on `test`, `it` or `describe` |

A fence whose command the reader returns `{ unreadable }` for is a finding, so a placeholder fence
fails closed. The seven fences the census found are rewritten in this change, with a concrete
example in place of the placeholder:
- one in each of the `dev-ticket`, `fractal-verify` and `qa-ticket` skills;
- two in the `propagate-from-template` skill;
- two in `docs/propagation.md`.

The forbidden forms the hook keeps as data (`scripts/agent-harness/no-force/forms.mjs`) are never
handed to a process, so the AST walk does not read them as a command. The one `force: true` there
is a verdict the reader returns, not an option handed to a call, so it stays.

### 3. `lint:tooling` lints the root tooling with this unit's rules only

The root tooling block of `eslint.config.mjs` today sets only `languageOptions`. It gains this
unit's rules, LINT-02 to LINT-11, not the whole base set: the base set's TypeScript and React
rules do not fit `.mjs` scripts, and widening it is no member of this change.

`pnpm lint:tooling` runs `eslint` over `scripts`, `eslint-local-rules`, the `.mjs` files under
`.claude`, the root `.mjs` files and `e2e/`. The last two share one pattern, so a project that
prunes `e2e/` still passes. It is a `workspace` step of `.agents/contracts/gates.json`
owned by `core`. The rule fixtures stay ignored, and the `*.cases.mjs` files count as tests for
LINT-06.

## Options considered

| Option | For | Against |
| ------ | --- | ------- |
| One classifier shared by placement and case | the two rules agree by construction; one set of cases proves both | one module both rules depend on |
| A classifier per rule, as Certifipago's `module-constant-placement` and its naming rule grew | each rule stands alone | they drift: a `Set` of literals placed as a constant but named as runtime |
| The sweep with the hook's readers | one definition of a force; the hook's tests already prove the readers | the sweep must turn files into commands first |
| A text grep per form, as Certifipago #1026 started | quick to write | a second definition of the LAW, which drifts from the hook's; it cannot fail closed on a command it cannot read |
| `lint:tooling` with this unit's rules | the tooling meets the LAW-level rules now | the base rules still miss it |
| The whole base set on the tooling | one config | thousands of findings outside every member, with no owner decision |

## Why this one

The census shows the cost of drift: `scripts/` and `eslint-local-rules/` hold about 1,520 of the
1,670 misplaced constants. Placement and case are where two rules disagree most often, so they
share one classifier. The no-force hook already reads `bash`, PowerShell and nested commands, and
fails closed (`no-force:test`). A sweep built on it inherits that proof instead of restating it.
