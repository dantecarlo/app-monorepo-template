declare const APP_QUERY_CLIENT_BRAND: unique symbol

/**
 * The query cache of one React tree, as it leaves lib/query: opaque, so code
 * that holds one names no type of the query library and cannot reach it
 * through it. createQueryClient builds it, AppQueryProvider hands it to the
 * tree, and only appQueryClient.adapter.ts turns it into the library's
 * client and back.
 */
export type AppQueryClientType = {
  readonly [APP_QUERY_CLIENT_BRAND]: typeof APP_QUERY_CLIENT_BRAND
}
