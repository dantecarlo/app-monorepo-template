# Delta: apps/web

> **Change:** `2026-12-03-data-access-layered-queries`

## ADDED Requirements

### Requirement: WEB-95 — A query whose input is unknown does not run

The web app SHALL hold a query passed to `useAppQuery` as `query: undefined`: its source is not
called, the result holds no data and is not loading, and its `refetch` runs nothing; once the
query is a function, it SHALL run with the input the function closes over. No source file of the
app SHALL fall back to an empty string for an identifier named `*Id`, `*_id` or `id` through
`?? ''` or `|| ''`, so a query never runs with an invented id.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a query passed as undefined

- **GIVEN** a query passed as `undefined`
- **WHEN** it mounts and every pending timer runs
- **THEN** no source is called, and the result holds no data and is not loading
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "never runs a query passed as undefined"

#### Scenario: the input arrives

- **GIVEN** a hook whose query is `undefined` until an id is known
- **WHEN** the id is set
- **THEN** the source is called once, with that id, and the result holds its data
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "runs the query once it is defined, with the input it closes over"

#### Scenario: a refetch before the input arrives

- **GIVEN** a query passed as `undefined`
- **WHEN** its `refetch` is called
- **THEN** it resolves and no source is called
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "refetch of a query passed as undefined runs nothing"

#### Scenario: an empty string in place of an id

- **GIVEN** a source file that writes `tenantId ?? ''`, `item.author_id || ''` or `id ?? ''`
- **WHEN** ESLint runs
- **THEN** `local/no-empty-id-fallback` reports each, and `name ?? ''` passes
- **Test:** `eslint-local-rules/data-access.cases.mjs` › "no-empty-id-fallback refuses an empty string in place of an id"

### Requirement: WEB-96 — A mutation refreshes the keys it names once it succeeds

The web app SHALL, when a mutation made through `useAppMutation` succeeds, invalidate every key
its `invalidates` lists, a key matching each cached query it is a prefix of, before the caller's
`onSuccess` runs; a mutation that fails SHALL invalidate none.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a mutation succeeds and then one fails

- **GIVEN** a cached items list, a cached query of another key, and a mutation that invalidates
  the items key
- **WHEN** it succeeds, and later a run of it fails
- **THEN** after the success the items list is stale and the other query is not, and the failure
  leaves both as they were
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "refreshes every key it invalidates once it succeeds, and none on failure"

### Requirement: WEB-97 — A service is one runner call and throws only an AppError

The web app SHALL build every `*.service.ts` read or write as a call of `runQuery` or `runCall`
of packages/core (CORE-31, CORE-32), or of another service, naming its error; no `*.service.ts`
SHALL hold a `throw`, a `try`, a `new AppError`, a `new Error`, an `Error()` call or an
`if (error)` branch. A failed items request SHALL reject with the `ITEMS_FETCH_FAILED`
`AppError` of message key `items.error.fetch`.

<!-- region i18n -->

Both catalogs SHALL hold the `items.error.fetch` message.

<!-- endregion i18n -->

**Evidence:** written at apply time, when the code exists.

#### Scenario: the items endpoint fails

- **GIVEN** the items endpoint answering 500
- **WHEN** `fetchItems` runs
- **THEN** it rejects with an `AppError` of code `ITEMS_FETCH_FAILED` and key `items.error.fetch`
- **Test:** `apps/web/src/services/Items/__tests__/items.service.test.ts` › "rejects with the items fetch AppError when the endpoint fails"

#### Scenario: the auth gateway throws before it returns

- **GIVEN** an auth gateway whose `signIn` throws a plain error before it returns a promise
- **WHEN** `signInWithPassword` runs
- **THEN** it rejects with an `AppError` of key `helper.error.generic` whose cause is that error
- **Test:** `apps/web/src/services/Auth/__tests__/auth.service.test.ts` › "rejects with an AppError when the gateway throws before it returns"

#### Scenario: an error a service builds itself

