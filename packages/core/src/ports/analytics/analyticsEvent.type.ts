import type { ANALYTICS_EVENT_ENUM } from '#src/ports/analytics/analyticsEvent.constant'

export type AnalyticsEventType =
  (typeof ANALYTICS_EVENT_ENUM)[keyof typeof ANALYTICS_EVENT_ENUM]
