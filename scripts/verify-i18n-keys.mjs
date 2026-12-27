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
// Each finding names its fix (LIT-22): the owner path a key moves to, under
// the block of each file that names it; its deletion when no file does; or
// the key recased.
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

import { CASING } from '../eslint-local-rules/architecture.constant.mjs'
import {
  layerOf,
  matchesCasing,
  readArchitecture
} from '../eslint-local-rules/architecture.detect.mjs'
import { catalogOwnerOf } from '../eslint-local-rules/literal-destination.detect.mjs'
import { readLiteralsContract } from '../eslint-local-rules/literals-contract.detect.mjs'
import { layoutFor } from '../eslint-local-rules/literals-root.detect.mjs'
import { defineGate, reportGate } from './gate/gate.mjs'
import { sourceFilesOf } from './report-literals.mjs'
import {
  ACRONYM_BOUNDARY,
  APPS_FOLDER,
  CAMEL_SEGMENT,
  CATALOG_FILE,
  CATALOG_IMPORT,
  CLAIMS,
  GATE_ID,
  KEBAB_JOINER,
  KEY_RULE,
  KEY_SEPARATOR,
  KEY_TEMPLATE_HEAD,
  KEY_TEXT,
  MEMBER_CHAIN,
  NOT_COVERED,
  NUMERIC_SEGMENT,
  REPO_ROOT,
  SEGMENT_CASING,
  SNAKE_SEGMENT,
  SOURCE_FOLDER,
  SPLIT_WORDS,
  TEXT_ENCODING,
  WORD_BOUNDARY,
  WORD_SEPARATOR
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

// Each name a file's uses `pick`, and the files that name it with the block
// that owns each one (LIT-22): `{ owner, path }`, owner null outside a block.
const namedByOf = ({ pick, uses }) =>
  uses.reduce((named, use) => {
    new Set(pick(use)).forEach((name) =>
      named.set(name, [...(named.get(name) ?? []), { owner: use.owner, path: use.path }])
    )
    return named
  }, new Map())

// Everything the gate judges, read from `root`.
export const readKeysContext = ({ root }) => {
  const { contract, findings } = readLiteralsContract({ root })
  if (contract === null) return { contractFindings: findings, keys: [], sources: 0 }
  const architecture = readArchitecture({ root })
  const layout = layoutFor({ root })
  const files = sourceFilesOf({ root })
  const uses = files.map((path) => ({
    ...usesOf({ text: readFileSync(join(root, path), TEXT_ENCODING) }),
    owner: catalogOwnerOf({ layout, path }),
    path
  }))
  return {
    architecture,
    blocks: readBlocks({ architecture, root }),
    contract,
    contractFindings: [],
    headsBy: namedByOf({ pick: ({ heads }) => heads, uses }),
    keys: [...new Set(readCatalogs({ contract, root }).flatMap((shape) => leavesOf({ shape })))].sort(),
    namedBy: namedByOf({ pick: ({ keys }) => keys, uses }),
    sources: files.length
  }
}

// The files that name a key, whole or through a template head that prefixes it.
const usersOf = ({ headsBy, key, namedBy }) => [
  ...(namedBy.get(key) ?? []),
  ...[...headsBy]
    .filter(([head]) => key.startsWith(head))
    .flatMap(([, users]) => users)
]

const codeOf = ({ text }) => `\`${text}\``

// Where a key with no owner moves (LIT-22): `rest`, the segments below the
// owner it lacks, under the block that names it; under one of each block when
// two or more do, or a shared root for text they share; under the block that
// renders a file no block owns, or a shared root; and nowhere when no file
// names it.
const moveOf = ({ contract, rest, users }) => {
  const roots = `a shared root (${Object.keys(contract.sharedKeyRoots).join(', ')})`
  const owners = [...new Set(users.map(({ owner }) => owner).filter(Boolean))].sort()
  const outside = [...new Set(users.filter(({ owner }) => !owner).map(({ path }) => path))].sort()
  if (owners.length === 0 && outside.length === 0) {
    return 'no source file names it: delete it from every catalog'
  }
  const targets = owners.map((owner) => codeOf({ text: [owner, ...rest].join(KEY_SEPARATOR) }))
  return [
    targets.length === 1 ? `move it to ${targets[0]}` : null,
    targets.length > 1
      ? `move it to ${targets.join(' or ')}, a key for each block that names it, or under ${roots} for text they share`
      : null,
    outside.length > 0
      ? `${outside.map((path) => codeOf({ text: path })).join(', ')} ${outside.length === 1 ? 'names' : 'name'} it outside any block: move it under the block that renders that text, or ${roots}`
      : null
  ]
    .filter(Boolean)
    .join('; ')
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

const ownerFinding = ({ blocks, contract, key, layer, owner, segments, users }) => {
  if (Object.hasOwn(contract.sharedKeyRoots, segments[0])) return []
  if (!layer) {
    return [
      {
        detail: `${key}: its root \`${segments[0]}\` is neither a block layer of the layer contract nor a shared root (${Object.keys(contract.sharedKeyRoots).join(', ')}): ${moveOf({ contract, rest: segments.slice(1), users })}`,
        key,
        rule: KEY_RULE.OWNER
      }
    ]
  }
  return blocks.get(layer.id)?.has(owner.join(KEY_SEPARATOR))
    ? []
    : [
        {
          detail: `${key}: no block \`${owner.join(KEY_SEPARATOR)}\` in the layer \`${layer.id}\` of any app: ${moveOf({ contract, rest: segments.slice(1 + owner.length), users })}`,
          key,
          rule: KEY_RULE.OWNER
        }
      ]
}

const capitalOf = ({ word }) => word.charAt(0).toUpperCase() + word.slice(1)

// A segment rewritten in each casing a contract can give (LIT-22).
const recasers = {
  [CASING.KEBAB]: ({ words }) => words.join(KEBAB_JOINER),
  [CASING.PASCAL]: ({ words }) => words.map((word) => capitalOf({ word })).join(''),
  [SEGMENT_CASING]: ({ words }) =>
    words.map((word, index) => (index === 0 ? word : capitalOf({ word }))).join('')
}

const recase = ({ casing, name }) =>
  recasers[casing]?.({
    words: name
      .replaceAll(WORD_BOUNDARY, SPLIT_WORDS)
      .replaceAll(ACRONYM_BOUNDARY, SPLIT_WORDS)
      .split(WORD_SEPARATOR)
      .filter(Boolean)
      .map((word) => word.toLowerCase())
  }) ?? null

const fitsCasing = ({ casing, name }) =>
  casing === SEGMENT_CASING ? CAMEL_SEGMENT.test(name) : matchesCasing({ casing, name })

// The casing a segment must take, or null for one no casing binds: the root,
// a numeric index, a snake_case enum value and the name of a block's child.
const casingAt = ({ index, layer, owner, segment }) => {
  if (index === 0 || NUMERIC_SEGMENT.test(segment) || SNAKE_SEGMENT.test(segment)) return null
  const childShape = owner.length > 1 ? layer.block.children[owner[1]] : null
  if (layer && index === 1) return layer.block.casing
  if (childShape && index === 2) return null
  if (childShape && index === 3) return childShape.casing
  return SEGMENT_CASING
}

const casingFinding = ({ key, layer, owner, segments }) => {
  const judged = segments.map((segment, index) => {
    const casing = casingAt({ index, layer, owner, segment })
    return { casing, segment, wrong: casing !== null && !fitsCasing({ casing, name: segment }) }
  })
  const wrong = judged.filter((part) => part.wrong)
  if (wrong.length === 0) return []
  const recased = judged.map(({ casing, segment, wrong: isWrong }) =>
    isWrong ? recase({ casing, name: segment }) : segment
  )
  const to = recased.includes(null) ? '' : ` to ${codeOf({ text: recased.join(KEY_SEPARATOR) })}`
  return [
    {
      detail: `${key}: ${wrong.map(({ casing, segment }) => `the segment \`${segment}\` is not ${casing}`).join(', ')}: recase it${to} in every catalog and at every call site`,
      key,
      rule: KEY_RULE.CASING
    }
  ]
}

const unusedFinding = ({ key, users }) =>
  users.length > 0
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
  run: ({ architecture, blocks, contract, contractFindings, headsBy, keys, namedBy }) => [
    ...contractFindings,
    ...keys.flatMap((key) => {
      const segments = key.split(KEY_SEPARATOR)
      const { layer, owner } = ownerOf({ architecture, segments })
      const users = usersOf({ headsBy, key, namedBy })
      return [
        ...ownerFinding({ blocks, contract, key, layer, owner, segments, users }),
        ...unusedFinding({ key, users }),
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
