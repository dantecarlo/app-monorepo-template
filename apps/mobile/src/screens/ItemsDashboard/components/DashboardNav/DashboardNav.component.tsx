import { ICON_NAME } from '@/components/ui/Icon/Icon.constant'
import { NavBar } from '@/components/ui/NavBar'
import type { INavBarItem } from '@/components/ui/NavBar/NavBar.type'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import type { IDashboardNavProps } from '@/screens/ItemsDashboard/components/DashboardNav/DashboardNav.type'
import { DASHBOARD_NAV_ID } from '@/screens/ItemsDashboard/ItemsDashboard.constant'

export const DashboardNav = ({
  activeId,
  onItemPress
}: IDashboardNavProps) => {
  const { t } = useAppTranslator()

  const NAV_ITEMS: ReadonlyArray<INavBarItem> = [
    {
      icon: ICON_NAME.HOME,
      id: DASHBOARD_NAV_ID.HOME,
      label: t({ key: 'items.dashboard.nav.home' })
    },
    {
      icon: ICON_NAME.FILTER,
      id: DASHBOARD_NAV_ID.ITEMS,
      label: t({ key: 'items.dashboard.nav.items' })
    },
    {
      icon: ICON_NAME.SEARCH,
      id: DASHBOARD_NAV_ID.SEARCH,
      label: t({ key: 'items.dashboard.nav.search' })
    },
    {
      icon: ICON_NAME.SETTINGS,
      id: DASHBOARD_NAV_ID.SETTINGS,
      label: t({ key: 'items.dashboard.nav.settings' })
    }
  ]

  return (
    <NavBar
      activeId={activeId}
      ariaLabel={t({ key: 'items.dashboard.nav.ariaLabel' })}
      items={NAV_ITEMS}
      onItemPress={onItemPress}
    />
  )
}
