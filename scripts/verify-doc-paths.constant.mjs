import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NUL = '\0'
