'use client'

import { AsyncBoundary } from '@/components/ui/AsyncBoundary'
import { Chip } from '@/components/ui/Chip'
import { CHIP_VARIANT } from '@/components/ui/Chip/Chip.constant'
import { GlassCard } from '@/components/ui/GlassCard'
import { Text } from '@/components/ui/Text'
import {
  TEXT_ELEMENT,
  TEXT_TONE,
  TEXT_VARIANT
} from '@/components/ui/Text/Text.constant'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { STATS_SEPARATOR_GLYPH } from '@/screens/ItemsDashboard/components/StatsCard/StatsCard.constant'
import { STATS_CARD } from '@/screens/ItemsDashboard/components/StatsCard/StatsCard.style'
import type { IStatsCardProps } from '@/screens/ItemsDashboard/components/StatsCard/StatsCard.type'

// The card keeps its overview and live chip; its data state replaces only the
// counts, with the project's skeleton while they load and the card's own
// line when they failed: the list under it already offers the retry.
export const StatsCard = ({
  activeCount,
  state,
  totalCount
}: IStatsCardProps) => {
  const { t } = useAppTranslator()

  return (
    <GlassCard>
      <div className={STATS_CARD.HEADER}>
        <span className={STATS_CARD.OVERVIEW_LABEL}>
          {t({ key: 'items.dashboard.statsOverview' })}
        </span>
        <Chip variant={CHIP_VARIANT.SUCCESS} withDot>
          {t({ key: 'items.dashboard.statsLive' })}
        </Chip>
      </div>
      <AsyncBoundary
        fallbacks={{
          error: (
            <Text
              as={TEXT_ELEMENT.P}
              tone={TEXT_TONE.TERTIARY}
              variant={TEXT_VARIANT.CAPTION}
            >
              {t({ key: 'items.dashboard.statsUnavailable' })}
            </Text>
          )
        }}
        state={state}
      >
        <Text as={TEXT_ELEMENT.P} variant={TEXT_VARIANT.AMOUNT_HERO}>
          {totalCount}
        </Text>
        <p className={STATS_CARD.TOTAL_LABEL}>
          {t({ key: 'items.dashboard.statsTotalItems' })}
        </p>
        <div className={STATS_CARD.SUB_ROW}>
          <Chip variant={CHIP_VARIANT.ACCENT}>
            {activeCount} {t({ key: 'items.dashboard.statsActive' })}
          </Chip>
          <span className={STATS_CARD.UPDATED_LABEL}>
            {STATS_SEPARATOR_GLYPH}{' '}
            {t({ key: 'items.dashboard.statsUpdated' })}
          </span>
        </div>
      </AsyncBoundary>
    </GlassCard>
  )
}
