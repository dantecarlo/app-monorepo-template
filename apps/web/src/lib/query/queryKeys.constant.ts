/**
 * The registry of the words a query or mutation key is built from. A domain
 * owns its keys in its own `<domain>.constant.ts`, built with toQueryKey of
 * lib/query from these segments followed, when the key carries a dynamic
 * value (an id, a search text, a filter), by ONE trailing params object
 * holding every such value: ['items', 'detail', { id }]. A key holds every
 * value its query reads, so two queries that read different values never
 * share a cache entry. An error report keeps only these values
 * (STRUCTURAL_QUERY_KEY_SEGMENTS) and redacts every other segment, the
 * params object always, so a typed value never reaches a report, even one
 * that equals a registered word. A domain's `all` key stays the prefix of
 * each of its keys, so invalidating it reaches them all.
 */
export enum QueryKeySegmentEnum {
  AUTH = 'auth',
  DETAIL = 'detail',
  ITEMS = 'items',
  LIST = 'list',
  SIGN_IN = 'signIn'
}

export const STRUCTURAL_QUERY_KEY_SEGMENTS: ReadonlySet<string> = new Set(
  Object.values(QueryKeySegmentEnum)
)
