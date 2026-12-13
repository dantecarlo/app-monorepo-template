import type { CONSENT_STATUS_ENUM } from '#src/ports/consent/consentStatus.constant'

export type ConsentStatusType =
  (typeof CONSENT_STATUS_ENUM)[keyof typeof CONSENT_STATUS_ENUM]
