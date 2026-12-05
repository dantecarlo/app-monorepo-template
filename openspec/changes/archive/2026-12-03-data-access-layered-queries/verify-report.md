# Verify report: 2026-12-03-data-access-layered-queries

> **Verified:** 2026-12-04 at `2d4fa6b0`

## Scenarios

Every test below ran green in `ATL_TEMPLATE_SELF=1 pnpm validate` (see Gate); each title was
found byte for byte in its file.

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| MOBILE-90 | a query passed as undefined | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "never runs a query passed as undefined" | green |
| MOBILE-90 | the input arrives | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "runs the query once it is defined, with the input it closes over" | green |
| MOBILE-90 | a refetch before the input arrives | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "refetch of a query passed as undefined runs nothing" | green |
| MOBILE-90 | an empty string in place of an id | `eslint-local-rules/data-access.cases.mjs` › "no-empty-id-fallback refuses an empty string in place of an id" | green |
| MOBILE-91 | a mutation succeeds and then one fails | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "refreshes every key it invalidates once it succeeds, and none on failure" | green |
| MOBILE-92 | the items source answers an error | `apps/mobile/src/services/Items/__tests__/items.service.test.ts` › "rejects with the items fetch AppError when the source answers an error" | green |
| MOBILE-92 | an error a service builds itself | `eslint-local-rules/data-access.cases.mjs` › "service-calls-runner refuses an error a service builds itself" | green |
| MOBILE-93 | a services folder under a screen | `scripts/verify-pairing.test.mjs` › "fails a services folder under a screen" | green |
| MOBILE-93 | a paired domain | `scripts/verify-pairing.test.mjs` › "a domain with its barrel, service and adapter passes" | green |
| MOBILE-93 | a service with no adapter | `scripts/verify-pairing.test.mjs` › "a service with no adapter fails" | green |
| MOBILE-93 | an adapter called by hand | `eslint-local-rules/data-access.cases.mjs` › "adapter-only-in-wrapper refuses an adapter a hook calls by hand" | green |
| MOBILE-09 | the user types a search term | `apps/mobile/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "forwards search and limit to the service when search changes" | green |
| MOBILE-09 | two limits | `apps/mobile/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "keeps one cache entry per limit, each with its own items" | green |
| MOBILE-25 | a query fails | `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "calls onCaptureError with sanitized queryKey on query failure" | green |
| MOBILE-25 | a query keyed by a search text | `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "redacts the search text of an items list key on query failure" | green |
| MOBILE-25 | a typed value equal to a registered word | `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "redacts a list search that equals a registered segment on query failure" | green |
| MOBILE-25 | a mutation fails | `apps/mobile/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "calls onCaptureError with mutationCache source on mutation failure" | green |
| MOBILE-25 | the sink reaches the observability port | `apps/mobile/src/lib/observability/__tests__/toCaptureError.helper.test.ts` › "forwards error and context to captureError" | green |
| MOBILE-43 | a key is built | `apps/mobile/src/lib/query/__tests__/queryKey.helper.test.ts` › "builds the segments followed by one params object" | green |
| MOBILE-43 | a key is built | `apps/mobile/src/lib/query/__tests__/queryKey.helper.test.ts` › "a key with no params is its segments alone" | green |
| MOBILE-43 | a key is built | `apps/mobile/src/lib/query/__tests__/queryKey.helper.test.ts` › "keeps the type of each element" | green |
| MOBILE-43 | every key of a domain is walked | `apps/mobile/src/services/Items/__tests__/items.constant.test.ts` › "builds every items key from QueryKeySegmentEnum segments" | green |
| MOBILE-43 | the list search and limit and the detail id | `apps/mobile/src/services/Items/__tests__/items.constant.test.ts` › "puts the list search and limit and the detail id in a trailing params object" | green |
| MOBILE-43 | the list search and limit and the detail id | `apps/mobile/src/services/Items/__tests__/items.constant.test.ts` › "keeps the limit in the list key when no search is given" | green |
| MOBILE-43 | the items prefix is invalidated | `apps/mobile/src/services/Items/__tests__/items.constant.test.ts` › "invalidates every items query through the items all key" | green |
| MOBILE-61 | a query's result | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "returns only the fields of the app's own query result" | green |
| MOBILE-61 | an adapter maps the DTO | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands the view what its adapter makes of the DTO" | green |
| MOBILE-61 | an adapter whose input is not the query's output | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "refuses at compile time an adapter whose input is not the query's output" | green |
| MOBILE-61 | a retried query | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "retries a failed query as many times as retry says" | green |
| MOBILE-61 | the previous data while a new key loads | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the previous key's data while the next key loads, with keepPreviousData" | green |
| MOBILE-61 | the freshness and the network mode | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands staleTime and networkMode to the query" | green |
| MOBILE-61 | an option left out | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the client's defaults for every option it leaves out" | green |
| MOBILE-61 | a stable query result | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged" | green |
| MOBILE-61 | a mutation's result | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "returns only the fields of the app's own mutation result" | green |
| MOBILE-61 | the caller's callbacks | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller's callbacks one object with the outcome and the params" | green |
| MOBILE-61 | a mutation's adapter | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller what its adapter makes of the result" | green |
| MOBILE-61 | the library's argument lists | `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onError the error and the params TanStack Query passes as arguments" | green |
| MOBILE-61 | the library's argument lists | `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onMutate the params TanStack Query passes as an argument" | green |
| MOBILE-61 | the library's argument lists | `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "leaves onMutate out when none is given, so the client default stays" | green |
| MOBILE-61 | the library's argument lists | `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSettled the result, the error and the params TanStack Query passes as arguments" | green |
| MOBILE-61 | the library's argument lists | `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSuccess the result and the params TanStack Query passes as arguments" | green |
| MOBILE-61 | before the mutation and once it settles | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the caller's onMutate with the params first, and onSettled with the outcome" | green |
| MOBILE-61 | the mutation key | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "caches the mutation under its key" | green |
| MOBILE-61 | the callbacks of one call | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the onSettled of one mutate call once that call settles" | green |
| MOBILE-61 | a reset | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "reset clears the outcome of the last run" | green |
| MOBILE-61 | a stable mutation result | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged" | green |
| MOBILE-62 | the provider | `apps/mobile/src/lib/query/__tests__/AppQueryProvider.component.test.tsx` › "gives its tree the query client it is handed" | green |
| MOBILE-62 | the opaque client | `apps/mobile/src/lib/query/__tests__/appQueryClient.adapter.test.ts` › "hands back the client it wrapped" | green |
| MOBILE-62 | a running keyed mutation | `apps/mobile/src/lib/query/__tests__/useIsAppMutating.hook.test.ts` › "is true while a mutation of exactly that key runs, and false once it settles" | green |
| WEB-95 | a query passed as undefined | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "never runs a query passed as undefined" | green |
| WEB-95 | the input arrives | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "runs the query once it is defined, with the input it closes over" | green |
| WEB-95 | a refetch before the input arrives | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "refetch of a query passed as undefined runs nothing" | green |
| WEB-95 | an empty string in place of an id | `eslint-local-rules/data-access.cases.mjs` › "no-empty-id-fallback refuses an empty string in place of an id" | green |
| WEB-96 | a mutation succeeds and then one fails | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "refreshes every key it invalidates once it succeeds, and none on failure" | green |
| WEB-97 | the items endpoint fails | `apps/web/src/services/Items/__tests__/items.service.test.ts` › "rejects with the items fetch AppError when the endpoint fails" | green |
| WEB-97 | the auth gateway throws before it returns | `apps/web/src/services/Auth/__tests__/auth.service.test.ts` › "rejects with an AppError when the gateway throws before it returns" | green |
| WEB-97 | an error a service builds itself | `eslint-local-rules/data-access.cases.mjs` › "service-calls-runner refuses an error a service builds itself" | green |
| WEB-98 | a services folder under a screen | `scripts/verify-pairing.test.mjs` › "fails a services folder under a screen" | green |
| WEB-98 | a paired domain | `scripts/verify-pairing.test.mjs` › "a domain with its barrel, service and adapter passes" | green |
| WEB-98 | a service with no adapter | `scripts/verify-pairing.test.mjs` › "a service with no adapter fails" | green |
| WEB-98 | an adapter called by hand | `eslint-local-rules/data-access.cases.mjs` › "adapter-only-in-wrapper refuses an adapter a hook calls by hand" | green |
| WEB-08 | a search term is typed | `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "forwards search and limit to the service when search changes" | green |
| WEB-08 | two limits | `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "keeps one cache entry per limit, each with its own items" | green |
| WEB-08 | the search box is labelled | `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "renders the search bar" | green |
| WEB-08 | the sample source filters the items | `apps/web/src/services/Items/__tests__/itemsSource.helper.test.ts` › "answers the items whose title, description or category holds the search, up to the limit" | green |
| WEB-24 | a query fails | `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "calls onCaptureError with sanitized queryKey on query failure" | green |
| WEB-24 | a query keyed by a search text | `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "redacts the search text of an items list key on query failure" | green |
| WEB-24 | a typed value equal to a registered word | `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "redacts a list search that equals a registered segment on query failure" | green |
| WEB-24 | a mutation fails | `apps/web/src/lib/query/__tests__/createQueryClient.helper.test.ts` › "calls onCaptureError with mutationCache source on mutation failure" | green |
| WEB-24 | the sink reaches the observability port | `apps/web/src/lib/observability/__tests__/toCaptureError.helper.test.ts` › "forwards error and context to captureError" | green |
| WEB-45 | a key is built | `apps/web/src/lib/query/__tests__/queryKey.helper.test.ts` › "builds the segments followed by one params object" | green |
| WEB-45 | a key is built | `apps/web/src/lib/query/__tests__/queryKey.helper.test.ts` › "a key with no params is its segments alone" | green |
| WEB-45 | a key is built | `apps/web/src/lib/query/__tests__/queryKey.helper.test.ts` › "keeps the type of each element" | green |
| WEB-45 | every key of a domain is walked | `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "builds every items key from QueryKeySegmentEnum segments" | green |
| WEB-45 | every key of a domain is walked | `apps/web/src/services/Auth/__tests__/auth.constant.test.ts` › "builds the sign-in mutation key from QueryKeySegmentEnum segments" | green |
| WEB-45 | the list search and limit and the detail id | `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "puts the list search and limit and the detail id in a trailing params object" | green |
| WEB-45 | the list search and limit and the detail id | `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "keeps the limit in the list key when no search is given" | green |
| WEB-45 | the items prefix is invalidated | `apps/web/src/services/Items/__tests__/items.constant.test.ts` › "invalidates every items query through the items all key" | green |
| WEB-63 | a query's result | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "returns only the fields of the app's own query result" | green |
| WEB-63 | an adapter maps the DTO | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands the view what its adapter makes of the DTO" | green |
| WEB-63 | an adapter whose input is not the query's output | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "refuses at compile time an adapter whose input is not the query's output" | green |
| WEB-63 | a retried query | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "retries a failed query as many times as retry says" | green |
| WEB-63 | the previous data while a new key loads | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the previous key's data while the next key loads, with keepPreviousData" | green |
| WEB-63 | the freshness and the network mode | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands staleTime and networkMode to the query" | green |
| WEB-63 | an option left out | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the client's defaults for every option it leaves out" | green |
| WEB-63 | a stable query result | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged" | green |
| WEB-63 | a mutation's result | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "returns only the fields of the app's own mutation result" | green |
| WEB-63 | the caller's callbacks | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller's callbacks one object with the outcome and the params" | green |
| WEB-63 | a mutation's adapter | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller what its adapter makes of the result" | green |
| WEB-63 | the library's argument lists | `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onError the error and the params TanStack Query passes as arguments" | green |
| WEB-63 | the library's argument lists | `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onMutate the params TanStack Query passes as an argument" | green |
| WEB-63 | the library's argument lists | `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "leaves onMutate out when none is given, so the client default stays" | green |
| WEB-63 | the library's argument lists | `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSettled the result, the error and the params TanStack Query passes as arguments" | green |
| WEB-63 | the library's argument lists | `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSuccess the result and the params TanStack Query passes as arguments" | green |
| WEB-63 | before the mutation and once it settles | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the caller's onMutate with the params first, and onSettled with the outcome" | green |
| WEB-63 | the mutation key | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "caches the mutation under its key" | green |
| WEB-63 | the callbacks of one call | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the onSettled of one mutate call once that call settles" | green |
| WEB-63 | a reset | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "reset clears the outcome of the last run" | green |
| WEB-63 | a stable mutation result | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged" | green |
| WEB-64 | the provider | `apps/web/src/lib/query/__tests__/AppQueryProvider.component.test.tsx` › "gives its tree the query client it is handed" | green |
| WEB-64 | the opaque client | `apps/web/src/lib/query/__tests__/appQueryClient.adapter.test.ts` › "hands back the client it wrapped" | green |
| WEB-64 | a running keyed mutation | `apps/web/src/lib/query/__tests__/useIsAppMutating.hook.test.ts` › "is true while a mutation of exactly that key runs, and false once it settles" | green |
| SEAM-17 | a vendor type in a seam's public type | `eslint-local-rules/data-access.cases.mjs` › "seam-type-vendor-free refuses a vendor import in a seam's public type" | green |
| CORE-31 | an answer with no error | `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "returns the data of an answer with no error" | green |
| CORE-31 | an answer with no error and no rows | `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "returns null data from an answer with no error and no rows" | green |
| CORE-31 | an answer with an error and a descriptor | `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws the descriptor's AppError with the answer's error as cause" | green |
| CORE-31 | an answer with an error and a classifier | `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws the AppError a classifier picks for the answer's error" | green |
| CORE-31 | a query that rejects | `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws what buildServiceError makes of a query that rejects" | green |
| CORE-31 | a query that throws before it answers | `packages/core/src/errors/__tests__/runQuery.helper.test.ts` › "throws what buildServiceError makes of a query that throws before it answers" | green |
| CORE-32 | a call that resolves | `packages/core/src/errors/__tests__/runCall.helper.test.ts` › "resolves to what the call resolves to" | green |
| CORE-32 | a call that rejects | `packages/core/src/errors/__tests__/runCall.helper.test.ts` › "throws what buildServiceError makes of a call that rejects" | green |
| CORE-32 | a call that throws before it returns | `packages/core/src/errors/__tests__/runCall.helper.test.ts` › "throws what buildServiceError makes of a call that throws before it returns" | green |

## Gate

- `ATL_TEMPLATE_SELF=1 pnpm validate`: exit 0, PASS — 82 steps of `.agents/contracts/gates.json`,
  profile standard, in 522.3 s, on `23544548` with this amendment staged; the suites of
  `@app/web` (630 tests), `@app/mobile` (375) and `@app/core` (140) green. The first run, before
  the review's amendment, passed the same 82 steps in 553.3 s at `4e86b47b`.

## Not verified

- Every scenario names a test; none is marked Not covered.
- Whether a service imports only lib and helpers, a `*.service.ts` outside any `services` folder
  (`apps/web/src/screens/ItemsDashboard/components/ItemsSummary/loadItemsSummary.service.ts`),
  and lib/query importing the toast store: the target layer imports, which the structure change
  holds with its own rule, read by review until then.
