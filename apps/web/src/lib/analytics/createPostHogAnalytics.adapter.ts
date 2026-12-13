import {
  type IAnalyticsPort,
  pickTrackedProperties,
  scrubPII,
  type TrackParamsType
} from '@app/core'

import { posthogClient } from '@/lib/posthog/posthogClient.adapter'

/**
 * PostHog adapter for IAnalyticsPort: product events, on the SAME client the
 * observability adapter uses, so both ports share one session and one
 * identity. The event name comes from the closed list of @app/core; its
 * properties keep only what the event's shape allows (pickTrackedProperties),
 * then pass through scrubPII. The client makes the call at once while the SDK
 * is loaded, holds it while the SDK loads, and drops it while nothing is
 * loading: without a key, on the server, and in opt-in mode without a grant.
 * `TControlId` is the app's closed list of control ids; with none,
 * `control_pressed` does not compile.
 */
export const createPostHogAnalytics = <
  TControlId extends string = never
>(): IAnalyticsPort<TControlId> => ({
  track: ({ event, properties }: TrackParamsType<TControlId>): void => {
    const scrubbed = properties
      ? scrubPII({ input: pickTrackedProperties({ event, properties }) })
      : undefined
    posthogClient.run({
      call: ({ client }) => {
        client.capture(event, scrubbed)
      }
    })
  }
})
