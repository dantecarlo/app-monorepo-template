import {
  type IAddBreadcrumbParams,
  type ICaptureErrorParams,
  type ICaptureMessageParams,
  type IObservabilityPort,
  type ISetUserParams,
  OBSERVABILITY_LEVEL,
  scrubPII
} from '@app/core'
import * as Sentry from '@sentry/react-native'

import {
  DEFAULT_SENTRY_ENVIRONMENT,
  SEVERITY_BY_LEVEL
} from '@/lib/observability/createSentryObservability.constant'

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN

const isEnabled = (): boolean => !!dsn

Sentry.init({
  beforeBreadcrumb: (breadcrumb) => scrubPII({ input: breadcrumb }),
  beforeSend: (event) => scrubPII({ input: event }),
  dsn,
  enabled: isEnabled(),
  environment:
    process.env.EXPO_PUBLIC_APP_ENV ?? DEFAULT_SENTRY_ENVIRONMENT
})

export const createSentryObservability = (): IObservabilityPort => ({
  addBreadcrumb: ({
    category,
    data,
    level = OBSERVABILITY_LEVEL.INFO,
    message
  }: IAddBreadcrumbParams): void => {
    if (!isEnabled()) return
    Sentry.addBreadcrumb({
      category,
      data: data ? scrubPII({ input: data }) : undefined,
      level: SEVERITY_BY_LEVEL[level],
      message
    })
  },

  captureError: ({ context, error }: ICaptureErrorParams): void => {
    if (!isEnabled()) return
    Sentry.captureException(error, {
      extra: context ? scrubPII({ input: context }) : undefined
    })
  },

  captureMessage: ({
    context,
    level = OBSERVABILITY_LEVEL.INFO,
    message
  }: ICaptureMessageParams): void => {
    if (!isEnabled()) return
    Sentry.captureMessage(message, {
      extra: context ? scrubPII({ input: context }) : undefined,
      level: SEVERITY_BY_LEVEL[level]
    })
  },

  setUser: ({ user }: ISetUserParams): void => {
    if (!isEnabled()) return
    Sentry.setUser(user ? scrubPII({ input: user }) : null)
  }
})
