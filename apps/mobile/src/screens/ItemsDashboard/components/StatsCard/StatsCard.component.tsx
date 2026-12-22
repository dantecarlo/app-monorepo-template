import { View } from 'react-native'

import { AsyncBoundary } from '@/components/ui/AsyncBoundary'
import { GlassCard } from '@/components/ui/GlassCard'
import { Text } from '@/components/ui/Text'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { useThemedStyles } from '@/lib/theme/useThemedStyles.hook'
import { STATS_SEPARATOR_GLYPH } from '@/screens/ItemsDashboard/components/StatsCard/StatsCard.constant'
import { statsCardStyles } from '@/screens/ItemsDashboard/components/StatsCard/StatsCard.style'
import type { IStatsCardProps } from '@/screens/ItemsDashboard/components/StatsCard/StatsCard.type'

// The card keeps its overview and live pill; its data state replaces only the
// counts, with the project's skeleton while they load and the card's own
// line when they failed: the list under it already offers the retry.
export const StatsCard = ({
  activeCount,
  state,
  totalCount
}: IStatsCardProps) => {
  const styles = useThemedStyles({ styles: statsCardStyles })

  const { t } = useAppTranslator()

  return (
    <GlassCard padding="lg" radius="xl">
      <View style={styles.headerRow}>
        <Text variant="label">
          {t({ key: 'items.dashboard.statsOverview' })}
        </Text>
        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.livePillText} variant="caption">
            {t({ key: 'items.dashboard.statsLive' })}
          </Text>
        </View>
      </View>

      <AsyncBoundary
        fallbacks={{
          error: (
            <Text variant="caption">
              {t({ key: 'items.dashboard.statsUnavailable' })}
            </Text>
          )
        }}
        state={state}
      >
        <Text variant="amountHero">{totalCount}</Text>
        <Text style={styles.statsLabel} variant="label">
          {t({ key: 'items.dashboard.statsTotalItems' })}
        </Text>

        <View style={styles.subRow}>
          <View style={styles.activePill}>
            <Text style={styles.activePillText} variant="caption">
              {activeCount} {t({ key: 'items.dashboard.statsActive' })}
            </Text>
          </View>
          <Text variant="caption">
            {STATS_SEPARATOR_GLYPH}{' '}
            {t({ key: 'items.dashboard.statsUpdated' })}
          </Text>
        </View>
      </AsyncBoundary>
    </GlassCard>
  )
}
