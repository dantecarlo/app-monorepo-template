import {
  type IAnalyticsPort,
  pickTrackedProperties,
  scrubPII,
  type TrackParamsType
} from '@app/core'

import { getPostHogClient } from '@/lib/posthog/posthogClient.adapter'

/**
 * PostHog adapter for IAnalyticsPort: product events, on the SAME client the
 * observability adapter uses, so both ports share one session and one
 * identity. The event name comes from the closed list of @app/core; its
 * properties keep only what the event's shape allows (pickTrackedProperties),
 * then pass through scrubPII. A no-op while the app holds no PostHog client:
 * without a key, and in opt-in mode before a grant and after a revoke.
 * `TControlId` is the app's closed list of control ids; with none,
 * `control_pressed` does not compile.
 */
export const createPostHogAnalytics = <
  TControlId extends string = never
>(): IAnalyticsPort<TControlId> => ({
  track: ({ event, properties }: TrackParamsType<TControlId>): void => {
    const client = getPostHogClient()
    if (!client) return
    client.capture(
      event,
      properties
        ? scrubPII({ input: pickTrackedProperties({ event, properties }) })
        : undefined
    )
  }
})
