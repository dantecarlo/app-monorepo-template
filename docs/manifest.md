# Capability manifest — the deterministic init contract

> **Governs:** `template.manifest.json`, `scripts/manifest.mjs`, `scripts/manifest.constant.mjs`, `scripts/manifest-owners.mjs`, `scripts/manifest-owners.constant.mjs`, `scripts/init-project.mjs`, `scripts/init-project.constant.mjs`, `scripts/verify-manifest.mjs`, `scripts/verify-manifest.constant.mjs`, `scripts/verify-manifest-coverage.mjs`, `scripts/verify-manifest-coverage.constant.mjs`
> **Verified against the code:** 2026-12-27 at `ee1ab079`

`template.manifest.json` is the single answer to two questions:

1. **Who owns every file in this repo?**
2. **What exactly happens when the user answers an init question?**

Nothing about project setup is left to judgment. Every choice maps to declared
actions, reviewed in git, executed the same way every time.

> **The rule that makes this work:** an LLM authors the manifest once, and a
> human reviews it. The init command only executes what the manifest declares.
> No model interprets anything at init time.

<!-- region template-maintainer -->
> **Status:** the manifest and its two gates are real and run in
> `pnpm validate`. The executor that applies it at init, the `templates/`
> folder that `copy` and `render` read from, and the preset CI matrix are
> **planned** (phases P5–P7 of `docs/INIT_AND_HARNESS_PLAN.md`). Today
> `pnpm init` only renames the template identity.

<!-- endregion template-maintainer -->

---

## Ownership model

`claims` is the only source of truth for file ownership.

| Rule                | Meaning                                                            |
| ------------------- | ------------------------------------------------------------------ |
| Exactly one owner   | Every tracked file belongs to one capability, or to `core`         |
| `core` is permanent | Files claimed by `core` are never removed by any answer            |
| Absent = removed    | A capability that is not selected has every path it claims deleted |

Ownership answers **"who deletes this file by default"** — nothing more.

### Cross-cutting effects are verbs, not claims

Deselecting `supabase` must also delete `apps/web/src/lib/supabase/**`, but that
subtree is owned by `web-next`. Claiming it twice would make pruning depend on
evaluation order, which is exactly the non-determinism this design exists to
kill.

So cross-cutting removal is a declared `remove` action instead. Ownership stays
single; secondary effects stay explicit; the **preset CI matrix** (clean clone →
init → `pnpm validate`, planned) is what will prove they are complete.

### Registry entries have owners too

Every entry of `.agents/contracts/dependencies.json` names an `owner`: a
capability id, or `core`. An absent capability takes every entry it owns, with
its seam globs, the way it takes the files it claims; the owner decided it
per entry on 2026-11-19.

- **Which owner.** Ownership follows the claims, as it does for files: the
  capability that claims every `package.json` declaring the package, or, for a
  workspace package (`@app/*`), its folder. When no capability's claims alone
  remove the package, the one whose claims and `remove-dep` actions together
  remove it (`e2e-playwright` for `@playwright/test`, which the root
  `package.json` declares). Otherwise `core`, as is `node:*`. So `@app/cloudflare`
  belongs to `web-next`, which claims the only `package.json` declaring it,
  and the `cloudflare` prune takes it with its `remove-dep`.
- **The cross-cutting case is a verb.** A `remove-dep` that takes a package
  from the last `package.json` declaring it also takes the package's entries,
  unless their owner is `core`. So `@sentry/nextjs` belongs to `web-next`,
  whose `package.json` declares it, and the `sentry` prune's `remove-dep`
  takes it; a web-only project that keeps Sentry loses the
  `@sentry/react-native` entry with `mobile-expo`. The `i18n`, `cloudflare`
  and `design-tokens` capabilities take their `@app/*` package from the apps
  the same way.
- **The gate.** `verify:manifest:coverage` fails an entry with no owner and an
  owner the manifest does not declare; `verify:dependency-seams` refuses an
  owner that is not text.

