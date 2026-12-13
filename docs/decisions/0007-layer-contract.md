# ADR 0007 — One layer contract for every app's src/

- Status: Accepted
- Date: 2026-12-05
- Deciders: The owner (change `2026-12-05-src-structure-and-layer-contract`, decision 32 of
  `docs/INIT_AND_HARNESS_PLAN.md`), template maintainers

## Context

Both apps grew the same `src/` shape by convention, and nothing held it. Templates and providers
sat under `src/components/` beside the containers; web's translator lived in `src/i18n/` beside
`src/lib/`; a summary loader was a `.service.ts` under a screen component. The layers' imports were
written only in prose, so five edges broke them unseen: a ui block and lib/query read the toast
store, mobile's theme seam took a type from a ui block, web's theme toggle reached the theme store
through a provider, and the loader sat outside `services/`. The folder tree in each architecture
doc was drawn by hand and had drifted from the code.

The owner, 2026-12-03 (translated from Spanish), approving stage 4.2 with the target `src/`
structure and its layer contract: "I approve it all, and also start the services work and the
rest the Arquitecto has been advancing, so we leave a solid base"; and on 2026-12-05 (translated
from Spanish), on the proposal's open questions: Q1 "yes", Q2 "no, because there has to be a
global one, and if the local one does not use the global one, one is created for it", Q3 "Q3
approved".

## Decision

1. **One contract**, `.agents/contracts/architecture.json`, names the layers of every app's `src/`:
   for each, its folder, what it holds, its block shape (entry, barrel, casing, child folders), the
   suffixes its files may carry, the layers it may import through `@/` and how far it reaches its
   own layer, and a review note for what no rule reads. It is the one list: every reader below
   reads it, none keeps its own.
2. **The tree**: `app/` (routes), `screens/`, `providers/` (root wiring, entry `.provider.tsx`),
   `components/` (containers), `templates/`, `components/ui/`, `hooks/`, `services/`, `stores/`,
   `lib/` (one wrapper per vendor concern, its vendor provider included), `validation/`, `helpers/`,
   `constants/` (a constant two or more screens share; one a single screen uses stays in that
   screen) and `test/`.
3. **The import matrix** is a directed graph with no cycle: a route is the composition root; a
   screen reaches templates, containers, ui and the data layers, never another screen; a ui block
   reaches only lib, helpers and constants, never app state; a service reaches only lib, helpers
   and constants, and only its own domain; `constants` imports nothing.
4. **What holds it**: `verify:architecture` holds the contract's shape, every folder and file under
   `src/`, and the generated tree and matrix of the architecture docs; `local/layer-imports` holds
   every `@/` import, type-only ones included, tests aside; `verify:structure` holds a block's
   entry, barrel and casing, reading its block layers from the contract; the `layers` generator
   writes the docs' tree and matrix; the placing skills cite the contract; and G-architecture of
   `validate-all` judges what the review notes leave.
5. **Decision 0004 holds unchanged**: a screen renders a template, a template composes ui. Its
   templates folder is now `src/templates/` instead of `src/components/templates/`.

## Consequences

- A new file has one place to look up where it goes and what it may import, and a misplaced
  folder, suffix or import fails a gate or a lint rule instead of a review.
- The five breaks are fixed by shape, not by exception: a container reads the toast store and
  renders `ui/Toast`; the root hands `AppQueryProvider` the toast store as its notifier; mobile's
  theme seam declares the status bar style; web's `lib/theme` declares the theme controller that
  `providers/ThemeProvider` fills; the home route calls the Items domain's summary service.
- Changing the contract changes every reader at once, so it is a rule file the write guard asks
  about.
- Not covered: whether a unit shared at the root has a second consumer, whether a ui block holds
  domain knowledge, and whether a provider holds only root wiring, which review and G-architecture
  read; a specifier built at run time; and the trees of `app/` and `test/`, named by their
  frameworks.
