// ---------------------------------------------------------------------------
// The one reader of the literals contract (harness/literals LIT-27), shared by
// the literal rules, the keys gate and the report, so none keeps a repository
// path of its own. It fails closed: a contract it cannot read, that lacks a
// field, holds one it does not know, gives a field the wrong shape or names a
// kind the classifier does not have, reads as no contract, with one finding
// per fault naming the file.
// ---------------------------------------------------------------------------

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { LITERAL_KIND } from './literal.constant.mjs'
import {
  COMMENT_FIELD,
  FIELD_SHAPE,
  LITERALS_CONTRACT_FIELDS,
  LITERALS_CONTRACT_FILE,
  TEXT_ENCODING
} from './literals-contract.constant.mjs'

export { LITERALS_CONTRACT_FILE } from './literals-contract.constant.mjs'

// The kinds the classifier refuses, the only ones `homes` may name.
const knownKinds = new Set(Object.values(LITERAL_KIND))

const isText = ({ value }) => typeof value === 'string' && value.trim() !== ''

const isPlainObject = ({ value }) =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const holdsTexts = ({ value }) =>
  isPlainObject({ value }) &&
  Object.values(value).every((text) => isText({ value: text }))

const shapeHolds = {
  [FIELD_SHAPE.KIND_MAP]: holdsTexts,
  [FIELD_SHAPE.NAMED_TEXTS]: holdsTexts,
  [FIELD_SHAPE.TEXT]: isText
}

const finding = ({ detail }) => `${LITERALS_CONTRACT_FILE}: ${detail}`

const fieldFindings = ({ contract }) =>
  Object.entries(LITERALS_CONTRACT_FIELDS).flatMap(([field, shape]) => {
    if (!Object.hasOwn(contract, field)) {
      return [finding({ detail: `lacks the field ${field}` })]
    }
    return shapeHolds[shape]({ value: contract[field] })
      ? []
      : [finding({ detail: `${field} is not ${shape}` })]
  })

const unknownFieldFindings = ({ contract }) =>
  Object.keys(contract)
    .filter(
      (field) =>
        field !== COMMENT_FIELD && !Object.hasOwn(LITERALS_CONTRACT_FIELDS, field)
    )
    .map((field) =>
      finding({ detail: `holds the field ${field}, which it does not know` })
    )

const unknownKindFindings = ({ contract }) =>
  isPlainObject({ value: contract.homes })
    ? Object.keys(contract.homes)
        .filter((kind) => !knownKinds.has(kind))
        .map((kind) =>
          finding({
            detail: `homes names ${kind}, a kind the classifier does not have`
          })
        )
    : []

// `{ contract, findings }` for a contract's text: the contract when it holds,
// else null with every fault found.
export const parseLiteralsContract = ({ text }) => {
  const contract = (() => {
    try {
      return JSON.parse(text)
    } catch {
      return null
    }
  })()
  if (!isPlainObject({ value: contract })) {
    return { contract: null, findings: [finding({ detail: 'is not a JSON object' })] }
  }
  const findings = [
    ...unknownFieldFindings({ contract }),
    ...fieldFindings({ contract }),
    ...unknownKindFindings({ contract })
  ]
  return { contract: findings.length === 0 ? contract : null, findings }
}

// `{ contract, findings }` for the contract of the repository at `root`.
export const readLiteralsContract = ({ root }) => {
  const text = (() => {
    try {
      return readFileSync(join(root, LITERALS_CONTRACT_FILE), TEXT_ENCODING)
    } catch {
      return null
    }
  })()
  return text === null
    ? { contract: null, findings: [finding({ detail: 'cannot be read' })] }
    : parseLiteralsContract({ text })
}
