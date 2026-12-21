export const GUARD_NAME = 'originGuard'

export const GUARD_CALL = 'assertTrustedOrigin'

export const TRUSTED_KEY = 'trusted'

export const STATUS_KEY = 'status'

export const FORBIDDEN_STATUS = 403

// The function Next.js runs before a request, by the names it has had.
export const ENTRY_NAMES = ['middleware', 'proxy']

export const RESPONSE_CLASSES = ['NextResponse', 'Response']

export const ORIGIN_LOCK_GAP = Object.freeze({
  NO_CALL: `Does not call ${GUARD_NAME}.${GUARD_CALL}`,
  NO_IMPORT: `Does not import ${GUARD_NAME}`,
  NO_REFUSAL:
    `Does not answer ${FORBIDDEN_STATUS} to an untrusted request before ` +
    `anything else returns. Write it in the shape this check reads: ` +
    `const { ${TRUSTED_KEY} } = ${GUARD_NAME}.${GUARD_CALL}(…), then ` +
    `if (!${TRUSTED_KEY}) return new NextResponse(null, { ${STATUS_KEY}: … }), ` +
    `the status a number or a constant that holds one`,
  UNREADABLE: 'The file could not be read'
})
