import {
  ObservabilityLevelEnum,
  type ObservabilityLevelType
} from '@app/core'

import type { SentrySeverityType } from '@/lib/observability/createSentryObservability.type'

export const SEVERITY_BY_LEVEL: Record<
  ObservabilityLevelType,
  SentrySeverityType
> = {
  [ObservabilityLevelEnum.DEBUG]: 'debug',
  [ObservabilityLevelEnum.ERROR]: 'error',
  [ObservabilityLevelEnum.FATAL]: 'fatal',
  [ObservabilityLevelEnum.INFO]: 'info',
  [ObservabilityLevelEnum.WARNING]: 'warning'
}
