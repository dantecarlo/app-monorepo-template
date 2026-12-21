// @ts-check
// ---------------------------------------------------------------------------
// data-state.detect — a data state travels as one state and is always drawn
// (decision 0004, code-standards §17).
//
// Shared by the ESLint rule local/data-state-contract (./index.mjs) and its
// suite (./data-state.cases.mjs). It judges every file under
// `apps/*/src/components/`, `screens/`, `templates/` and `providers/`, the
// folders of those layers of .agents/contracts/architecture.json, tests aside:
//
//   - An interface or object type that declares two or more of `isLoading`,
//     `isError` and `isEmpty` is refused: loading, empty and error travel
//     as one `DataStateType` of `@app/ui-contracts`. A lone `isLoading`, a
//     button's busy state, is an action's state and passes.
//   - A component whose props declare a `DataStateType` must hand that prop
//     to an element: `AsyncBoundary`, which draws it, or the block that
//     renders it there. A component is a function whose first parameter is
//     typed and whose body renders JSX. `ui/AsyncBoundary` itself is the
//     renderer, so it draws the state instead of handing it on.
//
// The props type is resolved by name, without a type checker: first among
// the declarations of the linted file, then among those of the same folders
// of its app and of `packages/ui-contracts/src/`,
// read from disk once per app. It follows `extends`, intersections, unions,
// `Omit`, `Pick` and the key-preserving utilities. Not covered: a props type
// declared anywhere else, a member typed through another alias of
// `DataStateType`, and a state handed to a hook or a function call rather
// than to an element.
// ---------------------------------------------------------------------------

import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { layerById, readArchitecture } from './architecture.detect.mjs'
import { join } from 'node:path'

import tseslint from 'typescript-eslint'
import {
  CONTRACTS_FOLDER,
  DATA_STATE_FINDING,
  DATA_STATE_TYPE,
  EMPTY,
  FLAG_NAMES,
  FUNCTION_TYPES,
  JSX_RE,
  JUDGED_LAYERS,
  KEY_FILTERS,
  KEY_PRESERVING,
  MAX_FLAGS,
  MISSING_DIRECTORY,
  RENDERER_RE,
  SOURCE_RE,
  TESTS_FOLDER
} from './data-state.constant.mjs'
export { DATA_STATE_FINDING } from './data-state.constant.mjs'

const contract = readArchitecture({
  root: fileURLToPath(new URL('..', import.meta.url))
})
const judgedFolders = JUDGED_LAYERS.map(
  (id) => layerById({ contract: contract, id })?.folder
)
if (judgedFolders.some((folder) => !folder)) {
  throw new Error(
    `data-state: .agents/contracts/architecture.json names no ${JUDGED_LAYERS.join(', ')} layer`
  )
}
const scopeRe = new RegExp(
  String.raw`^(?!.*\/__tests__\/)(?<app>apps\/[^/]+)\/src\/(?:${judgedFolders.join('|')})\/.+\.tsx?$`,
  'u'
)
const appFolders = judgedFolders.map((folder) => `src/${folder}`)

export const dataStateAppOf = ({ path }) =>
  scopeRe.exec(path)?.groups?.app ?? null

export const isRendererFile = ({ path }) => RENDERER_RE.test(path)

// ---------------------------------------------------------------------------
// Walking an AST
// ---------------------------------------------------------------------------

const childrenOf = ({ node }) =>
  Object.entries(node).flatMap(([key, value]) => {
    if (key === 'parent') return []
    if (Array.isArray(value)) {
      return value.filter((child) => typeof child?.type === 'string')
    }
    return typeof value?.type === 'string' ? [value] : []
  })

// Every node under `root`, `root` included.
const nodesUnder = ({ root }) => {
  const nodes = []
  const visit = ({ node }) => {
    nodes.push(node)
    childrenOf({ node }).forEach((node) => visit({ node }))
  }
  visit({ node: root })
  return nodes
}

// ---------------------------------------------------------------------------
// Types, as the members typed DataStateType and the named types they build on
// ---------------------------------------------------------------------------

const acceptAll = () => true

const keyNameOf = ({ key }) => {
  if (key?.type === 'Identifier') return key.name
  return typeof key?.value === 'string' ? key.value : null
}

const isDataStateType = ({ type }) => {
  if (type?.type === 'TSTypeReference') {
    return (
      type.typeName.type === 'Identifier' &&
      type.typeName.name === DATA_STATE_TYPE
    )
  }
  return (
    type?.type === 'TSUnionType' &&
    type.types.some((type) => isDataStateType({ type }))
  )
}

const dataStateMembersOf = ({ members }) =>
  new Set(
    members
      .filter(
        (member) =>
          member.type === 'TSPropertySignature' &&
          isDataStateType({ type: member.typeAnnotation?.typeAnnotation })
      )
      .map((member) => keyNameOf({ key: member.key }))
      .filter(Boolean)
  )

// The string keys of a key type: `'a' | 'b'`.
const literalKeysOf = ({ type }) => {
  if (type?.type === 'TSUnionType')
    return type.types.flatMap((type) => literalKeysOf({ type }))
  const value = type?.type === 'TSLiteralType' ? type.literal.value : null
  return typeof value === 'string' ? [value] : []
}

