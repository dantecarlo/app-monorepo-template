import type { IItemViewModel } from '@/services/Items/items.type'

export interface IItemCardProps {
  isLast?: boolean
  item: IItemViewModel
}
