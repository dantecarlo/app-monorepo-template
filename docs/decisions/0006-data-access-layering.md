# ADR 0006 — Data access in layers: runner, service, adapter, wrapper

- Status: Accepted
- Date: 2026-12-03
- Deciders: The owner (change `2026-12-03-data-access-layered-queries`, ported from the first
  project's change of the same name), template maintainers
- Number: written as 0005; the leads-orchestration change merged its ADR 0005 first, so this
  record takes 0006.

## Context

The template's data layer had its layers on paper (source, service, adapter, hook), but each one
leaked into the next. `useAppQuery` took TanStack's `queryOptions` and its `adapter` could not
map a DTO to another type, so every hook adapted by hand inside `queryFn`. A service built its
own failure, one of them a plain `Error` that reached the toast as a technical sentence. Every
query key lived in one central registry instead of with its domain, a hook reached the query
client to refresh after a write, and `enabled: false` was the only way to hold a query whose id
was not known yet, which is how the first project ended with 35 sites inventing `tenantId ?? ''`.
A service imported the types of the screen that used it, one service domain imported another, and
lib/query's public types imported TanStack Query.

The owner, 2026-12-03 (translated from Spanish): "first there is an abstraction layer… from there
comes the layer of the query itself, then that query is sent in that get, together with an
adapter… what I do not want is to add complexity", then "what would be best for the app now,
architecturally correct, and not forgetting the fractal nature of the repo", and, for the
template, "I approve it all, and also start the services work and the rest the Arquitecto has
been advancing, so we leave a solid base". Checked against the target source structure, where
`src/services/<Domain>/` is the one service layer and a service imports only lib and helpers, the
owner approved, 2026-12-03 (translated from Spanish): "I approve it", for every domain back in
`src/services/<Domain>/`, the domain owning its DTO and view-model types, and the summary as a
second service of the Items domain.

## Decision

**Each layer knows only the one below it.**

```text
view → hook → useAppQuery / useAppMutation (lib/query) → service → runQuery | runCall (@app/core) → source
                         └── adapter ({ dto }) => view, passed as the `adapter` option
```

1. **The runners live in `packages/core/src/errors/`.** `runQuery({ query, error })` calls
   `query`, awaits its answer `{ data, error }` and returns its data, or throws the `AppError`
   its `error` names: a descriptor `{ code, messageKey }` or a classifier
   `({ error }) => AppError`, with the source's error as the cause; a query that rejects becomes
   the `AppError` `buildServiceError` makes of it. `runCall({ call })` calls `call`, a port call
   that resolves or rejects, and turns a rejection into that same `AppError`. Each takes a
   function that starts the work, never its promise, and calls it inside its own `try`: a throw
   before the first answer, such as a gateway that cannot be built, becomes an `AppError` too
   instead of escaping raw. They know nothing but `AppError`, so a project that prunes Supabase
   keeps them.
2. **A service is one runner call** that names its source and its error descriptor. It throws,
   catches, builds an error and branches on one nowhere. `local/service-calls-runner` holds it.
3. **An adapter is `({ dto }) => view`**, pure, and a hook or a view references it only as the
   value of a wrapper's `adapter` option. `local/adapter-only-in-wrapper` holds it. A server read
   adapts by hand, since no wrapper runs on the server.
4. **A domain owns its query keys**, in its `<domain>.constant.ts`, built with lib/query's
   `toQueryKey({ segments, params })`: segments of the app's `QueryKeySegmentEnum`, then one
   trailing params object, which `sanitizeQueryKey` always redacts.
5. **`useAppQuery({ key, query, adapter })`** has the app's own contract and result.
   `query: undefined` does not run (TanStack's `skipToken` inside), which replaces `enabled`;
   `local/no-empty-id-fallback` refuses an id faked as `''`.
6. **`useAppMutation({ key, mutation, adapter, invalidates })`** refreshes every key in
   `invalidates` once the mutation succeeds, before its success toast, so no hook reaches the
   query client. Its callbacks take one object: `{ params }`, `{ params, result }`,
   `{ error, params }`, `{ error, params, result }`.
7. **No vendor type in a seam's public types.** The query client is an opaque
   `AppQueryClientType` that only `lib/query/appQueryClient.adapter.ts` turns into TanStack's and
   back. `local/seam-type-vendor-free` refuses a package outside the registry's `core` category
   in any `apps/*/src/lib/**/*.type.ts`.
8. **One service layer.** Every domain lives in `src/services/<Domain>/`, whoever its consumers
   are, and owns its shapes: the DTO its source returns and the view model its adapter makes, in
   its `<domain>.type.ts`, so no service imports a screen. A read derived from a domain is a
   second service of that domain with its own adapter. `verify:pairing` fails a folder named
   `services` anywhere under `src/screens/`, with no allowlist.

## Where the template differs from the first project

| Point | First project | Template | Why |
| --- | --- | --- | --- |
| Runner's home | its Supabase package | `packages/core/src/errors/` | Supabase is an optional capability here; the runner is vendor-free |
| Error descriptor | `{ code, messageKey, type? }` | `{ code, messageKey }` | the template's `AppError` has no `type` |
| A query that rejects | passes through raw | the `AppError` `buildServiceError` makes | a service throws only an `AppError` |
| A port that rejects | none | `runCall({ call })` | the auth gateway resolves or rejects |
| Mutation adapter | none | `useAppMutation({ adapter })` | `local/adapter-only-in-wrapper` then holds for mutations too |
| Query client type | TanStack's | opaque `AppQueryClientType` | a fresh template starts `local/seam-type-vendor-free` at `error` |
| Placement | a domain one screen uses sits under that screen | every domain in `src/services/<Domain>/` | the target structure keeps one service layer, and a screen holds components, hooks and models only |

## Consequences

- A new domain is three small files and one hook line: the source answers, the service names its
  error, the adapter maps, and the hook hands all three to the wrapper. A failure always reaches
  the user as the catalog message its descriptor names.
- Swapping TanStack Query rewrites `src/lib/query/` and nothing else; no caller imports its types.
- A domain has one home, `src/services/<Domain>/`, so finding a service never depends on who
  uses it, and the gate says when one is written under a screen.
- The cost is one runner call per service and the domain's types moved out of the screen's
  `models/`; the four lint rules and the gate make each layer's leak loud instead of silent.
- Not covered: whether a descriptor names the right error, an adapter reached through another
  name or path, an id named other than `id`, `Id` or `_id`, a `*.service.ts` outside any
  `services` folder, a service that imports a screen's files, and a vendor type a seam's hook
  hands out through an inferred return, which review reads.
