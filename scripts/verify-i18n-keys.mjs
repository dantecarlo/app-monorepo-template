#!/usr/bin/env node
// ---------------------------------------------------------------------------
// verify-i18n-keys — the translation catalogs mirror the code
// (harness/literals LIT-15 to LIT-17).
//
// Every key hangs from the block that owns its text. Its root is the id of a
// layer the layer contract gives blocks, and its next segment a block of that
// layer in some app, a block's child that holds blocks continuing the path
// (`screens.<Screen>.components.<Component>`); or its root is one the literals
// contract shares (`helper`, `brand`). Every key is named by a source file,
// whole or as a template literal's leading text. A block segment is cased as
// the contract cases its layer's blocks, and every other segment in
// camelCase, but a numeric index and a snake_case enum value.
//
// Paths come from the contracts alone: the catalogs folder, the shared roots
// and the layers. It is left out of `pnpm validate` until the sequel change
// of open question Q9 moves the catalog's keys; its suite runs there.
//
// Usage:
//   node scripts/verify-i18n-keys.mjs [--root <directory>]
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { argv } from 'node:process'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

import {
  layerOf,
  matchesCasing,
  readArchitecture
} from '../eslint-local-rules/architecture.detect.mjs'
import { readLiteralsContract } from '../eslint-local-rules/literals-contract.detect.mjs'
import { defineGate, reportGate } from './gate/gate.mjs'
import { sourceFilesOf } from './report-literals.mjs'
import {
  APPS_FOLDER,
  CAMEL_SEGMENT,
  CATALOG_FILE,
  CATALOG_IMPORT,
  CLAIMS,
  GATE_ID,
  KEY_RULE,
  KEY_TEMPLATE_HEAD,
  KEY_TEXT,
  MEMBER_CHAIN,
  NOT_COVERED,
  NUMERIC_SEGMENT,
  REPO_ROOT,
  SNAKE_SEGMENT,
  SOURCE_FOLDER,
  TEXT_ENCODING
} from './verify-i18n-keys.constant.mjs'

const subfolders = ({ dir }) =>
  existsSync(dir)
    ? readdirSync(dir).filter((entry) => statSync(join(dir, entry)).isDirectory())
    : []

// Every leaf path of a catalog shape: a dot-joined path to a message.
const leavesOf = ({ path = [], shape }) =>
  Object.entries(shape).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? leavesOf({ path: [...path, key], shape: value })
      : [[...path, key].join('.')]
  )

const readCatalogs = ({ contract, root }) => {
  const folder = join(root, contract.catalogs)
  return existsSync(folder)
    ? readdirSync(folder)
        .filter((entry) => CATALOG_FILE.test(entry))
        .map((entry) => JSON.parse(readFileSync(join(folder, entry), TEXT_ENCODING)))
    : []
}

// The blocks of every block layer, across the apps: `<Block>`, and
// `<Block>.<child>.<ChildBlock>` for a child that holds blocks.
const readBlocks = ({ architecture, root }) => {
  const sources = subfolders({ dir: join(root, APPS_FOLDER) }).map((app) =>
    join(root, APPS_FOLDER, app, SOURCE_FOLDER)
  )
  return new Map(
    (architecture?.layers ?? [])
      .filter((layer) => layer.block)
      .map((layer) => [
        layer.id,
        new Set(
          sources.flatMap((src) =>
            subfolders({ dir: join(src, ...layer.folder.split('/')) })
              .filter(
                (name) =>
                  layerOf({ contract: architecture, srcPath: `${layer.folder}/${name}/x` })
                    ?.layer.id === layer.id
              )
              .flatMap((name) => [
                name,
                ...Object.entries(layer.block.children ?? {})
                  .filter(([, shape]) => shape)
                  .flatMap(([child]) =>
                    subfolders({
                      dir: join(src, ...layer.folder.split('/'), name, child)
                    }).map((sub) => `${name}.${child}.${sub}`)
                  )
              ])
          )
        )
      ])
  )
}

const matchesOf = ({ pattern, text }) => [...text.matchAll(pattern)].map(([, value]) => value)

// The keys a source text names whole, the template heads that prefix keys,
// and the member chains read off an imported catalog.
const usesOf = ({ text }) => ({
  heads: matchesOf({ pattern: KEY_TEMPLATE_HEAD, text }),
  keys: [
    ...matchesOf({ pattern: KEY_TEXT, text }),
    ...matchesOf({ pattern: CATALOG_IMPORT, text }).flatMap((binding) =>
      matchesOf({ pattern: new RegExp(`\\b${binding}${MEMBER_CHAIN}`, 'gu'), text })
    )
  ]
})

