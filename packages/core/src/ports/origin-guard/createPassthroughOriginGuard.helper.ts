import type { IOriginGuardPort } from '#src/ports/origin-guard/IOriginGuardPort.type'
import { ORIGIN_GUARD_REASON } from '#src/ports/origin-guard/originGuardReason.constant'

export const createPassthroughOriginGuard = (): IOriginGuardPort => ({
  assertTrustedOrigin: () => ({
    reason: ORIGIN_GUARD_REASON.NOT_CONFIGURED,
    trusted: true
  })
})