- **GIVEN** a `*.service.ts` of either app that throws, catches, builds an `AppError` or an
  `Error`, or branches on `error`
- **WHEN** ESLint runs
- **THEN** `local/service-calls-runner` reports each, and a one-line `runQuery` call passes
- **Test:** `eslint-local-rules/data-access.cases.mjs` › "service-calls-runner refuses an error a service builds itself"

### Requirement: WEB-98 — Every service domain sits in the one service layer

The web app SHALL keep every service domain in `apps/web/src/services/<Domain>/`, PascalCase,
with a barrel `index.ts`, every service paired with its adapter, and the DTO and view-model types
it maps in its own `*.type.ts`, so no service imports a screen; no folder under
`apps/web/src/screens/` SHALL be named `services`. In a hook or a view, an adapter name
(`adapt*`) imported from a services module SHALL appear only as the value of an `adapter`
property of a lib/query wrapper.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a services folder under a screen

- **GIVEN** a `services/` folder under `src/screens/<Screen>/`
- **WHEN** `verify:pairing` runs
- **THEN** it fails, naming the folder
- **Test:** `scripts/verify-pairing.test.mjs` › "fails a services folder under a screen"

#### Scenario: a paired domain

- **GIVEN** a domain under `src/services/` with its barrel, a service and its adapter
- **WHEN** `verify:pairing` runs
- **THEN** it passes
- **Test:** `scripts/verify-pairing.test.mjs` › "a domain with its barrel, service and adapter passes"

#### Scenario: a service with no adapter

- **GIVEN** a domain under `src/services/` with a service and no adapter
- **WHEN** `verify:pairing` runs
- **THEN** it fails, naming the service
- **Test:** `scripts/verify-pairing.test.mjs` › "a service with no adapter fails"

#### Scenario: an adapter called by hand

- **GIVEN** a hook that calls `adaptItems(dtos)` imported from a services module
- **WHEN** ESLint runs
- **THEN** `local/adapter-only-in-wrapper` reports it, and `adapter: adaptItems` passes
- **Test:** `eslint-local-rules/data-access.cases.mjs` › "adapter-only-in-wrapper refuses an adapter a hook calls by hand"

## MODIFIED Requirements

### Requirement: WEB-08 — The dashboard search re-queries the items

The web app SHALL re-run the items query with the typed search text and the item limit, 50 by
default, under the query key `ITEMS_QUERY_KEYS.list({ search, limit })` of the Items domain,
which holds both, so two limits never share a cache entry.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a search term is typed

- **GIVEN** the dashboard hook loaded with a limit of 10
- **WHEN** the search text changes to a term
- **THEN** the items service is called with that term and the limit
- **Test:** `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "forwards search and limit to the service when search changes"

#### Scenario: two limits

- **GIVEN** two dashboard hooks under one query client, with limits of 1 and 2
- **WHEN** both settle
- **THEN** each lists the items its own limit fetched, the items service is called once per limit, and the client holds one items list query per limit, keyed by `ITEMS_QUERY_KEYS.list({ search, limit })`
- **Test:** `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "keeps one cache entry per limit, each with its own items"

#### Scenario: the search box is labelled

