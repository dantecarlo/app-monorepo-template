import {
  type IAssertTrustedOriginParams,
  type IOriginGuardPort,
  type IOriginGuardResult,
  ORIGIN_GUARD_REASON_ENUM
} from '@app/core'

import { CF_ORIGIN_SECRET_HEADER } from '#src/cloudflare.constant'
import { isConstantTimeEqual } from '#src/constantTimeEqual.helper'
import type { ICreateCloudflareOriginGuardParams } from '#src/createCloudflareOriginGuard.type'

export const createCloudflareOriginGuard = ({
  originSecret = process.env.CF_ORIGIN_SECRET
}: ICreateCloudflareOriginGuardParams = {}): IOriginGuardPort => ({
  assertTrustedOrigin: ({
    headers
  }: IAssertTrustedOriginParams): IOriginGuardResult => {
    if (!originSecret) {
      return {
        reason: ORIGIN_GUARD_REASON_ENUM.NOT_CONFIGURED,
        trusted: true
      }
    }

    const presented = headers.get({ name: CF_ORIGIN_SECRET_HEADER })
    if (!presented) {
      return {
        reason: ORIGIN_GUARD_REASON_ENUM.MISSING_HEADER,
        trusted: false
      }
    }

    if (!isConstantTimeEqual({ expected: originSecret, presented })) {
      return {
        reason: ORIGIN_GUARD_REASON_ENUM.MISMATCH,
        trusted: false
      }
    }

    return { trusted: true }
  }
})
