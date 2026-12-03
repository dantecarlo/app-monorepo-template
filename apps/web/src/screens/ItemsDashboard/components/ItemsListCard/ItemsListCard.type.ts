import type { DataStateType } from '@app/ui-contracts'

import type { IItemViewModel } from '@/screens/ItemsDashboard/models/Item.type'

export interface IItemsListCardProps {
  items: IItemViewModel[]
  onSearchChange: (value: string) => void
  search: string
  /** The list's data state: its title and search box stay whatever it is. */
  state: DataStateType
}
