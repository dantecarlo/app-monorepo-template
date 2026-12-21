// The PostHog client as this app uses it: the calls the observability and
// consent adapters make. posthogClient.adapter.ts, the one file that imports
// the SDK, assigns the SDK's client to it, so a call the SDK drops or renames
// fails the type check there.

import type { POSTHOG_CONSENT_MODE } from '@/lib/posthog/posthogClient.constant'

export type PostHogConsentModeType =
  (typeof POSTHOG_CONSENT_MODE)[keyof typeof POSTHOG_CONSENT_MODE]

// Every severity PostHog accepts; the port maps onto all of them but `trace`.
export type PostHogLogLevelType =
  | 'debug'
  | 'error'
  | 'fatal'
  | 'info'
  | 'trace'
  | 'warn'

export type PostHogPropertiesType = Record<string, unknown>

export interface IPostHogLogRecord {
  attributes?: PostHogPropertiesType
  body: string
  level?: PostHogLogLevelType
}

export interface IPostHogClient {
  addExceptionStep(
    message: string,
    properties?: PostHogPropertiesType
  ): void
  capture(event: string, properties?: PostHogPropertiesType): void
  captureException(
    error: unknown,
    properties?: PostHogPropertiesType
  ): unknown
  captureLog(record: IPostHogLogRecord): void
  identify(distinctId: string, properties?: PostHogPropertiesType): void
  optIn(): Promise<void>
  optOut(): Promise<void>
  reset(propertiesToKeep?: string[]): void
}
