import type { ANALYTICS_EVENT } from '#src/ports/analytics/analyticsEvent.constant'

export type AnalyticsEventType =
  (typeof ANALYTICS_EVENT)[keyof typeof ANALYTICS_EVENT]
