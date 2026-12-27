import type {
  IBotProtectionPort,
  IBotVerificationResult,
  IVerifyTokenParams
} from '@app/core'

import {
  MISSING_SECRET_PRODUCTION_ERROR,
  PRODUCTION_ENV,
  TURNSTILE_ERROR_CODES_FIELD,
  TURNSTILE_MISSING_SECRET_LOG,
  TURNSTILE_REMOTE_IP_FIELD,
  TURNSTILE_RESPONSE_FIELD,
  TURNSTILE_SECRET_FIELD,
  TURNSTILE_SITEVERIFY_METHOD,
  TURNSTILE_SITEVERIFY_URL
} from '#src/cloudflare.constant'
import type {
  ICreateTurnstileBotProtectionParams,
  ISiteverifyResponse
} from '#src/createTurnstileBotProtection.type'

const toResult = ({
  dto
}: {
  dto: ISiteverifyResponse
}): IBotVerificationResult => ({
  challengeTs: dto.challenge_ts,
  errorCodes: dto[TURNSTILE_ERROR_CODES_FIELD],
  hostname: dto.hostname,
  success: dto.success
})

export const createTurnstileBotProtection = ({
  secretKey = process.env.TURNSTILE_SECRET_KEY
}: ICreateTurnstileBotProtectionParams = {}): IBotProtectionPort => ({
  verifyToken: async ({
    remoteIp,
    token
  }: IVerifyTokenParams): Promise<IBotVerificationResult> => {
    if (!secretKey) {
      // Dev/CI may run without a secret. Production must NOT silently allow
      // every request through — fail CLOSED and surface the misconfiguration.
      if (process.env.NODE_ENV === PRODUCTION_ENV) {
        console.error(TURNSTILE_MISSING_SECRET_LOG)
        return {
          errorCodes: [MISSING_SECRET_PRODUCTION_ERROR],
          success: false
        }
      }
      return { success: true }
    }

    const body = new URLSearchParams()
    body.set(TURNSTILE_SECRET_FIELD, secretKey)
    body.set(TURNSTILE_RESPONSE_FIELD, token)
    if (remoteIp) body.set(TURNSTILE_REMOTE_IP_FIELD, remoteIp)

    const response = await fetch(TURNSTILE_SITEVERIFY_URL, {
      body,
      method: TURNSTILE_SITEVERIFY_METHOD
    })
    const dto = (await response.json()) as ISiteverifyResponse
    return toResult({ dto })
  }
})
