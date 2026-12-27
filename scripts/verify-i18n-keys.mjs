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
//   node scripts/verify-i18n-keys.mjs [--root <directory>] [--file <path>]
//
// `--file` judges only the keys one file answers for (LIT-26): those it
// names, whole or through a template head, and those under its block's
// owner path.
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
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
  MOVE_COMMAND,
  NOT_COVERED,
  NUMERIC_SEGMENT,
  RECIPES_URL,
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
export const leavesOf = ({ path = [], shape }) =>
  Object.entries(shape).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? leavesOf({ path: [...path, key], shape: value })
      : [[...path, key].join(KEY_SEPARATOR)]
  )

// Each catalog of the contract's folder: its repository path, its text and
// its shape.
export const readCatalogFiles = ({ contract, root }) => {
  const folder = join(root, contract.catalogs)
  return existsSync(folder)
    ? readdirSync(folder)
        .filter((entry) => CATALOG_FILE.test(entry))
        .sort()
        .map((entry) => {
          const text = readFileSync(join(folder, entry), TEXT_ENCODING)
          return { path: `${contract.catalogs}/${entry}`, shape: JSON.parse(text), text }
        })
    : []
}

// The catalogs that hold each leaf, by repository path.
const holdersOf = ({ catalogs }) =>
  catalogs.reduce((holders, { path, shape }) => {
    leavesOf({ shape }).forEach((key) => holders.set(key, [...(holders.get(key) ?? []), path]))
    return holders
  }, new Map())

