import type { ORIGIN_GUARD_REASON } from '#src/ports/origin-guard/originGuardReason.constant'

export type OriginGuardReasonType =
  (typeof ORIGIN_GUARD_REASON)[keyof typeof ORIGIN_GUARD_REASON]
