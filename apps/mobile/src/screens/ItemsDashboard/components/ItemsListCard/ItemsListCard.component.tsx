import { colors } from '@app/tokens'
import { DataStatusEnum } from '@app/ui-contracts'
import { ActivityIndicator, View } from 'react-native'

import { AsyncBoundary } from '@/components/ui/AsyncBoundary'
import { GlassCard } from '@/components/ui/GlassCard'
import { SearchBar } from '@/components/ui/SearchBar'
import { Text } from '@/components/ui/Text'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { ItemCard } from '@/screens/ItemsDashboard/components/ItemCard'
import { ITEMS_LIST_CARD_STYLES as styles } from '@/screens/ItemsDashboard/components/ItemsListCard/ItemsListCard.style'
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
    <GlassCard padding="none" radius="xl">
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderRow}>
          <Text variant="title">{t('items.dashboard.listTitle')}</Text>
          {state.status === DataStatusEnum.ERROR ? null : (
            <Text variant="caption">
              {state.status === DataStatusEnum.LOADING
                ? '…'
                : t('items.dashboard.listResults', {
                    count: items.length
                  })}
            </Text>
          )}
        </View>
        <SearchBar
          accessibilityLabel={t('items.dashboard.searchLabel')}
          onChangeText={onSearchChange}
          placeholder={t('items.dashboard.searchPlaceholder')}
          value={search}
        />
      </View>

      <View style={styles.listContent}>
        <AsyncBoundary
          fallbacks={{
            loading: (
              <ActivityIndicator
                accessibilityLabel={t('common.loading')}
                color={colors.accent}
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
