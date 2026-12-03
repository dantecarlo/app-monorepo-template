import type { DataStateType } from '@app/ui-contracts'
import type { ReactNode } from 'react'

export interface IScreenListProps<TItem> {
  /** What stays above the items, whatever their state: a search box. */
  header?: ReactNode
  items: TItem[]
  keyOf: (item: TItem) => string
  renderItem: (item: TItem) => ReactNode
  state: DataStateType
}
