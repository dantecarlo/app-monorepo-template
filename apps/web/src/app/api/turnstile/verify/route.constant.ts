export const BAD_REQUEST_STATUS = 400

// The header the edge names the client's address in.
export const FORWARDED_FOR_HEADER = 'x-forwarded-for'

// The headers of every answer: a verification is never cached.
export const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' } as const
