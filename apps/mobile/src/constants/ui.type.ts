// The UI state the ui store holds and the navigation reads, so it lives at
// the global level the store and its readers share.

import type { NAV_TAB } from '@/constants/ui.constant'

export type NavTabType = (typeof NAV_TAB)[keyof typeof NAV_TAB]

export interface ISetActiveTabParams {
  tab: NavTabType
}

export interface IUiState {
  activeTab: NavTabType
  closeDrawer: () => void
  drawerOpen: boolean
  openDrawer: () => void
  setActiveTab: ({ tab }: ISetActiveTabParams) => void
  toggleDrawer: () => void
}
