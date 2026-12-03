import { DataStatusEnum } from '#src/dataState.constant'
import type {
  DataStateType,
  IToDataStateParams
} from '#src/dataState.type'

// The data state of a query result. A first load is `loading`; a failure is
// `error` with the retry the screen hook passes; settled data that is empty
// is `empty`; a reload over shown data is `refreshing`.
export const toDataState = ({
  empty,
  error,
  isEmpty,
  query
}: IToDataStateParams): DataStateType => {
  if (query.isLoading) return { status: DataStatusEnum.LOADING }
  if (query.isError) return { ...error, status: DataStatusEnum.ERROR }
  if (isEmpty) return { ...empty, status: DataStatusEnum.EMPTY }
  if (query.isFetching) return { status: DataStatusEnum.REFRESHING }
  return { status: DataStatusEnum.READY }
}
