# Delta: harness/architecture

> **Change:** `2026-12-05-lint-hardening`
> **ID prefix:** `ARCH`

The living spec harness/architecture is created by the change
`2026-12-05-src-structure-and-layer-contract` (#108), with ARCH-01 to ARCH-10. This change applies
after it, so ARCH-11 is the next free ID; if #108 archives with more requirements, ARCH-11 takes
the next free number at apply.

## ADDED Requirements

### Requirement: ARCH-11 — A block holds at most one helper, named after it, a hook included

The layer contract .agents/contracts/architecture.json, which #108 creates, SHALL state, for every layer with blocks
except `lib` and `services`, that a block holds at most one `.helper.ts`, named after the block
(`<Name>.helper.ts`). The `services` layer waits on Q2 of the proposal; a library seam under
`lib` holds as many modules as its library needs.

In the `hooks` layer and in a block's `hooks/` folder, a hook `<useName>.hook.ts` SHALL be a block
of one file: its one helper is `<useName>.helper.ts`, beside it.

`verify:structure` SHALL read the rule from the contract and refuse:
- a block that holds two helpers;
- a helper named after anything but its block or its hook;
- a helper in a `hooks` folder that no hook beside it is named after.

The `layers` generator SHALL print the helper of each block layer in the `src/` tree of
`docs/architecture/shared.md`, so the doc lists `.helper.ts` in every block it allows.

**Evidence:** written at apply time, when the code exists.

#### Scenario: the apps of this repository

- **GIVEN** `apps/web` and `apps/mobile`
- **WHEN** `verify:structure` runs
- **THEN** it reports no helper and exits 0
- **Test:** `scripts/verify-structure.test.mjs` › "the blocks of this repository hold one helper each at most"

#### Scenario: two helpers, or a helper named after something else

- **GIVEN** a ui block `Card/` holding `Card.helper.ts` and `format.helper.ts`, and a screen block
  `Home/` holding `layout.helper.ts`
- **WHEN** `verify:structure` runs
- **THEN** it names both blocks and the helper each should hold, and exits 1
- **Test:** `scripts/verify-structure.test.mjs` › "a block with two helpers or a helper named after something else is refused"

#### Scenario: a hook block

- **GIVEN** a `hooks/` folder with `useItems.hook.ts`, `useItems.helper.ts` and `paging.helper.ts`
- **WHEN** `verify:structure` runs
- **THEN** it passes `useItems.helper.ts` and names `paging.helper.ts`, which no hook beside it is
  named after
- **Test:** `scripts/verify-structure.test.mjs` › "a hook is a block whose one helper is named after it"

#### Scenario: the doc

- **GIVEN** the contract with the helper rule
- **WHEN** the `layers` generator writes the `src/` tree
- **THEN** every block layer it judges lists `<Name>.helper.ts`, and the hooks layer lists
  `<useName>.helper.ts`
- **Test:** `scripts/docs-generate.test.mjs` › "the src tree lists the one helper of every block layer"
