import type { IUiAction } from '#src/action.type'

// The states a block that draws data is in. `refreshing` keeps the data
// shown while it loads again; every other state but `ready` replaces it.
export enum DataStatusEnum {
  EMPTY = 'empty',
  ERROR = 'error',
  LOADING = 'loading',
  READY = 'ready',
  REFRESHING = 'refreshing'
}

// What went wrong, as the error state tells it apart.
export enum DataErrorCodeEnum {
  FORBIDDEN = '403',
  NOT_FOUND = '404',
  OFFLINE = 'offline',
  SERVER_ERROR = '500'
}

export interface IDataStateEmpty {
  cta?: IUiAction
  message?: string
  status: DataStatusEnum.EMPTY
  title?: string
}

export interface IDataStateError {
  code?: DataErrorCodeEnum
  message?: string
  onRetry?: () => void
  status: DataStatusEnum.ERROR
  title?: string
}

// The one state a block that draws data takes, in place of loading, error
// and empty flags (decision 0004).
export type DataStateType =
  | IDataStateEmpty
  | IDataStateError
  | { status: DataStatusEnum.LOADING }
  | { status: DataStatusEnum.READY }
  | { status: DataStatusEnum.REFRESHING }

// The flags of a query result a data state is built from.
export interface IQueryStatus {
  isError: boolean
  isFetching: boolean
  isLoading: boolean
}

export interface IToDataStateParams {
  /** What the empty state shows, when the data is empty. */
  empty?: Omit<IDataStateEmpty, 'status'>
  /** What the error state shows, and its retry. */
  error?: Omit<IDataStateError, 'status'>
  isEmpty: boolean
  query: IQueryStatus
}
