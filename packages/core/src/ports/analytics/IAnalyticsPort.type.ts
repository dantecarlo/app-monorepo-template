import type { TrackParamsType } from '#src/ports/analytics/analyticsProperties.type'

/**
 * Product analytics, deliberately SEPARATE from IObservabilityPort. That port
 * is the error channel; product events in it would blur which volume belongs
 * to which budget and would put funnel events behind an error-shaped API. The
 * same vendor may sit under both; the contracts stay two on purpose.
 *
 * Each app instantiates it with its own closed list of control ids. With no
 * list, `TControlId` is `never` and `control_pressed` does not compile.
 */
export interface IAnalyticsPort<TControlId extends string = never> {
  track: (params: TrackParamsType<TControlId>) => void
}
