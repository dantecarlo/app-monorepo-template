import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const PATH_SEPARATOR = '\0'

export const GIT_OUTPUT_LIMIT = 64 * 1024 * 1024
