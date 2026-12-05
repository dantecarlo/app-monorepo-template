#!/usr/bin/env node
// ---------------------------------------------------------------------------
// The census of the three members this change took on after its strings
// census (census.mjs): the numbers no-magic-numbers misses today, the raw
// colours, the user-facing copy, and the translation catalog's keys. Each
// section measures what the rule of that member would refuse on the tree as
// it is. It reads and writes nothing.
//
// - Numbers: a numeric literal outside a constant, style or token file that
//   the number policy refuses and `no-magic-numbers` passes today: an object
//   value (`detectObjects` is false), a const initializer (`enforceConst`),
//   and a number in a JSX expression container, allowlisted or not, which a
//   no-restricted-syntax selector refuses today when it is all digits.
// - Colours: a hex or colour-function string in any source file outside
//   packages/tokens/src, constant files included.
// - Copy: what Certifipago's `local/no-ui-literal` (f45e7fe78) refuses, ported
//   to the TypeScript AST over the same files: `apps/*/src/**/*.tsx` and the
//   `.ts` files of `components/ui/`. Copy-named constants of the other
//   constant files of the apps are counted apart: they are open question Q7.
// - Keys: every node of packages/i18n/src/locales/en.json judged by the
//   owner hierarchy (`screen`, `domain`, `helper`, `brand`), the casing of
//   code-standards §15.1, and use in the source.
//
// The file set and the test exclusions are census.mjs's.
//
// Usage, from the repository root:
//   node openspec/changes/2026-12-05-no-magic-strings/census-family.mjs
// ---------------------------------------------------------------------------

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative } from 'node:path'
import { stdout } from 'node:process'
import { fileURLToPath } from 'node:url'

const WORKSPACE_FILE = 'pnpm-workspace.yaml'

const findRoot = ({ from }) =>
  existsSync(join(from, WORKSPACE_FILE))
    ? from
    : dirname(from) === from
      ? null
      : findRoot({ from: dirname(from) })

const ROOT = findRoot({ from: dirname(fileURLToPath(import.meta.url)) })
const ts = createRequire(join(ROOT, 'package.json'))('typescript')

const SOURCE_EXTENSIONS = /\.(ts|tsx|mts|mjs|js|jsx)$/u
const DECLARATION = /\.d\.ts$/u
const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/u
const TEST_SEGMENTS = ['/__tests__/', '/__mocks__/', '/src/test/']
const GENERATED = new Set(['packages/supabase/src/types.ts'])
const IGNORED_DIRS = new Set(['node_modules', 'dist', '.next', '.expo', '.turbo', 'coverage'])
const CONSTANT_FILE = /\.constant\.[cm]?[jt]sx?$/u
const STYLE_FILE = /\.style\.[cm]?[jt]sx?$/u
const TOKENS_SOURCE = 'packages/tokens/src/'
const CATALOG = 'packages/i18n/src/locales/en.json'

const NUMBER_ALLOWLIST = new Set([-1, 0, 1, 2])
const RAW_HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/iu
const COLOR_FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/iu

// Certifipago's local/no-ui-literal at f45e7fe78, verbatim but for the brand.
const UI_TEXT_ATTRIBUTES = new Set(['accessibilityHint', 'accessibilityLabel', 'alt', 'aria-description', 'aria-label', 'aria-placeholder', 'aria-roledescription', 'aria-valuetext', 'label', 'placeholder', 'title'])
const UI_COPY_NAME = /(label|title|message|text|placeholder|hint|description|heading|caption)$/iu
const UNTRANSLATED = new Set(['English', 'Español'])
const hasWord = (value) => /\p{L}{2,}/u.test(value)
const readsAsCopy = (value) => /^\p{Lu}\p{Ll}|\s|\P{ASCII}/u.test(value.trim())

const OWNER_ROOTS = new Set(['screen', 'domain', 'helper', 'brand'])
const PASCAL = /^[A-Z][A-Za-z0-9]*$/u
const CAMEL = /^[a-z][A-Za-z0-9]*$/u
const NUMERIC_INDEX = /^\d+$/u
const SNAKE_ENUM = /^[a-z]+(?:_[a-z]+)+$/u

