# AGENTS.md

Agent instructions for this template, read by every runtime (Claude Code,
Cursor, Codex, Gemini CLI and others that read `AGENTS.md`). This is the single
instruction file: there is no `CLAUDE.md`, and a tracked `CLAUDE.md`,
.claude/CLAUDE.md or `CLAUDE.local.md` would stop Claude Code from reading
this one. `pnpm verify:instruction-entry` fails on one in any folder.

---

## Quick orientation

- **What**: production-ready pnpm + Turborepo monorepo template. Provides the
  structural baseline (Clean + Fractal architecture, linting, type-checking,
  testing, validation gates, edge-security docs) for Next.js + Expo projects
  backed by Supabase. It is not a runnable product: projects bootstrap from it
  and then extend it with product-specific code.
- **Stack**: pnpm 11 workspaces · Turborepo · Next.js 16.2.9 (App Router) · Expo SDK 58
  (React Native) · Supabase (Postgres, Auth, RLS) · Cloudflare (edge/CDN/WAF).
- **Architecture**: Clean + Fractal. Framework-agnostic domain in
  `packages/core`. Platform adapters in `*.adapter.ts` files. See
  `docs/architecture/`.

---

## Shared memory

This template's projects share a versioned Engram memory mirror at
**https://github.com/dantecarlo/orquestador-engram-memory**.

At the start of every session, load the shared memory into the project's Engram.
Contribute portfolio-level decisions, cross-project conventions, and reusable
architecture knowledge back to the shared repo after they are made.

See `docs/memory.md` for the LOAD and CONTRIBUTE flow.

---

## Key docs

<!-- region web-next -->

| Doc                                    | Purpose                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `docs/code-standards.md`               | Binding code conventions — read before writing any code                 |
| `docs/architecture/shared.md`          | Monorepo and cross-package sharing model                                |
| `docs/architecture/web.md`             | Next.js App Router fractal structure                                    |

<!-- endregion web-next -->

<!-- region mobile-expo -->

| Doc                                    | Purpose                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `docs/architecture/mobile.md`          | Expo Router fractal structure                                           |

<!-- endregion mobile-expo -->

<!-- region cloudflare -->

| Doc                                    | Purpose                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `docs/infrastructure.md`               | Hosting, edge security, origin-lock, cache rules                        |

<!-- endregion cloudflare -->

<!-- region e2e-playwright -->

| Doc                                    | Purpose                                                                 |
| -------------------------------------- | ----------------------------------------------------------------------- |
| `docs/e2e.md`                          | End-to-end testing harness (Playwright via dlx)                         |
| `docs/propagation.md`                  | How to sync template improvements into downstream projects              |
| `docs/maps/global-map.md`              | Navigable index of every shared and global artifact                     |
| `docs/memory.md`                       | Shared Engram memory — load at session start, contribute decisions back |
| `docs/manifest.md`                     | Template manifest — file ownership and propagation                      |
| `docs/model-selection.md`              | Model, effort and lifetime per role; session, subagent or neither       |
| `docs/code-quality-loop.md`            | Weekly blind score of merged changes; each repeat becomes a proposal    |
| `docs/mcp.md`                          | MCP servers — what each is for, pinned; refresh with `pnpm mcp:docs`    |
| `.agents/agents/validator.agent.md`    | Adversarial standards validator subagent (neutral source)               |
| `.agents/agents/sdd-steward.agent.md`  | SDD steward subagent: one whole SDD change, or one sync (neutral source) |
| `.agents/agents/codegraph-explorer.agent.md` | Reuse-or-create scout before a new block, on haiku (neutral source) |
| `.agents/agents/e2e-author.agent.md`   | Writes or repairs one Playwright spec (neutral source)                   |
| `.agents/agents/skill-author.agent.md` | Creates or improves one skill through its owning skill (neutral source)  |
| `.claude/skills/validate-all/SKILL.md` | Full validation harness                                                 |

<!-- endregion e2e-playwright -->

---

## Validation gate

Nothing is "done" until the validation gate is green:

