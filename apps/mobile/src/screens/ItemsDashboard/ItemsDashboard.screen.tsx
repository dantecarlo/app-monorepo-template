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
    items,
    itemsState,
    onNavChange,
    onSearchChange,
    search,
    statsState,
    totalCount
  } = useItems()

  return (
    <ScreenTemplate.Root safeArea>
      <ScreenTemplate.Content>
        <DashboardHeader />

        <StatsCard
          activeCount={activeCount}
          state={statsState}
          totalCount={totalCount}
        />

        <ItemsListCard
          items={items}
          onSearchChange={onSearchChange}
          search={search}
          state={itemsState}
        />
      </ScreenTemplate.Content>

      <ScreenTemplate.Footer variant={ScreenFooterVariantEnum.FLOATING}>
        <DashboardNav activeId={activeNav} onItemPress={onNavChange} />
      </ScreenTemplate.Footer>
    </ScreenTemplate.Root>
  )
}