const toPosix = (path) => path.replaceAll('\\', '/')

const walk = ({ dir, files }) => {
  readdirSync(dir).forEach((entry) => {
    if (IGNORED_DIRS.has(entry)) return
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) return walk({ dir: full, files })
    const rel = toPosix(relative(ROOT, full))
    if (!SOURCE_EXTENSIONS.test(entry) || DECLARATION.test(entry) || GENERATED.has(rel)) return
    if (TEST_FILE.test(entry) || TEST_SEGMENTS.some((seg) => `/${rel}`.includes(seg))) return
    files.push(rel)
  })
  return files
}

const sourceRoots = () =>
  ['apps', 'packages'].flatMap((top) =>
    readdirSync(join(ROOT, top))
      .map((name) => join(ROOT, top, name, 'src'))
      .filter((dir) => existsSync(dir))
  )

const parse = ({ file }) =>
  ts.createSourceFile(file, readFileSync(join(ROOT, file), 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)

const lineOf = ({ node, source }) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1

const visit = ({ node, each }) => {
  each(node)
  ts.forEachChild(node, (child) => visit({ node: child, each }))
}

const stringOf = ({ node }) => {
  if (!node) return undefined
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text
  if (ts.isTemplateExpression(node)) return [node.head.text, ...node.templateSpans.map((span) => span.literal.text)].join(' ')
  return undefined
}

const numberOf = ({ node }) => {
  if (ts.isNumericLiteral(node)) return Number(node.text)
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(node.operand)) return -Number(node.operand.text)
  return undefined
}

// The context of a number the number policy refuses, or null when it passes:
// today's no-magic-numbers passes (the allowlist, an array or type index,
// a const initializer, an object value), minus the two it would now refuse.
const numberContext = ({ node }) => {
  const target = ts.isPrefixUnaryExpression(node.parent) ? node.parent : node
  if (ts.isPrefixUnaryExpression(node) && ts.isNumericLiteral(node.operand)) return null
  const { parent } = target
  if (ts.isJsxExpression(parent)) return 'jsx-expression'
  if (NUMBER_ALLOWLIST.has(numberOf({ node: target }))) return null
  if (ts.isElementAccessExpression(parent) && parent.argumentExpression === target) return null
  if (ts.isLiteralTypeNode(parent)) return ts.isIndexedAccessTypeNode(parent.parent) ? null : 'literal-type'
  if (ts.isPropertyAssignment(parent) && parent.initializer === target) return 'object-value'
  if (ts.isVariableDeclaration(parent) && parent.initializer === target) return 'const-initializer'
  if (ts.isEnumMember(parent)) return 'enum-member'
  if (ts.isPropertyDeclaration(parent)) return 'class-property'
  if (ts.isParameter(parent) || ts.isBindingElement(parent)) return 'default-value'
  return 'other'
}

const nameOf = ({ name }) => (name && (ts.isIdentifier(name) || ts.isStringLiteral(name)) ? name.text : undefined)

const files = sourceRoots().flatMap((dir) => walk({ dir, files: [] }))
const findings = { colours: [], copy: [], copyOutOfScope: [], numbers: [] }
const usedKeys = new Set()
const usedPrefixes = new Set()

const isCopyFile = ({ file }) =>
  /^apps\/[^/]+\/src\//u.test(file) && !STYLE_FILE.test(file) && (file.endsWith('.tsx') || file.includes('/src/components/ui/'))

