// Mobile-adapted ui.store — tracks the active bottom-nav tab and drawer state.

import type { IUiState, NavTabType } from '@/constants/ui.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'
import type { IAppStoreStateParams } from '@/lib/store/createAppStore.type'

export const selectActiveTab = ({
  state
}: IAppStoreStateParams<IUiState>): NavTabType => state.activeTab
export const selectDrawerOpen = ({
  state
}: IAppStoreStateParams<IUiState>): boolean => state.drawerOpen
export const selectSetActiveTab = ({
  state
}: IAppStoreStateParams<IUiState>) => state.setActiveTab
export const selectToggleDrawer = ({
  state
}: IAppStoreStateParams<IUiState>) => state.toggleDrawer

export const useUiStore = createAppStore<IUiState>({
  initializer: ({ get, set }) => ({
    activeTab: 'home',
    closeDrawer() {
      set({ drawerOpen: false })
    },
    drawerOpen: false,
    openDrawer() {
      set({ drawerOpen: true })
    },
    setActiveTab({ tab }) {
      set({ activeTab: tab })
    },
    toggleDrawer() {
      set({ drawerOpen: !get().drawerOpen })
    }
  })
})
