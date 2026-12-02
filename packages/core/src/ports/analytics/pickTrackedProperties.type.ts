import type { AnalyticsEventType } from '#src/ports/analytics/analyticsEvent.type'

export interface IPickTrackedPropertiesParams {
  event: AnalyticsEventType
  properties: Readonly<Record<string, unknown>>
}
