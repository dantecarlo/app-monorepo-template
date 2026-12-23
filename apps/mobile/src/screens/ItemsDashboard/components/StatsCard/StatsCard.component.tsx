import { View } from 'react-native'

import { AsyncBoundary } from '@/components/ui/AsyncBoundary'
import { GlassCard } from '@/components/ui/GlassCard'
import {
  GLASS_CARD_PADDING,
  GLASS_CARD_RADIUS
} from '@/components/ui/GlassCard/GlassCard.constant'
import { Text } from '@/components/ui/Text'
import { TEXT_VARIANT } from '@/components/ui/Text/Text.constant'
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
    <GlassCard
      padding={GLASS_CARD_PADDING.LG}
      radius={GLASS_CARD_RADIUS.XL}
    >
      <View style={styles.headerRow}>
        <Text variant={TEXT_VARIANT.LABEL}>
          {t({ key: 'items.dashboard.statsOverview' })}
        </Text>
        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.livePillText} variant={TEXT_VARIANT.CAPTION}>
            {t({ key: 'items.dashboard.statsLive' })}
          </Text>
        </View>
      </View>

      <AsyncBoundary
        fallbacks={{
          error: (
            <Text variant={TEXT_VARIANT.CAPTION}>
              {t({ key: 'items.dashboard.statsUnavailable' })}
            </Text>
          )
        }}
        state={state}
      >
        <Text variant={TEXT_VARIANT.AMOUNT_HERO}>{totalCount}</Text>
        <Text style={styles.statsLabel} variant={TEXT_VARIANT.LABEL}>
          {t({ key: 'items.dashboard.statsTotalItems' })}
        </Text>

        <View style={styles.subRow}>
          <View style={styles.activePill}>
            <Text
              style={styles.activePillText}
              variant={TEXT_VARIANT.CAPTION}
            >
              {activeCount} {t({ key: 'items.dashboard.statsActive' })}
            </Text>
          </View>
          <Text variant={TEXT_VARIANT.CAPTION}>
            {STATS_SEPARATOR_GLYPH}{' '}
            {t({ key: 'items.dashboard.statsUpdated' })}
          </Text>
        </View>
      </AsyncBoundary>
    </GlassCard>
  )
}