// Everything the gate judges, read from `root`.
export const readKeysContext = ({ root }) => {
  const { contract, findings } = readLiteralsContract({ root })
  if (contract === null) return { contractFindings: findings, keys: [], sources: 0 }
  const architecture = readArchitecture({ root })
  const files = sourceFilesOf({ root })
  const uses = files.map((path) => usesOf({ text: readFileSync(join(root, path), TEXT_ENCODING) }))
  return {
    architecture,
    blocks: readBlocks({ architecture, root }),
    contract,
    contractFindings: [],
    heads: uses.flatMap(({ heads }) => heads),
    keys: [...new Set(readCatalogs({ contract, root }).flatMap((shape) => leavesOf({ shape })))].sort(),
    sources: files.length,
    used: new Set(uses.flatMap(({ keys }) => keys))
  }
}

// The owner segments of a key: [block], or [block, child, childBlock].
const ownerOf = ({ architecture, segments }) => {
  const layer = (architecture?.layers ?? []).find(({ block, id }) => block && id === segments[0])
  if (!layer) return { layer: null, owner: [] }
  const [, block, child, childBlock] = segments
  return {
    layer,
    owner: layer.block.children?.[child] && childBlock ? [block, child, childBlock] : [block]
  }
}

const ownerFinding = ({ blocks, contract, key, layer, owner, segments }) => {
  if (Object.hasOwn(contract.sharedKeyRoots, segments[0])) return []
  if (!layer) {
    return [
      {
        detail: `${key}: its root \`${segments[0]}\` is neither a block layer of the layer contract nor a shared root (${Object.keys(contract.sharedKeyRoots).join(', ')}): move it under the block that owns its text`,
        key,
        rule: KEY_RULE.OWNER
      }
    ]
  }
  return blocks.get(layer.id)?.has(owner.join('.'))
    ? []
    : [
        {
          detail: `${key}: no block \`${owner.join('.')}\` in the layer \`${layer.id}\` of any app: move it under the block that owns its text, or delete it`,
          key,
          rule: KEY_RULE.OWNER
        }
      ]
}

const casingFinding = ({ key, layer, owner, segments }) => {
  const childShape = owner.length > 1 ? layer.block.children[owner[1]] : null
  const wrong = segments
    .map((segment, index) => {
      if (index === 0 || NUMERIC_SEGMENT.test(segment) || SNAKE_SEGMENT.test(segment)) return null
      if (layer && index === 1) {
        return matchesCasing({ casing: layer.block.casing, name: segment }) ? null : { casing: layer.block.casing, segment }
      }
      if (childShape && index === 2) return null
      if (childShape && index === 3) {
        return matchesCasing({ casing: childShape.casing, name: segment }) ? null : { casing: childShape.casing, segment }
      }
      return CAMEL_SEGMENT.test(segment) ? null : { casing: 'camelCase', segment }
    })
    .find(Boolean)
  return wrong
    ? [
        {
          detail: `${key}: the segment \`${wrong.segment}\` is not ${wrong.casing}: recase it in every catalog and at every call site`,
          key,
          rule: KEY_RULE.CASING
        }
      ]
    : []
}

const unusedFinding = ({ heads, key, used }) =>
  used.has(key) || heads.some((head) => key.startsWith(head))
    ? []
    : [
        {
          detail: `${key}: no source file names it, whole or as a template's leading text: delete it from every catalog`,
          key,
          rule: KEY_RULE.UNUSED
        }
      ]

export const gate = defineGate({
  claims: CLAIMS,
  id: GATE_ID,
  notCovered: NOT_COVERED,
  run: ({ architecture, blocks, contract, contractFindings, heads, keys, used }) => [
    ...contractFindings,
    ...keys.flatMap((key) => {
      const segments = key.split('.')
      const { layer, owner } = ownerOf({ architecture, segments })
      return [
        ...ownerFinding({ blocks, contract, key, layer, owner, segments }),
        ...unusedFinding({ heads, key, used }),
        ...casingFinding({ key, layer, owner, segments })
      ]
    })
  ]
})

const main = () => {
  const { values } = parseArgs({ options: { root: { type: 'string' } } })
  const root = values.root ? resolve(values.root) : REPO_ROOT
  const context = readKeysContext({ root })
  reportGate({
    context,
    denominator: `${context.keys.length} key(s) of the catalogs and ${context.sources} source file(s)`,
    gate
  })
}

if (argv[1] && pathToFileURL(resolve(argv[1])).href === import.meta.url) main()
