import { ANALYTICS_EVENT } from '@app/core'
import { beforeEach, expect, test, vi } from 'vitest'

import { createPostHogAnalytics } from '@/lib/analytics/createPostHogAnalytics.adapter'

// The PostHog client is replaced at its module, the seam that owns the SDK:
// `run` hands the call to `client` while it is loaded and drops it otherwise,
// as the deferred client does (its own tests prove that part).
const client = vi.hoisted(() => ({ capture: vi.fn() }))
const state = vi.hoisted(() => ({ isLoaded: true }))

vi.mock('@/lib/posthog/posthogClient.adapter', () => ({
  posthogClient: {
    run: ({
      call
    }: {
      call: (params: { client: typeof client }) => void
    }) => {
      if (state.isLoaded) call({ client })
    }
  }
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

const HOME = '/home'

beforeEach(() => {
  client.capture.mockClear()
  scrub.calls.length = 0
  state.isLoaded = true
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

test('with PostHog unavailable the event is dropped', () => {
  state.isLoaded = false

  expect(() =>
    createPostHogAnalytics().track({
      event: ANALYTICS_EVENT.SCREEN_VIEWED,
      properties: { screen: HOME }
    })
  ).not.toThrow()
  expect(client.capture).not.toHaveBeenCalled()
})
