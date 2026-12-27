'use client'

import { use } from 'react'

import { GlassCard } from '@/components/ui/GlassCard'
import { Text } from '@/components/ui/Text'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { ITEMS_SUMMARY } from '@/screens/ItemsDashboard/components/ItemsSummary/ItemsSummary.style'
import type { IItemsSummaryProps } from '@/screens/ItemsDashboard/components/ItemsSummary/ItemsSummary.type'

export const ItemsSummary = ({ summary: pending }: IItemsSummaryProps) => {
  const { t } = useAppTranslator()
  const summary = use(pending)

  return (
    <GlassCard className={ITEMS_SUMMARY.CARD} padding="md" radius="lg">
      <Text as="p" className={ITEMS_SUMMARY.TITLE} variant="eyebrow">
        {t({ key: 'items.summary.title' })}
      </Text>
      <Text as="div" className={ITEMS_SUMMARY.ROW} variant="small">
        <span>
          <Text tone="primary" weight="semibold">
            {summary.totalCount}
          </Text>{' '}
          <Text tone="secondary">{t({ key: 'items.summary.total' })}</Text>
        </span>
        <span>
          <Text tone="success" weight="semibold">
            {summary.activeCount}
          </Text>{' '}
          <Text tone="secondary">
            {t({ key: 'items.summary.active' })}
          </Text>
        </span>
        <span>
          <Text tone="tertiary" weight="semibold">
            {summary.draftCount}
          </Text>{' '}
          <Text tone="secondary">{t({ key: 'items.summary.draft' })}</Text>
        </span>
        <span>
          <Text tone="tertiary" weight="semibold">
            {summary.archivedCount}
          </Text>{' '}
          <Text tone="secondary">
            {t({ key: 'items.summary.archived' })}
          </Text>
        </span>
      </Text>
    </GlassCard>
  )
}
