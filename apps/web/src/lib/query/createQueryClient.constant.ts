// How long a query result stays fresh before a refetch.
export const STALE_TIME_MS = 30_000

// The cache a captured query error comes from, as its context names it.
export const QUERY_ERROR_SOURCE = {
  MUTATION_CACHE: 'mutationCache',
  QUERY_CACHE: 'queryCache'
} as const