The steps of the gate registry, `.agents/contracts/gates.json`, have owners
the same way: each names a `capability`, a capability id or `core`, and an
absent capability takes every step it owns, so its gates leave `pnpm validate`
by data (`docs/harness.md` § The gate registry).

- **Which owner.** The capability whose prune deletes the step's files or
  unsets its script: `sdd` owns `verify:specs`, `report:spec-drift` and their
  tests, `english-artifacts` owns `verify:english` and its test, `diagrams`
  owns `docs:diagrams:check`, `i18n` the `@app/i18n` test, and
  `design-tokens` `verify:theme-sync` and its test, whose gate imports the
  token generator. Otherwise `core`.
- **The gate.** `scripts/validate.mjs` refuses a step whose capability the
  manifest does not declare, and a step whose script the root `package.json`
  does not define, which is what a prune that unsets a script but keeps its
  step leaves. Every `verify:*` and `*:test` script is a step or an entry of
  the registry's `outside` list, which has an owner too (`mobile-expo` for
  `verify:expo`), so a prune that unsets a gate script must also take its step
  or entry: `design-tokens` unsets the theme-sync scripts for that reason.
  `pnpm validate:test` prunes every capability and proves the registry left
  runs.

### Regions: the lines a capability owns in a file it does not claim

A capability often adds a few lines to a file another owner keeps: a key in an
`.env.example`, an alias in a Vitest config, an entry in
`pnpm-workspace.yaml`. A **region** claims those lines. It runs from a line
`# region <condition>` to a line `# endregion <condition>`, each marker alone
on its line and written in the file's own comment syntax: `#` in YAML and
dotenv, `//` in JavaScript and TypeScript, `<!-- region <condition> -->` in
Markdown. The **condition** is one capability, or several joined by `+`
(`region i18n+web-next`), and `endregion` repeats it exactly. A region stays
only while **every** capability its condition names is chosen: the prune of
any one of them drops both markers and every line between, and the regions
whose capabilities all stay are kept.

| Rule              | Meaning                                                                    |
| ----------------- | -------------------------------------------------------------------------- |
| A condition       | One or more declared capabilities joined by `+`, each once and in alphabetical order; `core` owns none, it is never pruned |
| No nesting        | A region closes before the next one opens                                  |
| Balanced          | Every region closes, repeating the condition it opened with                |
| Outside a table   | A Markdown table row cannot hold a marker: the region wraps a whole table  |
| Exact spelling    | A comment that reads as a marker but breaks its grammar (a capitalised keyword or capability, a doubled space, a trailing `+`) is a finding, never text |

`verify:manifest:coverage` fails a region that breaks a rule, naming the file
and the line. No verb is added: a region owns lines the way a claim owns a
file. Documentation quotes a marker inside a sentence, as here, never alone on
a line, where it would open a region of its own file.

**A path that two prunes remove** sits in a region whose condition names both
capabilities: an app's file that a capability inside it owns is cited, in
backticks, in `region cloudflare+web-next`, never written without backticks to
escape the check.

**The selection decides the text.** `selectText` in
`scripts/manifest-owners.mjs` is the one rule that reads a text for a set of
chosen capabilities: the lines outside every region, and the regions whose
condition the set meets, with no marker of a region it drops. `dropRegions` is
that rule with every capability but one chosen, and a text whose markers are
unbalanced throws instead of guessing. The executor of Stage 6.2 of the
init plan applies this rule; nothing else decides what a file keeps.

**Marking is mandatory.** A new file with no owner fails
`verify:manifest:coverage`. A line added to a file another owner keeps, that
names or cites a capability's files, sits in a region whose condition names that
capability. `scripts/prune-boundary.docs.test.mjs` holds it: for every
capability pruned alone and every preset's unchosen capabilities, each with
`template-maintainer`, it fails the citation, the header, the anchor or the
generated block the prune leaves dangling, so it fails the line that was not
marked, for the selection that removes it.

