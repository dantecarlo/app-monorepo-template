import { type NextRequest, NextResponse } from 'next/server'

import { BAD_REQUEST_STATUS } from '@/app/api/turnstile/verify/route.constant'
import type { IVerifyRequestBody } from '@/app/api/turnstile/verify/route.type'
import { botProtection } from '@/lib/bot-protection/botProtection.adapter'

export const POST = async (
  request: NextRequest
): Promise<NextResponse> => {
  // Written in this file: check 46 of verify:security reads the route's own
  // cache declaration.
  const noStoreHeaders = { 'Cache-Control': 'no-store' }
  const body = await (request.json() as Promise<IVerifyRequestBody>).catch(
    () => undefined
  )

  if (body === undefined) {
    return NextResponse.json(
      { success: false },
      { headers: noStoreHeaders, status: BAD_REQUEST_STATUS }
    )
  }

  const token = body.token ?? ''

  const result = await botProtection.verifyToken({
    remoteIp: request.headers.get('x-forwarded-for') ?? undefined,
    token
  })

  if (!result.success) {
    return NextResponse.json(
      { errorCodes: result.errorCodes, success: false },
      { headers: noStoreHeaders, status: BAD_REQUEST_STATUS }
    )
  }

  return NextResponse.json({ success: true }, { headers: noStoreHeaders })
}
