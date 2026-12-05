import type { DataStateType } from '@app/ui-contracts'

import type { IItemViewModel } from '@/services/Items/items.type'

// ---------------------------------------------------------------------------
// Dashboard aggregate
// ---------------------------------------------------------------------------

export interface IItemsDashboardSummary {
  activeCount: number
  recentItems: IItemViewModel[]
  totalCount: number
}

// ---------------------------------------------------------------------------
// useItems hook contract
// ---------------------------------------------------------------------------

export interface IUseItemsParams {
  limit?: number
}

export interface IUseItemsResult {
  activeCount: number
  activeNav: string
  items: IItemViewModel[]
  /** The state of the list: empty when no item matches, its error with a retry. */
  itemsState: DataStateType
  onNavChange: (id: string) => void
  onSearchChange: (value: string) => void
  search: string
  /** The state of the counts: never empty, since no item is a count of 0. */
  statsState: DataStateType
  totalCount: number
}
