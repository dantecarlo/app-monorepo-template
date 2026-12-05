# Proposal: data access in layers — one runner, one-line services, an own query contract

> **Status:** archived — 2026-12-04

## Why

The template's data layer has the layers on paper (source, service, adapter, hook) but each one
leaks into the next, the same leaks Certifipago measured in its change
`2026-12-03-data-access-layered-queries` (branch `refactor/TASK-data-access-layered-queries`,
`57f011fbc`):

- `useAppQuery` takes `queryOptions: { queryKey, queryFn, enabled }` and its `adapter` slot is
  typed `(raw: TData) => TData`, so it cannot map a DTO to another type and no hook uses it: both
  `useItems` hooks compose `adaptItems(await getItems(...))` by hand inside `queryFn`;
- a service builds its own failure: `apps/web/src/services/Items/items.service.ts:151` throws a
  plain `Error`, which reaches the toast as a raw technical sentence (Certifipago #995), and
  `apps/web/src/services/Auth/auth.service.ts:18-22` repeats the `try` / `catch` branch;
- every key lives in one central `QueryKeys` registry in lib/query, not with the domain that owns
  it, and `useInvalidateAppQuery` makes each hook reach the query client to refresh after a write;
- `enabled: false` is the only way to hold a query whose input is not known yet, which is how
  Certifipago ended with 35 sites inventing `tenantId ?? ''` (TASK-query-no-empty-tenant-id);
- a service reaches above its layer: the Items adapter and services import their DTO and view
  model from `screens/ItemsDashboard/models/`, and the ItemsSummary service imports the Items
  service;
- lib/query's public types `appQueryClient.type.ts` and `mutationCallbacks.type.ts` import
  TanStack Query in both apps.

The owner's words:

- 2026-12-03 (translated from Spanish), approving this port as one SDD change of the template:
  "I approve it all, and also start the services work and the rest the Arquitecto has been
  advancing, so we leave a solid base"
- 2026-12-03 13:25 (translated from Spanish), the design in Certifipago: "first there is an
  abstraction layer… from there comes the layer of the query itself, then that query is sent in
  that get, together with an adapter… what I do not want is to add complexity, because we
  already defined a structure for that in the project, so I want to see how we can improve it
  and make it like that, in layers"
- 2026-12-03 13:36 (translated from Spanish): "it seems to me the service is very complex…
  shouldn't useAppQuery do all of that?"
- 2026-12-03 13:38 (translated from Spanish): "what would be best for the app now,
  architecturally correct, and not forgetting the fractal nature of the repo"
- 2026-12-03 13:40 (translated from Spanish): "yes, propose it, and approved"
- 2026-12-03 (translated from Spanish), after approving the template's target `src/` structure,
  where `services/<Domain>/` is the only service layer: "let's adapt it if it is correct against
  the architecture; if not, we have to see how to do it", and, on the placement this change had
  ported (every domain under its one screen), "I approve it" to the amendment: every domain back
  in `src/services/<Domain>/`, `verify:pairing` refusing a `services/` folder under `screens/`,
  the domain owning its DTO and view-model types, and ItemsSummary a second service of the Items
  domain.

The Certifipago Arquitecto confirmed on 2026-12-03 that the design is the approved one, with its
questions Q1, Q2, Q4 and Q5 standing as proposed there.

## What changes

The design adds no layer; it repairs the ones the template has. Each knows only the one below it
([design.md](design.md)).

1. **One runner, `runQuery({ query, error })`**, in `packages/core/src/errors/`: it awaits an
   answer `{ data, error }` and returns its data, or throws the `AppError` its `error` names, a
   descriptor `{ code, messageKey }` or a classifier `({ error }) => AppError`, with the source's
   error as the cause. **`runCall({ call })`** beside it runs a port call that rejects (the auth
   gateway) and turns its rejection into the `AppError` `buildServiceError` makes of it.
2. **Service** — one line that names the operation and its error, calling a runner. The Items
   sample source and its HTTP variant hand the runner an answer; no service throws, catches or
   builds an error itself.
3. **Adapter** — `({ dto }) => view`, referenced by a hook or a view only as the `adapter:` value
   of a lib/query wrapper.
4. **Query keys** — owned by their domain (`<domain>.constant.ts` beside the service), built with
   lib/query's `toQueryKey` in today's shape (segments, then one params object), so the error
   report still redacts every dynamic value. The central `QueryKeys` registry goes;
   `QueryKeySegmentEnum` stays the registry of structural segments.
5. **`useAppQuery({ key, query, adapter })`** — an own contract and result, generics inferred;
   `query: undefined` does not run (TanStack's `skipToken` inside), which replaces `enabled`.
   The template's optional `keepPreviousData`, `networkMode`, `retry` and `staleTime` stay.
6. **`useAppMutation({ key, mutation, invalidates })`** — every key in `invalidates` is refreshed
   once the mutation succeeds, so no hook reaches the query client; `useInvalidateAppQuery` goes.
   Its callbacks take `{ params, result, error }`.
7. **No TanStack type in lib/query's public types**: the query client is an opaque
   `AppQueryClientType` that only lib/query's adapter turns into TanStack's client and back.
8. **One service layer**: every domain sits in `src/services/<Domain>/` and owns the DTO and
   view-model types it maps, so no service imports a screen; the web items summary becomes a
   second service of the Items domain, so no service imports another domain. Certifipago's
   fractal placement (its Q6) is not ported: the template's target structure keeps `services/`
   the only service layer (amended by the owner, 2026-12-03).

**Enforcement**, each rule shown failing on a sample first, at `error`, with no allowlist:

- `local/service-calls-runner`: a `*.service.ts` holds no `throw`, `try`, `new AppError`,
  `new Error`, `Error()` and no `if (error)` (folds in Certifipago #995);
- `local/adapter-only-in-wrapper`: in a hook or a view, an `adapt*` name imported from a services
  module appears only as the value of an `adapter` property;
- `local/no-empty-id-fallback`: `?? ''` and `|| ''` on an identifier named `*Id`, `*_id` or `id`
  (from TASK-query-no-empty-tenant-id);
- `local/seam-type-vendor-free`: a non-test `apps/*/src/lib/**/*.type.ts` imports no package
  whose registry category is not `core`;
- `verify:pairing` fails a `services/` folder anywhere under `src/screens/`, with the pairing
  contract of `src/services/<Domain>/` unchanged.

**Documents**: code-standards §3, §6, §14 and §19, a new ADR `docs/decisions/0006-data-access-layering.md`,
`docs/architecture/shared.md`, `web.md` and `mobile.md`, the `arch`, `service`, `feature` and
`screen` skills, and the rows of code-standards §21. The ADR was proposed as 0005; the
leads-orchestration change merged its ADR 0005 first, so this one is 0006.

## Out of scope

- The error-capture pipeline (`isNetworkFailure`, `stripCause`, the sink taking one object, the
  mutation key in the capture context, the server capture through `posthog-node`, and resetting
  the previous user's queries on sign-out): change 2 of the same port, in its own pull request.
- A Supabase-backed sample domain: the template's schema has no business table, so the Items
  domain keeps its in-memory sample source and its HTTP variant, now behind the runner.
- An `AppError` `type` (`expected` / `incident`) as Certifipago has: the template's `AppError` has
  none, so a descriptor is `{ code, messageKey }`.
- Certifipago's `useInfiniteAppQuery` and `silent` mutation option: the template has no caller.
- The `src/` restructure another session runs (templates and root providers): this change keeps
  every file it does not move for its own reason where it is today.

## Affected specs

- `openspec/specs/packages/core/spec.md`: added CORE-31, CORE-32 (proposed as CORE-29 and CORE-30;
  the product-analytics change took those IDs on main first, so they were renumbered at archive)
- `openspec/specs/apps/web/spec.md`: modified WEB-08, WEB-24, WEB-45, WEB-63, WEB-64; added
  WEB-95, WEB-96, WEB-97, WEB-98
- `openspec/specs/apps/mobile/spec.md`: modified MOBILE-09, MOBILE-25, MOBILE-43, MOBILE-61,
  MOBILE-62; added MOBILE-90, MOBILE-91, MOBILE-92, MOBILE-93
- `openspec/specs/harness/dependency-seams/spec.md`: added SEAM-17

The deterministic-prune change merged on main first, with regions that name the choices
that keep them; so at archive the catalog sentence of WEB-97 and MOBILE-92 sits in an `i18n`
region of its requirement, and a SEAM-17 scenario names no file of one app.

Amended after the review of the pull request (2026-12-04): `runQuery` and `runCall` took an
already-made promise, so a throw before it existed, such as the auth gateway's, escaped as a raw
`Error`. Both now take a function that starts the work and call it inside their own `try`
(CORE-31, CORE-32, and a WEB-97 scenario), every caller moves to it, and the review's missing
tests are added (tasks T10 to T13).

Requirements whose behaviour does not change but whose evidence or test moves with a service
folder (WEB-02, WEB-03, WEB-07, WEB-09, WEB-13, WEB-26, MOBILE-10 to MOBILE-14, MOBILE-20,
MOBILE-22) keep their text; their evidence and test paths are updated when the change archives.

<!--
Status is one of: open; archived — <date>; discarded — <date>, <reason>.
A discarded change moves to openspec/changes/archive/ with no delta merged.
-->
