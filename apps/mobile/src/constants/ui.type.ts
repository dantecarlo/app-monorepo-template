// The UI state the ui store holds and the navigation reads, so it lives at
// the global level the store and its readers share.

export type NavTabType = 'home' | 'items' | 'search' | 'profile'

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