```bash
pnpm validate
```

The gate runs the steps of `.agents/contracts/gates.json` in order (`pnpm validate --list` prints
them). Every failure is a blocker, and a new file with no owner fails it on purpose
(`docs/manifest.md`). What each step proves, the manifest gates, the CI-only runtime smokes and
the e2e stage are in `docs/harness.md` § Layer 3.


## Spec-driven changes

<!-- region sdd -->

A change that adds, modifies or removes a requirement of a living spec, or creates
a unit no spec describes yet, runs the SDD lifecycle: load the `sdd` skill and
follow `openspec/README.md` (proposal, spec deltas, a design only for an
architecture decision, tasks, apply test first, verify, archive). The phases run
in one context, the main session or the `sdd-steward` agent, never one subagent
per phase. A small change needs no spec; its commit and pull request are the
record. Owner requests are
quoted in English, translated and marked when written in another language.

<!-- endregion sdd -->

---

## The LAWs

Binding on every agent, whichever runtime reads this file. Each LAW says what
it applies to and what holds it.

### Look in `ui/` before creating a component — LAW

Applies to every app in the monorepo, each of which keeps its own
`src/components/ui/`; an app added later brings its own.

Before creating a component, **open that app's `ui/` and look**. Search for the
concept, not only the name you had in mind: a `Tag` you were about to write may
already exist as `Chip`. Query CodeGraph when the repository is indexed, and
sweep by suffix when it is not (`docs/code-standards.md` §0). If the primitive
is there, render it.

