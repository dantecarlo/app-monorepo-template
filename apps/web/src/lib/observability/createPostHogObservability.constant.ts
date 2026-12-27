import {
  OBSERVABILITY_LEVEL,
  type ObservabilityLevelType
} from '@app/core'

import type { PostHogLogLevelType } from '@/lib/posthog/posthogClient.type'

// The severity of each port level in a PostHog log record; PostHog names
// `warning` `warn`.
export const POSTHOG_LOG_LEVEL_BY_LEVEL: Record<
  ObservabilityLevelType,
  PostHogLogLevelType
> = {
  [OBSERVABILITY_LEVEL.DEBUG]: 'debug',
  [OBSERVABILITY_LEVEL.ERROR]: 'error',
  [OBSERVABILITY_LEVEL.FATAL]: 'fatal',
  [OBSERVABILITY_LEVEL.INFO]: 'info',
  [OBSERVABILITY_LEVEL.WARNING]: 'warn'
}
