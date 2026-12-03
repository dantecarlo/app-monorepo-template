'use client'

import { ScreenFooterVariantEnum } from '@app/ui-contracts'

import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import { DashboardHeader } from '@/screens/ItemsDashboard/components/DashboardHeader'
import { DashboardNav } from '@/screens/ItemsDashboard/components/DashboardNav'
import { ItemsListCard } from '@/screens/ItemsDashboard/components/ItemsListCard'
import { StatsCard } from '@/screens/ItemsDashboard/components/StatsCard'
import { ViewAllButton } from '@/screens/ItemsDashboard/components/ViewAllButton'
import { useItems } from '@/screens/ItemsDashboard/hooks/useItems.hook'
import type { IItemsDashboardScreenProps } from '@/screens/ItemsDashboard/models/ItemsDashboard.type'

export const ItemsDashboardScreen = ({
  summary
}: IItemsDashboardScreenProps) => {
  const { t } = useAppTranslator()

  const {
    activeCount,
    activeNav,
    isError,
    isLoading,
    items,
    onNavChange,
    onRetry,
    onSearchChange,
    search,
    totalCount
  } = useItems()

  return (
    <ScreenTemplate.Root>
      <ScreenTemplate.Content>
        {summary}
        <DashboardHeader />
        <StatsCard
          activeCount={activeCount}
          isError={isError}
          isLoading={isLoading}
          totalCount={totalCount}
        />
        <ItemsListCard
          isError={isError}
          isLoading={isLoading}
          items={items}
          onRetry={onRetry}
          onSearchChange={onSearchChange}
          search={search}
        />
        <ViewAllButton label={t('items.dashboard.viewAll')} />
      </ScreenTemplate.Content>

      <ScreenTemplate.Footer variant={ScreenFooterVariantEnum.FLOATING}>
        <DashboardNav activeId={activeNav} onItemPress={onNavChange} />
      </ScreenTemplate.Footer>
    </ScreenTemplate.Root>
  )
}
