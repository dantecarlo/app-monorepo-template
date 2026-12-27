'use client'

import { use } from 'react'

import { GlassCard } from '@/components/ui/GlassCard'
import {
  GLASS_CARD_PADDING,
  GLASS_CARD_RADIUS
} from '@/components/ui/GlassCard/GlassCard.constant'
import { Text } from '@/components/ui/Text'
import {
  TEXT_ELEMENT,
  TEXT_TONE,
  TEXT_VARIANT,
  TEXT_WEIGHT
} from '@/components/ui/Text/Text.constant'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { ITEMS_SUMMARY } from '@/screens/ItemsDashboard/components/ItemsSummary/ItemsSummary.style'
import type { IItemsSummaryProps } from '@/screens/ItemsDashboard/components/ItemsSummary/ItemsSummary.type'

export const ItemsSummary = ({ summary: pending }: IItemsSummaryProps) => {
  const { t } = useAppTranslator()
  const summary = use(pending)

  return (
    <GlassCard
      className={ITEMS_SUMMARY.CARD}
      padding={GLASS_CARD_PADDING.MD}
      radius={GLASS_CARD_RADIUS.LG}
    >
      <Text
        as={TEXT_ELEMENT.P}
        className={ITEMS_SUMMARY.TITLE}
        variant={TEXT_VARIANT.EYEBROW}
      >
        {t({ key: 'items.summary.title' })}
      </Text>
      <Text
        as={TEXT_ELEMENT.DIV}
        className={ITEMS_SUMMARY.ROW}
        variant={TEXT_VARIANT.SMALL}
      >
        <span>
          <Text tone={TEXT_TONE.PRIMARY} weight={TEXT_WEIGHT.SEMIBOLD}>
            {summary.totalCount}
          </Text>{' '}
          <Text tone={TEXT_TONE.SECONDARY}>
            {t({ key: 'items.summary.total' })}
          </Text>
        </span>
        <span>
          <Text tone={TEXT_TONE.SUCCESS} weight={TEXT_WEIGHT.SEMIBOLD}>
            {summary.activeCount}
          </Text>{' '}
          <Text tone={TEXT_TONE.SECONDARY}>
            {t({ key: 'items.summary.active' })}
          </Text>
        </span>
        <span>
          <Text tone={TEXT_TONE.TERTIARY} weight={TEXT_WEIGHT.SEMIBOLD}>
            {summary.draftCount}
          </Text>{' '}
          <Text tone={TEXT_TONE.SECONDARY}>
            {t({ key: 'items.summary.draft' })}
          </Text>
        </span>
        <span>
          <Text tone={TEXT_TONE.TERTIARY} weight={TEXT_WEIGHT.SEMIBOLD}>
            {summary.archivedCount}
          </Text>{' '}
          <Text tone={TEXT_TONE.SECONDARY}>
            {t({ key: 'items.summary.archived' })}
          </Text>
        </span>
      </Text>
    </GlassCard>
  )
}
