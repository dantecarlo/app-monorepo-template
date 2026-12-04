// The CLOSED vocabulary of product events. A union, not a free string, so the
// type IS the allowlist: adding an event means touching this file, and it
// shows in the diff. Every name below leaves the device, so "what do we send?"
// is answered by reading this file and ANALYTICS_EVENT_PROPERTIES.
//
// The template ships only the events every product has. A project adds its
// own here, as `object_action` in snake_case, with its entry in
// analyticsProperties.constant.ts and its row in docs/analytics.md.

export const AnalyticsEventEnum = {
  /**
   * A control was pressed. Carries `control_id`, an id of the closed list of
   * the app whose port sent it, and `screen`, the route it was pressed on.
   * Never its label or any value the person typed.
   */
  CONTROL_PRESSED: 'control_pressed',
  /**
   * A screen was shown. Carries `screen`: the route with every id replaced by
   * `:id`, never a raw path that holds one.
   */
  SCREEN_VIEWED: 'screen_viewed'
} as const

export type AnalyticsEventType =
  (typeof AnalyticsEventEnum)[keyof typeof AnalyticsEventEnum]
