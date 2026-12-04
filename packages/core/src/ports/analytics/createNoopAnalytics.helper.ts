import type { IAnalyticsPort } from '#src/ports/analytics/IAnalyticsPort.type'

// The port an app without an analytics provider runs on: it accepts every
// event of the closed list and sends nothing.
export const createNoopAnalytics = <
  TControlId extends string = never
>(): IAnalyticsPort<TControlId> => ({
  track: () => undefined
})
