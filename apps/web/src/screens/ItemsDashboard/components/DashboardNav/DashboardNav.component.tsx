'use client'

import { GLYPH_SIZE } from '@app/tokens'

import { Icon } from '@/components/ui/Icon/Icon.component'
import type { INavBarItem } from '@/components/ui/NavBar'
import { NavBar } from '@/components/ui/NavBar'
import { useAppTranslator } from '@/lib/i18n/useAppTranslator.hook'
import type { IDashboardNavProps } from '@/screens/ItemsDashboard/components/DashboardNav/DashboardNav.type'

export const DashboardNav = ({
  activeId,
  onItemPress
}: IDashboardNavProps) => {
  const { t } = useAppTranslator()

  const navItems: INavBarItem[] = [
    {
      icon: <Icon decorative name="home" size={GLYPH_SIZE.navIcon} />,
      id: 'home',
      label: t({ key: 'items.dashboard.nav.home' })
    },
    {
      icon: <Icon decorative name="filter" size={GLYPH_SIZE.navIcon} />,
      id: 'list',
      label: t({ key: 'items.dashboard.nav.items' })
    },
    {
      icon: <Icon decorative name="search" size={GLYPH_SIZE.navIcon} />,
      id: 'search',
      label: t({ key: 'items.dashboard.nav.search' })
    },
    {
      icon: <Icon decorative name="settings" size={GLYPH_SIZE.navIcon} />,
      id: 'settings',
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
