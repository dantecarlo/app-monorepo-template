import type { IAppQueryAdapterParams } from '@/lib/query/useAppQuery.type'
import { ITEM_STATUS } from '@/services/Items/items.constant'
import type { IItemDto } from '@/services/Items/items.type'
import type { IItemsSummaryViewModel } from '@/services/Items/itemsSummary.type'

// ---------------------------------------------------------------------------
// Adapter — maps IItemDto[] → IItemsSummaryViewModel
// ---------------------------------------------------------------------------

export const adaptItemsSummary = ({
  dto
}: IAppQueryAdapterParams<IItemDto[]>): IItemsSummaryViewModel => ({
  activeCount: dto.filter((d) => d.status === ITEM_STATUS.ACTIVE).length,
  archivedCount: dto.filter((d) => d.status === ITEM_STATUS.ARCHIVED)
    .length,
  draftCount: dto.filter((d) => d.status === ITEM_STATUS.DRAFT).length,
  totalCount: dto.length
})
