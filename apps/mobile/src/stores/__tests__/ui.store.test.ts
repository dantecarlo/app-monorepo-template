import { beforeEach, describe, expect, test } from 'vitest'

import {
  selectActiveTab,
  selectDrawerOpen,
  selectSetActiveTab,
  selectToggleDrawer,
  useUiStore
} from '@/stores/ui.store'

beforeEach(() => {
  useUiStore.setState({ activeTab: 'home', drawerOpen: false })
})

describe('ui.store', () => {
  test('starts with home tab and closed drawer', () => {
    expect(selectActiveTab({ state: useUiStore.getState() })).toBe('home')
    expect(selectDrawerOpen({ state: useUiStore.getState() })).toBe(false)
  })

  test('setActiveTab changes the active tab', () => {
    selectSetActiveTab({ state: useUiStore.getState() })({ tab: 'items' })
    expect(selectActiveTab({ state: useUiStore.getState() })).toBe('items')
  })

  test('openDrawer sets drawerOpen to true', () => {
    useUiStore.getState().openDrawer()
    expect(selectDrawerOpen({ state: useUiStore.getState() })).toBe(true)
  })

  test('closeDrawer sets drawerOpen to false', () => {
    useUiStore.getState().openDrawer()
    useUiStore.getState().closeDrawer()
    expect(selectDrawerOpen({ state: useUiStore.getState() })).toBe(false)
  })

  test('toggleDrawer flips the drawer state', () => {
    selectToggleDrawer({ state: useUiStore.getState() })()
    expect(selectDrawerOpen({ state: useUiStore.getState() })).toBe(true)
    selectToggleDrawer({ state: useUiStore.getState() })()
    expect(selectDrawerOpen({ state: useUiStore.getState() })).toBe(false)
  })
})