files.forEach((file) => {
  const source = parse({ file })
  const isUi = file.includes('/src/components/ui/')
  const literalsExempt = CONSTANT_FILE.test(file) || STYLE_FILE.test(file) || file.startsWith(TOKENS_SOURCE)
  const copyFile = isCopyFile({ file })
  const outOfScopeConstant = !copyFile && /^apps\/[^/]+\/src\//u.test(file) && CONSTANT_FILE.test(file)
  const at = ({ node }) => `${file}:${lineOf({ node, source })}`
  const copy = ({ node, value, list = findings.copy }) => {
    const text = value?.trim()
    if (text && hasWord(text) && !UNTRANSLATED.has(text)) list.push({ at: at({ node }), text })
  }
  const copyDefault = ({ name, node, ui }) => {
    const value = stringOf({ node })
    if (!name || !UI_COPY_NAME.test(name) || value === undefined || !readsAsCopy(value)) return
    if (ui) copy({ node, value })
    else if (outOfScopeConstant) copy({ list: findings.copyOutOfScope, node, value })
  }
  visit({
    each: (node) => {
      const text = stringOf({ node })
      if (text !== undefined && ts.isTemplateExpression(node)) usedPrefixes.add(node.head.text)
      if (text !== undefined && !ts.isTemplateExpression(node)) {
        usedKeys.add(text)
        if (!file.startsWith(TOKENS_SOURCE) && (RAW_HEX.test(text.trim()) || COLOR_FUNCTION.test(text)))
          findings.colours.push({ at: at({ node }), text })
      }
      if (ts.isPropertyAccessExpression(node) && file.startsWith('packages/i18n/src/')) usedKeys.add(node.getText(source).split('.').slice(1).join('.'))
      const number = numberOf({ node })
      const context = number === undefined || literalsExempt ? null : numberContext({ node })
      if (context) findings.numbers.push({ at: at({ node }), context, text: `${context}: ${node.getText(source)}` })
      if (copyFile && ts.isJsxText(node)) copy({ node, value: node.text })
      if (copyFile && ts.isJsxAttribute(node) && UI_TEXT_ATTRIBUTES.has(node.name.getText(source))) {
        const holder = node.initializer && ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer
        copy({ node, value: stringOf({ node: holder }) })
      }
      if (copyFile && ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent)) copy({ node, value: stringOf({ node: node.expression }) })
      if (ts.isParameter(node) && node.initializer) copyDefault({ name: nameOf({ name: node.name }), node: node.initializer, ui: copyFile && isUi })
      if (ts.isBindingElement(node) && node.initializer) copyDefault({ name: nameOf({ name: node.name }), node: node.initializer, ui: copyFile && isUi })
      if (ts.isPropertyAssignment(node)) copyDefault({ name: nameOf({ name: node.name }), node: node.initializer, ui: copyFile && isUi })
      if (ts.isVariableDeclaration(node)) copyDefault({ name: nameOf({ name: node.name }), node: node.initializer, ui: copyFile && isUi })
    },
    node: source
  })
})

// The blocks a catalog node may name: screens, components (ui, templates,
// shared and screen-local) and service domains of either app.
const subdirs = (dir) => (existsSync(dir) ? readdirSync(dir).filter((entry) => statSync(join(dir, entry)).isDirectory()) : [])
const apps = subdirs(join(ROOT, 'apps')).map((app) => join(ROOT, 'apps', app, 'src'))
const blocks = {
  components: new Set(apps.flatMap((src) => [
    ...subdirs(join(src, 'components')),
    ...subdirs(join(src, 'components', 'ui')),
    ...subdirs(join(src, 'components', 'templates')),
    ...subdirs(join(src, 'screens')).flatMap((screen) => subdirs(join(src, 'screens', screen, 'components')))
  ]).filter((name) => PASCAL.test(name))),
  domains: new Set(apps.flatMap((src) => subdirs(join(src, 'services')))),
  screens: new Set(apps.flatMap((src) => subdirs(join(src, 'screens'))))
}

const catalog = JSON.parse(readFileSync(join(ROOT, CATALOG), 'utf8'))
const leaves = []
const nodes = []
const collect = ({ path, value }) =>
  Object.entries(value).forEach(([key, child]) => {
    const next = [...path, key]
    if (typeof child === 'object') {
      nodes.push(next)
      collect({ path: next, value: child })
    } else leaves.push(next)
  })
collect({ path: [], value: catalog })