**Once an app has `src/templates/`, the look-up has two levels**
(decision 0004, the owner's approval of 2026-12-03): a screen looks in
`templates/` and renders a template at its root, its JSX made only of template
elements, its own `components/`, `Suspense` and fragments, and imports nothing
else from `@/components/`; a template looks in `ui/` and composes its blocks,
importing nothing but `ui/`, its own files, its contract from
`@app/ui-contracts` and `View`, `StyleSheet` and `Platform`. A host primitive a
template needs, such as a scroll, a list or the keyboard, becomes a `ui/` block
first. A screen no template fits gets its template first, with its contract
and its table in `docs/architecture/screen-templates.md`. A block that draws
data takes one `state` and renders it with `ui/AsyncBoundary`, through the
project's loading, empty and error blocks or its own.

**A same-named component outside `ui/` is legitimate in exactly one shape**: a
container that renders the primitive and adds what the primitive must not know,
such as the domain, the router or the data.

**What this forbids**: re-implementing a `ui/` block under its own name;
copying a primitive into a screen to tweak it; rendering, in a view, a raw
element or primitive that a `ui/` block already wraps; and creating in one app
what the other already solved, without at least reading how.

**Enforced by review**, except the parts four ESLint rules check:
`local/wrapped-import` refuses a `react-native` primitive imported outside the
folder of the `ui/` block that has the primitive's name;
`local/screen-imports-templates` and `local/template-imports-ui` hold the two
levels above; `local/data-state-contract` holds the one data state. `knip` and
`verify:maps` catch only the leftovers once a duplicate exists, and a duplicate
under a different name has no import to detect.

### Styling lives in the components — LAW

Applies to every app in the monorepo, and to every app added later.

<!-- region web-next -->

The web app is `apps/web`.

<!-- endregion web-next -->

<!-- region mobile-expo -->

The mobile app is `apps/mobile`.

<!-- endregion mobile-expo -->

The owner decided it on 2026-11-14 (translated from Spanish): "move everything to
ui, that rule is a pillar. The screen or section files must contain only
positioning, and the components are what must hold the other styles, but
everything centralized in styles and the tokens." And, for the kit behind it,
on 2026-11-15 (translated from Spanish): "if for example tomorrow shadcn is
not used and Material UI or another is wanted, the change should be
relatively decoupled and 'easy' to make".

**A component block owns its look**: a block under `src/components/ui/`, or
under a screen's own `components/` for a look only that screen has. Its
`*.style.ts` holds colour, background, border, radius, typography, shadow,
opacity, states and variants. **Every other file only positions**: a screen,
a section (a route entry under `src/app/`, a container under
`src/components/<Name>/`) and `src/helpers/layout.style.ts`. Its classes,
StyleSheet entries and style props hold flex and grid, gap, order,
alignment, position and inset, z-index, the size that places a block, and the
space between blocks.

<!-- region design-tokens -->

**Every value comes from the tokens**: `packages/tokens`, through the Tailwind
and NativeWind presets or the token constants, or a step of Tailwind's own
scale. No raw colour, no Tailwind palette colour, no arbitrary value (`[…]`),
no inline style object with a visual key. A value no token carries becomes a
token in `packages/tokens`.

<!-- endregion design-tokens -->

**The look and the kit live in one replaceable layer.** Only a `ui/` block
imports a UI kit, its primitives or its class helpers: shadcn's
`class-variance-authority`, Radix, `tailwind-variants`, a future `@mui/*`, and
`expo-linear-gradient` or `react-native-svg` on mobile. Screens, sections and
screen-local components import the `ui/` blocks, so swapping the kit rewrites
`ui/` and nothing else.

<!-- region web-next -->

**A different look is a change to the block**, as a variant or a prop of an
existing `ui/` block, or a new block when none fits (the LAW above); never a
class added in the screen. The document's own base, `html` and `body`, lives
in the base styles of `apps/web/src/app/globals.css`.

<!-- endregion web-next -->

**What this forbids**: a colour, size, weight or radius in a screen's or a
route's style; a hex or an arbitrary value in any style file; restyling a
`ui/` block from outside through `className` or `style`; importing a kit
primitive outside `ui/`.

**Backed by** five ESLint rules at `error` and two gates; what each one holds and what it does
not see: `docs/code-standards.md` §21 § What backs each LAW.

### A rule is not edited to fit the work — LAW

Applies to every skill, every gate, every allowlist, every row of the
enforcement table (`docs/code-standards.md` §21), and every LAW in this file,
including this one.

**They change only when the owner asks for that change, in words, as the
request.** Not as a step toward something else, not because a rule is in the
way, not because a gate is red, not because a lint rule rejected a comment you
liked. A rule discovered mid-task is a constraint on the task, never a
candidate for edit.

**What this forbids**, concretely: relaxing a threshold so a measurement
passes; adding an entry to an allowlist so a gate goes green; widening a gate's
`notCovered` clause so a finding stops applying; editing a skill's steps or
contract because the files it emits were inconvenient; softening a LAW you were
about to violate; and rewriting an enforcement row so it agrees with what you
did.

**When a rule looks wrong, say so and stop.** Name the rule, name what it cost
you, and propose the change as a question. The owner decides. A rule that
survives that conversation is stronger than one nobody questioned; a rule
edited quietly is not a rule at all, it is a note-to-self the next agent
inherits as fact.

The one exception is the request itself: when the owner asks for a rule, a
gate, a LAW or a skill to change, that IS the work, and it is done in full.

A false positive is no reason for an inline disable or a new allowlist entry,
which the LAW "A check is never forced or skipped" forbids: it is a reason to
tune the rule, which is a rule change and so the owner's to ask for.

**Enforced by** the write guard in Claude Code, which asks the human before a rule file is
written, and by review beyond it; what it reads and what it does not:
`docs/code-standards.md` §21 § What backs each LAW.

### Every change is architectural — LAW

Applies to every agent that touches this repository, and to every change,
however small it looks, a fix and a new build alike. A one-line fix is still a
change to a system. The owner, on 2026-12-20 (translated from Spanish): "no fix
or new construction can be local; it has to be architecturally correct".

<!-- region sdd -->

**Understand before editing.** Read the code around the change, its callers,
its tests, and the docs that own the concern: `docs/code-standards.md` and its
enforcement table (§21), `docs/architecture/`, the decision records in
`docs/decisions/`, and the living spec of the unit in `openspec/specs/`. Look
for an existing service, adapter, hook, component or screen before creating
one, so it is reused rather than duplicated (`docs/code-standards.md` §0).

<!-- endregion sdd -->

**Fix the cause, at its altitude.** A change that makes one symptom go away
while the mechanism behind it stands is not a fix; it is a second defect
wearing the first one's clothes. Ask what else shares that mechanism, and say
what the answer was. The fix goes where the cause and its owner live, even when
one file holds all of it, and a new build goes where its owner lives. When that
does not fit in the change at hand, stop and say what it costs; never patch and
move on.

**Name the blast radius.** Before editing, state what else reads the thing you
are changing: other callers, other tests, other agents' branches, the database,
generated output. After editing, check those, not only the file you opened.

**Leave the invariants intact.** A fixture, a gate, an allowlist and a
generated file each exist because something was measured. Changing one without
reading why it exists trades a known cost for an unknown one.

**What this forbids**, concretely: editing a file because it is the one the
error names; making a test pass by weakening what it asserts; adding a second
spelling of something that already has an owner; changing generated output
instead of its generator; and reporting a change as done without saying what
it touched beyond the diff.

The cost is real and accepted: this is slower per change. It is the trade the
enforcement table and the validation gate already make, comprehension bought
with time.

**Enforced by review.**

### Say it when it is wrong — LAW

Applies to every agent and every reply, to a person or to another session. The
owner, on 2026-12-20 (translated from Spanish): "if something is not right or
not correct, tell me; let that stand as a law".

**The problem comes first, before the work.** An agent that sees a mistake, a
contradiction, a hidden cost or a better way in what it was asked says so in
plain words, with its evidence and one recommendation. Then the owner decides,
and the decision is carried out. This is about what was asked: a suggestion for
other work stays unasked for (§ Conventions, "Concise and not proactive").

**What this forbids**: praising or agreeing with an idea instead of judging it;
changing a recommendation because the other side leans the other way, with no
new fact; carrying out something known to be wrong without having said so; and
burying a problem in a list.

**Enforced by review.**

### A check is never forced or skipped — LAW

Applies to every agent, every command it runs, and every script, config,
build file, CI workflow, doc and skill it writes. The owner decided it on
2026-11-25 (translated from Spanish): "force is never used for anything;
that is how things break; record it as a law and tell the template too",
then widened it the same day (translated from Spanish): "if something is
used to skip it, it has to be fixed", and "to everything necessary, that
is, to everything except what we already discussed about PostHog". That
PostHog exception belongs to a downstream project, never to the template.

**A force overrides the refusal a tool raised to protect something, and a
skip jumps the check that would have raised one.** That refusal or check is
the finding: read why and fix its cause, for example clean a worktree before
`git worktree remove`. If it looks wrong, say so and stop: the owner decides.

**What this forbids**: `--force`, `--force-with-lease` and every `--force-*`
on any tool; git's short force options (`-f`, `branch -D`, `-M` and `-C`,
`checkout -B`, `switch -C` and `--discard-changes`); PowerShell's `-Force`;
`taskkill /F`; `rm -f`, `rm -rf` and `rmSync`'s `force: true`;
`--no-verify`, `git commit -n` and `HUSKY=0`; an `|| true` that swallows a
failure; an inline lint disable, `@ts-expect-error`, `@ts-ignore` or
`@ts-nocheck`; a skipped or `todo` test; `continue-on-error` in CI; an
allowlist entry or exemption that excuses a finding; a variable that
switches a check off; and any script, config or build file that does one.
A tool setting whose name merely starts with `force` and that overrides no
refusal, such as Chromium's `--force-device-scale-factor`, is not a force
option.

