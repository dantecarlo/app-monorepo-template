'use client'

import { GLYPH_SIZE } from '@app/tokens'

import { Icon } from '@/components/ui/Icon/Icon.component'
import { ICON_NAME } from '@/components/ui/Icon/Icon.constant'
import type { INavBarItem } from '@/components/ui/NavBar'
import { NavBar } from '@/components/ui/NavBar'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import type { IDashboardNavProps } from '@/screens/ItemsDashboard/components/DashboardNav/DashboardNav.type'
import { DASHBOARD_NAV_ID } from '@/screens/ItemsDashboard/ItemsDashboard.constant'

export const DashboardNav = ({
  activeId,
  onItemPress
}: IDashboardNavProps) => {
  const { t } = useAppTranslator()

  const navItems: INavBarItem[] = [
    {
      icon: (
        <Icon decorative name={ICON_NAME.HOME} size={GLYPH_SIZE.navIcon} />
      ),
      id: DASHBOARD_NAV_ID.HOME,
      label: t({ key: 'items.dashboard.nav.home' })
    },
    {
      icon: (
        <Icon
          decorative
          name={ICON_NAME.FILTER}
          size={GLYPH_SIZE.navIcon}
        />
      ),
      id: DASHBOARD_NAV_ID.LIST,
      label: t({ key: 'items.dashboard.nav.items' })
    },
    {
      icon: (
        <Icon
          decorative
          name={ICON_NAME.SEARCH}
          size={GLYPH_SIZE.navIcon}
        />
      ),
      id: DASHBOARD_NAV_ID.SEARCH,
      label: t({ key: 'items.dashboard.nav.search' })
    },
    {
      icon: (
        <Icon
          decorative
          name={ICON_NAME.SETTINGS}
          size={GLYPH_SIZE.navIcon}
        />
      ),
      id: DASHBOARD_NAV_ID.SETTINGS,
      label: t({ key: 'items.dashboard.nav.settings' })
    }
  ]

  return (
    <NavBar
      activeId={activeId}
      ariaLabel={t({ key: 'items.dashboard.nav.ariaLabel' })}
      items={navItems}
      onItemPress={onItemPress}
    />
  )
}
