import type { OBSERVABILITY_LEVEL } from '#src/ports/observability/observabilityLevel.constant'

export type ObservabilityLevelType =
  (typeof OBSERVABILITY_LEVEL)[keyof typeof OBSERVABILITY_LEVEL]
