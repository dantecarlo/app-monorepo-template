import {
  ObservabilityLevelEnum,
  type ObservabilityLevelType
} from '@app/core'

// The Sentry severity of each port level.
export const SEVERITY_BY_LEVEL = {
  [ObservabilityLevelEnum.DEBUG]: 'debug',
  [ObservabilityLevelEnum.ERROR]: 'error',
  [ObservabilityLevelEnum.FATAL]: 'fatal',
  [ObservabilityLevelEnum.INFO]: 'info',
  [ObservabilityLevelEnum.WARNING]: 'warning'
} as const satisfies Record<ObservabilityLevelType, string>