<!-- region diagrams -->

**The registered exceptions**: `taskkill /T /F` and `taskkill /F /PID …`
in `scripts/agent-harness/reaper/**` and
`packages/tooling/src/process-tree.mjs`. On Windows a taskkill without `/F`
only asks a console process to close, and those processes ignore the
request; that code ends only process trees it has verified (orphan, family,
identity) or the bounded child it started itself. And the vendored
archify's `preview.stop({ force: true })` in
`.claude/skills/archify/bin/preview.mjs`, on a second Ctrl+C after the
first asked the preview to stop; the owner registered it on 2026-11-26
(translated from Spanish): "that archify thing goes into the exceptions".
Only the owner registers another, here.

<!-- endregion diagrams -->

**Enforced by** the no-force hook in Claude Code, which fails closed, and by review beyond it;
what it reads and what it does not: `docs/code-standards.md` §21 § What backs each LAW.

### Check the present before acting on a note — LAW

Applies to every agent, and to every step a ticket, a plan, a memory, a handoff
or another session's message asks for.

**A note describes the day it was written.** The repository, the machine and
the remote have moved since, and nothing updated the note. Before a step that
installs, runs, deletes, re-creates or publishes something, or that asks the
owner to approve one, read the current state with a command that changes
nothing: whether the file exists, the tool runs, the branch is merged, the pull
request is still open. Then act on what that shows, not on the note.

