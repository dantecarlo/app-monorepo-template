// Mobile-adapted ui.store — tracks the active bottom-nav tab and drawer state.

import { NAV_TAB } from '@/constants/ui.constant'
import type { IUiState, NavTabType } from '@/constants/ui.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'
import type { IAppStoreSelectorParams } from '@/lib/store/createAppStore.type'

export const selectActiveTab = ({
  state
}: IAppStoreSelectorParams<IUiState>): NavTabType => state.activeTab
export const selectDrawerOpen = ({
  state
}: IAppStoreSelectorParams<IUiState>): boolean => state.drawerOpen
export const selectSetActiveTab = ({
  state
}: IAppStoreSelectorParams<IUiState>) => state.setActiveTab
export const selectToggleDrawer = ({
  state
}: IAppStoreSelectorParams<IUiState>) => state.toggleDrawer

export const useUiStore = createAppStore<IUiState>({
  initializer: ({ get, set }) => ({
    activeTab: NAV_TAB.HOME,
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
