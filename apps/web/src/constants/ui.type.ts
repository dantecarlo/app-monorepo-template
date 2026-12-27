// The state of the ui store.
export interface IUiState {
  activeNavItem: string
  setActiveNavItem: ({ item }: { item: string }) => void
  setSidebarCollapsed: ({ collapsed }: { collapsed: boolean }) => void
  sidebarCollapsed: boolean
  toggleSidebar: () => void
}
