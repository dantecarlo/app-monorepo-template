import { ScreenFooterVariantEnum } from '@app/ui-contracts'

import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { DashboardHeader } from '@/screens/ItemsDashboard/components/DashboardHeader'
import { DashboardNav } from '@/screens/ItemsDashboard/components/DashboardNav'
import { ItemsListCard } from '@/screens/ItemsDashboard/components/ItemsListCard'
import { StatsCard } from '@/screens/ItemsDashboard/components/StatsCard'
import { useItems } from '@/screens/ItemsDashboard/hooks/useItems.hook'

export const ItemsDashboardScreen = () => {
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
    <ScreenTemplate.Root safeArea>
      <ScreenTemplate.Content>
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
      </ScreenTemplate.Content>

      <ScreenTemplate.Footer variant={ScreenFooterVariantEnum.FLOATING}>
        <DashboardNav activeId={activeNav} onItemPress={onNavChange} />
      </ScreenTemplate.Footer>
    </ScreenTemplate.Root>
  )
}
