import type { QueryClient } from '@tanstack/react-query'

import type { AppQueryClientType } from '@/lib/query/appQueryClient.type'

/** The library's client as the app's opaque one. */
export const toAppQueryClient = ({
  client
}: {
  client: QueryClient
}): AppQueryClientType => client as unknown as AppQueryClientType

/** The library's client under the app's opaque one: lib/query and tests only. */
export const fromAppQueryClient = ({
  client
}: {
  client: AppQueryClientType
}): QueryClient => client as unknown as QueryClient