const merged = ({ descriptions }) => ({
  bases: descriptions.flatMap((description) => description.bases),
  members: new Set(
    descriptions.flatMap((description) => [...description.members])
  )
})

const filtered = ({ accepts, description }) => ({
  bases: description.bases.map((base) => ({
    ...base,
    accepts: ({ name }) => accepts({ name }) && base.accepts({ name })
  })),
  members: new Set(
    [...description.members].filter((name) => accepts({ name }))
  )
})

const describeReference = ({ name, params }) => {
  if (name in KEY_FILTERS) {
    const keys = new Set(literalKeysOf({ type: params[1] }))
    const keeps = KEY_FILTERS[name]
    return filtered({
      accepts: ({ name: member }) => keys.has(member) === keeps,
      description: describeType({ type: params[0] })
    })
  }
  if (KEY_PRESERVING.has(name)) return describeType({ type: params[0] })
  return { bases: [{ accepts: acceptAll, name }], members: new Set() }
}

// A type as `{ members, bases }`: the members it declares a DataStateType
// for, and the named types it builds on, each with the keys it keeps.
const describeType = ({ type }) => {
  if (type?.type === 'TSTypeLiteral') {
    return {
      bases: [],
      members: dataStateMembersOf({ members: type.members })
    }
  }
  if (
    type?.type === 'TSIntersectionType' ||
    type?.type === 'TSUnionType'
  ) {
    return merged({
      descriptions: type.types.map((type) => describeType({ type }))
    })
  }
  if (
    type?.type === 'TSTypeReference' &&
    type.typeName.type === 'Identifier'
  ) {
    return describeReference({
      name: type.typeName.name,
      params: type.typeArguments?.params ?? []
    })
  }
  return EMPTY
}

const describeInterface = ({ declaration }) =>
  merged({
    descriptions: [
      {
        bases: [],
        members: dataStateMembersOf({ members: declaration.body.body })
      },
      ...(declaration.extends ?? [])
        .filter((heritage) => heritage.expression.type === 'Identifier')
        .map((heritage) =>
          describeReference({
            name: heritage.expression.name,
            params: heritage.typeArguments?.params ?? []
          })
        )
    ]
  })

// The interfaces and type aliases a program declares at its top level, by
// name. A name declared twice keeps both.
export const declarationsOf = ({ program }) => {
  const declarations = new Map()
  const add = ({ description, name }) =>
    declarations.set(name, [
      ...(declarations.get(name) ?? []),
      description
    ])
  program.body.forEach((statement) => {
    const declaration =
      statement.type === 'ExportNamedDeclaration'
        ? statement.declaration
        : statement
    if (declaration?.type === 'TSInterfaceDeclaration') {
      add({
        description: describeInterface({ declaration }),
        name: declaration.id.name
      })
    }
    if (declaration?.type === 'TSTypeAliasDeclaration') {
      add({
        description: describeType({ type: declaration.typeAnnotation }),
        name: declaration.id.name
      })
    }
  })
  return declarations
}

// The members typed DataStateType a description declares, through the named
// types it builds on.
const resolveMembers = ({ description, lookup, seen = new Set() }) => {
  const inherited = description.bases
    .filter((base) => !seen.has(base.name))
    .flatMap((base) =>
      lookup({ name: base.name })
        .flatMap((declared) => [
          ...resolveMembers({
            description: declared,
            lookup,
            seen: new Set(seen).add(base.name)
          })
        ])
        .filter((name) => base.accepts({ name }))
    )
  return new Set([...description.members, ...inherited])
}

// ---------------------------------------------------------------------------
// The declarations of an app, read from disk
// ---------------------------------------------------------------------------

// Every source file under `dir`, tests aside; none when it does not exist.
// Any read error but a missing folder throws, so a broken read never passes
// every component silently.
const sourcesUnder = ({ dir }) => {
  try {
    return readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter(
        (entry) =>
          entry.isFile() &&
          SOURCE_RE.test(entry.name) &&
          !join(entry.parentPath, entry.name)
            .split(/[\\/]/u)
            .includes(TESTS_FOLDER)
      )
      .map((entry) => join(entry.parentPath, entry.name))
  } catch (error) {
    if (error?.code !== MISSING_DIRECTORY) throw error
    return []
  }
}

const parseFile = ({ file }) =>
  tseslint.parser.parseForESLint(readFileSync(file, 'utf8'), {
    ecmaFeatures: { jsx: JSX_RE.test(file) },
    filePath: file
  }).ast

// A reader of the declarations of each app under `root` and of the
// contracts package, which reads each app once.
export const createDeclarationReader = ({ root }) => {
  const cache = new Map()
  return ({ app }) => {
    if (!cache.has(app)) {
      const index = new Map()
      const files = [
        ...appFolders.flatMap((folder) =>
          sourcesUnder({ dir: join(root, app, folder) })
        ),
        ...sourcesUnder({ dir: join(root, CONTRACTS_FOLDER) })
      ]
      files
        .flatMap((file) => [
          ...declarationsOf({ program: parseFile({ file }) })
        ])
        .forEach(([name, found]) =>
          index.set(name, [...(index.get(name) ?? []), ...found])
        )
      cache.set(app, index)
    }
    return cache.get(app)
  }
}

