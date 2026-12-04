# Delta: packages/tooling

> **Change:** `2026-12-04-deterministic-prune`

## MODIFIED Requirements

### Requirement: TOOLING-20 — A capability's regions go with it

The tooling package SHALL judge every kept file without the lines of every region whose condition
names the pruned capability, alone or with others, read with the region rule of the manifest
engine (harness/manifest), and keep the regions whose condition names only capabilities that stay.

**Evidence:** written at apply time; today `packages/tooling/src/prune-boundary.mjs:347-358`, `scripts/manifest-owners.mjs:175-194`

#### Scenario: a leak inside a region

- **GIVEN** a kept file whose import of a pruned file sits inside a region of the pruned
  capability, and a second whose import sits inside a region of another capability
- **WHEN** the prune is checked
- **THEN** only the second file is listed
- **Test:** `packages/tooling/src/__tests__/prune-boundary.test.mjs` › "a leak inside a region of the pruned capability is no leak"

#### Scenario: a leak inside a region of two choices

- **GIVEN** a kept file whose import of a pruned file sits inside a region whose condition names
  the pruned capability and another that stays
- **WHEN** the prune is checked
- **THEN** the file is not listed
- **Test:** `packages/tooling/src/__tests__/prune-boundary.test.mjs` › "a leak inside a region whose condition names the pruned capability is no leak"

#### Scenario: four capabilities of this repository

- **GIVEN** the repository's tracked files, its manifest, its registry and its regions
- **WHEN** the prune of `sentry`, of `supabase`, of `mobile-expo` and of `web-next` is checked with
  every check
- **THEN** nothing is listed for any of them

<!-- region sentry -->

- **Test:** `scripts/prune-boundary.sentry.test.mjs` › "pruning sentry of this repository leaves no dangling reference"

<!-- endregion sentry -->

<!-- region supabase -->

- **Test:** `scripts/prune-boundary.supabase.test.mjs` › "pruning supabase of this repository leaves no dangling reference"

<!-- endregion supabase -->

<!-- region mobile-expo -->

- **Test:** `scripts/prune-boundary.mobile-expo.test.mjs` › "pruning mobile-expo of this repository leaves no dangling reference"

<!-- endregion mobile-expo -->

<!-- region web-next -->

- **Test:** `scripts/prune-boundary.web-next.test.mjs` › "pruning web-next of this repository leaves no dangling reference"

<!-- endregion web-next -->
