import { ThemeEnum, themeVars } from '@app/tokens'
import { afterEach, describe, expect, test, vi } from 'vitest'

import { Button } from '@/components/ui/Button'
import { toQueryKey } from '@/lib/query/queryKey.helper'
import { QueryKeySegmentEnum } from '@/lib/query/queryKeys.constant'
import { useAppMutation } from '@/lib/query/useAppMutation.hook'
import { applyTheme } from '@/lib/theme/colorScheme.adapter'
import { useToastStore } from '@/stores/toast.store'
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within
} from '@/test/test.helper'

const {
  mockGetSession,
  mockHoldSplashScreen,
  mockRoutes,
  mockUseAppBootstrap
} = vi.hoisted(() => ({
  mockGetSession: vi.fn().mockResolvedValue(null),
  mockHoldSplashScreen: vi.fn(),
  mockRoutes: vi.fn((): unknown => 'routes'),
  mockUseAppBootstrap: vi.fn(() => ({ isReady: true }))
}))

vi.mock('expo-router', () => ({ Stack: () => mockRoutes() }))
vi.mock('@/components/ui/StatusBar', () => ({ StatusBar: () => null }))
// The splash screen and the fonts act only in a native or web build: the
// root layout reaches both through lib/bootstrap, which the test replaces.
vi.mock('@/lib/bootstrap/splashScreen.adapter', () => ({
  hideSplashScreen: vi.fn(),
  holdSplashScreen: mockHoldSplashScreen
}))
vi.mock('@/lib/bootstrap/useAppBootstrap.hook', () => ({
  useAppBootstrap: mockUseAppBootstrap
}))
vi.mock('@/lib/auth/authGateway.adapter', () => ({
  authGateway: {
    getSession: mockGetSession,
    onAuthStateChange: vi.fn().mockReturnValue({ unsubscribe: vi.fn() }),
    signIn: vi.fn(),
    signOut: vi.fn()
  }
}))

import RootLayout, { ErrorBoundary } from '@/app/_layout'
import { RootErrorBoundary } from '@/providers/RootErrorBoundary'

// A route whose Save button runs a mutation that fails.
const FailingSave = () => {
  const { mutate } = useAppMutation({
    errorMessage: 'Could not save the item',
    key: toQueryKey({ segments: [QueryKeySegmentEnum.ITEMS] }),
    mutation: async (): Promise<string> => {
      throw new Error('boom')
    }
  })
  return <Button onPress={() => mutate(undefined)}>Save</Button>
}

describe('RootLayout', () => {
  afterEach(() => {
    useToastStore.getState().clear()
    applyTheme({ theme: ThemeEnum.DARK })
  })

  test('shows a toast added to the store over the routes', () => {
    render(<RootLayout />)

    act(() => {
      useToastStore
        .getState()
        .add({ message: 'Could not save the item', variant: 'error' })
    })

    expect(
      within(screen.getByRole('alert')).getByText(
        'Could not save the item'
      )
    ).toBeTruthy()
  })

  test("the root layout queues a mutation's toast in the toast store", async () => {
    mockRoutes.mockImplementation(() => <FailingSave />)
    render(<RootLayout />)

    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(useToastStore.getState().toasts).toEqual([
        expect.objectContaining({
          message: 'Could not save the item',
          variant: 'error'
        })
      ])
    )
    mockRoutes.mockImplementation(() => 'routes')
  })

  test('holds the splash screen through lib/bootstrap as it loads', () => {
    expect(mockHoldSplashScreen).toHaveBeenCalledOnce()
  })

  test('renders no route until the bootstrap is ready', () => {
    mockUseAppBootstrap.mockReturnValueOnce({ isReady: false })

    render(<RootLayout />)

    expect(screen.queryByText('routes')).toBeNull()
  })

  test('hands the auth provider the gateway lib/auth serves', async () => {
    mockGetSession.mockClear()

    render(<RootLayout />)

    await waitFor(() => expect(mockGetSession).toHaveBeenCalledOnce())
  })

  test('exports the root error boundary as its ErrorBoundary', () => {
    expect(ErrorBoundary).toBe(RootErrorBoundary)
  })

  test('wraps the routes in the variables of the active theme', () => {
    applyTheme({ theme: ThemeEnum.LIGHT })
    render(<RootLayout />)

    const frame = (
      screen.getByText('routes') as unknown as {
        getAttribute: (name: string) => string | null
      }
    ).getAttribute('data-style')

    expect(JSON.parse(frame ?? '{}')).toEqual({
      ...themeVars.light,
      flex: 1
    })
  })
})
