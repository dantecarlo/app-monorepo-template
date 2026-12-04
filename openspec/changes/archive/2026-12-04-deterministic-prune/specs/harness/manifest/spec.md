# Delta: harness/manifest

> **Change:** `2026-12-04-deterministic-prune`

A new living spec. At archive it is written from `openspec/templates/spec.md` with the ID prefix
`MANIFEST`, governing `scripts/manifest-owners.mjs` and the plan command this change adds
(`scripts/prune-plan.mjs`); its `Derived from` line names `docs/manifest.md` and
`docs/INIT_AND_HARNESS_PLAN.md`, the latter in a `template-maintainer` region. Its Purpose says
the unit owns the owners of what is smaller than a file (registry entries and regions) and the
plan of a selection, and leaves the claims, the verbs and the coverage gate of
`scripts/manifest.mjs` to `docs/manifest.md`, and the prune checks to packages/tooling and
harness/doc-drift.

## ADDED Requirements

### Requirement: MANIFEST-01 — Every registry entry names an owner the manifest declares

The manifest engine SHALL report every entry of `.agents/contracts/dependencies.json` whose
`owner` is missing or names neither `core` nor a capability `template.manifest.json` declares,
and a registry with no `packages` array.

**Evidence:** written at apply time, from the code as it stands (`analyzeRegistryOwners`).

#### Scenario: an owner the manifest does not know

- **GIVEN** a registry with an entry owned by `core`, one by a declared capability, one by an
  undeclared name and one with no owner
- **WHEN** the owners are analysed
- **THEN** the last two are reported, each with its name
- **Test:** `scripts/manifest.test.mjs` › "a registry entry whose owner is missing or undeclared is reported"

### Requirement: MANIFEST-02 — A region names the choices that keep it

A region SHALL run from a `region <condition>` marker to the `endregion <condition>` marker that
repeats it, each alone on its line in the file's comment syntax, where the condition is one
capability or several joined by `+`; its lines SHALL stay only while every capability the
condition names is chosen, and the prune of any one of them SHALL drop the region with both
markers.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a region of two choices

- **GIVEN** a text with a core line, a `web-next` region, an `i18n` region and an `i18n+web-next`
  region
- **WHEN** `i18n` is pruned, and separately `web-next`
- **THEN** each prune drops its own region and the `i18n+web-next` region, and keeps the core line
  and the other capability's region
- **Test:** `scripts/manifest.test.mjs` › "a region of two choices goes with the prune of either"

### Requirement: MANIFEST-03 — A condition is written one way

The manifest engine SHALL report, naming the file and the line, a condition that repeats a
capability, lists its capabilities out of alphabetical order or names a capability the manifest
does not declare, an `endregion` whose condition differs from its `region`, a region that opens
inside another, a region never closed, and a comment that reads as a marker but breaks its
grammar.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a condition out of order

- **GIVEN** a file with `region web-next+i18n`, one with `region i18n+i18n` and one with
  `region i18n+unknown`
- **WHEN** the regions are analysed against a manifest declaring `i18n` and `web-next`
- **THEN** each is reported with its file and line
- **Test:** `scripts/manifest.test.mjs` › "a condition repeated, unsorted or undeclared is reported"

#### Scenario: an endregion that does not repeat the condition

- **GIVEN** a region opened as `i18n+web-next` and closed as `web-next`
- **WHEN** the regions are analysed
- **THEN** the closing marker is reported with the line of the opening one
- **Test:** `scripts/manifest.test.mjs` › "an endregion must repeat its region's condition"

### Requirement: MANIFEST-04 — The selection decides the text

The manifest engine SHALL give, for a text and a set of chosen capabilities, the lines outside
every region and the lines of each region whose condition the set meets, with no marker of a
dropped region; dropping the regions of one capability SHALL be that rule with the capability
left out of the declared set, and a text whose markers are unbalanced SHALL throw rather than
guess.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a selection

- **GIVEN** a text with regions of `i18n`, `sentry` and `i18n+web-next`
- **WHEN** it is read for the selection `i18n` and `web-next`
- **THEN** the `i18n` and `i18n+web-next` regions stay and the `sentry` region goes
- **Test:** `scripts/manifest.test.mjs` › "a selection keeps exactly the regions its choices meet"

#### Scenario: unbalanced markers

- **GIVEN** a text whose region is never closed
- **WHEN** it is read for any selection
- **THEN** it throws, naming the line
- **Test:** `scripts/manifest.test.mjs` › "a text with unbalanced regions is refused, not guessed"

### Requirement: MANIFEST-05 — The plan of a selection is printed before anything is applied

`pnpm prune:plan` SHALL take a preset id or a list of capabilities to keep, change no file, and
print every file the selection deletes, every region it drops with its file, lines and
condition, every registry entry and every gate step it removes, and exit 0; an argument that
names neither a preset nor a declared capability SHALL exit 1 naming it.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the plan of a preset

- **GIVEN** the repository and the preset `mobile-only`
- **WHEN** the plan is computed
- **THEN** it lists the files of `web-next`, `cloudflare`, `e2e-playwright`, `sentry` and
  `template-maintainer`, the regions whose condition names one of them, and their registry
  entries and gate steps, and the tree is unchanged
- **Test:** `scripts/prune-plan.test.mjs` › "the plan of a preset lists what its unchosen capabilities take and changes nothing"

#### Scenario: an unknown choice

- **GIVEN** the argument `web-nex`
- **WHEN** the command runs
- **THEN** it exits 1 and names the argument
- **Test:** `scripts/prune-plan.test.mjs` › "a choice that is neither a preset nor a capability is refused"
