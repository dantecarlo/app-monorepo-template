import type { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'

/** The structural segments of a key, at least one, each a registered word. */
export type QueryKeySegmentsType = readonly [
  QueryKeySegmentEnum,
  ...QueryKeySegmentEnum[]
]

export interface IToQueryKeyParams<
  TSegments extends QueryKeySegmentsType,
  TParams extends object | undefined
> {
  /** Every dynamic value of the key: an id, a search text, a filter. */
  params?: TParams
  segments: TSegments
}

/** The key toQueryKey builds: the segments, then the params object when given. */
export type QueryKeyOfType<
  TSegments extends QueryKeySegmentsType,
  TParams extends object | undefined
> = TParams extends object ? readonly [...TSegments, TParams] : TSegments

/**
 * A query or mutation key: QueryKeySegmentEnum segments followed, when the
 * key carries a dynamic value, by one trailing params object.
 */
export type AppQueryKeyType = readonly (QueryKeySegmentEnum | object)[]
