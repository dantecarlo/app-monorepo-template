import {
  DEFAULT_NAV_ITEM,
  UI_STORE_STORAGE_KEY
} from '@/constants/ui.constant'
import type { IUiState } from '@/constants/ui.type'
import { createAppStore } from '@/lib/store/createAppStore.helper'

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

export const selectSidebarCollapsed = ({
  state
}: {
  state: IUiState
}): boolean => state.sidebarCollapsed
export const selectActiveNavItem = ({
  state
}: {
  state: IUiState
}): string => state.activeNavItem
export const selectToggleSidebar = ({ state }: { state: IUiState }) =>
  state.toggleSidebar
export const selectSetActiveNavItem = ({ state }: { state: IUiState }) =>
  state.setActiveNavItem

// ---------------------------------------------------------------------------
// Store — persists layout prefs to localStorage
// ---------------------------------------------------------------------------

export const useUiStore = createAppStore<IUiState>({
  initializer: ({ get, set }) => ({
    activeNavItem: DEFAULT_NAV_ITEM,
    setActiveNavItem({ item }) {
      set({ activeNavItem: item })
    },

    setSidebarCollapsed({ collapsed }) {
      set({ sidebarCollapsed: collapsed })
    },

    sidebarCollapsed: false,

    toggleSidebar() {
      set({ sidebarCollapsed: !get().sidebarCollapsed })
    }
  }),
  persist: {
    name: UI_STORE_STORAGE_KEY,
    // Only persist layout prefs — not ephemeral nav state
    partialize: ({ state }) => ({
      sidebarCollapsed: state.sidebarCollapsed
    })
  }
})
