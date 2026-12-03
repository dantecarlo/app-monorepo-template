# Verify report: 2026-12-02-screen-templates

> **Verified:** 2026-12-03 at `239ab700`

## Scenarios

Every test below ran green in `ATL_TEMPLATE_SELF=1 pnpm validate` (see Gate); each title was
found byte for byte in its file.

| Requirement | Scenario | Test | Result |
| ----------- | -------- | ---- | ------ |
| TMPL-01 | the templates of both apps | `scripts/docs-generate.test.mjs` › "the screen-templates tables match the contracts" | green |
| TMPL-01 | a prop the table does not know | `scripts/docs-generate.test.mjs` › "a stale generated table is named" | green |
| TMPL-02 | a screen that reaches ui directly | `eslint-local-rules/screen-templates.cases.mjs` › "a screen that imports a ui block is refused" | green |
| TMPL-02 | a screen on a template | `eslint-local-rules/screen-templates.cases.mjs` › "a screen that renders a template passes" | green |
| TMPL-02 | a screen exported through memo | `eslint-local-rules/screen-templates.cases.mjs` › "a screen exported through memo or a later export is judged" | green |
| TMPL-02 | hand layout inside a template | `eslint-local-rules/screen-templates.cases.mjs` › "a screen that renders its own element inside its template is refused" | green |
| TMPL-02 | a screen file with no component | `eslint-local-rules/screen-templates.cases.mjs` › "a screen file with no component is refused" | green |
| TMPL-02 | an app with no templates folder | `eslint-local-rules/screen-templates.cases.mjs` › "an app without templates is not judged" | green |
| TMPL-03 | a template that reads data | `eslint-local-rules/screen-templates.cases.mjs` › "a template that imports a data, copy or routing module is refused" | green |
| TMPL-03 | a template on ui blocks | `eslint-local-rules/screen-templates.cases.mjs` › "a template that composes ui blocks passes" | green |
| TMPL-03 | a preset on the base template | `eslint-local-rules/screen-templates.cases.mjs` › "a preset that builds on the base template through its barrel passes" | green |
| TMPL-03 | a template's hook and a host primitive | `eslint-local-rules/screen-templates.cases.mjs` › "a template's hooks and a host primitive are judged" | green |
| TMPL-05 | the capability pruned | `scripts/prune-boundary.screen-templates.test.mjs` › "no kept file imports a preset template once the capability is pruned" | green |
| TMPL-06 | loading and error flags | `eslint-local-rules/data-state.cases.mjs` › "a props interface with loading and error flags is refused" | green |
| TMPL-06 | a button's own loading | `eslint-local-rules/data-state.cases.mjs` › "a lone loading flag passes" | green |
| TMPL-06 | a dropped state | `eslint-local-rules/data-state.cases.mjs` › "a component that drops its data state is refused" | green |
| TMPL-06 | a rendered or handed state | `eslint-local-rules/data-state.cases.mjs` › "a component that renders or hands on its data state passes" | green |
| TMPL-06 | the apps' own code | `eslint-local-rules/data-state.cases.mjs` › "the apps hold every data state in one state" | green |
| TMPL-07 | hand text around a table | `scripts/docs-generate.test.mjs` › "writes only between the markers" | green |
| TMPL-07 | a pruned table | `scripts/docs-generate.test.mjs` › "a table whose markers are gone is skipped" | green |
| UIC-01 | a pending query | `packages/ui-contracts/src/__tests__/toDataState.helper.test.ts` › "maps a pending query to loading" | green |
| UIC-01 | a failed query | `packages/ui-contracts/src/__tests__/toDataState.helper.test.ts` › "maps a failed query to an error with its retry" | green |
| UIC-01 | an empty result | `packages/ui-contracts/src/__tests__/toDataState.helper.test.ts` › "maps an empty result to empty" | green |
| UIC-01 | a refetch with data | `packages/ui-contracts/src/__tests__/toDataState.helper.test.ts` › "maps a refetch with data to refreshing" | green |
| UIC-02 | a template that declares its own props | `scripts/docs-generate.test.mjs` › "a template whose type file does not take its contract is named" | green |
| WEB-90 | a status message per tone | `apps/web/src/components/ui/StatusMessage/__tests__/StatusMessage.component.test.tsx` › "renders the heading, the message and the action for each tone" | green |
| WEB-90 | the empty and error states keep their props | `apps/web/src/components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` › "renders through the status message and calls its retry" | green |
| WEB-90 | a bullet list | `apps/web/src/components/ui/BulletList/__tests__/BulletList.component.test.tsx` › "renders each item, in order, as an entry of one list" | green |
| WEB-90 | an elevated header | `apps/web/src/components/ui/ScreenHeader/__tests__/ScreenHeader.component.test.tsx` › "applies the elevated variant" | green |
| WEB-90 | a list keeps its header while its data is empty | `apps/web/src/components/ui/ScreenList/__tests__/ScreenList.component.test.tsx` › "keeps its header while its data state renders in place of the items" | green |
| WEB-91 | a screen with a header and content | `apps/web/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "renders the header and the content" | green |
| WEB-91 | a floating footer clears the content | `apps/web/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a floating footer leaves room under the content" | green |
| WEB-91 | a list part in error | `apps/web/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a list renders its data state under its header" | green |
| WEB-92 | an info screen from props | `apps/web/src/components/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "renders the hero and each kind of section" | green |
| WEB-92 | an info link | `apps/web/src/components/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "a link of a links section calls its handler" | green |
| WEB-92 | a wall with its action | `apps/web/src/components/templates/StatusTemplate/__tests__/StatusTemplate.component.test.tsx` › "a wall offers its primary action and no way back" | green |
| WEB-93 | the home route | `apps/web/src/app/__tests__/page.test.tsx` › "the home route renders one screen with the summary as its part" | green |
| WEB-93 | the app's screens | `eslint-local-rules/screen-templates.cases.mjs` › "the screens of the repository import only templates" | green |
| WEB-94 | the project's fallback for each state | `apps/web/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders the project's fallback for each data state" | green |
| WEB-94 | a block's own fallback | `apps/web/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders a block's own fallback in place of the project's" | green |
| WEB-94 | a child throws and is retried | `apps/web/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders the project's error state when a child throws, and its children again after a retry" | green |
| WEB-94 | refreshing data stays shown | `apps/web/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders its children while the data refreshes" | green |
| WEB-94 | a card in error keeps its frame | `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "keeps its title and search while its data state is an error" | green |
| WEB-01 | the dashboard parts render | `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "renders the dashboard header" | green |
| WEB-01 | the dashboard parts render | `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "renders the nav bar" | green |
| WEB-01 | the dashboard parts render | `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "renders the view all button" | green |
| WEB-01 | the served home page shows a glass surface | `e2e/glass.e2e.ts` › "glass-card computed style matches the locked recipe" | green |
| WEB-02 | the counts follow the item statuses | `apps/web/src/services/ItemsSummary/__tests__/itemsSummary.service.test.ts` › "returns summary counts that reflect the mocked item list" | green |
| WEB-02 | the loader forwards the summary | `apps/web/src/screens/ItemsDashboard/components/ItemsSummary/__tests__/loadItemsSummary.service.test.ts` › "returns the summary view model from the domain service" | green |
| WEB-02 | the card renders the counts | `apps/web/src/screens/ItemsDashboard/components/ItemsSummary/__tests__/ItemsSummary.component.test.tsx` › "renders each count of the summary it streams in" | green |
| WEB-04 | the list shows skeletons | `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "shows loading skeletons while fetching" | green |
| WEB-04 | the list shows skeletons | `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "is in loading state initially" | green |
| WEB-04 | the stats card shows the project's skeleton | `apps/web/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "shows the project's skeleton in place of its counts while loading" | green |
| WEB-07 | the items service rejects | `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "shows the error state and queues no toast when the items query fails" | green |
| WEB-07 | the list header shows no count | `apps/web/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the error state and no result count when the items failed to load" | green |
| WEB-07 | the dashboard's stats card shows no total | `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "shows no total on the stats card when the items query fails" | green |
| WEB-07 | the stats card shows its own line | `apps/web/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "shows no total and no active count when the items failed to load" | green |
| WEB-07 | Try again after a failure | `apps/web/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "loads the items again when Try again is pressed after a failure" | green |
| WEB-07 | the hook reports the failure | `apps/web/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "reports the failure and runs the query again on retry" | green |
| WEB-12 | empty fields are submitted | `apps/web/src/screens/Login/__tests__/Login.screen.test.tsx` › "surfaces validation errors when submitting empty fields" | green |
| WEB-12 | the form hook rejects an invalid submit | `apps/web/src/screens/Login/hooks/__tests__/useLoginForm.hook.test.ts` › "reports field error keys for an invalid submit" | green |
| WEB-12 | the sign-in form submits in place | `apps/web/src/components/templates/AuthTemplate/__tests__/useAuthTemplate.hook.test.ts` › "prevents the page reload and calls the submit" | green |
| WEB-59 | a server component translates | `apps/web/src/lib/i18n/__tests__/appTranslator.adapter.test.ts` › "gives a server component the translator of the request's locale" | green |
| WEB-59 | an unsupported request locale | `apps/web/src/lib/i18n/__tests__/appTranslator.adapter.test.ts` › "reduces the request's locale to a supported language" | green |
| WEB-59 | the request's catalog | `apps/web/src/lib/i18n/__tests__/appTranslator.adapter.test.ts` › "hands the request's catalog over" | green |
| WEB-63 | a query's result | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "returns only the fields of the app's own query result" | green |
| WEB-63 | a held query | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "never runs the queryFn while enabled is false" | green |
| WEB-63 | a retried query | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "retries a failed queryFn as many times as retry says" | green |
| WEB-63 | the previous data while a new key loads | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the previous key's data while the next key loads, with keepPreviousData" | green |
| WEB-63 | the freshness and the network mode | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands staleTime and networkMode to the query" | green |
| WEB-63 | an option left out | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the client's defaults for every option it leaves out" | green |
| WEB-63 | a stable query result | `apps/web/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged" | green |
| WEB-63 | a mutation's result | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "returns only the fields of the app's own mutation result" | green |
| WEB-63 | the caller's callbacks | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller's callbacks one object with the outcome and the variables" | green |
| WEB-63 | the library's argument lists | `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onError the error and the variables TanStack Query passes as arguments" | green |
| WEB-63 | the library's argument lists | `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onMutate the variables TanStack Query passes as an argument" | green |
| WEB-63 | the library's argument lists | `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "leaves onMutate out when none is given, so the client default stays" | green |
| WEB-63 | the library's argument lists | `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSettled the data, the error and the variables TanStack Query passes as arguments" | green |
| WEB-63 | the library's argument lists | `apps/web/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSuccess the data and the variables TanStack Query passes as arguments" | green |
| WEB-63 | before the mutation and once it settles | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the caller's onMutate with the variables first, and onSettled with the outcome" | green |
| WEB-63 | the mutation key | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "caches the mutation under its mutationKey" | green |
| WEB-63 | the callbacks of one call | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the onSettled of one mutate call once that call settles" | green |
| WEB-63 | a reset | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "reset clears the outcome of the last run" | green |
| WEB-63 | a stable mutation result | `apps/web/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged" | green |
| MOBILE-85 | a status message per tone | `apps/mobile/src/components/ui/StatusMessage/__tests__/StatusMessage.component.test.tsx` › "renders the heading, the message and the action for each tone" | green |
| MOBILE-85 | the empty and error states keep their props | `apps/mobile/src/components/ui/ErrorState/__tests__/ErrorState.component.test.tsx` › "renders through the status message and calls its retry" | green |
| MOBILE-85 | a bullet list | `apps/mobile/src/components/ui/BulletList/__tests__/BulletList.component.test.tsx` › "renders each item, in order, behind an accent dot" | green |
| MOBILE-85 | an elevated header | `apps/mobile/src/components/ui/ScreenHeader/__tests__/ScreenHeader.component.test.tsx` › "applies the elevated variant" | green |
| MOBILE-85 | a list keeps its header while its data is empty | `apps/mobile/src/components/ui/ScreenList/__tests__/ScreenList.component.test.tsx` › "keeps its header while its data state renders in place of the items" | green |
| MOBILE-85 | a pull refreshes the content | `apps/mobile/src/components/ui/ScreenScroll/__tests__/ScreenScroll.component.test.tsx` › "calls its refresh when the content is pulled" | green |
| MOBILE-86 | a screen with a header and content | `apps/mobile/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "renders the header and the content" | green |
| MOBILE-86 | a floating footer clears the content | `apps/mobile/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a floating footer leaves room under the content" | green |
| MOBILE-86 | a list part in error | `apps/mobile/src/components/templates/ScreenTemplate/__tests__/ScreenTemplate.component.test.tsx` › "a list renders its data state under its header" | green |
| MOBILE-87 | an info screen from props | `apps/mobile/src/components/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "renders the hero and each kind of section" | green |
| MOBILE-87 | an info link | `apps/mobile/src/components/templates/InfoTemplate/__tests__/InfoTemplate.component.test.tsx` › "a link of a links section calls its handler" | green |
| MOBILE-87 | a wall with its action | `apps/mobile/src/components/templates/StatusTemplate/__tests__/StatusTemplate.component.test.tsx` › "a wall offers its primary action and no way back" | green |
| MOBILE-88 | the index route | `apps/mobile/src/app/__tests__/index.route.test.tsx` › "the index route renders one screen" | green |
| MOBILE-88 | the app's screens | `eslint-local-rules/screen-templates.cases.mjs` › "the screens of the repository import only templates" | green |
| MOBILE-89 | the project's fallback for each state | `apps/mobile/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders the project's fallback for each data state" | green |
| MOBILE-89 | a block's own fallback | `apps/mobile/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders a block's own fallback in place of the project's" | green |
| MOBILE-89 | a child throws and is retried | `apps/mobile/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders the project's error state when a child throws, and its children again after a retry" | green |
| MOBILE-89 | refreshing data stays shown | `apps/mobile/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders its children while the data refreshes" | green |
| MOBILE-89 | a card in error keeps its frame | `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "keeps its title and search while its data state is an error" | green |
| MOBILE-15 | the sample list has loaded | `apps/mobile/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "shows the total and the active count once the items have loaded" | green |
| MOBILE-15 | the items are loading | `apps/mobile/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "shows the project's skeleton in place of its counts while loading" | green |
| MOBILE-16 | the first load | `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the activity indicator and an ellipsis while loading" | green |
| MOBILE-17 | no item matches | `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the project's empty state when no item matches" | green |
| MOBILE-18 | items have loaded | `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "renders one item card per item, in order, under the count caption" | green |
| MOBILE-18 | the count caption | `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the result count once" | green |
| MOBILE-20 | a failing query | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "adds no toast when the query fails, however many components observe it" | green |
| MOBILE-20 | the dashboard fails to load | `apps/mobile/src/screens/ItemsDashboard/hooks/__tests__/useItems.hook.test.ts` › "reports the failure and runs the query again on retry" | green |
| MOBILE-20 | the list shows the failure | `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the error state with a retry when the items failed to load" | green |
| MOBILE-20 | the caption shows no count | `apps/mobile/src/screens/ItemsDashboard/components/ItemsListCard/__tests__/ItemsListCard.component.test.tsx` › "shows the error state and no result count when the items failed to load" | green |
| MOBILE-20 | the dashboard's stats card shows no total | `apps/mobile/src/screens/ItemsDashboard/__tests__/ItemsDashboard.screen.test.tsx` › "shows no total on the stats card when the items failed to load" | green |
| MOBILE-20 | the stats card shows its own line | `apps/mobile/src/screens/ItemsDashboard/components/StatsCard/__tests__/StatsCard.component.test.tsx` › "shows no total and no active count when the items failed to load" | green |
| MOBILE-46 | a busy button | `apps/mobile/src/components/ui/Button/__tests__/Button.component.test.tsx` › "labels its busy indicator in the active language" | green |
| MOBILE-46 | a skeleton | `apps/mobile/src/components/ui/LoadingSkeleton/__tests__/LoadingSkeleton.component.test.tsx` › "labels the skeleton in the active language" | green |
| MOBILE-61 | a query's result | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "returns only the fields of the app's own query result" | green |
| MOBILE-61 | a held query | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "never runs the queryFn while enabled is false" | green |
| MOBILE-61 | a retried query | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "retries a failed queryFn as many times as retry says" | green |
| MOBILE-61 | the previous data while a new key loads | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the previous key's data while the next key loads, with keepPreviousData" | green |
| MOBILE-61 | the freshness and the network mode | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "hands staleTime and networkMode to the query" | green |
| MOBILE-61 | an option left out | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the client's defaults for every option it leaves out" | green |
| MOBILE-61 | a stable query result | `apps/mobile/src/lib/query/__tests__/useAppQuery.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged" | green |
| MOBILE-61 | a mutation's result | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "returns only the fields of the app's own mutation result" | green |
| MOBILE-61 | the caller's callbacks | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "hands the caller's callbacks one object with the outcome and the variables" | green |
| MOBILE-61 | the library's argument lists | `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onError the error and the variables TanStack Query passes as arguments" | green |
| MOBILE-61 | the library's argument lists | `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onMutate the variables TanStack Query passes as an argument" | green |
| MOBILE-61 | the library's argument lists | `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "leaves onMutate out when none is given, so the client default stays" | green |
| MOBILE-61 | the library's argument lists | `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSettled the data, the error and the variables TanStack Query passes as arguments" | green |
| MOBILE-61 | the library's argument lists | `apps/mobile/src/lib/query/__tests__/mutationCallbacks.adapter.test.ts` › "hands onSuccess the data and the variables TanStack Query passes as arguments" | green |
| MOBILE-61 | before the mutation and once it settles | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the caller's onMutate with the variables first, and onSettled with the outcome" | green |
| MOBILE-61 | the mutation key | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "caches the mutation under its mutationKey" | green |
| MOBILE-61 | the callbacks of one call | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "runs the onSettled of one mutate call once that call settles" | green |
| MOBILE-61 | a reset | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "reset clears the outcome of the last run" | green |
| MOBILE-61 | a stable mutation result | `apps/mobile/src/lib/query/__tests__/useAppMutation.hook.test.ts` › "keeps the same result object across a rerender while its fields are unchanged" | green |
| MOBILE-77 | a role | `apps/mobile/src/components/ui/Text/__tests__/Text.component.test.tsx` › "hands its accessibility role to the native text" | green |
| MOBILE-77 | classes | `apps/mobile/src/components/ui/Text/__tests__/Text.component.test.tsx` › "hands the classes a block sets to the native text" | green |
| MOBILE-77 | a block marks its title as a header | `apps/mobile/src/components/ui/ScreenHeader/__tests__/ScreenHeader.component.test.tsx` › "marks its title as a header" | green |
| MOBILE-77 | a block marks its title as a header | `apps/mobile/src/components/ui/AuthCard/__tests__/AuthCard.component.test.tsx` › "marks its title as a header" | green |
| MOBILE-78 | the blocks keep the text they show | `apps/mobile/src/test/__tests__/i18n.helper.test.tsx` › "every sample shows the messages it showed at the base, in both languages" | green |
| MOBILE-78 | a block's text keeps its behaviour | `apps/mobile/src/components/ui/Toast/__tests__/Toast.component.test.tsx` › "removes a toast when its dismiss control is pressed" | green |
| MOBILE-78 | a block's text keeps its behaviour | `apps/mobile/src/components/ui/Button/__tests__/Button.component.test.tsx` › "labels its busy indicator in the active language" | green |
| MOBILE-78 | a block's text keeps its behaviour | `apps/mobile/src/components/ui/AsyncBoundary/__tests__/AsyncBoundary.component.test.tsx` › "renders the project's error state when a child throws, and its children again after a retry" | green |