- **GIVEN** the items list card
- **WHEN** it renders
- **THEN** it shows a search box named by the `items.dashboard.searchLabel` message
- **Test:** `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "renders the search bar"

#### Scenario: the sample source filters the items

- **GIVEN** the in-memory sample items source
- **WHEN** it is asked for a search term and a limit
- **THEN** it answers the items whose title, description or category contains the term, ignoring case, up to the limit
- **Test:** `apps/web/src/services/Items/__tests__/itemsSource.helper.test.ts` › "answers the items whose title, description or category holds the search, up to the limit"

### Requirement: WEB-24 — Every failed query and mutation is reported once with a scrubbed key

The web app SHALL report every failed query and mutation once, from the query cache and mutation
cache error handlers, to the observability port, passing the query key through
`sanitizeQueryKey` from packages/core with the values of `QueryKeySegmentEnum` as its structural
segments, so the trailing params object of a key (WEB-45) is always redacted, whatever it holds.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a query fails

- **GIVEN** a query whose key holds an identifier
- **WHEN** it fails
- **THEN** the capture sink is called once, from the query cache, with the identifier redacted
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "calls onCaptureError with sanitized queryKey on query failure"

#### Scenario: a query keyed by a search text

- **GIVEN** a query keyed by `ITEMS_QUERY_KEYS.list({ limit, search: 'alice' })`
- **WHEN** it fails
- **THEN** the capture sink receives the key `['items', 'list', '[redacted]']`
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "redacts the search text of an items list key on query failure"

#### Scenario: a typed value equal to a registered word

- **GIVEN** a query keyed by `ITEMS_QUERY_KEYS.list({ limit, search: 'list' })`
- **WHEN** it fails
- **THEN** the capture sink receives the key `['items', 'list', '[redacted]']`
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "redacts a list search that equals a registered segment on query failure"

#### Scenario: a mutation fails

- **GIVEN** a mutation
- **WHEN** it fails
- **THEN** the capture sink is called from the mutation cache
- **Test:** `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "calls onCaptureError with mutationCache source on mutation failure"

#### Scenario: the sink reaches the observability port

- **GIVEN** the capture sink built over an observability port
- **WHEN** it is called with an error and its context
- **THEN** the port's error capture receives both, once
- **Test:** `apps/web/src/lib/observability/__tests__/toCaptureError.helper.test.ts` › "forwards error and context to captureError"

### Requirement: WEB-45 — A query key keeps its dynamic values in a trailing params object

The web app SHALL build every query and mutation key with `toQueryKey` of
`apps/web/src/lib/query/queryKey.helper.ts`, from `QueryKeySegmentEnum` values followed, when the
key carries a dynamic value, by one trailing params object that holds every such value, so that
no string segment of a key is a value the user typed or the data supplied. A domain SHALL own its
keys in its `<domain>.constant.ts`, beside its service, and its `all` key SHALL be a prefix of
each of its keys.

**Evidence:** written at apply time, when the code exists.

#### Scenario: a key is built

- **GIVEN** segments and a params object, and segments alone
- **WHEN** `toQueryKey` builds each
- **THEN** the first is the segments followed by the params object, the second the segments alone, each element keeping its type
- **Test:** `apps/web/src/lib/query/__tests__/queryKey.helper.test.ts` › "builds the segments followed by one params object"
- **Test:** `apps/web/src/lib/query/__tests__/queryKey.helper.test.ts` › "a key with no params is its segments alone"
- **Test:** `apps/web/src/lib/query/__tests__/queryKey.helper.test.ts` › "keeps the type of each element"

#### Scenario: every key of a domain is walked

- **GIVEN** every key of `ITEMS_QUERY_KEYS` and `AUTH_MUTATION_KEYS`
- **WHEN** their string segments are read
- **THEN** each is a value of `QueryKeySegmentEnum`
- **Test:** `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "builds every items key from QueryKeySegmentEnum segments"
- **Test:** `apps/web/src/services/Auth/__tests__/auth.constant.test.ts` › "builds the sign-in mutation key from QueryKeySegmentEnum segments"

#### Scenario: the list search and limit and the detail id

- **GIVEN** a list search, a list limit and an item id
- **WHEN** the list and detail keys are built
- **THEN** they are `['items', 'list', { limit, search }]` and `['items', 'detail', { id }]`, and a list key with no search holds the empty search beside its limit
- **Test:** `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "puts the list search and limit and the detail id in a trailing params object"
- **Test:** `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "keeps the limit in the list key when no search is given"

#### Scenario: the items prefix is invalidated

- **GIVEN** a cached list query and a cached detail query of the items
- **WHEN** the query client invalidates `ITEMS_QUERY_KEYS.all`
- **THEN** both queries are invalidated
- **Test:** `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "invalidates every items query through the items all key"

### Requirement: WEB-63 — The query hooks take and return the app's own types

