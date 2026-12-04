# Design: data-access-layered-queries

The decision outlives the change, so its durable record is a new ADR,
`docs/decisions/0005-data-access-layering.md`, written in this change. This file records how
Certifipago's approved design lands in the template, and where the template differs.

## Decision

```text
view → hook → useAppQuery / useAppMutation (lib/query) → service → runQuery | runCall (packages/core) → source
                         └── adapter ({ dto }) => view, passed as the `adapter:` value
```

| Layer | File | Knows | Does |
| --- | --- | --- | --- |
| Source | a `packages/supabase` adapter, a port, or a domain's `<domain>Source.helper.ts` | its backend | builds one request and answers `{ data, error }`, or rejects (a port) |
| Runner | `packages/core/src/errors/runQuery.helper.ts`, `runCall.helper.ts` | `AppError`, `buildServiceError` | returns the data, or throws the `AppError` the descriptor or classifier names |
| Service | `services/<Domain>/`, with the DTO and view-model types it maps | a runner, its source, its error constants | one line naming the operation and its error |
| Adapter | beside its service | the DTO type | maps one DTO to one view model; pure |
| Query keys | `<domain>.constant.ts` beside the service | lib/query's `toQueryKey` | segments, then one trailing params object |
| Wrapper | `lib/query/useAppQuery.hook.ts`, `useAppMutation.hook.ts` | TanStack Query, alone | runs, adapts, skips an undefined query, invalidates on success |
| Hook | `screens/<Screen>/hooks/…` | the wrapper, a service, an adapter, a key | `useAppQuery({ key, query, adapter })` and the screen's own state |

## Where the template differs from Certifipago, and why

| Point | Certifipago | Template | Why |
| --- | --- | --- | --- |
| Runner's home | `packages/supabase/src/runQuery.helper.ts`, re-exported by each app's lib/supabase | `packages/core/src/errors/` | Supabase is an optional capability here (a region of each app spec, a prune); the runner knows only `{ data, error }` and `AppError`, both vendor-free, so a project that prunes Supabase keeps it |
| Error descriptor | `{ code, messageKey, type? }` | `{ code, messageKey }` | the template's `AppError` has no `type` |
| A rejected query | passes through raw | becomes the `AppError` `buildServiceError` makes of it | a service throws only an `AppError` (Certifipago #995); a transport that rejects instead of answering must not slip past that |
| A port that rejects | n/a (every source answers `{ data, error }`) | `runCall({ call })` | the template's auth service calls the auth gateway port, which resolves or rejects; `runCall` removes its `try` / `catch` |
| Sample sources | SQL adapters in packages/supabase | `itemsSource.helper.ts` in the Items domain: the in-memory list and its HTTP variant, each answering `{ data, error }` | the schema has no business table; the source is the seam a project replaces with its SQL adapter |
| Query client type | `QueryClient` | opaque `AppQueryClientType`, unwrapped only by `lib/query/appQueryClient.adapter.ts` | `local/seam-type-vendor-free` starts at `error` here (the Arquitecto, 2026-12-03: "A fresh template can start it at error") |
| Wrapper options | `{ key, query, adapter }` | the same, plus the template's `keepPreviousData`, `networkMode`, `retry`, `staleTime` | WEB-63 and MOBILE-61 already state them as the app's own types; `enabled` goes, replaced by `query: undefined` |
| Mutation callbacks | `onError({ error, params })`, `onSuccess({ params, result })` | the same names, plus the template's `onMutate({ params })` and `onSettled({ error, params, result })`, `gcTime`, `reset` and the per-call `onSettled` | the web sign-in drops its password from the cache through them (WEB-13) |
| Mutation adapter | none: a hook adapts the service's result by hand | `useAppMutation({ adapter })`, called as `adapter({ dto })` | `local/adapter-only-in-wrapper` then holds for mutations too: the sign-in drops the access token through `adaptSignedInUser` without calling it by hand |
| Placement | fractal: a domain under its one screen's `services/` (Q6) | `src/services/<Domain>/` only; `verify:pairing` refuses a `services/` folder under `screens/` | the owner's target `src/` structure keeps `services/` the only service layer (2026-12-03, amendment) |
| Server reads | none cached | `getItemsSummary` (`'use cache'`) adapts by hand | no query wrapper runs on the server; `local/adapter-only-in-wrapper` reads hooks and views only, and says so |

## Options considered

| Option | For | Against |
| --- | --- | --- |
| Port the design, adapted as above (chosen) | one pattern in the template and its first project; each rule decides one layer | touches every service and query hook of both apps |
| Port it verbatim, runner in packages/supabase | identical files | a Supabase prune removes the runner every service calls |
| Keep `enabled` beside `query: undefined` | fewer edits | two ways to hold a query, and the empty-id fallback stays possible |

## Document deltas

- **code-standards §6** — "Service + Adapter — paired, one line": a service is one runner call;
  every domain sits in `src/services/<Domain>/` and owns its types; `verify:pairing` refuses a
  `services/` folder under `screens/`.
- **code-standards §14** — the chain becomes
  `Component → Hook → useAppQuery → Service → runner → source`, with the adapter passed to
  `useAppQuery`.
- **code-standards §3** — `.helper.ts` is named in the suffix table (the source helpers).
- **code-standards §19** — a service throws only through a runner.
- **code-standards §21** — one row per new rule and the widened `verify:pairing`.
- **ADR 0005** — the layering, the one service layer and the template's differences above.
- **docs/architecture/shared.md, web.md, mobile.md** — services live only in `src/services/`.
- **arch, service, feature and screen skills** — the paths and the one-line shape.
