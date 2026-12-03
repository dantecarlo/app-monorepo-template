'use client'

import { toDataState } from '@app/ui-contracts'
import { useMemo, useState } from 'react'

import { QueryKeys } from '@/lib/query/queryKeys.constant'
import { useAppQuery } from '@/lib/query/useAppQuery.hook'
import {
  ACTIVE_STATUS,
  DEFAULT_ITEMS_LIMIT,
  DEFAULT_NAV_ID,
  EMPTY_ITEMS
} from '@/screens/ItemsDashboard/hooks/useItems.constant'
import type {
  IItemViewModel,
  IUseItemsParams,
  IUseItemsResult
} from '@/screens/ItemsDashboard/models/Item.type'
import { adaptItems, getItems } from '@/services/Items'

/**
 * Owns all item-list data + derivation for the dashboard screen.
 *
 * Data-call chain:
 *   useItems → useAppQuery → items.service → Items.adapter → IItemViewModel[]
 *
 * The query settles into two data states (decision 0004): the list's, which
 * is empty when no item matches and, on a failure, an error whose retry runs
 * the query again; and the counts', which are never empty. Each card renders
 * its own through AsyncBoundary, and a failure raises no toast.
 *
 * The screen consumes this result directly and stays render-only.
 */
export const useItems = ({
  limit = DEFAULT_ITEMS_LIMIT
}: IUseItemsParams = {}): IUseItemsResult => {
  const [search, setSearch] = useState('')
  const [activeNav, setActiveNav] = useState(DEFAULT_NAV_ID)

  const {
    data: items = EMPTY_ITEMS,
    isError,
    isFetching,
    isLoading,
    refetch
  } = useAppQuery<IItemViewModel[]>({
    queryOptions: {
      queryFn: async () => {
        const dtos = await getItems({ limit, search })
        return adaptItems(dtos)
      },
      queryKey: QueryKeys.items.list({ limit, search })
    }
  })

  const { activeCount, totalCount } = useMemo(
    () => ({
      activeCount: items.filter((i) => i.status === ACTIVE_STATUS).length,
      totalCount: items.length
    }),
    [items]
  )

  const query = { isError, isFetching, isLoading }
  const onRetry = () => {
    void refetch()
  }

  return {
    activeCount,
    activeNav,
    items,
    itemsState: toDataState({
      error: { onRetry },
      isEmpty: items.length === 0,
      query
    }),
    onNavChange: setActiveNav,
    onSearchChange: setSearch,
    search,
    statsState: toDataState({ isEmpty: false, query }),
    totalCount
  }
}
