import {
  OBSERVABILITY_LEVEL,
  type ObservabilityLevelType
} from '@app/core'

// The Sentry severity of each port level.
export const SEVERITY_BY_LEVEL = {
  [OBSERVABILITY_LEVEL.DEBUG]: 'debug',
  [OBSERVABILITY_LEVEL.ERROR]: 'error',
  [OBSERVABILITY_LEVEL.FATAL]: 'fatal',
  [OBSERVABILITY_LEVEL.INFO]: 'info',
  [OBSERVABILITY_LEVEL.WARNING]: 'warning'
} as const satisfies Record<ObservabilityLevelType, string>
