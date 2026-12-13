import type { OBSERVABILITY_LEVEL_ENUM } from '#src/ports/observability/observabilityLevel.constant'

export type ObservabilityLevelType =
  (typeof OBSERVABILITY_LEVEL_ENUM)[keyof typeof OBSERVABILITY_LEVEL_ENUM]