// The blocks of every block layer, across the apps: `<Block>`, and
// `<Block>.<child>.<ChildBlock>` for a child that holds blocks.
export const readBlocks = ({ architecture, root }) => {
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
export const usesOf = ({ text }) => ({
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

// The keys one file answers for (LIT-26): those it names, whole or through
// a template head, and those under the owner path of its block.
const keysOfFile = ({ file, headsBy, keys, layout, namedBy }) => {
  const owner = catalogOwnerOf({ layout, path: file })
  const namesIt = ({ users = [] }) => users.some(({ path }) => path === file)
  return keys.filter(
    (key) =>
      namesIt({ users: namedBy.get(key) }) ||
      [...headsBy].some(([head, users]) => key.startsWith(head) && namesIt({ users })) ||
      (owner !== null && key.startsWith(`${owner}${KEY_SEPARATOR}`))
  )
}

// Everything the gate judges, read from `root`; with `file`, a repository
// path, only the keys that file answers for.
export const readKeysContext = ({ file = null, root }) => {
  const { contract, findings } = readLiteralsContract({ root })
  if (contract === null) return { contractFindings: findings, keys: [], sources: 0 }
  if (file !== null && !existsSync(join(root, file))) {
    return { contractFindings: [`${file}: no such file under the root`], keys: [], sources: 0 }
  }
  const architecture = readArchitecture({ root })
  const layout = layoutFor({ root })
  const files = sourceFilesOf({ root })
  const uses = files.map((path) => ({
    ...usesOf({ text: readFileSync(join(root, path), TEXT_ENCODING) }),
    owner: catalogOwnerOf({ layout, path }),
    path
  }))
  const holders = holdersOf({ catalogs: readCatalogFiles({ contract, root }) })
  const headsBy = namedByOf({ pick: ({ heads }) => heads, uses })
  const namedBy = namedByOf({ pick: ({ keys }) => keys, uses })
  const keys = [...holders.keys()].sort()
  return {
    architecture,
    blocks: readBlocks({ architecture, root }),
    contract,
    contractFindings: [],
    headsBy,
    holders,
    keys: file === null ? keys : keysOfFile({ file, headsBy, keys, layout, namedBy }),
    namedBy,
    sources: files.length
  }
}

// The blocks the owner paths name, as if each one existed: a block, and a
// child block with its block (`Inbox.components.InboxRow`).
const blocksOfOwners = ({ owners }) =>
  owners
    .filter(Boolean)
    .map((owner) => owner.split(KEY_SEPARATOR))
    .reduce((held, [layer, block, ...child]) => {
      const names = [block, ...(child.length > 0 ? [[block, ...child].join(KEY_SEPARATOR)] : [])]
      return new Map([...held, [layer, new Set([...(held.get(layer) ?? []), ...names])]])
    }, new Map())

// The context of files held in memory (LIT-24, LIT-25), judged as if they
// were the repository's: `readers`, `{ path, text }`, each one's block
// existing; and `catalogs`, `{ path, shape }`, or, with none, one holding
// every key the readers name.
export const filesKeysContext = ({ catalogs = [], readers, root }) => {
  const { contract, findings } = readLiteralsContract({ root })
  if (contract === null) return { contractFindings: findings, keys: [] }
  const layout = layoutFor({ root })
  const uses = readers.map(({ path, text }) => ({
    ...usesOf({ text }),
    owner: catalogOwnerOf({ layout, path }),
    path
  }))
  const namedBy = namedByOf({ pick: ({ keys }) => keys, uses })
  const holders =
    catalogs.length > 0
      ? holdersOf({ catalogs })
      : new Map([...namedBy.keys()].map((key) => [key, [contract.catalogs]]))
  return {
    architecture: readArchitecture({ root }),
    blocks: blocksOfOwners({ owners: uses.map(({ owner }) => owner) }),
    contract,
    contractFindings: [],
    headsBy: namedByOf({ pick: ({ heads }) => heads, uses }),
    holders,
    keys: [...holders.keys()].sort(),
    namedBy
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

const rootsOf = ({ contract }) => Object.keys(contract.sharedKeyRoots).join(', ')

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

// What is wrong with the owner a key hangs from, or null (LIT-15):
// `{ problem, rest }`, rest the segments below the owner it lacks.
const ownerProblemOf = ({ blocks, contract, layer, owner, segments }) => {
  if (Object.hasOwn(contract.sharedKeyRoots, segments[0])) return null
  if (!layer) {
    return {
      problem: `its root \`${segments[0]}\` is neither a block layer of the layer contract nor a shared root (${rootsOf({ contract })})`,
      rest: segments.slice(1)
    }
  }
  return blocks.get(layer.id)?.has(owner.join(KEY_SEPARATOR))
    ? null
    : {
        problem: `no block \`${owner.join(KEY_SEPARATOR)}\` in the layer \`${layer.id}\` of any app`,
        rest: segments.slice(1 + owner.length)
      }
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

// The segments of a key, each judged against the casing its place takes
// (LIT-17), and the ones that break it.
const casingOf = ({ layer, owner, segments }) => {
  const judged = segments.map((segment, index) => {
    const casing = casingAt({ index, layer, owner, segment })
    return { casing, segment, wrong: casing !== null && !fitsCasing({ casing, name: segment }) }
  })
  return { judged, wrong: judged.filter((part) => part.wrong) }
}

const casingProblemOf = ({ wrong }) =>
  wrong.map(({ casing, segment }) => `the segment \`${segment}\` is not ${casing}`).join(', ')

// What is wrong with where a key would hang, its owner and its casing, as a
// move reads its target (LIT-23): one line per problem, none when it fits.
export const placementProblemsOf = ({ architecture, blocks, contract, key }) => {
  const segments = key.split(KEY_SEPARATOR)
  const { layer, owner } = ownerOf({ architecture, segments })
  const placed = ownerProblemOf({ blocks, contract, layer, owner, segments })
  const { wrong } = casingOf({ layer, owner, segments })
  return [
    placed ? `${key}: ${placed.problem}` : null,
    wrong.length > 0 ? `${key}: ${casingProblemOf({ wrong })}` : null
  ].filter(Boolean)
}

// The command that moves `from` to `to`, when `to` is a place the gate
// accepts (LIT-23), else nothing.
const commandFor = ({ context, from, to }) =>
  placementProblemsOf({ ...context, key: to }).length === 0
    ? `: ${codeOf({ text: `${MOVE_COMMAND} ${from} ${to}` })}`
    : ''

// The deletion an unused key takes, from each catalog that holds it (LIT-23).
const deletionOf = ({ holders, key }) =>
  `delete it from ${(holders.get(key) ?? []).map((path) => codeOf({ text: path })).join(' and ')}`

// Where a key with no owner moves (LIT-22): `rest`, the segments below the
// owner it lacks, under the block that names it; under one of each block when
// two or more do, or a shared root for text they share; under the block that
// renders a file no block owns, or a shared root; and nowhere when no file
// names it.
const moveOf = ({ context, key, rest, users }) => {
  const roots = `a shared root (${rootsOf(context)})`
  const owners = [...new Set(users.map(({ owner }) => owner).filter(Boolean))].sort()
  const outside = [...new Set(users.filter(({ owner }) => !owner).map(({ path }) => path))].sort()
  if (owners.length === 0 && outside.length === 0) {
    return `no source file names it: ${deletionOf({ holders: context.holders, key })}`
  }
  const targets = owners.map((owner) => [owner, ...rest].join(KEY_SEPARATOR))
  return [
    targets.length === 1
      ? `move it to ${codeOf({ text: targets[0] })}${commandFor({ context, from: key, to: targets[0] })}`
      : null,
    targets.length > 1
      ? `move it to ${targets.map((text) => codeOf({ text })).join(' or ')}, a key for each block that names it, or under ${roots} for text they share`
      : null,
    outside.length > 0
      ? `${outside.map((path) => codeOf({ text: path })).join(', ')} ${outside.length === 1 ? 'names' : 'name'} it outside any block: move it under the block that renders that text, or ${roots}`
      : null
  ]
    .filter(Boolean)
    .join('; ')
}

const ownerFinding = ({ context, key, layer, owner, segments, users }) => {
  const placed = ownerProblemOf({ ...context, layer, owner, segments })
  return placed
    ? [
        {
          detail: `${key}: ${placed.problem}: ${moveOf({ context, key, rest: placed.rest, users })}`,
          key,
          rule: KEY_RULE.OWNER
        }
      ]
    : []
}

// A wrongly cased key, named recased whole (LIT-22), with the command that
// recases it once its place exists.
const casingFinding = ({ context, key, layer, owner, segments }) => {
  const { judged, wrong } = casingOf({ layer, owner, segments })
  if (wrong.length === 0) return []
  const recased = judged.map(({ casing, segment, wrong: isWrong }) =>
    isWrong ? recase({ casing, name: segment }) : segment
  )
  const to = recased.includes(null) ? null : recased.join(KEY_SEPARATOR)
  const fix = to
    ? `recase it to ${codeOf({ text: to })} in every catalog and at every call site${commandFor({ context, from: key, to })}`
    : 'recase it in every catalog and at every call site'
  return [
    { detail: `${key}: ${casingProblemOf({ wrong })}: ${fix}`, key, rule: KEY_RULE.CASING }
  ]
}

const unusedFinding = ({ holders, key, users }) =>
  users.length > 0
    ? []
    : [
        {
          detail: `${key}: no source file names it, whole or as a template's leading text: ${deletionOf({ holders, key })}`,
          key,
          rule: KEY_RULE.UNUSED
        }
      ]

export const gate = defineGate({
  claims: CLAIMS,
  id: GATE_ID,
  notCovered: NOT_COVERED,
  run: ({ architecture, blocks, contract, contractFindings, headsBy, holders, keys, namedBy }) => {
    const context = { architecture, blocks, contract, holders }
    return [
      ...contractFindings,
      ...keys.flatMap((key) => {
        const segments = key.split(KEY_SEPARATOR)
        const { layer, owner } = ownerOf({ architecture, segments })
        const users = usersOf({ headsBy, key, namedBy })
        return [
          ...ownerFinding({ context, key, layer, owner, segments, users }),
          ...unusedFinding({ holders, key, users }),
          ...casingFinding({ context, key, layer, owner, segments })
        ]
      })
    ]
  }
})

const main = () => {
  const { values } = parseArgs({
    options: { file: { type: 'string' }, root: { type: 'string' } }
  })
  const root = values.root ? resolve(values.root) : REPO_ROOT
  const file = values.file
    ? relative(root, resolve(root, values.file)).replaceAll('\\', '/')
    : null
  const context = readKeysContext({ file, root })
  const keys =
    file === null
      ? `${context.keys.length} key(s) of the catalogs`
      : `${context.keys.length} key(s) of the catalogs that ${file} names or its block owns`
  const findings = reportGate({
    context,
    denominator: `${keys} and ${context.sources} source file(s)`,
    gate
  })
  if (findings.length > 0) console.error(`The fix of each kind, wrong and right: ${RECIPES_URL}`)
}

if (argv[1] && pathToFileURL(resolve(argv[1])).href === import.meta.url) main()