The web app SHALL give every query and mutation one API of its own in `apps/web/src/lib/query/`:
`useAppQuery` takes `IAppQueryParams`, a `key`, a `query` that is a function or `undefined`
(WEB-95), an optional `adapter` called as `adapter({ dto })` whose result the cache keeps and the
view reads, and the optional `staleTime`, `retry`, `networkMode` (`online`, `always` or
`offlineFirst`) and `keepPreviousData`, each forwarded to the query, and returns
`IAppQueryResult`, only `data`, `error`, `isError`, `isFetching` (a fetch in flight: the first
load, or a reload over the data shown), `isLoading`, `isSuccess` and `refetch`; `useAppMutation`
takes `IAppMutationParams`, a `key`, a `mutation` and the optional `invalidates` (WEB-96), `gcTime`,
an `adapter` called as `adapter({ dto })` whose result the cache keeps and the callbacks receive,
and `onMutate`, `onSuccess`, `onError` and `onSettled` callbacks, each called with one object
holding the `params` and the `result` or the `error`, and returns `IAppMutationResult`, only
`data`, `error`, `isError`, `isPending`, `isSuccess`, `mutate` and `reset`. The generics SHALL be
inferred from the arguments, an option left out SHALL keep the query client's default, each hook
SHALL return the same result object while none of its fields changed, and no type of TanStack
Query is part of either, nor of any public type of `apps/web/src/lib/query/` (SEAM-17).

**Evidence:** written at apply time, when the code exists.

#### Scenario: a query's result

- **GIVEN** a query that resolves
- **WHEN** `useAppQuery` settles
- **THEN** its result holds exactly the fields of `IAppQueryResult`, the data among them
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "returns only the fields of the app's own query result"

#### Scenario: an adapter maps the DTO

- **GIVEN** a query whose DTO is a list of rows, and an adapter to their count
- **WHEN** it settles
- **THEN** the view reads the count, and the adapter received `{ dto }`
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands the view what its adapter makes of the DTO"

#### Scenario: an adapter whose input is not the query's output

- **GIVEN** an adapter whose `dto` type differs from the query's result
- **WHEN** the call is type-checked
- **THEN** it does not compile
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "refuses at compile time an adapter whose input is not the query's output"

#### Scenario: a retried query

- **GIVEN** a query with `retry: 1`, on a client that retries none, whose source fails once
- **WHEN** it settles
- **THEN** it ran twice and holds the second run's data
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "retries a failed query as many times as retry says"

#### Scenario: the previous data while a new key loads

- **GIVEN** a query with `keepPreviousData` that loaded one key
- **WHEN** it moves to a key whose query has not resolved
- **THEN** it still holds the first key's data and is not loading
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the previous key's data while the next key loads, with keepPreviousData"

#### Scenario: the freshness and the network mode

- **GIVEN** a query with a `staleTime` of a minute and `networkMode: 'always'`
- **WHEN** it settles
- **THEN** the cached query holds both options and is still fresh
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands staleTime and networkMode to the query"

#### Scenario: an option left out

- **GIVEN** a query that passes none of the optional options, on the app's query client
- **WHEN** it settles
- **THEN** the cached query holds every default of that client
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the client's defaults for every option it leaves out"

#### Scenario: a stable query result

