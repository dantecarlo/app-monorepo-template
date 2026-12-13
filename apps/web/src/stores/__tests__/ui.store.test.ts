import { beforeEach, describe, expect, test } from 'vitest'

import {
  selectActiveNavItem,
  selectSetActiveNavItem,
  selectSidebarCollapsed,
  selectToggleSidebar,
  useUiStore
} from '@/stores/ui.store'

beforeEach(() => {
  useUiStore.setState({ activeNavItem: 'home', sidebarCollapsed: false })
})

describe('ui.store', () => {
  test('starts with sidebar open and home nav item', () => {
    expect(selectSidebarCollapsed({ state: useUiStore.getState() })).toBe(
      false
    )
    expect(selectActiveNavItem({ state: useUiStore.getState() })).toBe(
      'home'
    )
  })

  test('toggleSidebar flips the collapsed flag', () => {
    selectToggleSidebar({ state: useUiStore.getState() })()
    expect(selectSidebarCollapsed({ state: useUiStore.getState() })).toBe(
      true
    )
    selectToggleSidebar({ state: useUiStore.getState() })()
    expect(selectSidebarCollapsed({ state: useUiStore.getState() })).toBe(
      false
    )
  })

  test('setSidebarCollapsed sets an explicit value', () => {
    useUiStore.getState().setSidebarCollapsed({ collapsed: true })
    expect(selectSidebarCollapsed({ state: useUiStore.getState() })).toBe(
      true
    )
  })

  test('setActiveNavItem updates the active nav item', () => {
    selectSetActiveNavItem({ state: useUiStore.getState() })({
      item: 'settings'
    })
    expect(selectActiveNavItem({ state: useUiStore.getState() })).toBe(
      'settings'
    )
  })
})
