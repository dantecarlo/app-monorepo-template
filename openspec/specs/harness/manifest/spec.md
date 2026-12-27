# harness/manifest — living spec

> **Governs:** `scripts/manifest-owners.mjs`, `scripts/manifest-owners.constant.mjs`, `scripts/prune-plan.mjs`, `scripts/prune-plan.constant.mjs`
> **ID prefix:** `MANIFEST`
> **Derived from:** `docs/manifest.md`

<!-- region template-maintainer -->
> **Derived from:** `docs/INIT_AND_HARNESS_PLAN.md`

<!-- endregion template-maintainer -->
> **Verified against the code:** 2026-12-19 at `84d292e0`

## Purpose

The manifest unit of the harness owns the owners of what is smaller than a file: the entries of the
dependency registry and the regions of a file another owner keeps, each region carrying the
condition that keeps it, and the one rule that reads a text for a selection of chosen
capabilities. It also owns the plan of a selection, which prints what a prune removes and changes
nothing. The claims, the verbs and the coverage gate of `scripts/manifest.mjs` stay with
`docs/manifest.md`, and the checks that prove a prune leaves nothing dangling belong to
packages/tooling and harness/doc-drift.

## Requirements

### Requirement: MANIFEST-01 — Every registry entry names an owner the manifest declares

The manifest engine SHALL report every entry of `.agents/contracts/dependencies.json` whose
`owner` is missing or names neither `core` nor a capability `template.manifest.json` declares,
and a registry with no `packages` array.

**Evidence:** `scripts/manifest-owners.mjs:37-78`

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

**Evidence:** `scripts/manifest-owners.constant.mjs:5-12`, `scripts/manifest-owners.mjs:130-199`, `scripts/manifest-owners.mjs:205-224`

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

**Evidence:** `scripts/manifest-owners.constant.mjs:19-20`, `scripts/manifest-owners.mjs:113-125`, `scripts/manifest-owners.mjs:130-199`, `scripts/manifest-owners.mjs:250-271`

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
dropped region; dropping the regions of one capability SHALL be that rule with every capability
but that one chosen, and a text whose markers are unbalanced or break the grammar SHALL throw
rather than guess.

**Evidence:** `scripts/manifest-owners.mjs:205-224`, `scripts/manifest-owners.mjs:228-235`, `scripts/manifest-owners.mjs:239-244`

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
condition, every entry of the dependency registry and every step of the gate registry that a
pruned capability owns, and exit 0; an argument that names neither a preset nor a declared
capability SHALL exit 1 naming it.

**Evidence:** `scripts/prune-plan.mjs:37-59`, `scripts/prune-plan.mjs:62-92`, `scripts/prune-plan.mjs:99-110`, `scripts/prune-plan.mjs:116-128`

#### Scenario: the plan of a preset

- **GIVEN** the repository and the preset `mobile-only`
- **WHEN** the plan is computed
- **THEN** it lists the files of `web-next`, `cloudflare`, `e2e-playwright`, `sentry` and
  `template-maintainer`, the regions whose condition names one of them and the registry entries
  they own, the tree is unchanged, and a list of capabilities that leaves `sdd` out lists the gate
  steps `sdd` owns (no capability `mobile-only` leaves out owns a gate step)
- **Test:** `scripts/prune-plan.test.mjs` › "the plan of a preset lists what its unchosen capabilities take and changes nothing"

#### Scenario: an unknown choice

- **GIVEN** the argument `web-nex`
- **WHEN** the command runs
- **THEN** it exits 1 and names the argument
- **Test:** `scripts/prune-plan.test.mjs` › "a choice that is neither a preset nor a capability is refused"
