import { COLORS } from '@app/tokens'
import { DataStatusEnum } from '@app/ui-contracts'
import { ActivityIndicator, View } from 'react-native'

import { AsyncBoundary } from '@/components/ui/AsyncBoundary'
import { GlassCard } from '@/components/ui/GlassCard'
import {
  GLASS_CARD_PADDING,
  GLASS_CARD_RADIUS
} from '@/components/ui/GlassCard/GlassCard.constant'
import { SearchBar } from '@/components/ui/SearchBar'
import { Text } from '@/components/ui/Text'
import { TEXT_VARIANT } from '@/components/ui/Text/Text.constant'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { ItemCard } from '@/screens/ItemsDashboard/components/ItemCard'
import { LOADING_COUNT_GLYPH } from '@/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.constant'
import { itemsListCardStyles as styles } from '@/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.style'
import type { IItemsListCardProps } from '@/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.type'

// The card keeps its title and search box; its data state replaces only the
// list under them, with the card's own activity indicator and the project's
// empty and error states.
export const ItemsListCard = ({
  items,
  onSearchChange,
  search,
  state
}: IItemsListCardProps) => {
  const { t } = useAppTranslator()

  return (
    <GlassCard
      padding={GLASS_CARD_PADDING.NONE}
      radius={GLASS_CARD_RADIUS.XL}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderRow}>
          <Text variant={TEXT_VARIANT.TITLE}>
            {t({ key: 'items.dashboard.listTitle' })}
          </Text>
          {state.status === DataStatusEnum.ERROR ? null : (
            <Text variant={TEXT_VARIANT.CAPTION}>
              {state.status === DataStatusEnum.LOADING
                ? LOADING_COUNT_GLYPH
                : t({
                    key: 'items.dashboard.listResults',
                    params: {
                      count: items.length
                    }
                  })}
            </Text>
          )}
        </View>
        <SearchBar
          accessibilityLabel={t({ key: 'items.dashboard.searchLabel' })}
          onChangeText={onSearchChange}
          placeholder={t({ key: 'items.dashboard.searchPlaceholder' })}
          value={search}
        />
      </View>

      <View style={styles.listContent}>
        <AsyncBoundary
          fallbacks={{
            loading: (
              <ActivityIndicator
                accessibilityLabel={t({ key: 'common.loading' })}
                color={COLORS.accent}
                style={styles.loadingIndicator}
              />
            )
          }}
          state={state}
        >
          {items.map((item, index) => (
            <ItemCard
              isLast={index === items.length - 1}
              item={item}
              key={item.id}
            />
          ))}
        </AsyncBoundary>
      </View>
    </GlassCard>
  )
}