**`pnpm prune:plan <preset | capability…>`** prints, read only, what a selection
removes: every file, every region with its file, lines and condition, every
registry entry and every gate step. The arguments are a preset id or the
capabilities to keep; an argument that is neither fails, naming it. It is the
plan step of the executor and the answer to what a choice takes.

Code holds a region where a capability adds to a list another owner keeps:
each app's `src/lib/auth/authGateway.adapter.ts` lists the gateway of every backend capability in
that capability's region, and serves a no-op gateway when none is left. A comment line outside
every region keeps the list printed as it stands once its last entry goes.

<!-- region sdd -->

A living spec holds a capability's part the same way: the part's own
`Governs` line in a region of the header, and its requirements in a region of
the requirements (`openspec/README.md` § 2.2). The capability's prune drops
them, and the prune of the unit's owner removes the whole spec, so a
capability never needs a spec of its own.

<!-- endregion sdd -->

### Maintainer material

<!-- region template-maintainer -->

The `template-maintainer` capability (group `maintainer`) owns the template's
own plans and audits: `docs/GENERALIZATION_PLAN.md`,
`docs/INIT_AND_HARNESS_PLAN.md`, `docs/audits/**`, the template's own
OpenSpec changes, `openspec/changes/**`, and the list of downstream projects
`verify:skill-neutrality` reads, `.agents/contracts/downstream-projects.json`.
They name donor products and record how this template was built, so they must
never ship.

<!-- endregion template-maintainer -->

- **No preset selects it**, so init always removes it from a derived project.
- **The brand gate exempts it.** The planned `verify:generic` gate (blocker B3)
  scans what ships for product names; maintainer material never ships, so the
  gate skips the paths this capability claims.

### The SDD machinery

<!-- region sdd -->

The `sdd` capability (group `workflow`) owns what a derived project needs to
run Spec-Driven Development: `openspec/README.md`, `openspec/config.yaml`,
`openspec/templates/**`, the `verify:specs` and `report:spec-drift` gates with
their detectors and tests, and the `sdd` skill. Every preset selects it. The
two helpers the gates import, `scripts/gate/**` and `scripts/git-free-env.mjs`,
belong to `core`: other gates are built on them.

Each living spec under `openspec/specs/` is claimed by the capability whose
unit it governs (`design-tokens`, `i18n`, `web-next`, `mobile-expo`,
`supabase`, `cloudflare`), or by `sdd`, whose `onAbsent` removes
`openspec/specs/**`. An optional capability that adds a part to a unit owns a
region of that unit's spec, never a spec of its own (§ Regions).

<!-- endregion sdd -->

### The optional Sentry capability

The `sentry` capability (group `observability`) owns every Sentry file, and no
preset selects it: PostHog is the default observability provider, so `/init`
prunes Sentry unless the project picks it (`docs/observability.md`).

<!-- region sentry+web-next -->

- It **claims** the web root files no other claim covers:
  `apps/web/instrumentation.ts`, `apps/web/next-sentry.config.ts`, the three
  `apps/web/sentry.*.config.ts` and `apps/web/__tests__/next-sentry.config.test.ts`.
  `web-next` therefore claims its own root files by name instead of
  `apps/web/**`, and its `onAbsent` removes `apps/web/**`, which keeps what an
  absent `web-next` deletes.

<!-- endregion sentry+web-next -->

<!-- region sentry -->

- It **claims** the suite that checks its prune,
  `scripts/prune-boundary.sentry.test.mjs`.

<!-- endregion sentry -->

- It **removes** what sits inside the apps' `src/`, which `web-next` and
  `mobile-expo` own: both Sentry adapters, their tests and the SDK mock.

<!-- region mobile-expo -->

- It **drops** `@sentry/nextjs` and `@sentry/react-native` with `remove-dep`,
  which takes their registry entries too, and sets `expo.plugins` of
  `apps/mobile/app.json` to the list without `@sentry/react-native/expo` with
  `patch-json`.
