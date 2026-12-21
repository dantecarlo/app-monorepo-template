export const DATA_ACCESS_FINDING = Object.freeze({
  ADAPTER_BY_HAND: 'adapterByHand',
  BRANCH_ON_ERROR: 'branchOnError',
  EMPTY_ID_FALLBACK: 'emptyIdFallback',
  ERROR_IN_SERVICE: 'errorInService',
  THROW_IN_SERVICE: 'throwInService',
  TRY_IN_SERVICE: 'tryInService',
  VENDOR_IN_SEAM_TYPE: 'vendorInSeamType'
})

export const ERROR_NAME = 'error'

export const ERROR_CONSTRUCTORS = new Set(['AppError', 'Error'])

export const SERVICES_SOURCE_RE = /(?:^|\/)services(?:\/|$)/u

export const ADAPTER_NAME_RE = /^adapt[A-Z]/u

export const ADAPTER_OPTION = 'adapter'

export const ID_NAME_RE = /(?:^id|Id|_id)$/u

export const FALLBACK_OPERATORS = new Set(['??', '||'])

export const SEAM_TYPE_RE =
  /^apps\/[^/]+\/src\/lib\/(?:[^/]+\/)*[^/]+\.type\.ts$/u

export const TEST_SEGMENT_RE = /(?:^|\/)(?:__tests__|__mocks__)\//u
