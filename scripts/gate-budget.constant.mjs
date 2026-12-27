import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const BUDGET_KEY = 'gateBudget'

export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const BYTES_PER_GB = 1_073_741_824

export const TENTHS = 10

export const SHOWN_COMMAND = 120

export const LISTING_BOUND_MS = 30_000

export const UNICODE = 'u'