- It **owns regions** of files other owners keep: its keys in both
  `.env.example`, the `@sentry/react-native` alias of
  `apps/mobile/vitest.config.ts`, the `@sentry/cli` entry of `allowBuilds` in
  `pnpm-workspace.yaml`, its rows of `docs/maps/global-map.md`, and its parts of
  `docs/observability.md`, both architecture docs and the core spec.

<!-- endregion mobile-expo -->

- It **owns the Sentry part of each app's spec** as regions of the app's spec:
  the `Governs` line of the Sentry files in the header, the paragraph of the
  Purpose, and every requirement whose tests or files the prune deletes. The
  `sentry` prune drops those regions; an app's prune removes its whole spec, so
  a project that keeps Sentry and drops an app loses that app's part and no
  claim is left behind.

<!-- region web-next -->


  - The web spec is `openspec/specs/apps/web/spec.md`, and its Sentry
    requirements are WEB-81 to WEB-84.

<!-- endregion web-next -->


<!-- region mobile-expo -->


  - The mobile spec is `openspec/specs/apps/mobile/spec.md`, and its Sentry
    requirements are MOBILE-80 to MOBILE-82.

<!-- endregion mobile-expo -->

### The optional screen-templates capability

The `screen-templates` capability (group `ui`) owns the preset templates,
`InfoTemplate` and `StatusTemplate`, and every preset selects it: `/init` asks
whether the project wants them, and prunes them on no
(`docs/architecture/screen-templates.md`). The base `ScreenTemplate` and
`AuthTemplate` stay in the core, since every screen renders one.

<!-- region screen-templates -->

- It **claims** only the suite that checks its prune,
  `scripts/prune-boundary.screen-templates.test.mjs`.

<!-- endregion screen-templates -->

- It **removes** what sits inside the apps' `src/`, which `web-next` and
  `mobile-expo` own: both presets, the About and update-wall demo screens, and
  their routes; and the presets' contracts in `packages/ui-contracts/src/templates/`.
- It **drops** the `about` and `update` copy of both i18n catalogs with
  `patch-json`.
- It **owns regions** of files other owners keep: the preset sections of the
  catalog with their generated tables, the presets' exports of
  `packages/ui-contracts/src/index.ts`, the demo screens' rows of
  `docs/maps/global-map.md`, and the preset requirements of each app spec and
  of the screen-templates spec.

The catalog's generated tables hold one column per app. A preset's table goes
with its region, and its template with the prune, so `pnpm docs:generate:check`
reports nothing for it. An app's prune keeps every table and drops that app's
column only once `pnpm docs:generate` runs: until then the check names each
table as stale.

<!-- region web-next -->

`findPruneLeaks` of `packages/tooling/src/prune-boundary.mjs` judges what a
prune leaves, and `packages/tooling/src/__tests__/prune-boundary.test.mjs`
holds it on synthetic trees. With the capability's regions dropped, it lists a
file the prune keeps that imports a file the prune deletes or a dependency it
removes, names a pruned file by a quoted relative path, keeps an
`.env.example` key only pruned files read, or is a living spec that cites a
pruned file; a kept `app.json` that would list a plugin of a removed
dependency, or a patched plugin list that drifts from `app.json`; and a
registry the prune leaves that would fail `verify:dependency-seams`. A Next.js
config cannot be pruned by deleting a file it imports, so
`apps/web/next.config.ts` applies every `next-<capability>.config.ts` beside
it and names none.

<!-- endregion web-next -->

### Each prune's checks go with it

The prune of a capability is checked on this repository by a suite that
capability claims, `scripts/prune-boundary.<capability>.test.mjs`, built on the
core helper `scripts/prune-boundary.repository.mjs`. The prune deletes the
suite with the rest of the capability's files, so a project `/init` pruned runs
every check its manifest still declares and carries none for a capability it
no longer declares: no check is skipped by capability. Each suite first proves
the manifest gives it to its capability alone. A kept living spec cites a suite
only inside a region of the suite's capability (§ Regions).

