import type { IOriginGuardPort } from '#src/ports/origin-guard/IOriginGuardPort.type'
import { ORIGIN_GUARD_REASON_ENUM } from '#src/ports/origin-guard/originGuardReason.constant'

export const createPassthroughOriginGuard = (): IOriginGuardPort => ({
  assertTrustedOrigin: () => ({
    reason: ORIGIN_GUARD_REASON_ENUM.NOT_CONFIGURED,
    trusted: true
  })
})
