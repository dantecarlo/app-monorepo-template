// @ts-check
// ---------------------------------------------------------------------------
// The suggestion of local/no-magic-value (harness/literals LIT-23): the one
// exported constant that already holds a refused literal's value, and the
// import that names it. Two searches, the first that finds any deciding:
// 1. a JSX prop's element, when its tag resolves through its `@/` import to
//    a block of the same app: the constants that block's barrel re-exports,
//    imported from their constant file;
// 2. else, as one pool, the constants of the destination LIT-22 resolves and
//    of every constant file in the folders above it, to its source root.
// One match is suggested; two or more offer nothing. A host element, a
// member tag or a tag from a package goes to the second search. A package
// file's import is spelled by ./package-src-alias.detect.mjs, which proves it
// lands on the file.
// ---------------------------------------------------------------------------

import { join, posix } from 'node:path'

import tseslint from 'typescript-eslint'

import { APP_ALIAS } from './package-src-alias.constant.mjs'
import { toSrcAlias } from './package-src-alias.detect.mjs'
import {
  APPS,
  BARREL_FILES,
  COMPONENT_TAG,
  CONSTANT_MODULE,
  IDENTIFIER_NAME,
  IMPORT_BINDING,
  IMPORT_CANDIDATES,
  KEYED_PARENTS,
  MINUS,
  NO_REFERENCE_PARENTS,
  SOURCE_EXTENSION,
  SOURCE_ROOT,
  VALUE_WRAPPERS
} from './literal-suggestion.constant.mjs'

// The parsed program of each file read, by its path, with the text it was
// parsed from: state, written again when the text changes.
const programs = new Map()

const programOf = ({ path, sourceAt }) => {
  const code = sourceAt({ path })
  if (code === null) return null
  if (programs.get(path)?.code !== code) {
    programs.set(path, {
      ast: tseslint.parser.parseForESLint(code, {
        ecmaFeatures: { jsx: path.endsWith('x') },
        filePath: path
      }).ast,
      code
    })
  }
  return programs.get(path).ast
}

const unwrap = ({ node }) =>
  node && VALUE_WRAPPERS.has(node.type) ? unwrap({ node: node.expression }) : node

// The value a constant's initializer holds, or undefined when it is not one
// written value.
const valueOf = ({ node }) => {
  const value = unwrap({ node })
  if (value?.type === 'Literal') {
    return typeof value.value === 'string' || typeof value.value === 'number'
      ? value.value
      : undefined
  }
  if (value?.type === 'TemplateLiteral' && value.expressions.length === 0) {
    return value.quasis[0].value.cooked
  }
  if (
    value?.type === 'UnaryExpression' &&
    value.operator === MINUS &&
    typeof value.argument.value === 'number'
  ) {
    return -value.argument.value
  }
  return undefined
}

const keyName = ({ property }) => {
  if (property.computed) return null
  const name =
    property.key.type === 'Identifier' ? property.key.name : String(property.key.value)
  return IDENTIFIER_NAME.test(name) ? name : null
}

// `{ binding, name, value }` for each value a constant holds, an `as const`
// object's members by their access path.
const entriesOf = ({ binding, init, name }) => {
  const node = unwrap({ node: init })
  if (node?.type === 'ObjectExpression') {
    return node.properties
      .filter((property) => property.type === 'Property')
      .flatMap((property) => {
        const key = keyName({ property })
        return key === null
          ? []
          : entriesOf({ binding, init: property.value, name: `${name}.${key}` })
      })
  }
  const value = valueOf({ node })
  return value === undefined ? [] : [{ binding, name, value }]
}

// `{ binding, exported, file, name, value }` of every value the module-scope
// constants of the file at `path` hold, exported or not, read by syntax: an
// object's members by their access path, a spread left out.
export const declaredValuesOf = ({ path, sourceAt }) =>
  (programOf({ path, sourceAt })?.body ?? []).flatMap((statement) => {
    const exported = statement.type === 'ExportNamedDeclaration'
    const declaration = exported ? statement.declaration : statement
    return declaration?.type === 'VariableDeclaration'
      ? declaration.declarations
          .filter((declarator) => declarator.id.type === 'Identifier')
          .flatMap((declarator) =>
            entriesOf({
              binding: declarator.id.name,
              init: declarator.init,
              name: declarator.id.name
            })
          )
          .map((entry) => ({ ...entry, exported, file: path }))
      : []
  })

