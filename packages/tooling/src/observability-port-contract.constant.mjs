export const RAW_EMAIL = 'contract.person@example.com'

export const KEPT_VALUE = 'contract-kept-value'

export const USER_ID = 'contract-user-id'

export const ERROR_MESSAGE = 'contract error'

export const MESSAGE = 'contract message'

export const CATEGORY = 'contract'

export const LEVEL_INFO = 'info'

export const LEVEL_WARNING = 'warning'

export const PII_PAYLOAD = Object.freeze({ email: RAW_EMAIL, kept: KEPT_VALUE })

export const PII_USER = Object.freeze({ email: RAW_EMAIL, id: USER_ID })

// What each case calls the adapter it checks, in its failure messages.
export const CONTRACT_SUBJECT = Object.freeze({
  ADD_BREADCRUMB: 'addBreadcrumb',
  CAPTURE_ERROR: 'captureError',
  CAPTURE_MESSAGE: 'captureMessage',
  DISABLED_PROVIDER: 'a disabled provider',
  SET_USER: 'setUser'
})

// The title of each case, as the caller's runner prints it.
export const CONTRACT_TITLE = Object.freeze({
  ADD_BREADCRUMB: 'addBreadcrumb hands on the data with its PII scrubbed',
  CAPTURE_ERROR: 'captureError hands on the context with its PII scrubbed',
  CAPTURE_MESSAGE:
    'captureMessage hands on the context with its PII scrubbed',
  DISABLED_SAFE: 'every method is safe while the provider is disabled',
  SET_USER: 'setUser hands on the user with its PII scrubbed and its id kept',
  SET_USER_NULL: 'setUser(null) clears the user'
})

// Why a case fails, each built from the subject it names.
export const contractFailure = Object.freeze({
  deliveredPayload: ({ what }) => `${what} handed a payload to the provider`,
  heldUser: ({ what }) => `${what} left the provider holding a user`,
  rawPii: ({ what }) => `${what} handed raw PII to the provider`,
  scrubbedNotDelivered: ({ what }) =>
    `${what}: the scrubbed payload did not reach the provider`,
  threwWhileDisabled: ({ message }) =>
    `a method threw while the provider is disabled: ${message}`
})

// Why the setUser(null) case fails.
export const STILL_HOLDS_USER_FAILURE =
  'after setUser(null) the provider still holds a user'

// The message of the error a failing case throws.
export const contractError = ({ message }) =>
  `observability port contract: ${message}`