// ---------------------------------------------------------------------------
// Findings
// ---------------------------------------------------------------------------

// Each interface body and object type that declares more than one flag.
const collectFlagViolations = ({ program }) =>
  nodesUnder({ root: program })
    .filter(
      (node) =>
        node.type === 'TSInterfaceBody' || node.type === 'TSTypeLiteral'
    )
    .map((node) => ({
      flags: (node.type === 'TSInterfaceBody' ? node.body : node.members)
        .filter((member) => member.type === 'TSPropertySignature')
        .map((member) => keyNameOf({ key: member.key }))
        .filter((name) => FLAG_NAMES.has(name)),
      node
    }))
    .filter(({ flags }) => flags.length > MAX_FLAGS)
    .map(({ flags, node }) => ({
      kind: DATA_STATE_FINDING.FLAGS,
      name: flags.join(', '),
      node: node.type === 'TSInterfaceBody' ? node.parent : node
    }))

const isAttributeValue = ({ attribute, matches }) =>
  attribute.type === 'JSXAttribute' &&
  attribute.value?.type === 'JSXExpressionContainer' &&
  matches({ value: attribute.value.expression })

// Whether the body hands the local `name` to an element: `state={name}`.
const handsName = ({ body, name }) =>
  nodesUnder({ root: body }).some((attribute) =>
    isAttributeValue({
      attribute,
      matches: ({ value }) =>
        value.type === 'Identifier' && value.name === name
    })
  )

// Whether the body hands `member` of the object `name` to an element:
// `state={props.state}`, or the whole object spread onto one.
const handsMember = ({ body, member, name }) =>
  nodesUnder({ root: body }).some(
    (attribute) =>
      (attribute.type === 'JSXSpreadAttribute' &&
        attribute.argument.type === 'Identifier' &&
        attribute.argument.name === name) ||
      isAttributeValue({
        attribute,
        matches: ({ value }) =>
          value.type === 'MemberExpression' &&
          !value.computed &&
          value.object.type === 'Identifier' &&
          value.object.name === name &&
          value.property.name === member
      })
  )

// Whether a component hands the prop `member` to an element, and the node
// to report when it does not.
const handingOf = ({ body, member, param }) => {
  if (param.type === 'Identifier') {
    return {
      handed: handsMember({ body, member, name: param.name }),
      node: param
    }
  }
  const property = param.properties.find(
    (entry) =>
      entry.type === 'Property' &&
      !entry.computed &&
      keyNameOf({ key: entry.key }) === member
  )
  if (property) {
    const value =
      property.value.type === 'AssignmentPattern'
        ? property.value.left
        : property.value
    return {
      handed:
        value.type === 'Identifier' &&
        handsName({ body, name: value.name }),
      node: property
    }
  }
  const rest = param.properties.find(
    (entry) => entry.type === 'RestElement'
  )
  return {
    handed:
      rest?.argument.type === 'Identifier' &&
      handsMember({ body, member, name: rest.argument.name }),
    node: param
  }
}

const rendersJsx = ({ body }) =>
  nodesUnder({ root: body }).some(
    (node) => node.type === 'JSXElement' || node.type === 'JSXFragment'
  )

// The first parameter of a function, through its default, when it is typed.
const typedParamOf = ({ fn }) => {
  const [first] = fn.params
  const param = first?.type === 'AssignmentPattern' ? first.left : first
  const annotation = param?.typeAnnotation?.typeAnnotation
  if (!annotation) return null
  if (param.type !== 'Identifier' && param.type !== 'ObjectPattern')
    return null
  return { annotation, param }
}

// Each prop typed DataStateType that a component never hands to an element.
const collectDroppedStates = ({ lookup, program }) =>
  nodesUnder({ root: program })
    .filter(
      (node) =>
        FUNCTION_TYPES.has(node.type) && rendersJsx({ body: node.body })
    )
    .flatMap((fn) => {
      const typed = typedParamOf({ fn })
      if (!typed) return []
      const members = resolveMembers({
        description: describeType({ type: typed.annotation }),
        lookup
      })
      return [...members].flatMap((member) => {
        const { handed, node } = handingOf({
          body: fn.body,
          member,
          param: typed.param
        })
        return handed
          ? []
          : [{ kind: DATA_STATE_FINDING.DROPPED, name: member, node }]
      })
    })

// The findings of a file in scope. `index` is the declarations of its app;
// the file's own declarations come first, as they shadow any import.
export const collectDataStateViolations = ({ index, path, program }) => {
  const local = declarationsOf({ program })
  const lookup = ({ name }) => local.get(name) ?? index.get(name) ?? []
  return [
    ...collectFlagViolations({ program }),
    ...(isRendererFile({ path })
      ? []
      : collectDroppedStates({ lookup, program }))
  ]
}
