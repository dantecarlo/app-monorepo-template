import type { IAppQueryAdapterParams } from '@/lib/query/useAppQuery.type'
import type { IItemDto } from '@/services/Items/items.type'
import type { IItemsSummaryViewModel } from '@/services/Items/itemsSummary.type'

// ---------------------------------------------------------------------------
// Adapter — maps IItemDto[] → IItemsSummaryViewModel
// ---------------------------------------------------------------------------

export const adaptItemsSummary = ({
  dto
}: IAppQueryAdapterParams<IItemDto[]>): IItemsSummaryViewModel => ({
  activeCount: dto.filter((d) => d.status === 'active').length,
  archivedCount: dto.filter((d) => d.status === 'archived').length,
  draftCount: dto.filter((d) => d.status === 'draft').length,
  totalCount: dto.length
})