One suite belongs to the core, so no prune deletes it:
`scripts/prune-boundary.docs.test.mjs` prunes each capability the manifest still
declares, and each preset's unchosen capabilities, every one together with
`template-maintainer`, and over what remains checks that every cited path
exists, that every kept living spec has the format `verify:specs` reads with its
`Governs`, `ID prefix` and `Verified against the code` lines, that every kept doc
keeps its anchor, and that every generator runs with no finding, so that
`pnpm docs:generate` there leaves `pnpm docs:generate:check` green
(DOCDRIFT-09).

| Suite of       | Holds                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------- |
| `sentry`       | every check, and the Sentry part of each app spec dropped with its region                     |
| `supabase`     | every check                                                                                  |
| `web-next`     | every check, no claim of a kept capability on a spec left stale, the gateway list in regions |
| `mobile-expo`  | every check, no claim of a kept capability on a spec left stale, the gateway list in regions |
| `cloudflare`   | the registry it leaves, beside the gaps below                                                |
| `i18n`         | no kept `package.json` declares the package whose entry it takes, beside the gaps below      |
| `design-tokens`| no kept `package.json` declares the package whose entry it takes, beside the gaps below      |

<!-- region template-maintainer -->

A check that holds only in the template itself lives in a suite the
`template-maintainer` capability claims, which `/init` always removes:
`scripts/init-project.template.test.mjs` renames the template's own names.

<!-- endregion template-maintainer -->

---

## The six verbs

The action vocabulary is closed. A seventh verb is a design conversation, never
an ad-hoc script — that is the entire point.

| Verb               | Required fields         | What it does                                    |
| ------------------ | ----------------------- | ----------------------------------------------- |
| `remove`           | `paths`                 | Deletes paths a claim cannot express            |
| `copy`             | `from`, `to`            | Brings a file in from `templates/` (planned)    |
| `render`           | `from`, `to`            | Same as `copy`, with answer substitution        |
| `patch-json`       | `file`, `op`, `path`    | Sets or unsets a key (`set` also needs `value`) |
| `remove-dep`       | `file`, `name`, `scope` | Drops one dependency record, and from the last `package.json` declaring it the package's registry entries |
| `remove-workspace` | `entry`                 | Drops one `pnpm-workspace.yaml` entry           |

---

## The two gates

Both run first in `pnpm validate`, before anything expensive.

### `pnpm verify:manifest` — is the manifest well formed?

Offline and pure. Unique kebab-case ids, non-empty claims, repo-relative paths,
known verbs with their required fields, `requires`/`conflictsWith` that resolve
and do not contradict, and presets that are internally satisfiable.

### `pnpm verify:manifest:coverage` — is the manifest true?

Walks every `git ls-files` path and fails on:

| Finding       | Meaning                                                        |
| ------------- | -------------------------------------------------------------- |
| `unclaimed`   | A hole. Init would leave this file behind whatever the answers |
| `conflicts`   | Two owners. Pruning would depend on evaluation order           |
| `staleClaims` | Drift. The manifest describes a repo that no longer exists     |
| `unowned`     | A registry entry with no owner, or one the manifest does not declare |
| `regions`     | A region whose condition names an undeclared capability, repeats one or lists them out of order, whose markers do not balance or whose `endregion` differs from its `region`, or a misspelled marker |

Together they close the door in both directions: the manifest cannot omit
reality, and it cannot invent it.

The pure engine behind both is `scripts/manifest.mjs`, driven by synthetic
fixtures in `scripts/manifest.test.mjs` (`pnpm verify:manifest:test`).

---

## Adding a capability

1. Add the entry with `id`, `title`, `group`, and `claims`.
2. Move the paths it owns out of `core` or out of whichever capability held
   them — ownership is single, so a new claim always takes from someone.
3. Declare `requires` / `conflictsWith` where selection is not free.
4. Declare `onAbsent` actions for whatever file ownership cannot express.
5. Add it to every preset it belongs in.
6. Run `pnpm verify:manifest && pnpm verify:manifest:coverage`.