**A stale note is a finding.** Say what it claimed and what is true now,
correct it where it lives, and do only the part that is still missing.

**What this forbids**: asking the owner to approve a step whose need nobody
checked; installing, running or building again what is already there and works;
and reporting a state as current when its only source is a note, a memory or an
earlier message.

**Enforced by review**, and by nothing else: why no gate can hold it, and what
a reviewer looks for: `docs/code-standards.md` §21 § What backs each LAW.

### Reply shape — LAW

Applies to every reply addressed to a human in this repository. It does NOT
apply where the output contract is machine-readable (a JSON envelope, a
structured tool result, a commit message, a generated file), since prose
appended there is malformed output, not a summary.

1. **Be concise.** Say the finding, not the path taken to it. No narrating tool
   calls, no restating what was just done, no reasoning out loud. Long output is
   spam: it buries the one line that mattered. If a number, a file and a verdict
   answer the question, that is the whole reply.
2. **One question at a time**, and only when the answer changes what happens
   next. It goes in the **Pending** section below, never buried in the body.
3. **Close the WORK with two summaries, once.** They go at the end of the whole
   exchange, not after each step of it. While work is still in flight (a
   background job running, a gate pending, more steps queued), say so in one
   line and stop; no summary yet. Two summaries inside one piece of work is the
   spam this LAW exists against. They are the LAST content of that final turn,
   clearly labelled, and in THIS order:
   - **Non-technical** — first. What it means in plain language: what works now
     that did not, what it costs, what is still open. No identifiers, no jargon.
   - **Technical** — second. What changed: files, commands, shas, measurements,
     gate results. Enough for another engineer to pick it up.
   - **Pending** — last, and only when there IS something: an open question, a
     decision waiting on the owner, work left undone. One line each. A turn that
     leaves nothing open omits the section rather than padding it.

The three labels follow the language of the reply: a reply written in another
language writes them in that language.

Evidence still outranks brevity: never drop a measurement, a caveat or a
`Not covered` clause to make a reply shorter. Cut the narration, not the facts.

**Enforced by review.**

---

## Router — natural language → skill → gate

Resolve the task to a skill from these tables, one per phase of a change, in
the order a change moves through them: understand, define, scaffold, build,
test, review, operate, harness; the last, process, routes the ticket flow that
carries a change from one session to the next. Then **load that skill and follow it**: the
skill holds its file set and its steps, and these tables do not restate them. A
phase with no routed skill has no table. **Validated by** names the `pnpm`
script that checks the result, or says `review` when no gate does. Every skill
lives at `.claude/skills/<name>/SKILL.md`.

### understand

| If the task means…                                                                                                                                                  | Load skill | Validated by          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | --------------------- |
| architecture and conventions: "how do I name or structure X", which layer a thing belongs to, the folder tree                                                       | `arch`     | review                |
| **diagram** the architecture, a workflow, a request sequence, a data pipeline or a state machine; the spec lives in `docs/diagrams/*.json`, rendered by `pnpm docs:diagrams` | `archify`  | `docs:diagrams:check` |

