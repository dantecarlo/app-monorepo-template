import type { AppQueryKeyType } from '@/lib/query/queryKey.type'

/**
 * When a query may run against the network: `online` (the default) only
 * while the device is online, `always` regardless, `offlineFirst` once, and
 * then only online.
 */
export type AppNetworkModeType = 'always' | 'offlineFirst' | 'online'

export interface IAppQueryAdapterParams<TDto> {
  dto: TDto
}

/** Turns what the service returned into what the view reads. Pure: no I/O. */
export type AppQueryAdapterType<TDto, TView> = (
  params: IAppQueryAdapterParams<TDto>
) => TView

/**
 * What a query reads, the key its result is cached under, and how it runs.
 * An option left out keeps the query client's default.
 */
export interface IAppQueryParams<TDto, TView = TDto> {
  /** Maps the service's DTO to the view's shape; pass a stable function. */
  adapter?: AppQueryAdapterType<TDto, TView>
  /** While a new key loads, the result keeps the previous key's data. */
  keepPreviousData?: boolean
  /** Every value the query reads, built with toQueryKey. */
  key: AppQueryKeyType
  networkMode?: AppNetworkModeType
  /**
   * The service call, closing over its input. undefined while an input is
   * not known yet: the query does not run, and nothing invents the input.
   */
  query: (() => Promise<TDto>) | undefined
  /** false never retries, true retries without end, a number that many times. */
  retry?: boolean | number
  /** How long a result stays fresh, in ms. */
  staleTime?: number
}

/**
 * What a component reads from a query, and nothing of the library under it.
 * It is the same object across renders while none of its fields changed.
 */
export interface IAppQueryResult<TView> {
  data: TView | undefined
  error: Error | null
  isError: boolean
  /** A fetch is in flight: the first load, or a reload over the data shown. */
  isFetching: boolean
  /** The first load is in flight: there is no data yet. */
  isLoading: boolean
  isSuccess: boolean
  /** Runs the query again, once it is defined; resolves once it settled. */
  refetch: () => Promise<void>
}
