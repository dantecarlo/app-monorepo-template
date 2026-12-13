export const REDACTED = '[redacted]'

export const CIRCULAR = '[circular]'

export const NON_ALPHANUMERIC = /[^a-z0-9]/g

export const PII_KEYS: ReadonlySet<string> = new Set([
  'access_token',
  'accesstoken',
  'apikey',
  'authorization',
  'cookie',
  'email',
  'full_name',
  'fullname',
  'jwt',
  'password',
  'payer_name',
  'payername',
  'phone',
  'phonenumber',
  'raw_text',
  'rawtext',
  'refresh_token',
  'secret',
  'session',
  'set-cookie',
  'token',
  'xapikey'
])