### define

| If the task means…                                                                                                                                                                                                                         | Load skill          | Validated by   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- | -------------- |
| run a **large change** as SDD, a new feature or any change to what a living spec states: propose, specify its deltas, plan, build test first, verify, archive; or **write, sync or discard** one living spec or change ("new feature", "run this as SDD", "update the spec of X", "archive the change") | `sdd`               | `verify:specs` |
| structure a **raw product idea** into a buildable plan before any code: scope and MVP, screens, services, data and components in one map, launch readiness ("PRD", "MVP scope", "decompose the product")                                      | `product-discovery` | review         |
| produce or refresh the **general plan**: what is done and pending, what is needed from the owner, the path to launch ("general plan", "what's pending", "refresh the plan")                                                                   | `general-plan`      | review         |

### scaffold

| If the task means…                                                                                                | Load skill  | Validated by                          |
| ----------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------- |
| create a **presentational component**, after checking the app's `ui/` (§ The LAWs)                                 | `component` | `verify:structure` · `verify:tests`   |
| create a **screen, page or container** that owns its data fetching and its loading, error and empty states        | `screen`    | `verify:structure`                    |
| add a **service or API call**: the client service and adapter pair of a domain, and its query hooks               | `service`   | `verify:pairing` · `verify:tests`     |
| build a full **feature slice**: domain types, service, query hook, components, screen and route, in that order    | `feature`   | `verify:structure` · `verify:pairing` |
| create a **Zustand store** for cross-feature state                                                                | `store`     | `lint`                                |
| **wrap a third-party library** behind a project-internal API, so features never import the vendor directly       | `lib`       | `lint`                                |
| add a **mock**: an MSW handler and the mock data of an HTTP endpoint                                              | `mock`      | review                                |

### build

| If the task means…                                                                                         | Load skill | Validated by |
| ---------------------------------------------------------------------------------------------------------- | ---------- | ------------ |
| **modify** an existing component or screen: add a prop, move logic into its hook, add a variant, refactor | `modify`   | `validate`   |
| add or review a **product analytics event** under `docs/analytics.md`: "track this", "add an analytics event" | `product-analytics` | `lint` |

### test

| If the task means…                                                     | Load skill | Validated by   |
| ---------------------------------------------------------------------- | ---------- | -------------- |
| **write or expand tests** for a component, hook, helper or store       | `test`     | `verify:tests` |
| **fix or migrate** an existing test to the current conventions         | `fix-test` | `verify:tests` |

### review

| If the task means…                                                                                                                  | Load skill       | Validated by       |
| ----------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ------------------ |
| **audit code quality** against `docs/code-standards.md`, finding by rule number; report only                                       | `quality`        | review             |
| review a **staged diff before a commit**, beyond what lint and types decide                                                          | `pre-commit`     | review             |
| review a component's or hook's **performance** ("perf review", "check re-renders", "why is it slow")                                 | `perf`           | review             |
| **security** audit: edge and headers, origin lock, cache safety, rate limiting, row-level security in the adapters, **PII exposure** | `security`       | `verify:security`  |
| audit a scope for **accessibility**: semantics and ARIA, keyboard, labels, WCAG 2.1 AA                                              | `a11y`           | `lint` (jsx-a11y)  |
| check one block obeys the **fractal contract**: folder shape, logic in its hook, service and adapter pairing, tests                 | `fractal-verify` | `verify:structure` |
| decide a change is **done**: the deterministic gate plus the grouped validator subagents, one verdict                               | `validate-all`   | `validate`         |

### operate

| If the task means…                                                              | Load skill       | Validated by                 |
| ------------------------------------------------------------------------------- | ---------------- | ---------------------------- |
| prove a change works **in the running app**, web and mobile, beyond its tests | `runtime-verify` | `smoke:web` · `smoke:mobile` |

### harness

