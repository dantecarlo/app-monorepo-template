import type { CONSENT_STATUS } from '#src/ports/consent/consentStatus.constant'

export type ConsentStatusType =
  (typeof CONSENT_STATUS)[keyof typeof CONSENT_STATUS]
