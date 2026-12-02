import type { TrackParamsType } from '#src/ports/analytics/analyticsProperties.type'

/**
 * Sends product events, apart from the errors IObservabilityPort reports
 * (docs/decisions/0003-product-analytics-port.md).
 *
 * Each app instantiates it with its own closed list of control ids. With no
 * list, `TControlId` is `never` and `control_pressed` does not compile.
 */
export interface IAnalyticsPort<TControlId extends string = never> {
  track: (params: TrackParamsType<TControlId>) => void
}
