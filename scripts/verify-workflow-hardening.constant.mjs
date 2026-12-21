import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const ROOT_FLAG = '--root'

export const NOT_FOUND = -1

export const WORKFLOWS = '.github/workflows'

export const PERMISSIONS = 'permissions'

export const SCOPE_VALUES = new Set(['read', 'write', 'none'])

export const WRITE = 'write'

export const BLANKET = new Set(['read-all', 'write-all'])

export const NO_SCOPES = '{}'

export const TARGET_EVENT = 'pull_request_target'

export const CHECKOUT = /^actions\/checkout(?:@|$)/iu

export const CHECKOUT_INPUTS = new Set(['ref', 'repository'])

export const HEAD_REF =
  /github\s*\.\s*event\s*\.\s*pull_request\s*\.\s*(?:head\b|merge_commit_sha\b)|github\s*\.\s*head_ref\b|refs\/pull\//iu

export const HEAD_FETCH =
  /\bgh\s+pr\s+checkout\b|\brefs\/pull\/|\bpull\/[^/\s]+\/(?:head|merge)\b/iu

export const EXPRESSION = /\$\{\{(?<inner>.*?)\}\}/gu

export const UNTRUSTED =
  /\bgithub\s*(?:\.\s*event\b|\[\s*['"]event['"]\s*\]|\.\s*head_ref\b|\[\s*['"]head_ref['"]\s*\])/u
