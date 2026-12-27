import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { APPROVAL_PLACEHOLDER } from './approvals.constant.mjs'
export const HERE = dirname(fileURLToPath(import.meta.url))

export const OWN_ROOT = resolve(HERE, '..', '..', '..')

export const NAME = 'write-guard:approval'

export const USAGE = `Usage: pnpm ${NAME} ${APPROVAL_PLACEHOLDER}`

export const RECORD_PATH =
  /^(?<root>.+)\/openspec\/changes\/(?<change>[^/]+)\/approval\.json$/iu

export const ARCHIVE_FOLDER = 'archive'

export const NOT_COVERED =
  'NOT covered: a file a policy entry marks approvable: false, an ' +
  'approval record, a .git, a user-level file and a folder written whole ' +
  'still ask, and so does a checkout other than this one.'
