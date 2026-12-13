import {
  OBSERVABILITY_LEVEL,
  type ObservabilityLevelType
} from '@app/core'

import type { SentrySeverityType } from '@/lib/observability/createSentryObservability.type'

export const SEVERITY_BY_LEVEL: Record<
  ObservabilityLevelType,
  SentrySeverityType
> = {
  [OBSERVABILITY_LEVEL.DEBUG]: 'debug',
  [OBSERVABILITY_LEVEL.ERROR]: 'error',
  [OBSERVABILITY_LEVEL.FATAL]: 'fatal',
  [OBSERVABILITY_LEVEL.INFO]: 'info',
  [OBSERVABILITY_LEVEL.WARNING]: 'warning'
}
