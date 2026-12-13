import { AnalyticsEventEnum } from '@app/core'
import { expect, test, vi } from 'vitest'

import { analytics } from '@/lib/analytics/analytics.adapter'

// The PostHog client is replaced at its module, the seam that owns the SDK.
const client = vi.hoisted(() => ({ capture: vi.fn() }))

vi.mock('@/lib/posthog/posthogClient.adapter', () => ({
  posthogClient: {
    run: ({
      call
    }: {
      call: (params: { client: typeof client }) => void
    }) => call({ client })
  }
}))

test('the seam binds the PostHog adapter on the client observability uses', () => {
  analytics.track({
    event: AnalyticsEventEnum.SCREEN_VIEWED,
    properties: { screen: '/home' }
  })

  expect(client.capture).toHaveBeenCalledExactlyOnceWith(
    AnalyticsEventEnum.SCREEN_VIEWED,
    { screen: '/home' }
  )
})
