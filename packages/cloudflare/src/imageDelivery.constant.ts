export const CLOUDFLARE_IMAGES_DELIVERY_BASE = 'https://imagedelivery.net'

export const CLOUDFLARE_IMAGES_DEFAULT_VARIANT = 'public'

export const R2_DEFAULT_PUBLIC_BASE = ''

export const SIGNED_URL_EXPIRY_QUERY_KEY = 'exp'

export const SIGNED_URL_SIGNATURE_QUERY_KEY = 'sig'

export const UNIX_SECONDS_PATTERN = /^\d+$/

export const HMAC_HEX_SIGNATURE_PATTERN = /^[0-9a-f]{64}$/

export const HMAC_SIGN_ALGORITHM = 'HMAC'

export const HMAC_HASH_ALGORITHM = 'SHA-256'

export const HMAC_KEY_USAGE = 'sign'

export const HMAC_HEX_RADIX = 16

// A byte's hex is two digits, padded on the left with this one.
export const HMAC_HEX_PAD = '0'

// The key Web Crypto imports is the secret's raw bytes.
export const HMAC_KEY_FORMAT = 'raw'

// The separator between a signed URL's path and its query.
export const URL_QUERY_SEPARATOR = '?'

export const SECONDS_TO_MILLISECONDS = 1000