- **GIVEN** a settled query
- **WHEN** its component renders again with nothing changed
- **THEN** it reads the same result object
- **Test:** `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged"

#### Scenario: a mutation's result

- **GIVEN** a mutation that resolves
- **WHEN** `useAppMutation` settles
- **THEN** its result holds exactly the fields of `IAppMutationResult`, the data among them
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "returns only the fields of the app's own mutation result"

#### Scenario: the caller's callbacks

- **GIVEN** a mutation with an `onSuccess` and an `onError` callback, run once to success and
  once to failure
- **WHEN** each run settles
- **THEN** `onSuccess` receives one object with the result and the params, and `onError` one
  object with the error and the params
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller's callbacks one object with the outcome and the params"

#### Scenario: a mutation's adapter

- **GIVEN** a mutation whose service resolves to a DTO with a secret, and an adapter that keeps
  only the user id
- **WHEN** it succeeds
- **THEN** the result and the `onSuccess` callback hold only what the adapter made
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller what its adapter makes of the result"

#### Scenario: the library's argument lists

- **GIVEN** the callbacks `toMutationCallbacks` builds from callbacks that each take one object
- **WHEN** TanStack Query calls them with its own argument lists, and an `onMutate` was left out
- **THEN** each callback receives one object holding the error, the result and the params it was handed, and the built callbacks hold no `onMutate`
- **Test:** `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onError the error and the params TanStack Query passes as arguments"
- **Test:** `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onMutate the params TanStack Query passes as an argument"
- **Test:** `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "leaves onMutate out when none is given, so the client default stays"
- **Test:** `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSettled the result, the error and the params TanStack Query passes as arguments"
- **Test:** `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSuccess the result and the params TanStack Query passes as arguments"

#### Scenario: before the mutation and once it settles

- **GIVEN** a mutation with an `onMutate` and an `onSettled` callback, run once to success and
  once to failure
- **WHEN** each run settles
- **THEN** `onMutate` received the params before the mutation ran, and `onSettled` the result,
  the error and the params of each run
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the caller's onMutate with the params first, and onSettled with the outcome"

#### Scenario: the mutation key

- **GIVEN** a mutation with a `key`
- **WHEN** it runs
- **THEN** the mutation cache holds it under that key
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "caches the mutation under its key"

#### Scenario: the callbacks of one call

- **GIVEN** a mutation run with an `onSettled` for that call
- **WHEN** the call settles
- **THEN** that `onSettled` runs once
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the onSettled of one mutate call once that call settles"

#### Scenario: a reset

- **GIVEN** a mutation that succeeded
- **WHEN** `reset` is called
- **THEN** it holds no data and is neither a success nor an error
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "reset clears the outcome of the last run"

#### Scenario: a stable mutation result

- **GIVEN** a mutation
- **WHEN** its component renders again with nothing changed
- **THEN** it reads the same result object
- **Test:** `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged"

### Requirement: WEB-64 — The app provides its query client and tells a keyed mutation runs

The web app SHALL give a tree the query client `createQueryClient` builds through `AppQueryProvider`
of `apps/web/src/lib/query/`, as the opaque `AppQueryClientType` that only
`apps/web/src/lib/query/appQueryClient.adapter.ts` turns into TanStack's client and back, and
SHALL give every hook `useIsAppMutating`, true while a mutation whose key equals the one it is
handed runs, and false for a mutation under a longer key and once that mutation settled. A hook
SHALL refresh data after a write only through the `invalidates` of its mutation (WEB-96).

**Evidence:** written at apply time, when the code exists.

#### Scenario: the provider

- **GIVEN** `AppQueryProvider` handed a query client
- **WHEN** a hook inside it runs a query through `useAppQuery`
- **THEN** the query's data is cached in that client
- **Test:** `apps/web/src/lib/query/__tests__/AppQueryProvider.component.test.tsx` › "gives its tree the query client it is handed"

#### Scenario: the opaque client

- **GIVEN** a TanStack client wrapped as the app's client
- **WHEN** it is unwrapped
- **THEN** it is the same client
- **Test:** `apps/web/src/lib/query/__tests__/appQueryClient.adapter.test.ts` › "hands back the client it wrapped"

#### Scenario: a running keyed mutation

- **GIVEN** a mutation under the key `['items', 'detail']` whose mutation has not resolved
- **WHEN** `useIsAppMutating` reads that key and its prefix `['items']`, and then the mutation
  resolves
- **THEN** it is true for the exact key and false for the prefix while it runs, and false for
  the key once it settled
- **Test:** `apps/web/src/lib/query/__tests__/useIsAppMutating.hook.test.ts` › "is true while a mutation of exactly that key runs, and false once it settles"