| If the task means…                                                                                   | Load skill                | Validated by                 |
| ---------------------------------------------------------------------------------------------------- | ------------------------- | ---------------------------- |
| create a **new skill**                                                                               | `new-skill`               | review                       |
| **audit or improve** an existing skill; nothing changes before the findings are shown and confirmed | `improve-skill`           | review                       |
| build or refresh the **skill index**, `.claude/skill-registry.md`                                    | `registry`                | review                       |
| **sync template improvements** into a downstream project                                             | `propagate-from-template` | `validate`, in that project |

### process

Every role loads `ticket-flow` first; with no docs/process/ticket-flow.md, run `process-intake`.

| If the task means…                                                                                                                | Load skill       | Validated by                        |
| --------------------------------------------------------------------------------------------------------------------------------- | ---------------- | ----------------------------------- |
| the **ticket flow** itself: the states, the board operations, the messages, the rules a role follows                              | `ticket-flow`    | `verify:skills:test`                |
| **PO**: a client requirement becomes a ticket with its target version; a scope or version change; a drop                          | `po-ticket`      | review                              |
| **architect**: refine a ticket into specs and a plan, dispatch every state, keep the merge queue and the catalog, group a release | `refine-ticket`  | `verify:specs`                      |
| **dev**: build a ticket test first in its own worktree, up to Ready for QA                                                        | `dev-ticket`     | `validate` · `verify:ticket-branch` |
| **QA**: check a ticket with evidence, bring it current, hand it to the architect at Ready to merge                                | `qa-ticket`      | `test:e2e`                          |
| **CI/CD**: deploy a release target by target on the owner's word, check production, a hotfix                                      | `release-ticket` | review                              |
| **set up** a project's ticket flow: its board adapter, states, roles, approvals, deploy targets and branching                     | `process-intake` | review                              |

---

## Conventions

- **Concise and not proactive** (the owner, 2026-12-02, translated from Spanish: "switch every
  agent to concise, and make them not proactive, to save more tokens"). Every agent and session,
  in every runtime, does what its request or ticket asks and stops: no unrequested work,
  suggestions, option menus or follow-up offers; a memory save only for a durable decision, once
  per finished request; a subagent's report is the answer in the shape its brief asked, without
  narration. Model, effort and lifetime per role: `docs/model-selection.md`.
- **A development server starts from the agent's own shell** (the owner, 2026-12-20, translated
  from Spanish: "make a rule that they open it from the terminal"). An agent starts an app's
  development server in the background, on a free port of its own, and closes it when its run
  ends. It never starts one through a tool that opens a window for a person to approve, such as
  the Claude app's preview or its terminal panel: nobody may be there to answer, and the session
  waits. This is only about how that server starts. Every other permission request stays as it is,
  and an agent still asks whenever it needs the owner's approval.
- Conventional commits only. No AI attribution or Co-Authored-By in commits.
- Domain and application layers must not import framework or vendor SDKs.
- A package is imported only inside its seam, per `.agents/contracts/dependencies.json` (code-standards §23).
- A file sits in a layer of an app's `src/` and imports only what that layer's row allows, per `.agents/contracts/architecture.json` (ADR 0007).
- Every `*.service.ts` is paired with a `*.adapter.ts` — no fetch in components.
- `pnpm validate` must be green before any work is reported as done.
- Arrow functions only — no `function` keyword.
- Alias imports only — `@app/*` paths, `@/` inside an app, `#src/` inside a package; no `../`
  outside an app barrel `index.ts`.
- File suffixes are binding: `.component.tsx`, `.hook.ts`, `.service.ts`, `.adapter.ts`,
  `.type.ts`, `.constant.ts`, `.style.ts`, `.test.ts`.
- Naming: `I{Name}` interfaces, `{Name}Type` types, `{Name}Enum` enums,
  `ALL_CAPS_PURPOSE` consts.
- Single-object params — destructure from one typed object; no positional args.
- No magic numbers or strings — enums and constants always.
- Max 500 lines per file.
- Tests: `test()` not `it()`; semantic queries; no `data-testid`.
- A screen or section only positions; the look lives in `components/ui/**` (or a screen's own
  `components/`), every value comes from the tokens, and only `ui/` imports a UI kit (LAW above).