// Every value the exported constants of the file at `path` hold.
const constantsOf = ({ path, sourceAt }) =>
  declaredValuesOf({ path, sourceAt }).filter(({ exported }) => exported)

const sourceRootOf = ({ path }) => SOURCE_ROOT.exec(path)?.groups ?? null

// The repository path an `@/` specifier of an app's file at `from` names,
// without its file, or null for any other specifier.
const baseOf = ({ from, specifier }) => {
  const source = sourceRootOf({ path: from })
  return source?.kind === APPS && specifier.startsWith(APP_ALIAS)
    ? `${source.root}/${specifier.slice(APP_ALIAS.length)}`
    : null
}

const exists = ({ filesIn, path }) =>
  filesIn({ folder: posix.dirname(path) }).includes(posix.basename(path))

// The file an import of `base` names, read from the folders' listings.
const fileOf = ({ base, filesIn }) =>
  SOURCE_EXTENSION.test(base) && exists({ filesIn, path: base })
    ? base
    : (IMPORT_CANDIDATES.map((end) => `${base}${end}`).find((path) =>
        exists({ filesIn, path })
      ) ?? null)

// The specifier the file at `from` imports the file at `path` by: `@/` in an
// app; in a package, the `#src/` alias its imports map resolves back to that
// file; null when none does.
const specifierOf = ({ from, path, root }) => {
  const source = sourceRootOf({ path })
  const own = `${APP_ALIAS}${path.slice(source.root.length + 1).replace(SOURCE_EXTENSION, '')}`
  return source.kind === APPS
    ? own
    : (toSrcAlias({ filename: join(root ?? '', from), source: own })?.alias ?? null)
}

// The constants a block's barrel re-exports from its constant files.
const publicConstantsOf = ({ barrel, filesIn, sourceAt }) =>
  (programOf({ path: barrel, sourceAt })?.body ?? [])
    .filter(
      (statement) =>
        statement.type === 'ExportNamedDeclaration' &&
        statement.exportKind !== 'type' &&
        CONSTANT_MODULE.test(statement.source?.value ?? '')
    )
    .flatMap((statement) => {
      const base = baseOf({ from: barrel, specifier: statement.source.value })
      const file = base === null ? null : fileOf({ base, filesIn })
      if (file === null) return []
      const names = new Set(
        statement.specifiers
          .filter((specifier) => specifier.exportKind !== 'type')
          .map((specifier) => specifier.local.name)
      )
      return constantsOf({ path: file, sourceAt }).filter(({ binding }) =>
        names.has(binding)
      )
    })

// The barrel of the block a JSX prop's element renders, or null.
const barrelOf = ({ filesIn, path, program, target }) => {
  const container =
    target.parent.type === 'JSXExpressionContainer' ? target.parent : target
  const attribute = container.parent
  if (attribute?.type !== 'JSXAttribute') return null
  const tag = attribute.parent.name
  if (tag.type !== 'JSXIdentifier' || !COMPONENT_TAG.test(tag.name)) return null
  const declaration = program.body.find(
    (statement) =>
      statement.type === 'ImportDeclaration' &&
      statement.importKind !== 'type' &&
      statement.specifiers.some((specifier) => specifier.local.name === tag.name)
  )
  const base =
    declaration === undefined
      ? null
      : baseOf({ from: path, specifier: declaration.source.value })
  const file = base === null ? null : fileOf({ base, filesIn })
  if (file === null) return null
  const folder = posix.dirname(file)
  return (
    BARREL_FILES.map((name) => `${folder}/${name}`).find((barrel) =>
      exists({ filesIn, path: barrel })
    ) ?? null
  )
}

// The folders from `folder` up to the source root `root`, nearest first.
const foldersUp = ({ folder, root }) =>
  folder.length < root.length
    ? []
    : [folder, ...foldersUp({ folder: posix.dirname(folder), root })]

// The destination's constants and those of every constant file above it.
const ownerPathConstantsOf = ({ constantFilesIn, destination, sourceAt }) => {
  const source = sourceRootOf({ path: destination })
  const above =
    source === null
      ? []
      : foldersUp({ folder: posix.dirname(posix.dirname(destination)), root: source.root }).flatMap(
          (folder) => constantFilesIn({ folder }).map((name) => `${folder}/${name}`)
        )
  return [destination, ...above].flatMap((path) => constantsOf({ path, sourceAt }))
}

