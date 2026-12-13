import type { ORIGIN_GUARD_REASON_ENUM } from '#src/ports/origin-guard/originGuardReason.constant'

export type OriginGuardReasonType =
  (typeof ORIGIN_GUARD_REASON_ENUM)[keyof typeof ORIGIN_GUARD_REASON_ENUM]
