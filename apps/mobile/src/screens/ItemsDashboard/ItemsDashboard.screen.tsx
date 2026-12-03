import { View } from 'react-native'

import * as ScreenTemplate from '@/components/templates/ScreenTemplate'
import { DashboardHeader } from '@/screens/ItemsDashboard/components/DashboardHeader'
import { DashboardNav } from '@/screens/ItemsDashboard/components/DashboardNav'
import { ItemsListCard } from '@/screens/ItemsDashboard/components/ItemsListCard'
import { StatsCard } from '@/screens/ItemsDashboard/components/StatsCard'
import { useItems } from '@/screens/ItemsDashboard/hooks/useItems.hook'
import { NAV_BOTTOM } from '@/screens/ItemsDashboard/ItemsDashboard.constant'

const navContainerStyle = {
  alignItems: 'center' as const,
  bottom: NAV_BOTTOM,
  left: 0,
  position: 'absolute' as const,
  right: 0
}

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
      <ScreenTemplate.Content dockClearance>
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

      <View style={navContainerStyle}>
        <DashboardNav activeId={activeNav} onItemPress={onNavChange} />
      </View>
    </ScreenTemplate.Root>
  )
}
