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
