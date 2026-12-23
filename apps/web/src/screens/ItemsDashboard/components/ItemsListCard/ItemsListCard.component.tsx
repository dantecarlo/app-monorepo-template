'use client'

import { DataStatusEnum } from '@app/ui-contracts'

import { AsyncBoundary } from '@/components/ui/AsyncBoundary'
import { EmptyState } from '@/components/ui/EmptyState'
import { GlassCard } from '@/components/ui/GlassCard'
import { GLASS_CARD_PADDING } from '@/components/ui/GlassCard/GlassCard.constant'
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton'
import { LOADING_SKELETON_ROUNDED } from '@/components/ui/LoadingSkeleton/LoadingSkeleton.constant'
import { SearchBar } from '@/components/ui/SearchBar'
import { Text } from '@/components/ui/Text'
import { TEXT_VARIANT } from '@/components/ui/Text/Text.constant'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { ItemCard } from '@/screens/ItemsDashboard/components/ItemCard'
import { LOADING_COUNT_GLYPH } from '@/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.constant'
import {
  ITEMS_LIST_CARD,
  SKELETON_ROW_COUNT,
  SKELETON_ROW_SIZE
} from '@/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.style'
import type { IItemsListCardProps } from '@/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.type'

// The card keeps its title and search box; its data state replaces only the
// list under them, with the card's own skeleton rows and empty message, and
// the project's error state.
export const ItemsListCard = ({
  items,
  onSearchChange,
  search,
  state
}: IItemsListCardProps) => {
  const { t } = useAppTranslator()

  return (
    <GlassCard padding={GLASS_CARD_PADDING.NONE}>
      <div className={ITEMS_LIST_CARD.TOP}>
        <div className={ITEMS_LIST_CARD.HEADER}>
          <Text variant={TEXT_VARIANT.TITLE}>
            {t({ key: 'items.dashboard.listTitle' })}
          </Text>
          {state.status === DataStatusEnum.ERROR ? null : (
            <span className={ITEMS_LIST_CARD.COUNT_LABEL}>
              {state.status === DataStatusEnum.LOADING
                ? LOADING_COUNT_GLYPH
                : t({
                    key: 'items.dashboard.listResults',
                    params: {
                      count: items.length
                    }
                  })}
            </span>
          )}
        </div>
        <SearchBar
          accessibilityLabel={t({ key: 'items.dashboard.searchLabel' })}
          onChangeText={onSearchChange}
          placeholder={t({ key: 'items.dashboard.searchPlaceholder' })}
          value={search}
        />
      </div>

      <div className={ITEMS_LIST_CARD.LIST_BODY}>
        <AsyncBoundary
          fallbacks={{
            empty: (
              <EmptyState
                message={t({ key: 'items.dashboard.listEmpty' })}
              />
            ),
            loading: (
              <>
                {Array.from({ length: SKELETON_ROW_COUNT }).map((_, i) => (
                  <div className={ITEMS_LIST_CARD.SKELETON_ROW} key={i}>
                    <LoadingSkeleton
                      height={SKELETON_ROW_SIZE.AVATAR}
                      rounded={LOADING_SKELETON_ROUNDED.FULL}
                      width={SKELETON_ROW_SIZE.AVATAR}
                    />
                    <div className={ITEMS_LIST_CARD.SKELETON_LINES}>
                      <LoadingSkeleton
                        height={SKELETON_ROW_SIZE.TITLE.HEIGHT}
                        width={SKELETON_ROW_SIZE.TITLE.WIDTH}
                      />
                      <LoadingSkeleton
                        height={SKELETON_ROW_SIZE.SUBTITLE.HEIGHT}
                        width={SKELETON_ROW_SIZE.SUBTITLE.WIDTH}
                      />
                    </div>
                    <LoadingSkeleton
                      height={SKELETON_ROW_SIZE.VALUE.HEIGHT}
                      width={SKELETON_ROW_SIZE.VALUE.WIDTH}
                    />
                  </div>
                ))}
              </>
            )
          }}
          state={state}
        >
          {items.map((item) => (
            <ItemCard item={item} key={item.id} />
          ))}
        </AsyncBoundary>
      </div>
    </GlassCard>
  )
}