## Gate

- `ATL_TEMPLATE_SELF=1 pnpm validate`: exit 0, 2026-12-03: 73 steps of the standard profile in 388 s; the web suite 161 files and 589
  tests, the mobile suite 109 files and 357 tests, `@app/ui-contracts` 5 tests. An earlier run
  failed once on the timing test of `scripts/agent-harness/no-force/bash.test.mjs` (3.6 s against
  its 3 s bound, under the gate's parallel load) and passed alone twice and in every later run.

## Not verified

- TMPL-04 (a new screen): a skill's reading has no runner; `verify:router-coverage` and review
  hold the skill's text.
- WEB-01 (the summary streams behind its boundary): no test holds the summary's promise pending
  while the route renders.
- MOBILE-78: its two scenarios are held by the lint rule, not by a test of the app. The
  rendered-output record of `openspec/changes/archive/2026-11-18-primitive-wrapper-rule/` stands:
  this change moved no existing text onto the `Text` block, and its new blocks were born on it.
- WEB-93 and MOBILE-88: that a route renders one screen holds by the route files as they are; the
  rule `local/screen-imports-templates` judges the screens, and no rule reads the route files.
- WEB-59 (unchanged in substance): no server component calls `getAppTranslator()` yet; the
  `next-intl` seam keeps any other path out.
- No browser or device run in this verify: the templates, the ui blocks and the data states are
  proven by their tests and the lint rules; `smoke:web` and `smoke:mobile` run in CI.

## Sync at archive

The change moved code other living specs cite, so `report:spec-drift` listed
harness/dependency-seams, packages/i18n and packages/tokens, and the evidence of untouched
requirements of apps/web and apps/mobile pointed at rewritten lines. Each was synced from the code
(the `sync` mode of the sdd skill):

- 103 citations outside the rewritten lines moved with their code, in nine specs.
- WEB-11 names the auth template in place of the retired auth shell; MOBILE-74 names `ui/Screen`
  as the block that reads the safe area; SEAM-09 adds the casing of `src/components/templates/`
  and the screen-template rules to what every app inherits by pattern. No behaviour changed.
- MOBILE-74 cited registry lines that already pointed at other packages on main; it now cites the
  splash, font and safe-area entries.
- The evidence of WEB-05, WEB-06, WEB-13, WEB-26, WEB-28, WEB-38, WEB-39, WEB-41, MOBILE-30,
  MOBILE-31, MOBILE-33 and MOBILE-45 was re-read and re-cited on the code that now holds it.
- WEB-93 and MOBILE-88 cite the index and login routes only: the preset routes leave with the
  capability, which `scripts/prune-boundary.screen-templates.test.mjs` proves.