- English everywhere — identifiers, comments, docs. UI strings via i18n catalogs, the only
  place Spanish may appear; `pnpm verify:english` fails on a Spanish line anywhere else.

---

## Stack

| Layer           | Technology                                                                                                                                                     |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo        | pnpm 11 workspaces + Turborepo                                                                                                                                 |
| Web             | Next.js 16.2.9 (App Router, RSC, ISR)                                                                                                                          |
| Mobile          | Expo SDK 58, React Native 0.88 (dev builds)                                                                                                                    |
| Styling         | Tailwind CSS 4 (web), NativeWind 4 (mobile)                                                                                                                    |
| Language        | TypeScript 6, React 19.3                                                                                                                                       |
| Runtime         | Node 24                                                                                                                                                        |
| Shared packages | `packages/core` (domain), `packages/tooling` (shared test and process scripts), and the package of each capability listed below |
| Database / Auth | Supabase Cloud (Postgres, Auth, RLS, Edge Functions)                                                                                                           |
| Edge / Security | Cloudflare (DNS proxy, WAF, DDoS, Turnstile, CDN)                                                                                                              |
| Hosting         | Vercel (Next.js)                                                                                                                                               |

The package of each capability:

<!-- region cloudflare -->

- `packages/cloudflare`

<!-- endregion cloudflare -->

<!-- region i18n -->

- `packages/i18n`

<!-- endregion i18n -->

<!-- region supabase -->

- `packages/supabase`

<!-- endregion supabase -->

<!-- region design-tokens -->

- `packages/tokens`

<!-- endregion design-tokens -->

---

## Architecture

Clean + Fractal. The domain and application layers live in `packages/core` and
must never import framework or vendor SDKs. Infrastructure adapters
(`*.adapter.ts`) implement port interfaces from the core and are the only layer
that may import Supabase, Next.js, or other framework APIs.

See `docs/architecture/shared.md`.

<!-- region web-next -->

The web app's layout: `docs/architecture/web.md`.

<!-- endregion web-next -->

<!-- region mobile-expo -->

The mobile app's layout: `docs/architecture/mobile.md`.

<!-- endregion mobile-expo -->

---

## Supabase workflow — Cloud only

This template targets Supabase Cloud for development. There is no local Docker
stack.

### Standing directives

- Do NOT start Docker or the local Supabase stack. Always target the cloud project.
- Do NOT run `supabase login`. Auth comes from `SUPABASE_ACCESS_TOKEN` in
  packages/supabase/.env.
- The Supabase CLI does not auto-read `.env` — always `source` it before any
  `supabase` command.
- Never print or paste the access token or DB password into chat or commits.
  Confirm a variable is loaded by its character count only.

<!-- region supabase -->

- A function `postgres` creates outside the `public` and `extensions` schemas is
  executable by its owner only (`0004_auth_helpers.sql` revokes PUBLIC's default
  EXECUTE). Grant EXECUTE to the roles that call it in the same migration, or the
  call fails at run time. See `packages/supabase/docs/database.md`.

<!-- endregion supabase -->

- Never put secrets in `NEXT_PUBLIC_` or `EXPO_PUBLIC_` namespaces. A root `.env` is read by
  neither framework.

<!-- region supabase -->

The `.env` of `packages/supabase` and how to apply migrations: `packages/supabase/docs/database.md`
§ Working against the cloud project.

<!-- endregion supabase -->

<!-- region cloudflare -->

Which env file each app reads, and what it holds: `docs/infrastructure.md` § Env layout.

<!-- endregion cloudflare -->

---

## Ports and adapter seam

Only `*.adapter.ts` files may import a framework or vendor SDK; `packages/core/src` imports none,
and every `*.service.ts` is paired with an adapter. The layers and the command that checks the
seam: `docs/architecture/shared.md` § Ports and adapter seam.

---

## Propagating template improvements to downstream projects

See `docs/propagation.md` and `.claude/skills/propagate-from-template/SKILL.md`.