const ownerProblem = ({ path }) => {
  const [root, owner, sub] = path
  if (!OWNER_ROOTS.has(root)) return `root '${root}' is not screen, domain, helper or brand`
  if (root === 'screen' && owner === 'components') return blocks.components.has(sub) ? null : `no component '${sub}'`
  if (root === 'screen') return blocks.screens.has(owner) ? null : `no screen '${owner}'`
  if (root === 'domain') return blocks.domains.has(owner) ? null : `no domain '${owner}'`
  return null
}

const casingProblem = ({ path }) =>
  path
    .map((segment, index) => {
      if (index === 0 || NUMERIC_INDEX.test(segment) || SNAKE_ENUM.test(segment)) return null
      const isOwner = (path[0] === 'screen' || path[0] === 'domain') && (index === 1 || (path[1] === 'components' && index === 2))
      if (path[0] === 'screen' && path[1] === 'components' && index === 1) return null
      if (isOwner) return PASCAL.test(segment) ? null : `owner '${segment}' is not PascalCase`
      return CAMEL.test(segment) ? null : `'${segment}' is not camelCase`
    })
    .find(Boolean) ?? null

const isUsed = ({ path }) => {
  const key = path.join('.')
  return usedKeys.has(key) || [...usedPrefixes].some((prefix) => prefix && key.startsWith(prefix))
}

const roots = Object.keys(catalog).map((root) => ({ leaves: leaves.filter((path) => path[0] === root).length, root }))
const ownerless = leaves.filter((path) => ownerProblem({ path }))
const casing = [...nodes, ...leaves].filter((path) => casingProblem({ path }))
const unused = leaves.filter((path) => !isUsed({ path }))

const byArea = ({ items }) => {
  const counts = {}
  items.forEach(({ at }) => {
    const area = at.split('/').slice(0, 2).join('/')
    counts[area] = (counts[area] ?? 0) + 1
  })
  return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))
}

const list = ({ items }) => items.map(({ at, text }) => `- \`${at}\` ${JSON.stringify(text)}`)
const areaLines = ({ items }) => byArea({ items }).map(([area, count]) => `- ${area}: ${count}`)

stdout.write(
  [
    `# Family census: ${files.length} files`,
    '',
    `## Numbers outside constant, style and token files that the number policy refuses: ${findings.numbers.length}`,
    ...areaLines({ items: findings.numbers }),
    ...Object.entries(Object.groupBy(findings.numbers, ({ context }) => context)).map(([context, items]) => `- ${context}: ${items.length}`),
    ...list({ items: findings.numbers }),
    '',
    `## Raw colours outside packages/tokens/src: ${findings.colours.length}`,
    ...list({ items: findings.colours }),
    '',
    `## User-facing copy (Certifipago's scope): ${findings.copy.length}`,
    ...areaLines({ items: findings.copy }),
    ...list({ items: findings.copy }),
    '',
    `## Copy-named constants outside that scope (Q7): ${findings.copyOutOfScope.length}`,
    ...list({ items: findings.copyOutOfScope }),
    '',
    `## Catalog: ${nodes.length} nodes, ${leaves.length} leaves`,
    ...roots.map(({ leaves: count, root }) => `- root \`${root}\`: ${count} leaves${OWNER_ROOTS.has(root) ? '' : ', outside the owner hierarchy'}`),
    `- leaves with no owning block: ${ownerless.length}`,
    `- nodes and leaves with a casing problem: ${casing.length}`,
    ...casing.map((path) => `  - \`${path.join('.')}\`: ${casingProblem({ path })}`),
    `- unused leaves: ${unused.length}`,
    ...unused.map((path) => `  - \`${path.join('.')}\``),
    `- blocks that may own a node: ${blocks.screens.size} screens, ${blocks.components.size} components, ${blocks.domains.size} domains`,
    `  - screens: ${[...blocks.screens].sort().join(', ')}`,
    `  - domains: ${[...blocks.domains].sort().join(', ')}`,
    ''
  ].join('\n')
)
