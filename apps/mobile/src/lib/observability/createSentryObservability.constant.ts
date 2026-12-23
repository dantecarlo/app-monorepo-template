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

// The environment a build reports when EXPO_PUBLIC_APP_ENV is unset.
export const DEFAULT_SENTRY_ENVIRONMENT = 'development'
