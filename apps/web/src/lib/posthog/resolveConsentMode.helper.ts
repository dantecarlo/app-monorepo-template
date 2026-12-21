import {
  POSTHOG_CONSENT_ENV_NAME,
  POSTHOG_CONSENT_MODE
} from '@/lib/posthog/posthogClient.constant'
import type { PostHogConsentModeType } from '@/lib/posthog/posthogClient.type'

/**
 * The consent mode a setting names: `granted` when it is absent or empty.
 * Throws on any other value, a configuration error.
 */
export const resolveConsentMode = ({
  value
}: {
  value: string | undefined
}): PostHogConsentModeType => {
  const consentModes: readonly PostHogConsentModeType[] = Object.values(
    POSTHOG_CONSENT_MODE
  )
  if (!value) return POSTHOG_CONSENT_MODE.GRANTED
  const mode = consentModes.find((known) => known === value)
  if (mode) return mode
  throw new Error(
    `${POSTHOG_CONSENT_ENV_NAME} must be one of ${consentModes.join(', ')}; got "${value}".`
  )
}
