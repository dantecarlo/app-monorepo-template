import { ANALYTICS_EVENT_ENUM } from '#src/ports/analytics/analyticsEvent.constant'
import type { AnalyticsEventType } from '#src/ports/analytics/analyticsEvent.type'

// ---------------------------------------------------------------------------
// The ONE statement of which properties each product event carries, and of
// the values each property may hold. The type of `track` derives from it
// (analyticsProperties.type.ts), and so does pickTrackedProperties, the
// run-time allowlist every adapter applies, so the two cannot drift.
//
// A property is described by one of:
//   - `values`: a closed set of strings;
//   - `type: 'string' | 'number' | 'boolean'`: an open value of that type;
//   - `type: 'controlId'`: the closed list of control ids the app's port
//     was instantiated with;
//   - `items`: a list of objects, each with the shape `items` describes.
// `optional: true` makes the property one a caller may leave out. An event
// whose entry is empty takes no properties.
// ---------------------------------------------------------------------------

export const ANALYTICS_EVENT_PROPERTIES = {
  [ANALYTICS_EVENT_ENUM.CONTROL_PRESSED]: {
    control_id: { type: 'controlId' },
    screen: { type: 'string' }
  },
  [ANALYTICS_EVENT_ENUM.SCREEN_VIEWED]: { screen: { type: 'string' } }
} as const satisfies Readonly<Record<AnalyticsEventType, object>>