const oneOf = ({ matches }) => (matches.length === 1 ? matches[0] : null)

// The literal the suggestion replaces, with the value it holds: a negative
// number is its minus and its literal.
const replacedOf = ({ node }) => {
  if (node.type === 'TemplateLiteral') {
    return node.expressions.length === 0
      ? { target: node, value: node.quasis[0].value.cooked }
      : null
  }
  if (node.type !== 'Literal') return null
  const negative =
    typeof node.value === 'number' &&
    node.parent.type === 'UnaryExpression' &&
    node.parent.operator === MINUS
  return negative
    ? { target: node.parent, value: -node.value }
    : { target: node, value: node.value }
}

// `{ binding, file, name, specifier, target }` of the one constant that holds
// the value of `node`, refused in the file at the repository path `path`, or
// null.
export const suggestionOf = ({
  constantFilesIn,
  destination,
  node,
  path,
  program,
  root,
  sourceAt
}) => {
  const replaced = replacedOf({ node })
  if (replaced === null || NO_REFERENCE_PARENTS.has(replaced.target.parent.type)) return null
  const filesIn = ({ folder }) => constantFilesIn({ folder, pattern: SOURCE_EXTENSION })
  const same = ({ value }) => value === replaced.value
  const barrel = barrelOf({ filesIn, path, program, target: replaced.target })
  const inBlock =
    barrel === null ? [] : publicConstantsOf({ barrel, filesIn, sourceAt }).filter(same)
  const matches =
    inBlock.length > 0
      ? inBlock
      : ownerPathConstantsOf({ constantFilesIn, destination, sourceAt }).filter(same)
  const match = oneOf({ matches })
  const specifier =
    match === null || match.file === path
      ? null
      : specifierOf({ from: path, path: match.file, root })
  return specifier === null ? null : { ...match, specifier, target: replaced.target }
}

// The binding `name` already has where `scope` sees it, or null.
const bindingIn = ({ name, scope }) =>
  scope === null ? null : (scope.set.get(name) ?? bindingIn({ name, scope: scope.upper }))

// How a reference to `name` enters where `target` stood.
const referenceText = ({ name, target }) => {
  const { parent } = target
  if (parent.type === 'JSXAttribute') return `{${name}}`
  return KEYED_PARENTS.has(parent.type) && parent.key === target && !parent.computed
    ? `[${name}]`
    : name
}

// The edit that imports `binding` from `specifier`: into the import of that
// specifier the file already has, else after its last import or directive.
const importEdit = ({ binding, fixer, program, specifier }) => {
  const imports = program.body.filter((statement) => statement.type === 'ImportDeclaration')
  const named = imports
    .filter((statement) => statement.source.value === specifier && statement.importKind !== 'type')
    .flatMap((statement) =>
      statement.specifiers.filter((entry) => entry.type === 'ImportSpecifier')
    )
  if (named.length > 0) return fixer.insertTextAfter(named.at(-1), `, ${binding}`)
  const line = `import { ${binding} } from '${specifier}'`
  const directives = program.body.filter((statement) => statement.directive !== undefined)
  const anchor = imports.at(-1) ?? directives.at(-1)
  return anchor
    ? fixer.insertTextAfter(anchor, `\n${line}`)
    : fixer.insertTextBefore(program.body[0] ?? program, `${line}\n\n`)
}

// `{ imported }` of a suggestion whose name, where its literal stands, is free
// or already that import; null when the name is bound to something else, as
// the reference would then change its meaning.
export const suggestionPlan = ({ scope, suggestion }) => {
  const { binding, specifier } = suggestion
  const bound = bindingIn({ name: binding, scope })
  const definition = bound?.defs[0]
  const imported =
    definition?.type === IMPORT_BINDING &&
    definition.parent.source.value === specifier &&
    definition.node.imported?.name === binding
  return bound !== null && !imported ? null : { imported }
}

// The edits of a suggestion: the reference in the literal's place, and its
// import unless the file already has it.
export const suggestionEdits = ({ fixer, imported, program, suggestion }) => {
  const { binding, name, specifier, target } = suggestion
  return [
    fixer.replaceText(target, referenceText({ name, target })),
    ...(imported ? [] : [importEdit({ binding, fixer, program, specifier })])
  ]
}
