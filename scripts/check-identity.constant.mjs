import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
import { TEMPLATE_IDENTITY } from './template-identity.mjs'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const TEMPLATE_NAME = TEMPLATE_IDENTITY.product

export const TEMPLATE_SCOPE = `${TEMPLATE_IDENTITY.packageScope}/`

export const TEMPLATE_PATH_KEY = `${TEMPLATE_SCOPE}*`

export const TEMPLATE_BUNDLE = 'com.app.template'
