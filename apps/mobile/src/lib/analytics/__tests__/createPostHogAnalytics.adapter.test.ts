import { ANALYTICS_EVENT } from '@app/core'
import { beforeEach, expect, test, vi } from 'vitest'

import { createPostHogAnalytics } from '@/lib/analytics/createPostHogAnalytics.adapter'

// The PostHog client is replaced at its module, the seam that owns the SDK:
// the app holds `client` while `state.isHeld`, and no client otherwise.
const client = vi.hoisted(() => ({ capture: vi.fn() }))
const state = vi.hoisted(() => ({ isHeld: true }))

vi.mock('@/lib/posthog/posthogClient.adapter', () => ({
  getPostHogClient: () => (state.isHeld ? client : undefined)
}))

// scrubPII is observed, never replaced: the adapter's call reaches the real one.
const scrub = vi.hoisted(() => ({ calls: [] as unknown[] }))

vi.mock('@app/core', async (importOriginal) => {
  const core = await importOriginal<typeof import('@app/core')>()
  return {
    ...core,
    scrubPII: <T>({ input }: { input: T }): T => {
      scrub.calls.push(input)
      return core.scrubPII({ input })
    }
  }
})

const HOME = '/(tabs)/home'

beforeEach(() => {
  client.capture.mockClear()
  scrub.calls.length = 0
  state.isHeld = true
})

test('an event leaves with only the properties its shape allows', () => {
  // Built before the call, so the compiler's excess-property check never
  // sees it: only the run time can drop the undeclared key.
  const properties = { screen: HOME, undeclared: 'leaks' }

  createPostHogAnalytics().track({
    event: ANALYTICS_EVENT.SCREEN_VIEWED,
    properties
  })

  expect(client.capture).toHaveBeenCalledExactlyOnceWith(
    ANALYTICS_EVENT.SCREEN_VIEWED,
    { screen: HOME }
  )
})

test('the properties that survive the shape pass through scrubPII', () => {
  const properties = { screen: HOME, undeclared: 'leaks' }

  createPostHogAnalytics().track({
    event: ANALYTICS_EVENT.SCREEN_VIEWED,
    properties
  })

  // scrubPII reads what the shape kept, and PostHog gets what it returns.
  expect(scrub.calls).toEqual([{ screen: HOME }])
  expect(client.capture).toHaveBeenCalledExactlyOnceWith(
    ANALYTICS_EVENT.SCREEN_VIEWED,
    { screen: HOME }
  )
})

test('with no PostHog client the event is dropped', () => {
  state.isHeld = false

  expect(() =>
    createPostHogAnalytics().track({
      event: ANALYTICS_EVENT.SCREEN_VIEWED,
      properties: { screen: HOME }
    })
  ).not.toThrow()
  expect(client.capture).not.toHaveBeenCalled()
})