**A new file with no owner fails the gate.** That is deliberate: it forces an
explicit ownership decision instead of a silent default.

**A line added to a shared file is marked.** A line that names or cites a
capability's files, in a file another owner keeps, goes in a region whose
condition names that capability (§ Regions), and in a region naming both when two
prunes remove what it cites. `pnpm prune-boundary:test`, a step of the gate,
fails the line left outside, for the selection that removes it.

---

## Adding a capability to an existing repo

Adding a file means claiming it. The gate will tell you the moment you forget,
so the loop is short:

```bash
pnpm verify:manifest:coverage
```

Untracked files are invisible to `git ls-files`, so stage new files before
expecting the gate to see them.

---

## Known gaps

Blocker B2 is closed: `scripts.validate` was a single `&&` chain that
`patch-json` could not cut one step from. It now runs the gate registry, and a
capability drops its own validation steps by owning them (§ Registry entries
have owners too). The executor that applies a prune does not exist yet
(P5–P7); `pruneRegistry` in `scripts/gate/registry.mjs` is the rule it will
apply.

### `onAbsent` holes (blocker B4)

Deleting files cannot remove a stale import, a doc section or a CI job inside a
file another owner keeps. Each hole below needs a region, a rewrite or an
injected adapter (blocker B4); a delete-only executor cannot close it.
`prune-boundary` lists most of them for any capability.

<!-- region supabase -->

| Absent capability     | What breaks                                                                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `supabase`            | `eslint-local-rules/index.test.mjs` spells `@supabase/supabase-js` in two rule cases and reads `packages/supabase/package.json`; the web `useSignIn` hook test mocks `@/lib/supabase/client.adapter`; `AGENTS.md` keeps its Supabase workflow |

<!-- endregion supabase -->

<!-- region web-next -->

| Absent capability     | What breaks                                                                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `i18n`                | the apps import `@app/i18n` throughout, `apps/web/next.config.ts` names its request config, and the apps keep the vendor i18n packages whose entries' seams it removes; `.agents/contracts/literals.json` still names the catalogs and the translator seam, so `local/no-ui-literal` points copy at catalogs that are gone |
| `cloudflare`          | `apps/web/next.config.ts`, the middleware and the Turnstile route import its adapters; its keys in `apps/web/.env.example` and the web spec's citations of its adapters stay |
| `design-tokens`       | every app requires it; `scripts/verify-theme-sync.mjs` imports its generator, and the seam of the core `node:*` entry names `packages/tokens/scripts/**`; `.agents/contracts/literals.json` still names `packages/tokens/src/**` as the token source |
| `e2e-playwright`      | `scripts.smoke:mobile-web` and the CI `mobile-web` job still call Playwright                                                                        |
| `web-next`            | `verify-security-static` still reads `apps/web`, and the global map's web rows go stale |

<!-- endregion web-next -->

<!-- region diagrams -->

| Absent capability     | What breaks                                                                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `diagrams`            | The global map rows for `docs/diagrams/` and `build-diagrams` fail `verify:maps`                                                                    |
| `sdd`                 | The global map rows for its gates and the skill fail `verify:maps`                                                                                  |
| `english-artifacts`   | The global map rows for the gate fail `verify:maps`                                                                                                 |

<!-- endregion diagrams -->

<!-- region sdd -->

| Absent capability     | What breaks                                                                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| any with a spec       | its spec under `openspec/specs/` goes, and its row in the `openspec/README.md` § 2.1 table stays                                                    |

<!-- endregion sdd -->

<!-- region template-maintainer -->

| Absent capability     | What breaks                                                                                                                                         |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `template-maintainer` | Never selected, so always absent: the global map rows for the plans, `docs/audits/` and the downstream-projects list, and the plan citations in code-standards, go stale; `verify:skill-neutrality` then forbids nothing and says so |

<!-- endregion template-maintainer -->

`copy` and `render` read from `templates/`, which does not exist yet; no
capability declares either verb today.
