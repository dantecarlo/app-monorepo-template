import type { DataStateType } from '@app/ui-contracts'

export interface IStatsCardProps {
  activeCount: number
  /** The counts' data state: the card's overview and live chip stay whatever it is. */
  state: DataStateType
  totalCount: number
}
