import {
  POST_HOG_CONSENT_MODE_ENUM,
  POSTHOG_CONSENT_ENV_NAME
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
    POST_HOG_CONSENT_MODE_ENUM
  )
  if (!value) return POST_HOG_CONSENT_MODE_ENUM.GRANTED
  const mode = consentModes.find((known) => known === value)
  if (mode) return mode
  throw new Error(
    `${POSTHOG_CONSENT_ENV_NAME} must be one of ${consentModes.join(', ')}; got "${value}".`
  )
}
