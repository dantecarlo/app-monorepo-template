import type {
  IToQueryKeyParams,
  QueryKeyOfType,
  QueryKeySegmentsType
} from '@/lib/query/queryKey.type'

/**
 * A query key: its structural segments, then one params object holding every
 * dynamic value, so an error report redacts the values whole and a key of the
 * same segments without params matches every longer key of its group.
 */
export const toQueryKey = <
  const TSegments extends QueryKeySegmentsType,
  TParams extends object | undefined = undefined
>({
  params,
  segments
}: IToQueryKeyParams<TSegments, TParams>): QueryKeyOfType<
  TSegments,
  TParams
> =>
  (params === undefined
    ? segments
    : [...segments, params]) as QueryKeyOfType<TSegments, TParams>
